import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createMemoryD1 } from '../src/testing/d1-memory.ts';
import type { PublicThreadResponse } from '../src/shared/types.ts';
import { createWorkerHandler } from '../src/worker/index.ts';
import type { OwnerAlertPayload, SendEmailMessagePayload, WorkerEnv } from '../src/worker/types.ts';

function createTestEnv(overrides: Partial<WorkerEnv> = {}) {
  const db = createMemoryD1();
  const env: WorkerEnv = {
    DB: db,
    IP_HASH_SALT: 'test-salt-20261214',
    ADMIN_TOKEN: 'secret-admin-token',
    UNSUBSCRIBE_SECRET: 'unsub-secret-20261214',
    ALLOWED_ORIGINS: 'https://blog.example.com',
    SITE_PUBLIC_ORIGIN: 'https://blog.example.com',
    OWNER_EMAIL: 'owner@example.com',
    FROM_EMAIL: 'comments@example.com',
    READER_MAIL_PROVIDER: 'none',
    MIN_ELAPSED_SUBMIT_MS: '0',
    ...overrides,
  };
  return { db, env };
}

function makeReq(path: string, init: RequestInit = {}, origin = 'https://blog.example.com'): Request {
  const headers = new Headers(init.headers);
  if (!headers.has('Origin') && init.method && init.method !== 'GET') {
    headers.set('Origin', origin);
  }
  if (!headers.has('CF-Connecting-IP')) {
    headers.set('CF-Connecting-IP', '203.0.113.42');
  }
  return new Request(`https://comments.example.com${path}`, {
    ...init,
    headers,
  });
}

describe('Worker API end-to-end contracts', () => {
  it('hydrates comments, 2-level replies, counts, and likes in ONE env.DB.batch call (1V)', async () => {
    const { db, env } = createTestEnv();
    const sentOwnerAlerts: SendEmailMessagePayload[] = [];
    env.OWNER_EMAIL_SEND = {
      async send(msg) {
        sentOwnerAlerts.push(msg);
      },
    };

    let currentMs = Date.parse('2026-12-14T08:00:00.000Z');
    const worker = createWorkerHandler({
      now: () => new Date(currentMs),
    });

    // Submit root comment via /en/ route
    const postRoot = await worker.fetch(
      makeReq('/api/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          articleKey: '/en/writing/demo-post',
          nickname: '',
          body: 'First <script>alert(1)</script> plain-text note',
        }),
      }),
      env,
    );
    assert.equal(postRoot.status, 201);
    const rootJson = (await postRoot.json()) as { id: string; status: string; nickname: string };
    assert.equal(rootJson.status, 'pending');
    assert.ok(rootJson.nickname.length > 0);
    assert.equal(sentOwnerAlerts.length, 1);

    // Pending comments NEVER appear in public GET
    const beforeApprove = await worker.fetch(
      makeReq('/api/comments?article_key=/writing/demo-post/'),
      env,
    );
    const beforeData = (await beforeApprove.json()) as PublicThreadResponse;
    assert.equal(beforeData.totalApproved, 0);
    assert.equal(beforeData.comments.length, 0);

    // Approve root comment
    const approveRes = await worker.fetch(
      makeReq(`/api/admin/comments/${rootJson.id}/approve`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${env.ADMIN_TOKEN}` },
      }),
      env,
    );
    assert.equal(approveRes.status, 200);

    // Reply to root, then reply to that reply (flattens to 2 levels!)
    currentMs += 10_000;
    const postReply1 = await worker.fetch(
      makeReq('/api/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          articleKey: '/writing/demo-post/',
          nickname: 'Bob',
          body: 'Reply one',
          replyToId: rootJson.id,
        }),
      }),
      env,
    );
    const reply1 = (await postReply1.json()) as { id: string; parentId: string; replyToId: string };
    assert.equal(reply1.parentId, rootJson.id);
    assert.equal(reply1.replyToId, rootJson.id);

    await worker.fetch(
      makeReq(`/api/admin/comments/${reply1.id}/approve`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${env.ADMIN_TOKEN}` },
      }),
      env,
    );

    currentMs += 10_000;
    const postReply2 = await worker.fetch(
      makeReq('/api/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          articleKey: '/en/writing/demo-post',
          nickname: 'Carol',
          body: 'Nested reply targeting Bob',
          replyToId: reply1.id,
        }),
      }),
      env,
    );
    const reply2 = (await postReply2.json()) as { id: string; parentId: string; replyToId: string };
    assert.equal(reply2.parentId, rootJson.id);
    assert.equal(reply2.replyToId, reply1.id);

    await worker.fetch(
      makeReq(`/api/admin/comments/${reply2.id}/approve`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${env.ADMIN_TOKEN}` },
      }),
      env,
    );

    // Add article like + comment like
    await worker.fetch(
      makeReq('/api/likes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          articleKey: '/writing/demo-post/',
          targetType: 'article',
          visitorToken: 'visitor_demo_12345',
        }),
      }),
      env,
    );
    await worker.fetch(
      makeReq('/api/likes', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          articleKey: '/writing/demo-post/',
          targetType: 'comment',
          targetId: rootJson.id,
          visitorToken: 'visitor_demo_12345',
        }),
      }),
      env,
    );

    // Reset telemetry and measure single GET /api/comments call!
    db.resetTelemetry();
    const res = await worker.fetch(
      makeReq('/api/comments?article_key=/writing/demo-post/&visitor_token=visitor_demo_12345'),
      env,
    );
    assert.equal(res.status, 200);
    assert.equal(db.telemetry.batchCalls, 1);
    assert.equal(db.telemetry.directCalls, 0);
    assert.equal(db.telemetry.totalStatements, 5);

    const payload = (await res.json()) as PublicThreadResponse;
    assert.equal(payload.articleKey, '/writing/demo-post/');
    assert.equal(payload.totalApproved, 3);
    assert.equal(payload.comments.length, 1);
    assert.equal(payload.comments[0]?.body, 'First <script>alert(1)</script> plain-text note');
    assert.equal(payload.comments[0]?.likes, 1);
    assert.equal(payload.comments[0]?.viewerLiked, true);
    assert.equal(payload.articleLikes.count, 1);
    assert.equal(payload.articleLikes.viewerLiked, true);
    assert.equal(payload.capabilities.replyNotificationsEnabled, false);

    const replies = payload.repliesByParent[rootJson.id] ?? [];
    assert.equal(replies.length, 2);
    assert.equal(replies[0]?.nickname, 'Bob');
    assert.equal(replies[1]?.nickname, 'Carol');
    assert.equal(replies[1]?.replyToNickname, 'Bob');

    db.close();
  });

  it('enforces payload bounds, origin check, honeypot, mount timing, Turnstile, and cross-article reply checks', async () => {
    const { db, env } = createTestEnv({
      MOUNT_TOKEN_SECRET: 'mount-secret',
      MIN_ELAPSED_SUBMIT_MS: '3000',
    });

    let nowMs = Date.parse('2026-12-14T09:00:00.000Z');
    let turnstileShouldPass = true;
    const worker = createWorkerHandler({
      now: () => new Date(nowMs),
      turnstileVerifier: {
        async verify(token) {
          return turnstileShouldPass && token === 'good-ts';
        },
      },
    });

    // 1. Forbidden origin
    const badOrigin = await worker.fetch(
      makeReq(
        '/api/comments',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ articleKey: '/a/', body: 'hi' }),
        },
        'https://evil.example.net',
      ),
      env,
    );
    assert.equal(badOrigin.status, 403);

    // 2. Oversized 8192B body
    const hugeBody = await worker.fetch(
      makeReq('/api/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ articleKey: '/a/', body: 'x'.repeat(9000) }),
      }),
      env,
    );
    assert.equal(hugeBody.status, 413);

    // Get mount token at t=0
    const threadRes = await worker.fetch(makeReq('/api/comments?article_key=/a/'), env);
    const threadJson = (await threadRes.json()) as PublicThreadResponse;
    assert.ok(threadJson.mountToken);

    // 3. Submit too fast (< 3000ms)
    nowMs += 500;
    const tooFast = await worker.fetch(
      makeReq('/api/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          articleKey: '/a/',
          body: 'hello',
          mountToken: threadJson.mountToken,
          turnstileToken: 'good-ts',
        }),
      }),
      env,
    );
    assert.equal(tooFast.status, 400);

    // Advance past 3000ms
    nowMs += 3000;

    // 4. Honeypot triggered
    const honeypotHit = await worker.fetch(
      makeReq('/api/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          articleKey: '/a/',
          body: 'hello',
          website: 'https://spam.example',
          mountToken: threadJson.mountToken,
          turnstileToken: 'good-ts',
        }),
      }),
      env,
    );
    assert.equal(honeypotHit.status, 400);

    // 5. Turnstile rejected
    turnstileShouldPass = false;
    const tsFail = await worker.fetch(
      makeReq('/api/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          articleKey: '/a/',
          body: 'hello',
          mountToken: threadJson.mountToken,
          turnstileToken: 'bad-ts',
        }),
      }),
      env,
    );
    assert.equal(tsFail.status, 403);
    turnstileShouldPass = true;

    // 6. Body > 4000 chars and Nickname > 40 chars
    const longBody = await worker.fetch(
      makeReq('/api/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          articleKey: '/a/',
          body: 'x'.repeat(4001),
          mountToken: threadJson.mountToken,
          turnstileToken: 'good-ts',
        }),
      }),
      env,
    );
    assert.equal(longBody.status, 400);

    const longNick = await worker.fetch(
      makeReq('/api/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          articleKey: '/a/',
          nickname: 'n'.repeat(41),
          body: 'valid body',
          mountToken: threadJson.mountToken,
          turnstileToken: 'good-ts',
        }),
      }),
      env,
    );
    assert.equal(longNick.status, 400);

    // 7. Cross-article reply injection rejected
    const createdA = await worker.fetch(
      makeReq('/api/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          articleKey: '/a/',
          body: 'root in A',
          mountToken: threadJson.mountToken,
          turnstileToken: 'good-ts',
        }),
      }),
      env,
    );
    const rootA = (await createdA.json()) as { id: string };
    await worker.fetch(
      makeReq(`/api/admin/comments/${rootA.id}/approve`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${env.ADMIN_TOKEN}` },
      }),
      env,
    );

    const crossArticle = await worker.fetch(
      makeReq('/api/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          articleKey: '/b/',
          body: 'trying to reply across articles',
          replyToId: rootA.id,
          mountToken: threadJson.mountToken,
          turnstileToken: 'good-ts',
        }),
      }),
      env,
    );
    assert.equal(crossArticle.status, 400);

    db.close();
  });

  it('enforces salted IP-hash rate limits (5 comments/hr, 5 likes/min) and prunes expired buckets', async () => {
    const { db, env } = createTestEnv();
    let nowMs = Date.parse('2026-12-14T10:00:00.000Z');
    const worker = createWorkerHandler({ now: () => new Date(nowMs) });

    // Submit 5 comments -> OK, 6th -> 429
    for (let i = 1; i <= 5; i += 1) {
      const res = await worker.fetch(
        makeReq('/api/comments', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ articleKey: '/rate-test/', body: `Comment #${i}` }),
        }),
      env,
      );
      assert.equal(res.status, 201);
    }

    const sixth = await worker.fetch(
      makeReq('/api/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ articleKey: '/rate-test/', body: 'Comment #6' }),
      }),
      env,
    );
    assert.equal(sixth.status, 429);
    assert.ok(Number(sixth.headers.get('Retry-After')) > 0);

    // Ensure raw IP is never persisted in rate_limits
    const rateRows = db.raw.prepare('SELECT ip_hash FROM rate_limits').all() as Array<{ ip_hash: string }>;
    assert.ok(rateRows.length >= 1);
    assert.ok(rateRows.every((r) => !r.ip_hash.includes('203.0.113.42') && r.ip_hash.length === 64));

    // Likes rate limit: 5 changes/min, 6th -> 429
    for (let i = 1; i <= 5; i += 1) {
      const res = await worker.fetch(
        makeReq('/api/likes', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            articleKey: '/rate-test/',
            targetType: 'article',
            visitorToken: 'visitor_rate_1234',
          }),
        }),
        env,
      );
      assert.equal(res.status, 200);
    }
    const sixthLike = await worker.fetch(
      makeReq('/api/likes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          articleKey: '/rate-test/',
          targetType: 'article',
          visitorToken: 'visitor_rate_1234',
        }),
      }),
      env,
    );
    assert.equal(sixthLike.status, 429);

    // Advance clock 65 minutes -> expired buckets get pruned automatically on next limit check
    nowMs += 65 * 60 * 1000;
    const afterWindow = await worker.fetch(
      makeReq('/api/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ articleKey: '/rate-test/', body: 'After 65m' }),
      }),
      env,
    );
    assert.equal(afterWindow.status, 201);

    const bucketCount = db.raw.prepare('SELECT COUNT(*) AS cnt FROM rate_limits').get() as { cnt: number };
    assert.equal(bucketCount.cnt, 1);

    db.close();
  });

  it('supports keyset pagination across identical timestamps and handles orphan deletion/tombstoning cleanly', async () => {
    const { db, env } = createTestEnv();
    const sharedTs = '2026-12-14T11:00:00.000Z';
    const worker = createWorkerHandler({ now: () => new Date(sharedTs) });

    // Insert 7 comments with identical createdAt timestamps and approve them
    const ids: string[] = [];
    for (let i = 1; i <= 7; i += 1) {
      const id = `cmt_page_${String(i).padStart(2, '0')}`;
      ids.push(id);
      await db
        .prepare(
          `INSERT INTO comments (id, article_key, nickname, body, status, created_at, updated_at)
           VALUES (?, '/paging/', ?, ?, 'approved', ?, ?)`,
        )
        .bind(id, `User ${i}`, `Body ${i}`, sharedTs, sharedTs)
        .run();
    }

    // Page 1 (limit=3)
    const p1Res = await worker.fetch(makeReq('/api/comments?article_key=/paging/&limit=3'), env);
    const p1 = (await p1Res.json()) as PublicThreadResponse;
    assert.equal(p1.comments.length, 3);
    assert.equal(p1.hasMore, true);
    assert.ok(p1.nextCursor);

    // Page 2 (limit=3)
    const p2Res = await worker.fetch(
      makeReq(`/api/comments?article_key=/paging/&limit=3&cursor=${encodeURIComponent(p1.nextCursor ?? '')}`),
      env,
    );
    const p2 = (await p2Res.json()) as PublicThreadResponse;
    assert.equal(p2.comments.length, 3);
    assert.equal(p2.hasMore, true);

    // Page 3 (limit=3)
    const p3Res = await worker.fetch(
      makeReq(`/api/comments?article_key=/paging/&limit=3&cursor=${encodeURIComponent(p2.nextCursor ?? '')}`),
      env,
    );
    const p3 = (await p3Res.json()) as PublicThreadResponse;
    assert.equal(p3.comments.length, 1);
    assert.equal(p3.hasMore, false);

    const seen = [...p1.comments, ...p2.comments, ...p3.comments].map((c) => c.id);
    assert.equal(new Set(seen).size, 7);

    // Now test tombstone + polymorphic like cleanup vs hard cascade delete:
    // Give cmt_page_07 a reply and likes on both root and reply
    await db
      .prepare(
        `INSERT INTO comments (id, article_key, nickname, body, status, parent_id, reply_to_id, created_at, updated_at)
         VALUES ('cmt_child_01', '/paging/', 'Child', 'Child reply', 'approved', 'cmt_page_07', 'cmt_page_07', ?, ?)`,
      )
      .bind(sharedTs, sharedTs)
      .run();
    await db.batch([
      db
        .prepare(
          `INSERT INTO likes (article_key, target_type, target_id, visitor_token, created_at)
           VALUES ('/paging/', 'comment', 'cmt_page_07', 'vt_a', ?)`,
        )
        .bind(sharedTs),
      db
        .prepare(
          `INSERT INTO likes (article_key, target_type, target_id, visitor_token, created_at)
           VALUES ('/paging/', 'comment', 'cmt_child_01', 'vt_b', ?)`,
        )
        .bind(sharedTs),
    ]);

    // Default delete of root with approved replies -> tombstoned, root likes removed, child remains!
    const tombRes = await worker.fetch(
      makeReq('/api/admin/comments/cmt_page_07', {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${env.ADMIN_TOKEN}` },
      }),
      env,
    );
    const tombJson = (await tombRes.json()) as { mode: string; orphanedLikesRemoved: number };
    assert.equal(tombJson.mode, 'tombstoned');
    assert.equal(tombJson.orphanedLikesRemoved, 1);

    const afterTomb = (await (
      await worker.fetch(makeReq('/api/comments?article_key=/paging/&limit=10'), env)
    ).json()) as PublicThreadResponse;
    const tombParent = afterTomb.comments.find((c) => c.id === 'cmt_page_07');
    assert.equal(tombParent?.isDeletedTombstone, true);
    assert.equal(tombParent?.nickname, '[deleted]');
    assert.equal(afterTomb.repliesByParent.cmt_page_07?.length, 1);

    // Cascade delete purges parent + child + child polymorphic likes with 0 orphans!
    const cascadeRes = await worker.fetch(
      makeReq('/api/admin/comments/cmt_page_07?cascade=true', {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${env.ADMIN_TOKEN}` },
      }),
      env,
    );
    const cascadeJson = (await cascadeRes.json()) as { mode: string; deletedRows: number; orphanedLikesRemoved: number };
    assert.equal(cascadeJson.mode, 'deleted');
    assert.equal(cascadeJson.deletedRows, 2);
    assert.equal(cascadeJson.orphanedLikesRemoved, 1);

    const remainingLikes = db.raw
      .prepare(`SELECT COUNT(*) AS cnt FROM likes WHERE target_id IN ('cmt_page_07', 'cmt_child_01')`)
      .get() as { cnt: number };
    assert.equal(remainingLikes.cnt, 0);

    db.close();
  });

  it('enqueues idempotent reply notices on approval, retries failures, and processes HMAC unsubscribe', async () => {
    const sentReaderEmails: Array<{ to: string; body: string; unsub: string }> = [];
    const ownerAlerts: OwnerAlertPayload[] = [];
    let shouldFailFirstEmail = true;

    const { db, env } = createTestEnv({
      READER_MAIL_PROVIDER: 'resend',
      RESEND_API_KEY: 're_test_123',
    });

    const worker = createWorkerHandler({
      now: () => new Date('2026-12-14T12:00:00.000Z'),
      ownerAlertTransport: {
        kind: 'memory',
        async sendOwnerAlert(p) {
          ownerAlerts.push(p);
        },
      },
      readerReplyTransport: {
        kind: 'resend',
        enabled: true,
        async sendReplyNotice(mail) {
          if (shouldFailFirstEmail) {
            shouldFailFirstEmail = false;
            throw new Error('Transient 502 from mail provider');
          }
          sentReaderEmails.push({
            to: mail.to,
            body: mail.replyBody,
            unsub: mail.unsubscribeUrl,
          });
        },
      },
    });

    // 1. Reader submits root comment opting into reply email
    const rootRes = await worker.fetch(
      makeReq('/api/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          articleKey: '/notify-test/',
          nickname: 'Alice',
          body: 'Please let me know if someone replies.',
          notifyOnReply: true,
          email: 'Alice@Example.com',
        }),
      }),
      env,
    );
    assert.equal(rootRes.status, 201);
    const rootData = (await rootRes.json()) as { id: string };
    assert.equal(ownerAlerts.length, 1);

    await worker.fetch(
      makeReq(`/api/admin/comments/${rootData.id}/approve`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${env.ADMIN_TOKEN}` },
      }),
      env,
    );

    // 2. Replier submits reply
    const replyRes = await worker.fetch(
      makeReq('/api/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          articleKey: '/notify-test/',
          nickname: 'Bob',
          body: 'Here is the answer to your question.',
          replyToId: rootData.id,
        }),
      }),
      env,
    );
    const replyData = (await replyRes.json()) as { id: string };

    // Before approval: 0 reply notices
    const noticesBefore = await (
      await worker.fetch(
        makeReq('/api/admin/notices', { headers: { Authorization: `Bearer ${env.ADMIN_TOKEN}` } }),
        env,
      )
    ).json() as { notices: Array<{ status: string }> };
    assert.equal(noticesBefore.notices.length, 0);

    // Approve reply -> D1 trigger enqueues 1 pending notice
    await worker.fetch(
      makeReq(`/api/admin/comments/${replyData.id}/approve`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${env.ADMIN_TOKEN}` },
      }),
      env,
    );

    // Re-running approve does NOT duplicate notice (idempotent trigger + UNIQUE index)
    await worker.fetch(
      makeReq(`/api/admin/comments/${replyData.id}/approve`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${env.ADMIN_TOKEN}` },
      }),
      env,
    );

    const noticesAfterApprove = (await (
      await worker.fetch(
        makeReq('/api/admin/notices', { headers: { Authorization: `Bearer ${env.ADMIN_TOKEN}` } }),
        env,
      )
    ).json()) as { notices: Array<{ id: number; status: string; attemptCount: number }> };
    assert.equal(noticesAfterApprove.notices.length, 1);
    assert.equal(noticesAfterApprove.notices[0]?.status, 'pending');

    // First cron flush fails transiently -> attemptCount=1, status='pending'
    const flush1 = (await (
      await worker.fetch(
        makeReq('/api/admin/notices/flush', {
          method: 'POST',
          headers: { Authorization: `Bearer ${env.ADMIN_TOKEN}` },
        }),
        env,
      )
    ).json()) as { retried: number; sent: number };
    assert.equal(flush1.retried, 1);
    assert.equal(flush1.sent, 0);

    // Clear next_attempt_at to simulate backoff elapsed, then flush via scheduled cron
    await db.prepare('UPDATE reply_notices SET next_attempt_at = ?').bind('2026-12-14T12:00:00.000Z').run();
    await worker.scheduled({ cron: '*/5 * * * *' }, env);

    assert.equal(sentReaderEmails.length, 1);
    assert.equal(sentReaderEmails[0]?.to, 'alice@example.com');

    // Follow signed unsubscribe URL
    const unsubUrl = new URL(sentReaderEmails[0]?.unsub ?? '');
    const unsubRes = await worker.fetch(
      makeReq(`${unsubUrl.pathname}${unsubUrl.search}`),
      env,
    );
    assert.equal(unsubRes.status, 200);

    const clearedRow = db.raw
      .prepare('SELECT notification_email, notify_on_reply FROM comments WHERE id = ?')
      .get(rootData.id) as { notification_email: string | null; notify_on_reply: number };
    assert.equal(clearedRow.notification_email, null);
    assert.equal(clearedRow.notify_on_reply, 0);

    db.close();
  });

  it('uses the three composite indexes in SQLite query plans', () => {
    const db = createMemoryD1();
    const planRoots = db.raw
      .prepare(
        `EXPLAIN QUERY PLAN
         SELECT id FROM comments
         WHERE article_key = '/a/' AND status = 'approved'
         ORDER BY created_at DESC LIMIT 20`,
      )
      .all() as Array<{ detail: string }>;
    const planReplies = db.raw
      .prepare(
        `EXPLAIN QUERY PLAN
         SELECT id FROM comments
         WHERE article_key = '/a/' AND parent_id = 'c1' AND status = 'approved'
         ORDER BY created_at ASC`,
      )
      .all() as Array<{ detail: string }>;
    const planLikes = db.raw
      .prepare(
        `EXPLAIN QUERY PLAN
         SELECT COUNT(*) FROM likes
         WHERE article_key = '/a/' AND target_type = 'article' AND target_id = ''`,
      )
      .all() as Array<{ detail: string }>;

    assert.ok(planRoots.some((r) => r.detail.includes('idx_comments_article_status_created')));
    assert.ok(planReplies.some((r) => r.detail.includes('idx_comments_thread_replies')));
    assert.ok(planLikes.some((r) => r.detail.includes('idx_likes_article_target')));

    db.close();
  });
});
