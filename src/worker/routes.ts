import { normalizeArticleKey } from '../shared/article-key.ts';
import {
  DEFAULT_LOCALES,
  DEFAULT_PAGE_SIZE,
  MAX_COMMENT_BODY_CHARS,
  MAX_NICKNAME_CHARS,
  MAX_PAGE_SIZE,
  MAX_REQUEST_BODY_BYTES,
  MIN_ELAPSED_SUBMIT_MS,
} from '../shared/constants.ts';
import type {
  AdminCommentRecord,
  CommentSource,
  CommentStatus,
  LikeTargetType,
  LikeToggleResponse,
  ModerationActionResponse,
  PublicComment,
  PublicThreadResponse,
} from '../shared/types.ts';
import { parseAllowedOrigins, runProgressiveAntiSpam, validateMutationOrigin } from './anti-spam.ts';
import {
  createCommentId,
  createSignedMountToken,
  decodeCursor,
  encodeCursor,
  generateNeutralNickname,
  saltedIpHash,
  timingSafeEqual,
  verifyUnsubscribeToken,
} from './crypto.ts';
import {
  buildUnsubscribeSecret,
  listReplyNotices,
  processReplyNoticesQueue,
  resolveOwnerAlertTransport,
  resolveReaderReplyTransport,
} from './mail.ts';
import { checkAndConsumeRateLimit } from './rate-limit.ts';
import type { ExecutionContextLike, WorkerEnv, WorkerRuntimeOverrides } from './types.ts';

interface RawCommentRow {
  id: string;
  article_key: string;
  nickname: string;
  body: string;
  status: CommentStatus;
  parent_id: string | null;
  reply_to_id: string | null;
  reply_to_nickname?: string | null;
  notification_email?: string | null;
  notify_on_reply: number;
  source: CommentSource;
  deleted_at: string | null;
  created_at: string;
  updated_at: string;
}

interface RawCommentLikesRow {
  target_id: string;
  count: number;
  viewer_liked: number;
}

function getLocales(env: WorkerEnv): string[] {
  if (!env.ARTICLE_LOCALES) return [...DEFAULT_LOCALES];
  const parsed = env.ARTICLE_LOCALES.split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  return parsed.length > 0 ? parsed : [...DEFAULT_LOCALES];
}

function getClientIp(request: Request): string {
  const cfIp = request.headers.get('CF-Connecting-IP');
  if (cfIp && cfIp.trim()) return cfIp.trim();
  const forwarded = request.headers.get('X-Forwarded-For');
  if (forwarded && forwarded.trim()) {
    return (forwarded.split(',')[0] ?? '').trim() || '127.0.0.1';
  }
  return '127.0.0.1';
}

function corsHeadersFor(request: Request, env: WorkerEnv): Record<string, string> {
  const origin = request.headers.get('Origin');
  const allowed = parseAllowedOrigins(env, new URL(request.url));
  const headers: Record<string, string> = {
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
  if (env.ALLOWED_ORIGINS === '*') {
    headers['Access-Control-Allow-Origin'] = origin ?? '*';
  } else if (origin && allowed.has(origin)) {
    headers['Access-Control-Allow-Origin'] = origin;
  }
  return headers;
}

function jsonResponse(
  data: unknown,
  status: number,
  request: Request,
  env: WorkerEnv,
  extraHeaders: Record<string, string> = {},
): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      ...corsHeadersFor(request, env),
      ...extraHeaders,
    },
  });
}

function htmlResponse(html: string, status: number, request: Request, env: WorkerEnv): Response {
  return new Response(html, {
    status,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      ...corsHeadersFor(request, env),
    },
  });
}

async function readBoundedJson(
  request: Request,
): Promise<{ ok: true; data: Record<string, unknown> } | { ok: false; status: number; error: string }> {
  const contentLength = request.headers.get('Content-Length');
  if (contentLength !== null) {
    const parsedLen = Number(contentLength);
    if (Number.isFinite(parsedLen) && parsedLen > MAX_REQUEST_BODY_BYTES) {
      return { ok: false, status: 413, error: `Request body exceeds ${MAX_REQUEST_BODY_BYTES} bytes.` };
    }
  }

  let buffer: ArrayBuffer;
  try {
    buffer = await request.arrayBuffer();
  } catch {
    return { ok: false, status: 400, error: 'Unable to read request body.' };
  }

  if (buffer.byteLength > MAX_REQUEST_BODY_BYTES) {
    return { ok: false, status: 413, error: `Request body exceeds ${MAX_REQUEST_BODY_BYTES} bytes.` };
  }

  try {
    const text = new TextDecoder('utf-8', { fatal: true }).decode(buffer);
    const parsed = JSON.parse(text) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ok: false, status: 400, error: 'JSON body must be an object.' };
    }
    return { ok: true, data: parsed as Record<string, unknown> };
  } catch {
    return { ok: false, status: 400, error: 'Malformed UTF-8 or JSON payload.' };
  }
}

function isValidEmail(email: string): boolean {
  if (email.length < 4 || email.length > 254) return false;
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
}

function maskEmail(email: string | null | undefined): string | null {
  if (!email) return null;
  const at = email.indexOf('@');
  if (at <= 1) return '***';
  const local = email.slice(0, at);
  const domain = email.slice(at + 1);
  return `${local[0]}***${local.at(-1) ?? ''}@${domain}`;
}

function checkAdminAuth(request: Request, env: WorkerEnv): boolean {
  const configured = env.ADMIN_TOKEN;
  if (!configured) return false;
  const auth = request.headers.get('Authorization') ?? '';
  if (!auth.startsWith('Bearer ')) return false;
  const provided = auth.slice('Bearer '.length).trim();
  if (!provided) return false;
  return timingSafeEqual(provided, configured);
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function mapPublicComment(
  row: RawCommentRow,
  likeMap: Map<string, { count: number; viewerLiked: boolean }>,
): PublicComment {
  const likeStats = likeMap.get(row.id) ?? { count: 0, viewerLiked: false };
  const isTombstone = row.deleted_at !== null;
  return {
    id: row.id,
    articleKey: row.article_key,
    nickname: isTombstone ? '[deleted]' : row.nickname,
    body: isTombstone ? '[deleted]' : row.body,
    parentId: row.parent_id,
    replyToId: row.reply_to_id,
    replyToNickname: row.reply_to_nickname ?? null,
    source: row.source,
    isDeletedTombstone: isTombstone,
    likes: likeStats.count,
    viewerLiked: likeStats.viewerLiked,
    createdAt: row.created_at,
  };
}

function isValidVisitorToken(token: string): boolean {
  return token.length >= 8 && token.length <= 128 && /^[A-Za-z0-9._-]+$/.test(token);
}

export async function handleWorkerRequest(
  request: Request,
  env: WorkerEnv,
  ctx?: ExecutionContextLike,
  overrides: WorkerRuntimeOverrides = {},
): Promise<Response> {
  const url = new URL(request.url);
  const path = url.pathname.replace(/\/+$/, '') || '/';
  const method = request.method.toUpperCase();
  const nowFn = overrides.now ?? (() => new Date());
  const nowDate = nowFn();
  const nowIso = nowDate.toISOString();
  const nowMs = nowDate.getTime();
  const nowEpochSec = Math.floor(nowMs / 1000);
  const locales = getLocales(env);

  if (method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: corsHeadersFor(request, env),
    });
  }

  // Healthcheck
  if (method === 'GET' && (path === '/api/health' || path === '/health')) {
    return jsonResponse({ ok: true, time: nowIso }, 200, request, env);
  }

  // GET /api/comments — single-request batched load via env.DB.batch([...]) (R = 1V + C + L + O)
  if (method === 'GET' && path === '/api/comments') {
    const rawArticle = url.searchParams.get('article_key') ?? url.searchParams.get('articleKey') ?? '';
    let articleKey: string;
    try {
      articleKey = normalizeArticleKey(rawArticle, locales);
    } catch (error) {
      return jsonResponse(
        { error: error instanceof Error ? error.message : 'Invalid article_key.' },
        400,
        request,
        env,
      );
    }

    const rawLimit = url.searchParams.get('limit');
    const requestedLimit = rawLimit ? Number(rawLimit) : DEFAULT_PAGE_SIZE;
    const limit = Number.isFinite(requestedLimit)
      ? Math.max(1, Math.min(MAX_PAGE_SIZE, Math.floor(requestedLimit)))
      : DEFAULT_PAGE_SIZE;

    const rawCursor = url.searchParams.get('cursor');
    const decodedCursor = rawCursor ? decodeCursor(rawCursor) : null;
    if (rawCursor && !decodedCursor) {
      return jsonResponse({ error: 'Invalid pagination cursor.' }, 400, request, env);
    }

    const visitorToken = (
      url.searchParams.get('visitor_token') ??
      url.searchParams.get('visitorToken') ??
      ''
    ).trim();

    const rootsSql = decodedCursor
      ? `SELECT c.*, NULL AS reply_to_nickname
         FROM comments AS c
         WHERE c.article_key = ?
           AND c.parent_id IS NULL
           AND c.status = 'approved'
           AND (c.created_at < ? OR (c.created_at = ? AND c.id < ?))
         ORDER BY c.created_at DESC, c.id DESC
         LIMIT ?`
      : `SELECT c.*, NULL AS reply_to_nickname
         FROM comments AS c
         WHERE c.article_key = ?
           AND c.parent_id IS NULL
           AND c.status = 'approved'
         ORDER BY c.created_at DESC, c.id DESC
         LIMIT ?`;

    const rootsStmt = decodedCursor
      ? env.DB.prepare(rootsSql).bind(
          articleKey,
          decodedCursor.createdAt,
          decodedCursor.createdAt,
          decodedCursor.id,
          limit + 1,
        )
      : env.DB.prepare(rootsSql).bind(articleKey, limit + 1);

    const repliesSql = decodedCursor
      ? `SELECT c.*,
           CASE WHEN rt.deleted_at IS NOT NULL THEN '[deleted]' ELSE rt.nickname END AS reply_to_nickname
         FROM comments AS c
         LEFT JOIN comments AS rt ON rt.id = c.reply_to_id
         WHERE c.article_key = ?
           AND c.status = 'approved'
           AND c.parent_id IN (
             SELECT p.id FROM comments AS p
             WHERE p.article_key = ?
               AND p.parent_id IS NULL
               AND p.status = 'approved'
               AND (p.created_at < ? OR (p.created_at = ? AND p.id < ?))
             ORDER BY p.created_at DESC, p.id DESC
             LIMIT ?
           )
         ORDER BY c.created_at ASC, c.id ASC`
      : `SELECT c.*,
           CASE WHEN rt.deleted_at IS NOT NULL THEN '[deleted]' ELSE rt.nickname END AS reply_to_nickname
         FROM comments AS c
         LEFT JOIN comments AS rt ON rt.id = c.reply_to_id
         WHERE c.article_key = ?
           AND c.status = 'approved'
           AND c.parent_id IN (
             SELECT p.id FROM comments AS p
             WHERE p.article_key = ?
               AND p.parent_id IS NULL
               AND p.status = 'approved'
             ORDER BY p.created_at DESC, p.id DESC
             LIMIT ?
           )
         ORDER BY c.created_at ASC, c.id ASC`;

    const repliesStmt = decodedCursor
      ? env.DB.prepare(repliesSql).bind(
          articleKey,
          articleKey,
          decodedCursor.createdAt,
          decodedCursor.createdAt,
          decodedCursor.id,
          limit,
        )
      : env.DB.prepare(repliesSql).bind(articleKey, articleKey, limit);

    const totalApprovedStmt = env.DB.prepare(
      `SELECT COUNT(*) AS total
       FROM comments
       WHERE article_key = ? AND status = 'approved' AND deleted_at IS NULL`,
    ).bind(articleKey);

    const articleLikesStmt = env.DB.prepare(
      `SELECT
         COUNT(*) AS count,
         COALESCE(SUM(CASE WHEN visitor_token = ? THEN 1 ELSE 0 END), 0) AS viewer_liked
       FROM likes
       WHERE article_key = ? AND target_type = 'article' AND target_id = ''`,
    ).bind(visitorToken, articleKey);

    const commentLikesStmt = env.DB.prepare(
      `SELECT
         target_id,
         COUNT(*) AS count,
         COALESCE(SUM(CASE WHEN visitor_token = ? THEN 1 ELSE 0 END), 0) AS viewer_liked
       FROM likes
       WHERE article_key = ? AND target_type = 'comment'
       GROUP BY target_id`,
    ).bind(visitorToken, articleKey);

    const batchResults = await env.DB.batch([
      rootsStmt,
      repliesStmt,
      totalApprovedStmt,
      articleLikesStmt,
      commentLikesStmt,
    ]);

    const rootRows = (batchResults[0]?.results ?? []) as unknown as RawCommentRow[];
    const hasMore = rootRows.length > limit;
    const pagedRoots = hasMore ? rootRows.slice(0, limit) : rootRows;
    const lastRoot = pagedRoots.at(-1);
    const nextCursor = hasMore && lastRoot ? encodeCursor(lastRoot.created_at, lastRoot.id) : null;

    const replyRows = (batchResults[1]?.results ?? []) as unknown as RawCommentRow[];
    const totalApproved = Number(
      (batchResults[2]?.results[0] as { total?: number } | undefined)?.total ?? 0,
    );
    const articleLikeRow = (batchResults[3]?.results[0] ?? {
      count: 0,
      viewer_liked: 0,
    }) as { count: number; viewer_liked: number };

    const likeMap = new Map<string, { count: number; viewerLiked: boolean }>();
    for (const row of (batchResults[4]?.results ?? []) as unknown as RawCommentLikesRow[]) {
      likeMap.set(row.target_id, {
        count: Number(row.count),
        viewerLiked: Number(row.viewer_liked) > 0,
      });
    }

    const comments = pagedRoots.map((row) => mapPublicComment(row, likeMap));
    const repliesByParent: Record<string, PublicComment[]> = {};
    for (const row of replyRows) {
      if (!row.parent_id) continue;
      const bucket = repliesByParent[row.parent_id] ?? [];
      bucket.push(mapPublicComment(row, likeMap));
      repliesByParent[row.parent_id] = bucket;
    }

    const readerTransport = resolveReaderReplyTransport(env, overrides);
    const minElapsedMs =
      env.MIN_ELAPSED_SUBMIT_MS !== undefined && env.MIN_ELAPSED_SUBMIT_MS !== ''
        ? Math.max(0, Number(env.MIN_ELAPSED_SUBMIT_MS))
        : MIN_ELAPSED_SUBMIT_MS;

    const mountToken = env.MOUNT_TOKEN_SECRET
      ? await createSignedMountToken(nowMs, env.MOUNT_TOKEN_SECRET)
      : null;

    const payload: PublicThreadResponse = {
      articleKey,
      comments,
      repliesByParent,
      nextCursor,
      hasMore,
      totalApproved,
      articleLikes: {
        count: Number(articleLikeRow.count ?? 0),
        viewerLiked: Number(articleLikeRow.viewer_liked ?? 0) > 0,
      },
      capabilities: {
        replyNotificationsEnabled: readerTransport.enabled,
        turnstileEnabled: Boolean(env.TURNSTILE_SECRET_KEY || overrides.turnstileVerifier),
        minElapsedMs,
      },
      telemetry: {
        batchCalls: 1,
        statementsExecuted: 5,
        requestCount: 1,
      },
      mountToken,
    };

    return jsonResponse(payload, 200, request, env, {
      'X-D1-Batch-Calls': '1',
      'X-D1-Batch-Statements': '5',
    });
  }

  // POST /api/comments — create pending comment or 2-level reply
  if (method === 'POST' && path === '/api/comments') {
    const originCheck = validateMutationOrigin(request, env);
    if (!originCheck.ok) {
      return jsonResponse({ error: 'Forbidden origin.' }, 403, request, env);
    }

    const parsed = await readBoundedJson(request);
    if (!parsed.ok) {
      return jsonResponse({ error: parsed.error }, parsed.status, request, env);
    }
    const bodyData = parsed.data;

    const remoteIp = getClientIp(request);
    const spamCheck = await runProgressiveAntiSpam({
      honeypot: bodyData.website ?? bodyData.honeypot,
      mountToken: bodyData.mountToken,
      turnstileToken: bodyData.turnstileToken,
      remoteIp,
      nowMs,
      env,
      turnstileVerifier: overrides.turnstileVerifier,
    });
    if (!spamCheck.ok) {
      return jsonResponse({ error: spamCheck.error ?? 'Spam check failed.' }, spamCheck.status, request, env);
    }

    const rawArticle = String(bodyData.articleKey ?? bodyData.article_key ?? '');
    let articleKey: string;
    try {
      articleKey = normalizeArticleKey(rawArticle, locales);
    } catch (error) {
      return jsonResponse(
        { error: error instanceof Error ? error.message : 'Invalid articleKey.' },
        400,
        request,
        env,
      );
    }

    if (typeof bodyData.body !== 'string') {
      return jsonResponse({ error: 'Comment body must be a string.' }, 400, request, env);
    }
    const content = bodyData.body.trim();
    if (!content) {
      return jsonResponse({ error: 'Comment body cannot be empty.' }, 400, request, env);
    }
    if (content.length > MAX_COMMENT_BODY_CHARS) {
      return jsonResponse(
        { error: `Comment body exceeds ${MAX_COMMENT_BODY_CHARS} characters.` },
        400,
        request,
        env,
      );
    }

    let nickname = '';
    if (bodyData.nickname !== undefined && bodyData.nickname !== null) {
      if (typeof bodyData.nickname !== 'string') {
        return jsonResponse({ error: 'Nickname must be a string.' }, 400, request, env);
      }
      nickname = bodyData.nickname.trim();
      if (nickname.length > MAX_NICKNAME_CHARS) {
        return jsonResponse(
          { error: `Nickname exceeds ${MAX_NICKNAME_CHARS} characters.` },
          400,
          request,
          env,
        );
      }
    }
    if (!nickname) {
      nickname = (overrides.randomNickname ?? generateNeutralNickname)();
    }

    const readerTransport = resolveReaderReplyTransport(env, overrides);
    const notifyOnReply = bodyData.notifyOnReply === true || bodyData.notify_on_reply === true;
    let notificationEmail: string | null = null;
    if (notifyOnReply) {
      if (!readerTransport.enabled) {
        return jsonResponse(
          { error: 'Reply email notifications are disabled on this deployment.' },
          400,
          request,
          env,
        );
      }
      const rawEmail = typeof bodyData.email === 'string' ? bodyData.email.trim() : '';
      if (!isValidEmail(rawEmail)) {
        return jsonResponse(
          { error: 'Valid email address is required when notifyOnReply is checked.' },
          400,
          request,
          env,
        );
      }
      notificationEmail = rawEmail.toLowerCase();
    }

    // Validate reply target (must exist, belong to same article, be approved, and not tombstoned)
    const rawReplyToId = bodyData.replyToId ?? bodyData.reply_to_id ?? bodyData.parentId ?? bodyData.parent_id;
    let parentId: string | null = null;
    let replyToId: string | null = null;

    if (typeof rawReplyToId === 'string' && rawReplyToId.trim()) {
      const targetId = rawReplyToId.trim();
      const targetRow = await env.DB.prepare(
        `SELECT id, article_key, parent_id, status, deleted_at
         FROM comments
         WHERE id = ?`,
      )
        .bind(targetId)
        .first<{
          id: string;
          article_key: string;
          parent_id: string | null;
          status: CommentStatus;
          deleted_at: string | null;
        }>();

      if (
        !targetRow ||
        targetRow.article_key !== articleKey ||
        targetRow.status !== 'approved' ||
        targetRow.deleted_at !== null
      ) {
        return jsonResponse(
          { error: 'Reply target must be an approved comment within the same article.' },
          400,
          request,
          env,
        );
      }

      parentId = targetRow.parent_id ?? targetRow.id;
      replyToId = targetRow.id;
    }

    // Salted IP-hash rate limit (5 comments/hour)
    const ipHash = await saltedIpHash(remoteIp, env.IP_HASH_SALT || env.IP_SALT || '');
    const rate = await checkAndConsumeRateLimit(env.DB, 'comment', ipHash, nowEpochSec);
    if (!rate.allowed) {
      return jsonResponse(
        {
          error: `Rate limit exceeded: max ${rate.limit} comments per hour.`,
          retryAfterSeconds: rate.retryAfterSeconds,
        },
        429,
        request,
        env,
        { 'Retry-After': String(rate.retryAfterSeconds) },
      );
    }

    const commentId = (overrides.randomId ?? createCommentId)();
    await env.DB.prepare(
      `INSERT INTO comments (
         id, article_key, nickname, body, status, parent_id, reply_to_id,
         notification_email, notify_on_reply, source, deleted_at, created_at, updated_at
       ) VALUES (?, ?, ?, ?, 'pending', ?, ?, ?, ?, 'web', NULL, ?, ?)`,
    )
      .bind(
        commentId,
        articleKey,
        nickname,
        content,
        parentId,
        replyToId,
        notificationEmail,
        notifyOnReply ? 1 : 0,
        nowIso,
        nowIso,
      )
      .run();

    // Best-effort owner alert via Cloudflare send_email binding or webhook
    const ownerTransport = resolveOwnerAlertTransport(env, overrides);
    const alertPromise = ownerTransport
      .sendOwnerAlert({
        commentId,
        articleKey,
        nickname,
        body: content,
        replyToId,
        createdAt: nowIso,
        moderationHint: `Approve via CLI: d1-anon-comments moderate approve --id ${commentId}`,
      })
      .catch(() => {
        // Owner alert is intentionally best-effort; never fail comment submission
      });

    if (ctx) {
      ctx.waitUntil(alertPromise);
    } else {
      await alertPromise;
    }

    return jsonResponse(
      {
        id: commentId,
        articleKey,
        status: 'pending',
        nickname,
        parentId,
        replyToId,
        notifyOnReply,
        createdAt: nowIso,
        moderationRequired: true,
      },
      201,
      request,
      env,
    );
  }

  // GET /api/likes
  if (method === 'GET' && path === '/api/likes') {
    const rawArticle = url.searchParams.get('article_key') ?? url.searchParams.get('articleKey') ?? '';
    let articleKey: string;
    try {
      articleKey = normalizeArticleKey(rawArticle, locales);
    } catch (error) {
      return jsonResponse(
        { error: error instanceof Error ? error.message : 'Invalid article_key.' },
        400,
        request,
        env,
      );
    }

    const visitorToken = (
      url.searchParams.get('visitor_token') ??
      url.searchParams.get('visitorToken') ??
      ''
    ).trim();

    const rows = await env.DB.prepare(
      `SELECT
         target_type,
         target_id,
         COUNT(*) AS count,
         COALESCE(SUM(CASE WHEN visitor_token = ? THEN 1 ELSE 0 END), 0) AS viewer_liked
       FROM likes
       WHERE article_key = ?
       GROUP BY target_type, target_id`,
    )
      .bind(visitorToken, articleKey)
      .all<{ target_type: LikeTargetType; target_id: string; count: number; viewer_liked: number }>();

    let articleLikes = { count: 0, viewerLiked: false };
    const commentLikes: Record<string, { count: number; viewerLiked: boolean }> = {};
    for (const row of rows.results) {
      const stats = {
        count: Number(row.count),
        viewerLiked: Number(row.viewer_liked) > 0,
      };
      if (row.target_type === 'article') {
        articleLikes = stats;
      } else {
        commentLikes[row.target_id] = stats;
      }
    }

    return jsonResponse({ articleKey, articleLikes, commentLikes }, 200, request, env);
  }

  // POST | PUT | DELETE /api/likes
  if ((method === 'POST' || method === 'PUT' || method === 'DELETE') && path === '/api/likes') {
    const originCheck = validateMutationOrigin(request, env);
    if (!originCheck.ok) {
      return jsonResponse({ error: 'Forbidden origin.' }, 403, request, env);
    }

    const parsed = await readBoundedJson(request);
    if (!parsed.ok) {
      return jsonResponse({ error: parsed.error }, parsed.status, request, env);
    }
    const bodyData = parsed.data;

    let articleKey: string;
    try {
      articleKey = normalizeArticleKey(String(bodyData.articleKey ?? bodyData.article_key ?? ''), locales);
    } catch (error) {
      return jsonResponse(
        { error: error instanceof Error ? error.message : 'Invalid articleKey.' },
        400,
        request,
        env,
      );
    }

    const targetType = (bodyData.targetType ?? bodyData.target_type ?? 'article') as string;
    if (targetType !== 'article' && targetType !== 'comment') {
      return jsonResponse({ error: 'targetType must be "article" or "comment".' }, 400, request, env);
    }

    const rawTargetId = typeof bodyData.targetId === 'string'
      ? bodyData.targetId.trim()
      : typeof bodyData.target_id === 'string'
        ? bodyData.target_id.trim()
        : '';
    const targetId = targetType === 'article' ? '' : rawTargetId;

    if (targetType === 'comment') {
      if (!targetId) {
        return jsonResponse({ error: 'targetId is required for comment likes.' }, 400, request, env);
      }
      const targetComment = await env.DB.prepare(
        `SELECT id, article_key, status, deleted_at FROM comments WHERE id = ?`,
      )
        .bind(targetId)
        .first<{ id: string; article_key: string; status: CommentStatus; deleted_at: string | null }>();
      if (
        !targetComment ||
        targetComment.article_key !== articleKey ||
        targetComment.status !== 'approved' ||
        targetComment.deleted_at !== null
      ) {
        return jsonResponse(
          { error: 'Cannot like a missing, pending, or deleted comment.' },
          404,
          request,
          env,
        );
      }
    }

    const visitorToken = String(bodyData.visitorToken ?? bodyData.visitor_token ?? '').trim();
    if (!isValidVisitorToken(visitorToken)) {
      return jsonResponse({ error: 'Invalid visitorToken.' }, 400, request, env);
    }

    const ipHash = await saltedIpHash(getClientIp(request), env.IP_HASH_SALT || env.IP_SALT || '');
    const rate = await checkAndConsumeRateLimit(env.DB, 'like', ipHash, nowEpochSec);
    if (!rate.allowed) {
      return jsonResponse(
        {
          error: `Rate limit exceeded: max ${rate.limit} like changes per minute.`,
          retryAfterSeconds: rate.retryAfterSeconds,
        },
        429,
        request,
        env,
        { 'Retry-After': String(rate.retryAfterSeconds) },
      );
    }

    let desiredAction: 'like' | 'unlike' | 'toggle' = 'toggle';
    if (method === 'PUT') desiredAction = 'like';
    else if (method === 'DELETE') desiredAction = 'unlike';
    else if (bodyData.action === 'like' || bodyData.action === 'unlike' || bodyData.action === 'toggle') {
      desiredAction = bodyData.action;
    }

    const existing = await env.DB.prepare(
      `SELECT 1 AS present FROM likes
       WHERE article_key = ? AND target_type = ? AND target_id = ? AND visitor_token = ?`,
    )
      .bind(articleKey, targetType, targetId, visitorToken)
      .first<{ present: number }>();

    const currentlyLiked = Boolean(existing);
    const willBeLiked =
      desiredAction === 'like' ? true : desiredAction === 'unlike' ? false : !currentlyLiked;

    const mutationStmt = willBeLiked
      ? env.DB.prepare(
          `INSERT OR IGNORE INTO likes (article_key, target_type, target_id, visitor_token, created_at)
           VALUES (?, ?, ?, ?, ?)`,
        ).bind(articleKey, targetType, targetId, visitorToken, nowIso)
      : env.DB.prepare(
          `DELETE FROM likes
           WHERE article_key = ? AND target_type = ? AND target_id = ? AND visitor_token = ?`,
        ).bind(articleKey, targetType, targetId, visitorToken);

    const countStmt = env.DB.prepare(
      `SELECT COUNT(*) AS count
       FROM likes
       WHERE article_key = ? AND target_type = ? AND target_id = ?`,
    ).bind(articleKey, targetType, targetId);

    const batchRes = await env.DB.batch([mutationStmt, countStmt]);
    const count = Number((batchRes[1]?.results[0] as { count?: number } | undefined)?.count ?? 0);

    const responsePayload: LikeToggleResponse = {
      articleKey,
      targetType,
      targetId,
      liked: willBeLiked,
      count,
    };

    return jsonResponse(responsePayload, 200, request, env);
  }

  // GET | POST /api/unsubscribe — HMAC-verified reader reply notice opt-out
  if ((method === 'GET' || method === 'POST') && path === '/api/unsubscribe') {
    const commentId = (url.searchParams.get('comment_id') ?? '').trim();
    const token = (url.searchParams.get('token') ?? '').trim();
    if (!commentId || !token) {
      return jsonResponse({ error: 'Missing comment_id or token.' }, 400, request, env);
    }

    const row = await env.DB.prepare(
      `SELECT id, notification_email FROM comments WHERE id = ?`,
    )
      .bind(commentId)
      .first<{ id: string; notification_email: string | null }>();

    if (!row) {
      return jsonResponse({ error: 'Comment not found.' }, 404, request, env);
    }

    if (!row.notification_email) {
      // Already unsubscribed
      if ((request.headers.get('Accept') ?? '').includes('text/html')) {
        return htmlResponse(
          `<!doctype html><meta charset="utf-8"><title>Unsubscribed</title><p>Reply notifications are already disabled for comment ${escapeHtml(commentId)}.</p>`,
          200,
          request,
          env,
        );
      }
      return jsonResponse({ ok: true, alreadyUnsubscribed: true, commentId }, 200, request, env);
    }

    const valid = await verifyUnsubscribeToken(
      row.id,
      row.notification_email,
      token,
      buildUnsubscribeSecret(env),
    );
    if (!valid) {
      return jsonResponse({ error: 'Invalid unsubscribe signature.' }, 403, request, env);
    }

    await env.DB.batch([
      env.DB.prepare(
        `UPDATE comments
         SET notification_email = NULL, notify_on_reply = 0, updated_at = ?
         WHERE id = ?`,
      ).bind(nowIso, commentId),
      env.DB.prepare(
        `UPDATE reply_notices
         SET status = 'cancelled', updated_at = ?
         WHERE target_comment_id = ? AND status = 'pending'`,
      ).bind(nowIso, commentId),
    ]);

    if ((request.headers.get('Accept') ?? '').includes('text/html')) {
      return htmlResponse(
        `<!doctype html><meta charset="utf-8"><title>Unsubscribed</title><p>Unsubscribed cleanly. Your email address was wiped from comment ${escapeHtml(commentId)}.</p>`,
        200,
        request,
        env,
      );
    }
    return jsonResponse({ ok: true, unsubscribed: true, commentId }, 200, request, env);
  }

  // Protected Admin Endpoints (/api/admin/*)
  if (path.startsWith('/api/admin/')) {
    if (!checkAdminAuth(request, env)) {
      return jsonResponse({ error: 'Unauthorized.' }, 401, request, env);
    }

    // GET /api/admin/comments
    if (method === 'GET' && path === '/api/admin/comments') {
      const statusParam = url.searchParams.get('status') ?? 'pending';
      const rawArticle = url.searchParams.get('article_key') ?? '';
      const filterArticle = rawArticle ? normalizeArticleKey(rawArticle, locales) : null;

      const clauses: string[] = [];
      const binds: unknown[] = [];
      if (statusParam === 'pending' || statusParam === 'approved') {
        clauses.push('status = ?');
        binds.push(statusParam);
      }
      if (filterArticle) {
        clauses.push('article_key = ?');
        binds.push(filterArticle);
      }
      const where = clauses.length > 0 ? `WHERE ${clauses.join(' AND ')}` : '';
      const rows = await env.DB.prepare(
        `SELECT * FROM comments ${where} ORDER BY created_at DESC, id DESC LIMIT 200`,
      )
        .bind(...binds)
        .all<RawCommentRow>();

      const items: AdminCommentRecord[] = rows.results.map((r) => ({
        id: r.id,
        articleKey: r.article_key,
        nickname: r.nickname,
        body: r.body,
        status: r.status,
        parentId: r.parent_id,
        replyToId: r.reply_to_id,
        notifyOnReply: r.notify_on_reply === 1,
        hasNotificationEmail: Boolean(r.notification_email),
        maskedNotificationEmail: maskEmail(r.notification_email),
        source: r.source,
        deletedAt: r.deleted_at,
        createdAt: r.created_at,
        updatedAt: r.updated_at,
      }));

      return jsonResponse({ comments: items }, 200, request, env);
    }

    // GET /api/admin/notices
    if (method === 'GET' && path === '/api/admin/notices') {
      const notices = await listReplyNotices(env.DB);
      return jsonResponse({ notices }, 200, request, env);
    }

    // POST /api/admin/notices/flush
    if (method === 'POST' && path === '/api/admin/notices/flush') {
      const summary = await processReplyNoticesQueue(env.DB, env, overrides);
      return jsonResponse(summary, 200, request, env);
    }

    // GET /api/admin/export
    if (method === 'GET' && path === '/api/admin/export') {
      const res = await env.DB.batch([
        env.DB.prepare('SELECT * FROM comments ORDER BY created_at ASC'),
        env.DB.prepare('SELECT * FROM likes ORDER BY created_at ASC'),
        env.DB.prepare('SELECT * FROM reply_notices ORDER BY id ASC'),
      ]);
      return jsonResponse(
        {
          exportedAt: nowIso,
          comments: res[0]?.results ?? [],
          likes: res[1]?.results ?? [],
          replyNotices: res[2]?.results ?? [],
        },
        200,
        request,
        env,
      );
    }

    // Moderation routes: POST /api/admin/comments/:id/approve | reject, DELETE /api/admin/comments/:id, or POST /api/admin/moderate
    let modTargetId = '';
    let modAction: 'approve' | 'reject' | 'delete' | null = null;
    let cascadeDelete = url.searchParams.get('cascade') === 'true';

    const matchApprove = path.match(/^\/api\/admin\/comments\/([^/]+)\/approve$/);
    const matchReject = path.match(/^\/api\/admin\/comments\/([^/]+)\/reject$/);
    const matchDelete = path.match(/^\/api\/admin\/comments\/([^/]+)$/);

    if (method === 'POST' && matchApprove) {
      modTargetId = decodeURIComponent(matchApprove[1] ?? '');
      modAction = 'approve';
    } else if (method === 'POST' && matchReject) {
      modTargetId = decodeURIComponent(matchReject[1] ?? '');
      modAction = 'reject';
    } else if (method === 'DELETE' && matchDelete) {
      modTargetId = decodeURIComponent(matchDelete[1] ?? '');
      modAction = 'delete';
    } else if (method === 'POST' && path === '/api/admin/moderate') {
      const parsed = await readBoundedJson(request);
      if (!parsed.ok) return jsonResponse({ error: parsed.error }, parsed.status, request, env);
      modTargetId = typeof parsed.data.id === 'string' ? parsed.data.id.trim() : '';
      const act = parsed.data.action;
      if (act === 'approve' || act === 'reject' || act === 'delete') {
        modAction = act;
      }
      if (parsed.data.cascade === true) cascadeDelete = true;
    }

    if (modTargetId && modAction) {
      const existing = await env.DB.prepare('SELECT * FROM comments WHERE id = ?')
        .bind(modTargetId)
        .first<RawCommentRow>();
      if (!existing) {
        return jsonResponse({ error: 'Comment not found.' }, 404, request, env);
      }

      if (modAction === 'approve') {
        const updateRes = await env.DB.prepare(
          `UPDATE comments SET status = 'approved', updated_at = ? WHERE id = ? AND status = 'pending'`,
        )
          .bind(nowIso, modTargetId)
          .run();

        const queuedRes = await env.DB.prepare(
          `SELECT COUNT(*) AS cnt FROM reply_notices WHERE comment_id = ?`,
        )
          .bind(modTargetId)
          .first<{ cnt: number }>();

        const payload: ModerationActionResponse = {
          id: modTargetId,
          action: 'approve',
          mode: 'approved',
          deletedRows: 0,
          orphanedLikesRemoved: 0,
          queuedNotices: Number(queuedRes?.cnt ?? 0) + (updateRes.meta.changes > 0 ? 0 : 0),
        };
        return jsonResponse(payload, 200, request, env);
      }

      // Reject or Delete: inspect whether this comment has approved non-deleted children
      const childCheck = await env.DB.prepare(
        `SELECT COUNT(*) AS cnt
         FROM comments
         WHERE parent_id = ? AND status = 'approved' AND deleted_at IS NULL`,
      )
        .bind(modTargetId)
        .first<{ cnt: number }>();
      const approvedChildren = Number(childCheck?.cnt ?? 0);

      if (approvedChildren > 0 && !cascadeDelete) {
        // Tombstone root comment cleanly so approved child replies stay anchored with zero dangling refs
        const res = await env.DB.batch([
          env.DB.prepare(
            `UPDATE comments
             SET nickname = '[deleted]',
                 body = '[deleted]',
                 notification_email = NULL,
                 notify_on_reply = 0,
                 deleted_at = ?,
                 updated_at = ?
             WHERE id = ?`,
          ).bind(nowIso, nowIso, modTargetId),
          env.DB.prepare(
            `DELETE FROM likes WHERE target_type = 'comment' AND target_id = ?`,
          ).bind(modTargetId),
          env.DB.prepare(
            `UPDATE reply_notices
             SET status = 'cancelled', updated_at = ?
             WHERE target_comment_id = ? AND status = 'pending'`,
          ).bind(nowIso, modTargetId),
        ]);

        const payload: ModerationActionResponse = {
          id: modTargetId,
          action: modAction,
          mode: 'tombstoned',
          deletedRows: 0,
          orphanedLikesRemoved: Number(res[1]?.meta.changes ?? 0),
          queuedNotices: 0,
        };
        return jsonResponse(payload, 200, request, env);
      }

      // Atomic batch cleanup: explicitly delete polymorphic likes for comment + any descendant replies,
      // delete notices, and delete comment (with ON DELETE CASCADE + explicit descendant cleanup).
      const deleteBatch = await env.DB.batch([
        env.DB.prepare(
          `DELETE FROM likes
           WHERE target_type = 'comment'
             AND (target_id = ? OR target_id IN (SELECT id FROM comments WHERE parent_id = ? OR reply_to_id = ?))`,
        ).bind(modTargetId, modTargetId, modTargetId),
        env.DB.prepare(
          `DELETE FROM reply_notices
           WHERE comment_id = ?
              OR target_comment_id = ?
              OR comment_id IN (SELECT id FROM comments WHERE parent_id = ?)
              OR target_comment_id IN (SELECT id FROM comments WHERE parent_id = ?)`,
        ).bind(modTargetId, modTargetId, modTargetId, modTargetId),
        env.DB.prepare(`DELETE FROM comments WHERE parent_id = ? OR reply_to_id = ?`).bind(
          modTargetId,
          modTargetId,
        ),
        env.DB.prepare(`DELETE FROM comments WHERE id = ?`).bind(modTargetId),
      ]);

      const payload: ModerationActionResponse = {
        id: modTargetId,
        action: modAction,
        mode: 'deleted',
        deletedRows:
          Number(deleteBatch[2]?.meta.changes ?? 0) + Number(deleteBatch[3]?.meta.changes ?? 0),
        orphanedLikesRemoved: Number(deleteBatch[0]?.meta.changes ?? 0),
        queuedNotices: 0,
      };
      return jsonResponse(payload, 200, request, env);
    }
  }

  return jsonResponse({ error: 'Not found.' }, 404, request, env);
}
