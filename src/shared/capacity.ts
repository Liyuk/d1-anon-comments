import { CLOUDFLARE_FREE_LIMITS } from './constants.ts';

export interface CapacityInput {
  dailyPageviews: number;
  widgetLoadRate: number;
  dailyComments: number;
  dailyLikeChanges: number;
  cronIntervalMinutes: number;
  avgApprovedCommentsPerPost: number;
  totalPosts: number;
  replyNoticeOptInRate: number;
  otherWorkerRequests?: number;
}

export interface CapacityModeMetrics {
  label: 'batched_1v' | 'naive_3v';
  workerRequestsPerDay: number;
  workerRequestUtilizationPct: number;
  d1RowsReadPerDay: number;
  d1RowsReadUtilizationPct: number;
  d1RowsWrittenPerDay: number;
  d1RowsWrittenUtilizationPct: number;
  exceedsFreeTier: boolean;
  warnings: string[];
}

export interface CapacityReport {
  inputs: Required<CapacityInput>;
  effectiveWidgetLoadsV: number;
  cronRequestsPerDay: number;
  estimatedDbBytes: number;
  estimatedDbUtilizationPct: number;
  batched1V: CapacityModeMetrics;
  naive3V: CapacityModeMetrics;
  requestsSavedPerDay: number;
  rowsReadSavedPerDay: number;
}

function clampNonNegative(value: number): number {
  return Number.isFinite(value) && value > 0 ? value : 0;
}

function clampRatio(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

function roundPct(used: number, limit: number): number {
  if (limit <= 0) return 0;
  return Math.round((used / limit) * 10000) / 100;
}

/**
 * Computes Cloudflare Workers + D1 Free Tier utilization comparing:
 * - `batched_1v`: `R = 1V + C + L + O` using `env.DB.batch([...])` and composite indexes
 * - `naive_3v`: `R = 3V + C + L + O` with separate comment + article-like + standalone-like calls
 *               and unindexed full-table COUNT/scan behavior.
 */
export function computeCapacityBudget(raw: CapacityInput): CapacityReport {
  const inputs: Required<CapacityInput> = {
    dailyPageviews: Math.round(clampNonNegative(raw.dailyPageviews)),
    widgetLoadRate: clampRatio(raw.widgetLoadRate),
    dailyComments: Math.round(clampNonNegative(raw.dailyComments)),
    dailyLikeChanges: Math.round(clampNonNegative(raw.dailyLikeChanges)),
    cronIntervalMinutes: Math.round(clampNonNegative(raw.cronIntervalMinutes)),
    avgApprovedCommentsPerPost: Math.max(1, clampNonNegative(raw.avgApprovedCommentsPerPost)),
    totalPosts: Math.max(1, Math.round(clampNonNegative(raw.totalPosts))),
    replyNoticeOptInRate: clampRatio(raw.replyNoticeOptInRate),
    otherWorkerRequests: Math.round(clampNonNegative(raw.otherWorkerRequests ?? 0)),
  };

  const v = Math.round(inputs.dailyPageviews * inputs.widgetLoadRate);
  const c = inputs.dailyComments;
  const l = inputs.dailyLikeChanges;
  const cronRequestsPerDay =
    inputs.cronIntervalMinutes > 0 ? Math.floor(1440 / inputs.cronIntervalMinutes) : 0;
  // Assume ~1.1 moderation/unsubscribe admin/reader interactions per comment plus cron ticks.
  const o = Math.round(c * 1.1) + cronRequestsPerDay + inputs.otherWorkerRequests;

  // Indexed D1 reads per widget hydration (1V):
  // - Root page (up to 20) + replies in page (bounded by avg comments) + 2 aggregate count rows
  //   using composite index range scans (~avgApprovedCommentsPerPost + 20 likes rows).
  const indexedRowsPerLoad = Math.min(
    inputs.avgApprovedCommentsPerPost * 2 + 12,
    Math.max(25, inputs.avgApprovedCommentsPerPost * 2.5),
  );
  const batchedReadPerDay = Math.round(
    v * indexedRowsPerLoad +
      c * 4 + // reply target check + rate limit lookup
      l * 2 +
      cronRequestsPerDay * 2,
  );

  // Unbatched 3V + unindexed table scan baseline:
  // Without composite indexes, D1 scans proportional to total rows across posts;
  // plus 3 separate requests reading article likes independently.
  const totalEstimatedRows = Math.max(
    100,
    inputs.totalPosts * inputs.avgApprovedCommentsPerPost * 2,
  );
  const naiveRowsPerLoad = Math.max(
    indexedRowsPerLoad * 3,
    Math.min(totalEstimatedRows, inputs.avgApprovedCommentsPerPost * 4 + totalEstimatedRows * 0.25),
  );
  const naiveReadPerDay = Math.round(v * naiveRowsPerLoad + c * 6 + l * 4 + cronRequestsPerDay * 5);

  // D1 row writes include index write amplification:
  // comments table: row + 2 composite indexes + rate_limits upsert+prune (~5 writes/comment)
  // reply_notices trigger: +2 writes when opt-in reply approved
  // likes table: row + 1 composite index + rate_limits upsert (~4 writes/like change)
  const expectedReplyNotices = Math.round(c * inputs.replyNoticeOptInRate);
  const rowsWrittenPerDay = Math.round(
    c * 5 + expectedReplyNotices * 3 + l * 4 + inputs.otherWorkerRequests * 2,
  );

  const batchedReqPerDay = v + c + l + o;
  const naiveReqPerDay = 3 * v + c + l + o;

  const batchedWarnings: string[] = [];
  if (batchedReqPerDay > CLOUDFLARE_FREE_LIMITS.workerRequestsPerDay) {
    batchedWarnings.push('Batched 1V Worker requests exceed 100,000/day Workers Free limit.');
  } else if (batchedReqPerDay > CLOUDFLARE_FREE_LIMITS.workerRequestsPerDay * 0.8) {
    batchedWarnings.push('Batched 1V Worker requests exceed 80% of daily Workers Free quota.');
  }
  if (batchedReadPerDay > CLOUDFLARE_FREE_LIMITS.d1RowsReadPerDay) {
    batchedWarnings.push('D1 rows_read exceeds 5,000,000/day D1 Free limit.');
  }
  if (rowsWrittenPerDay > CLOUDFLARE_FREE_LIMITS.d1RowsWrittenPerDay) {
    batchedWarnings.push('D1 rows_written exceeds 100,000/day D1 Free limit.');
  }

  const naiveWarnings: string[] = [];
  if (naiveReqPerDay > CLOUDFLARE_FREE_LIMITS.workerRequestsPerDay) {
    naiveWarnings.push(
      'Naive 3V requests exceed 100,000/day Workers Free limit (Workers Cache hits still count!).',
    );
  }
  if (naiveReadPerDay > CLOUDFLARE_FREE_LIMITS.d1RowsReadPerDay) {
    naiveWarnings.push('Naive unindexed/unbatched scans exceed 5,000,000/day D1 rows_read limit.');
  }
  if (rowsWrittenPerDay > CLOUDFLARE_FREE_LIMITS.d1RowsWrittenPerDay) {
    naiveWarnings.push('D1 rows_written exceeds 100,000/day D1 Free limit.');
  }

  // Approximate 365-day steady-state storage (~1.2 KB per comment incl. indexes + ~180 B per like)
  const yearlyComments = Math.max(inputs.totalPosts * inputs.avgApprovedCommentsPerPost, c * 365);
  const yearlyLikes = Math.max(inputs.totalPosts * 15, l * 365);
  const estimatedDbBytes = Math.round(yearlyComments * 1200 + yearlyLikes * 180 + 64 * 1024);

  return {
    inputs,
    effectiveWidgetLoadsV: v,
    cronRequestsPerDay,
    estimatedDbBytes,
    estimatedDbUtilizationPct: roundPct(
      estimatedDbBytes,
      CLOUDFLARE_FREE_LIMITS.d1DatabaseStorageBytes,
    ),
    batched1V: {
      label: 'batched_1v',
      workerRequestsPerDay: batchedReqPerDay,
      workerRequestUtilizationPct: roundPct(
        batchedReqPerDay,
        CLOUDFLARE_FREE_LIMITS.workerRequestsPerDay,
      ),
      d1RowsReadPerDay: batchedReadPerDay,
      d1RowsReadUtilizationPct: roundPct(batchedReadPerDay, CLOUDFLARE_FREE_LIMITS.d1RowsReadPerDay),
      d1RowsWrittenPerDay: rowsWrittenPerDay,
      d1RowsWrittenUtilizationPct: roundPct(
        rowsWrittenPerDay,
        CLOUDFLARE_FREE_LIMITS.d1RowsWrittenPerDay,
      ),
      exceedsFreeTier:
        batchedReqPerDay > CLOUDFLARE_FREE_LIMITS.workerRequestsPerDay ||
        batchedReadPerDay > CLOUDFLARE_FREE_LIMITS.d1RowsReadPerDay ||
        rowsWrittenPerDay > CLOUDFLARE_FREE_LIMITS.d1RowsWrittenPerDay,
      warnings: batchedWarnings,
    },
    naive3V: {
      label: 'naive_3v',
      workerRequestsPerDay: naiveReqPerDay,
      workerRequestUtilizationPct: roundPct(
        naiveReqPerDay,
        CLOUDFLARE_FREE_LIMITS.workerRequestsPerDay,
      ),
      d1RowsReadPerDay: naiveReadPerDay,
      d1RowsReadUtilizationPct: roundPct(naiveReadPerDay, CLOUDFLARE_FREE_LIMITS.d1RowsReadPerDay),
      d1RowsWrittenPerDay: rowsWrittenPerDay,
      d1RowsWrittenUtilizationPct: roundPct(
        rowsWrittenPerDay,
        CLOUDFLARE_FREE_LIMITS.d1RowsWrittenPerDay,
      ),
      exceedsFreeTier:
        naiveReqPerDay > CLOUDFLARE_FREE_LIMITS.workerRequestsPerDay ||
        naiveReadPerDay > CLOUDFLARE_FREE_LIMITS.d1RowsReadPerDay ||
        rowsWrittenPerDay > CLOUDFLARE_FREE_LIMITS.d1RowsWrittenPerDay,
      warnings: naiveWarnings,
    },
    requestsSavedPerDay: naiveReqPerDay - batchedReqPerDay,
    rowsReadSavedPerDay: Math.max(0, naiveReadPerDay - batchedReadPerDay),
  };
}
