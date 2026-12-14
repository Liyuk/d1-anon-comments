import {
  COMMENT_RATE_LIMIT_PER_HOUR,
  COMMENT_RATE_WINDOW_SECONDS,
  LIKE_RATE_LIMIT_PER_MINUTE,
  LIKE_RATE_WINDOW_SECONDS,
} from '../shared/constants.ts';
import type { D1Database } from './types.ts';

export type RateLimitScope = 'comment' | 'like';

export interface RateLimitResult {
  allowed: boolean;
  count: number;
  limit: number;
  remaining: number;
  resetAtEpochSeconds: number;
  retryAfterSeconds: number;
}

function limitForScope(scope: RateLimitScope): { limit: number; windowSeconds: number } {
  if (scope === 'comment') {
    return {
      limit: COMMENT_RATE_LIMIT_PER_HOUR,
      windowSeconds: COMMENT_RATE_WINDOW_SECONDS,
    };
  }
  return {
    limit: LIKE_RATE_LIMIT_PER_MINUTE,
    windowSeconds: LIKE_RATE_WINDOW_SECONDS,
  };
}

/**
 * Enforces sliding-fixed-window rate limits per salted IP hash using one `db.batch([...])`
 * round-trip that also prunes expired rate-limit buckets automatically.
 */
export async function checkAndConsumeRateLimit(
  db: D1Database,
  scope: RateLimitScope,
  ipHash: string,
  nowEpochSeconds: number,
): Promise<RateLimitResult> {
  const { limit, windowSeconds } = limitForScope(scope);
  const bucketStart = Math.floor(nowEpochSeconds / windowSeconds) * windowSeconds;
  const expiresAt = bucketStart + windowSeconds;

  const pruneStmt = db
    .prepare('DELETE FROM rate_limits WHERE expires_at <= ?')
    .bind(nowEpochSeconds);

  const upsertStmt = db
    .prepare(
      `INSERT INTO rate_limits (scope, ip_hash, bucket_start, count, expires_at)
       VALUES (?, ?, ?, 1, ?)
       ON CONFLICT(scope, ip_hash, bucket_start)
       DO UPDATE SET count = count + 1, expires_at = excluded.expires_at
       RETURNING count`,
    )
    .bind(scope, ipHash, bucketStart, expiresAt);

  const results = await db.batch<{ count: number }>([pruneStmt, upsertStmt]);
  const count = Number(results[1]?.results[0]?.count ?? 1);
  const allowed = count <= limit;

  return {
    allowed,
    count,
    limit,
    remaining: Math.max(0, limit - count),
    resetAtEpochSeconds: expiresAt,
    retryAfterSeconds: allowed ? 0 : Math.max(1, expiresAt - nowEpochSeconds),
  };
}
