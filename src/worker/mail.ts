import { MAX_REPLY_NOTICE_RETRIES } from '../shared/constants.ts';
import type { ReaderMailProvider, ReplyNoticeRecord } from '../shared/types.ts';
import { createUnsubscribeToken } from './crypto.ts';
import type {
  D1Database,
  OwnerAlertPayload,
  OwnerAlertTransport,
  ReaderReplyMailPayload,
  ReaderReplyTransport,
  SendEmailBinding,
  WorkerEnv,
  WorkerRuntimeOverrides,
} from './types.ts';

export class SendEmailOwnerTransport implements OwnerAlertTransport {
  readonly kind = 'cloudflare-send-email';
  readonly #binding: SendEmailBinding;
  readonly #from: string;
  readonly #to: string;

  constructor(binding: SendEmailBinding, from: string, to: string) {
    this.#binding = binding;
    this.#from = from;
    this.#to = to;
  }

  async sendOwnerAlert(payload: OwnerAlertPayload): Promise<void> {
    await this.#binding.send({
      from: this.#from,
      to: this.#to,
      subject: `[d1-anon-comments] Pending comment on ${payload.articleKey}`,
      text: [
        `New pending comment on ${payload.articleKey}`,
        `Comment ID: ${payload.commentId}`,
        `Author: ${payload.nickname}`,
        payload.replyToId ? `Reply to: ${payload.replyToId}` : 'Type: Root comment',
        `Created at: ${payload.createdAt}`,
        '',
        payload.body,
        '',
        payload.moderationHint,
      ].join('\n'),
    });
  }
}

export class WebhookOwnerTransport implements OwnerAlertTransport {
  readonly kind = 'webhook';
  readonly #url: string;
  readonly #fetchImpl: typeof fetch;

  constructor(url: string, fetchImpl: typeof fetch = fetch) {
    this.#url = url;
    this.#fetchImpl = fetchImpl;
  }

  async sendOwnerAlert(payload: OwnerAlertPayload): Promise<void> {
    const res = await this.#fetchImpl(this.#url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ event: 'comment.pending', ...payload }),
    });
    if (!res.ok) {
      throw new Error(`Owner alert webhook returned HTTP ${res.status}`);
    }
  }
}

export class NoopOwnerTransport implements OwnerAlertTransport {
  readonly kind = 'noop';
  async sendOwnerAlert(_payload: OwnerAlertPayload): Promise<void> {
    // intentionally no-op when no binding/webhook is configured
  }
}

export class NoopReaderTransport implements ReaderReplyTransport {
  readonly kind: ReaderMailProvider = 'none';
  readonly enabled = false;
  async sendReplyNotice(_payload: ReaderReplyMailPayload): Promise<void> {
    throw new Error('Reader reply transport is disabled (READER_MAIL_PROVIDER=none).');
  }
}

export class ResendReaderTransport implements ReaderReplyTransport {
  readonly kind: ReaderMailProvider = 'resend';
  readonly enabled = true;
  readonly #apiKey: string;
  readonly #from: string;
  readonly #fetchImpl: typeof fetch;

  constructor(apiKey: string, from: string, fetchImpl: typeof fetch = fetch) {
    this.#apiKey = apiKey;
    this.#from = from;
    this.#fetchImpl = fetchImpl;
  }

  async sendReplyNotice(payload: ReaderReplyMailPayload): Promise<void> {
    const res = await this.#fetchImpl('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${this.#apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: this.#from,
        to: [payload.to],
        subject: `New reply to your comment on ${payload.articleKey}`,
        text: formatReplyEmailText(payload),
        headers: {
          'List-Unsubscribe': `<${payload.unsubscribeUrl}>`,
        },
      }),
    });
    if (!res.ok) {
      const detail = await res.text().catch(() => '');
      throw new Error(`Resend HTTP ${res.status}: ${detail.slice(0, 160)}`);
    }
  }
}

export class MailChannelsReaderTransport implements ReaderReplyTransport {
  readonly kind: ReaderMailProvider = 'mailchannels';
  readonly enabled = true;
  readonly #apiKey: string;
  readonly #from: string;
  readonly #fetchImpl: typeof fetch;

  constructor(apiKey: string, from: string, fetchImpl: typeof fetch = fetch) {
    this.#apiKey = apiKey;
    this.#from = from;
    this.#fetchImpl = fetchImpl;
  }

  async sendReplyNotice(payload: ReaderReplyMailPayload): Promise<void> {
    const res = await this.#fetchImpl('https://api.mailchannels.net/tx/v1/send', {
      method: 'POST',
      headers: {
        'X-Api-Key': this.#apiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        personalizations: [{ to: [{ email: payload.to }] }],
        from: { email: this.#from },
        subject: `New reply to your comment on ${payload.articleKey}`,
        content: [{ type: 'text/plain', value: formatReplyEmailText(payload) }],
      }),
    });
    if (!res.ok) {
      throw new Error(`MailChannels HTTP ${res.status}`);
    }
  }
}

export class WebhookReaderTransport implements ReaderReplyTransport {
  readonly kind: ReaderMailProvider = 'webhook';
  readonly enabled = true;
  readonly #url: string;
  readonly #fetchImpl: typeof fetch;

  constructor(url: string, fetchImpl: typeof fetch = fetch) {
    this.#url = url;
    this.#fetchImpl = fetchImpl;
  }

  async sendReplyNotice(payload: ReaderReplyMailPayload): Promise<void> {
    const res = await this.#fetchImpl(this.#url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ event: 'reply_notice.send', ...payload }),
    });
    if (!res.ok) {
      throw new Error(`Reader mail webhook HTTP ${res.status}`);
    }
  }
}

export function formatReplyEmailText(payload: ReaderReplyMailPayload): string {
  return [
    `${payload.replierNickname} replied to your comment on ${payload.articleKey}:`,
    '',
    payload.replyBody,
    '',
    `Read thread: ${payload.articleUrl}`,
    `Unsubscribe from replies to this comment: ${payload.unsubscribeUrl}`,
  ].join('\n');
}

export function resolveOwnerAlertTransport(
  env: WorkerEnv,
  overrides: WorkerRuntimeOverrides = {},
): OwnerAlertTransport {
  if (overrides.ownerAlertTransport) return overrides.ownerAlertTransport;
  if (env.OWNER_ALERT_WEBHOOK_URL) {
    return new WebhookOwnerTransport(env.OWNER_ALERT_WEBHOOK_URL, overrides.fetchImpl);
  }
  if (env.OWNER_EMAIL_SEND && env.OWNER_EMAIL) {
    return new SendEmailOwnerTransport(
      env.OWNER_EMAIL_SEND,
      env.FROM_EMAIL ?? 'noreply@comments.invalid',
      env.OWNER_EMAIL,
    );
  }
  return new NoopOwnerTransport();
}

export function resolveReaderReplyTransport(
  env: WorkerEnv,
  overrides: WorkerRuntimeOverrides = {},
): ReaderReplyTransport {
  if (overrides.readerReplyTransport) return overrides.readerReplyTransport;
  const provider = env.READER_MAIL_PROVIDER ?? 'none';
  const from = env.FROM_EMAIL ?? 'noreply@comments.invalid';
  if (provider === 'resend' && env.RESEND_API_KEY) {
    return new ResendReaderTransport(env.RESEND_API_KEY, from, overrides.fetchImpl);
  }
  if (provider === 'mailchannels' && env.MAILCHANNELS_API_KEY) {
    return new MailChannelsReaderTransport(env.MAILCHANNELS_API_KEY, from, overrides.fetchImpl);
  }
  if (provider === 'webhook' && env.READER_MAIL_WEBHOOK_URL) {
    return new WebhookReaderTransport(env.READER_MAIL_WEBHOOK_URL, overrides.fetchImpl);
  }
  return new NoopReaderTransport();
}

export interface FlushReplyNoticesResult {
  claimed: number;
  sent: number;
  retried: number;
  failed: number;
  cancelled: number;
  dispatchedPayloads: ReaderReplyMailPayload[];
}

interface PendingNoticeJoinedRow {
  id: number;
  comment_id: string;
  target_comment_id: string;
  article_key: string;
  recipient_email: string;
  status: string;
  attempt_count: number;
  last_error: string | null;
  next_attempt_at: string | null;
  sent_at: string | null;
  created_at: string;
  updated_at: string;
  replier_nickname: string;
  reply_body: string;
  reply_status: string;
  reply_deleted_at: string | null;
  target_notify_on_reply: number;
  target_email: string | null;
}

export function buildUnsubscribeSecret(env: WorkerEnv): string {
  return env.UNSUBSCRIBE_SECRET || env.IP_HASH_SALT || env.IP_SALT || '';
}

export async function processReplyNoticesQueue(
  db: D1Database,
  env: WorkerEnv,
  overrides: WorkerRuntimeOverrides = {},
  batchSize = 20,
): Promise<FlushReplyNoticesResult> {
  const transport = resolveReaderReplyTransport(env, overrides);
  const now = (overrides.now ?? (() => new Date()))();
  const nowIso = now.toISOString();

  const summary: FlushReplyNoticesResult = {
    claimed: 0,
    sent: 0,
    retried: 0,
    failed: 0,
    cancelled: 0,
    dispatchedPayloads: [],
  };

  if (!transport.enabled) {
    return summary;
  }

  const dueResult = await db
    .prepare(
      `SELECT
         rn.*,
         rep.nickname AS replier_nickname,
         rep.body AS reply_body,
         rep.status AS reply_status,
         rep.deleted_at AS reply_deleted_at,
         tgt.notify_on_reply AS target_notify_on_reply,
         tgt.notification_email AS target_email
       FROM reply_notices AS rn
       JOIN comments AS rep ON rep.id = rn.comment_id
       JOIN comments AS tgt ON tgt.id = rn.target_comment_id
       WHERE rn.status = 'pending'
         AND (rn.next_attempt_at IS NULL OR rn.next_attempt_at <= ?)
       ORDER BY rn.id ASC
       LIMIT ?`,
    )
    .bind(nowIso, batchSize)
    .all<PendingNoticeJoinedRow>();

  const rows = dueResult.results;
  if (rows.length === 0) return summary;

  const publicOrigin = (env.SITE_PUBLIC_ORIGIN ?? 'https://example.com').replace(/\/+$/, '');
  const unsubSecret = buildUnsubscribeSecret(env);

  for (const row of rows) {
    // Claim row atomically from pending -> sending
    const claim = await db
      .prepare(
        `UPDATE reply_notices
         SET status = 'sending', updated_at = ?
         WHERE id = ? AND status = 'pending'`,
      )
      .bind(nowIso, row.id)
      .run();

    if (claim.meta.changes === 0) continue;
    summary.claimed += 1;

    // Verify target still opted in and reply is still approved & un-deleted
    if (
      row.reply_status !== 'approved' ||
      row.reply_deleted_at !== null ||
      row.target_notify_on_reply !== 1 ||
      !row.target_email
    ) {
      await db
        .prepare(
          `UPDATE reply_notices
           SET status = 'cancelled', updated_at = ?
           WHERE id = ?`,
        )
        .bind(nowIso, row.id)
        .run();
      summary.cancelled += 1;
      continue;
    }

    const token = await createUnsubscribeToken(row.target_comment_id, row.target_email, unsubSecret);
    const unsubscribeUrl = `${publicOrigin}/api/unsubscribe?comment_id=${encodeURIComponent(
      row.target_comment_id,
    )}&token=${encodeURIComponent(token)}`;
    const articleUrl = `${publicOrigin}${row.article_key}`;

    const mailPayload: ReaderReplyMailPayload = {
      noticeId: row.id,
      to: row.target_email,
      articleKey: row.article_key,
      articleUrl,
      replierNickname: row.replier_nickname,
      replyBody: row.reply_body,
      unsubscribeUrl,
    };

    try {
      await transport.sendReplyNotice(mailPayload);
      await db
        .prepare(
          `UPDATE reply_notices
           SET status = 'sent', sent_at = ?, updated_at = ?, last_error = NULL
           WHERE id = ?`,
        )
        .bind(nowIso, nowIso, row.id)
        .run();
      summary.sent += 1;
      summary.dispatchedPayloads.push(mailPayload);
    } catch (error) {
      const nextAttempts = row.attempt_count + 1;
      const errMsg = error instanceof Error ? error.message : String(error);
      if (nextAttempts >= MAX_REPLY_NOTICE_RETRIES) {
        await db
          .prepare(
            `UPDATE reply_notices
             SET status = 'failed', attempt_count = ?, last_error = ?, updated_at = ?
             WHERE id = ?`,
          )
          .bind(nextAttempts, errMsg.slice(0, 300), nowIso, row.id)
          .run();
        summary.failed += 1;
      } else {
        const backoffMs = Math.pow(2, nextAttempts) * 60_000;
        const nextAttemptIso = new Date(now.getTime() + backoffMs).toISOString();
        await db
          .prepare(
            `UPDATE reply_notices
             SET status = 'pending', attempt_count = ?, last_error = ?, next_attempt_at = ?, updated_at = ?
             WHERE id = ?`,
          )
          .bind(nextAttempts, errMsg.slice(0, 300), nextAttemptIso, nowIso, row.id)
          .run();
        summary.retried += 1;
      }
    }
  }

  return summary;
}

export async function listReplyNotices(db: D1Database, limit = 50): Promise<ReplyNoticeRecord[]> {
  const res = await db
    .prepare('SELECT * FROM reply_notices ORDER BY id DESC LIMIT ?')
    .bind(limit)
    .all<{
      id: number;
      comment_id: string;
      target_comment_id: string;
      article_key: string;
      recipient_email: string;
      status: ReplyNoticeRecord['status'];
      attempt_count: number;
      last_error: string | null;
      next_attempt_at: string | null;
      sent_at: string | null;
      created_at: string;
      updated_at: string;
    }>();

  return res.results.map((r) => ({
    id: Number(r.id),
    commentId: r.comment_id,
    targetCommentId: r.target_comment_id,
    articleKey: r.article_key,
    recipientEmail: r.recipient_email,
    status: r.status,
    attemptCount: Number(r.attempt_count),
    lastError: r.last_error,
    nextAttemptAt: r.next_attempt_at,
    sentAt: r.sent_at,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  }));
}
