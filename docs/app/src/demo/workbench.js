import { D1AnonCommentsElement, registerD1AnonComments, } from "../../packages/web/d1-anon-comments.js";
import { normalizeArticleKey } from "../shared/article-key.js";
import { computeCapacityBudget } from "../shared/capacity.js";
import { COMMENT_RATE_LIMIT_PER_HOUR, COMMENT_RATE_WINDOW_SECONDS, LIKE_RATE_LIMIT_PER_MINUTE, LIKE_RATE_WINDOW_SECONDS, MAX_COMMENT_BODY_CHARS, MAX_NICKNAME_CHARS, NEUTRAL_NICKNAME_ADJECTIVES, NEUTRAL_NICKNAME_NOUNS, } from "../shared/constants.js";
import { createDemoSeedData } from "./seed-data.js";
import { WORKBENCH_COPY } from "./i18n.js";
function toHex(bytes) {
    return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}
async function browserSha256Hex(input) {
    if (typeof crypto !== 'undefined' && crypto.subtle) {
        const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input));
        return toHex(new Uint8Array(digest));
    }
    // Fallback pure hash when running in non-secure context
    let h = 2166136261;
    for (let i = 0; i < input.length; i += 1) {
        h ^= input.charCodeAt(i);
        h = Math.imul(h, 16777619);
    }
    return (h >>> 0).toString(16).padStart(64, '0');
}
async function browserHmacBase64Url(payload, secret) {
    if (typeof crypto !== 'undefined' && crypto.subtle) {
        const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
        const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payload));
        const bytes = new Uint8Array(sig);
        let bin = '';
        for (const b of bytes)
            bin += String.fromCharCode(b);
        return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
    }
    const hex = await browserSha256Hex(`${secret}:${payload}`);
    return hex.slice(0, 32);
}
function randomNeutralNickname() {
    const adj = NEUTRAL_NICKNAME_ADJECTIVES[Math.floor(Math.random() * NEUTRAL_NICKNAME_ADJECTIVES.length)] ??
        'Quiet';
    const noun = NEUTRAL_NICKNAME_NOUNS[Math.floor(Math.random() * NEUTRAL_NICKNAME_NOUNS.length)] ?? 'Reader';
    const num = 10 + Math.floor(Math.random() * 89);
    return `${adj} ${noun} #${num}`;
}
function maskEmail(email) {
    if (!email)
        return null;
    const at = email.indexOf('@');
    if (at <= 1)
        return '***';
    return `${email[0]}***${email[at - 1] ?? ''}@${email.slice(at + 1)}`;
}
class BrowserD1Simulator {
    comments = [];
    likes = [];
    replyNotices = [];
    ownerAlerts = [];
    rateBuckets = new Map();
    telemetryLog = [];
    batchCallCount = 0;
    totalStatements = 0;
    totalRowsRead = 0;
    totalRowsWritten = 0;
    readerMailProvider = 'resend';
    #nextNoticeId = 1;
    #nextAlertId = 1;
    #nextTelemetryId = 1;
    #hmacSecret = 'demo-unsub-secret-20261214';
    #ipSalt = 'demo-ip-salt-20261214';
    constructor() {
        this.reset();
    }
    reset() {
        const seed = createDemoSeedData();
        this.comments = seed.comments.map((c) => ({ ...c }));
        this.likes = seed.likes.map((l) => ({ ...l }));
        this.replyNotices = [];
        this.ownerAlerts = [
            {
                id: 1,
                commentId: 'cmt_web_reply_pending_03',
                articleKey: seed.normalizedArticleKey,
                nickname: 'Kenji T.',
                body: 'Agree on corporate laptops! Approving this reply fires the D1 AFTER UPDATE trigger and enqueues a signed unsubscribe email for Alice without touching newsletter subscribers.',
                createdAt: '2026-12-14T07:45:00.000Z',
                transport: 'Cloudflare send_email binding ($0 free -> owner@example.com)',
            },
        ];
        this.rateBuckets.clear();
        this.telemetryLog = [];
        this.batchCallCount = 0;
        this.totalStatements = 0;
        this.totalRowsRead = 0;
        this.totalRowsWritten = 0;
        this.#nextNoticeId = 1;
        this.#nextAlertId = 2;
        this.#nextTelemetryId = 1;
    }
    #recordTelemetry(endpoint, mode, statements, rowsRead, rowsWritten) {
        this.batchCallCount += 1;
        this.totalStatements += statements.length;
        this.totalRowsRead += rowsRead;
        this.totalRowsWritten += rowsWritten;
        this.telemetryLog.unshift({
            id: this.#nextTelemetryId++,
            timestamp: new Date().toISOString().slice(11, 19),
            endpoint,
            mode,
            statements,
            rowsRead,
            rowsWritten,
        });
        if (this.telemetryLog.length > 25) {
            this.telemetryLog.length = 25;
        }
    }
    async #consumeRate(scope) {
        const nowSec = Math.floor(Date.now() / 1000);
        for (const [k, v] of this.rateBuckets.entries()) {
            if (v.expiresAtSec <= nowSec)
                this.rateBuckets.delete(k);
        }
        const windowSec = scope === 'comment' ? COMMENT_RATE_WINDOW_SECONDS : LIKE_RATE_WINDOW_SECONDS;
        const limit = scope === 'comment' ? COMMENT_RATE_LIMIT_PER_HOUR : LIKE_RATE_LIMIT_PER_MINUTE;
        const bucket = Math.floor(nowSec / windowSec) * windowSec;
        const ipHash = await browserSha256Hex(`${this.#ipSalt}:demo-browser-client`);
        const key = `${scope}:${ipHash}:${bucket}`;
        const existing = this.rateBuckets.get(key);
        const count = (existing?.count ?? 0) + 1;
        this.rateBuckets.set(key, { count, expiresAtSec: bucket + windowSec });
        return { allowed: count <= limit, count, limit };
    }
    getRateStatus(scope) {
        const nowSec = Math.floor(Date.now() / 1000);
        const limit = scope === 'comment' ? COMMENT_RATE_LIMIT_PER_HOUR : LIKE_RATE_LIMIT_PER_MINUTE;
        let used = 0;
        for (const [key, val] of this.rateBuckets.entries()) {
            if (key.startsWith(`${scope}:`) && val.expiresAtSec > nowSec) {
                used = Math.max(used, val.count);
            }
        }
        return { used, limit };
    }
    resetRateLimits() {
        this.rateBuckets.clear();
    }
    async handleFetch(input, init) {
        const rawUrl = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url;
        const parsedUrl = new URL(rawUrl, 'https://demo.d1-anon-comments.invalid');
        const path = parsedUrl.pathname.replace(/\/+$/, '') || '/';
        const method = (init?.method ?? 'GET').toUpperCase();
        if (method === 'GET' && path === '/api/comments') {
            const articleKey = normalizeArticleKey(parsedUrl.searchParams.get('article_key') ?? '/', ['en']);
            const visitorToken = (parsedUrl.searchParams.get('visitor_token') ?? '').trim();
            const approvedInArticle = this.comments.filter((c) => c.articleKey === articleKey && c.status === 'approved');
            const roots = approvedInArticle
                .filter((c) => c.parentId === null)
                .sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id));
            const likeCountMap = new Map();
            let articleLikesCount = 0;
            let articleViewerLiked = false;
            for (const like of this.likes) {
                if (like.articleKey !== articleKey)
                    continue;
                if (like.targetType === 'article') {
                    articleLikesCount += 1;
                    if (visitorToken && like.visitorToken === visitorToken)
                        articleViewerLiked = true;
                }
                else {
                    const cur = likeCountMap.get(like.targetId) ?? { count: 0, viewerLiked: false };
                    cur.count += 1;
                    if (visitorToken && like.visitorToken === visitorToken)
                        cur.viewerLiked = true;
                    likeCountMap.set(like.targetId, cur);
                }
            }
            const nicknameLookup = new Map(this.comments.map((c) => [c.id, c.deletedAt ? '[deleted]' : c.nickname]));
            const toPublic = (c) => {
                const stats = likeCountMap.get(c.id) ?? { count: 0, viewerLiked: false };
                return {
                    id: c.id,
                    articleKey: c.articleKey,
                    nickname: c.deletedAt ? '[deleted]' : c.nickname,
                    body: c.deletedAt ? '[deleted]' : c.body,
                    parentId: c.parentId,
                    replyToId: c.replyToId,
                    replyToNickname: c.replyToId ? (nicknameLookup.get(c.replyToId) ?? null) : null,
                    source: c.source,
                    isDeletedTombstone: c.deletedAt !== null,
                    likes: stats.count,
                    viewerLiked: stats.viewerLiked,
                    createdAt: c.createdAt,
                };
            };
            const publicRoots = roots.map(toPublic);
            const repliesByParent = {};
            const allReplies = approvedInArticle
                .filter((c) => c.parentId !== null)
                .sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id));
            for (const reply of allReplies) {
                if (!reply.parentId)
                    continue;
                const arr = repliesByParent[reply.parentId] ?? [];
                arr.push(toPublic(reply));
                repliesByParent[reply.parentId] = arr;
            }
            const totalApproved = approvedInArticle.filter((c) => c.deletedAt === null).length;
            this.#recordTelemetry(`GET /api/comments?article_key=${articleKey}`, 'batch (1V)', [
                `1. SELECT roots ... USING idx_comments_article_status_created (${publicRoots.length} rows)`,
                `2. SELECT replies ... USING idx_comments_thread_replies (${allReplies.length} rows)`,
                `3. SELECT COUNT(*) approved (${totalApproved})`,
                `4. SELECT article_likes ... USING idx_likes_article_target (${articleLikesCount})`,
                `5. SELECT comment_likes GROUP BY target_id (${likeCountMap.size} targets)`,
            ], publicRoots.length + allReplies.length + 3, 0);
            const responseBody = {
                articleKey,
                comments: publicRoots,
                repliesByParent,
                nextCursor: null,
                hasMore: false,
                totalApproved,
                articleLikes: {
                    count: articleLikesCount,
                    viewerLiked: articleViewerLiked,
                },
                capabilities: {
                    replyNotificationsEnabled: this.readerMailProvider !== 'none',
                    turnstileEnabled: false,
                    minElapsedMs: 0,
                },
                telemetry: {
                    batchCalls: 1,
                    statementsExecuted: 5,
                    requestCount: 1,
                },
                mountToken: 'demo_mount_ok',
            };
            return new Response(JSON.stringify(responseBody), {
                status: 200,
                headers: { 'Content-Type': 'application/json' },
            });
        }
        if (method === 'POST' && path === '/api/comments') {
            const data = JSON.parse(String(init?.body ?? '{}'));
            if (typeof data.website === 'string' && data.website.trim()) {
                return new Response(JSON.stringify({ error: 'Rejected by honeypot filter.' }), { status: 400 });
            }
            const articleKey = normalizeArticleKey(String(data.articleKey ?? '/'), ['en']);
            const body = String(data.body ?? '').trim();
            if (!body || body.length > MAX_COMMENT_BODY_CHARS) {
                return new Response(JSON.stringify({ error: 'Invalid comment body length.' }), { status: 400 });
            }
            let nickname = String(data.nickname ?? '').trim();
            if (nickname.length > MAX_NICKNAME_CHARS) {
                return new Response(JSON.stringify({ error: 'Nickname exceeds 40 characters.' }), { status: 400 });
            }
            if (!nickname)
                nickname = randomNeutralNickname();
            const notifyOnReply = data.notifyOnReply === true && this.readerMailProvider !== 'none';
            const email = notifyOnReply ? String(data.email ?? '').trim().toLowerCase() : null;
            if (notifyOnReply && (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email))) {
                return new Response(JSON.stringify({ error: 'Valid email is required for reply notifications.' }), {
                    status: 400,
                });
            }
            const rate = await this.#consumeRate('comment');
            if (!rate.allowed) {
                return new Response(JSON.stringify({ error: `Rate limit exceeded: max ${rate.limit} comments/hour.` }), { status: 429 });
            }
            let parentId = null;
            let replyToId = null;
            if (typeof data.replyToId === 'string' && data.replyToId) {
                const target = this.comments.find((c) => c.id === data.replyToId);
                if (!target || target.articleKey !== articleKey || target.status !== 'approved' || target.deletedAt) {
                    return new Response(JSON.stringify({ error: 'Reply target invalid.' }), { status: 400 });
                }
                parentId = target.parentId ?? target.id;
                replyToId = target.id;
            }
            const nowIso = new Date().toISOString();
            const id = `cmt_live_${Math.random().toString(36).slice(2, 10)}`;
            this.comments.unshift({
                id,
                articleKey,
                nickname,
                body,
                status: 'pending',
                parentId,
                replyToId,
                notificationEmail: email,
                notifyOnReply,
                source: 'web',
                externalId: null,
                deletedAt: null,
                createdAt: nowIso,
                updatedAt: nowIso,
            });
            this.ownerAlerts.unshift({
                id: this.#nextAlertId++,
                commentId: id,
                articleKey,
                nickname,
                body,
                createdAt: nowIso,
                transport: 'Cloudflare send_email binding ($0 free -> owner@example.com)',
            });
            this.#recordTelemetry('POST /api/comments', 'write', [
                '1. DELETE FROM rate_limits WHERE expires_at <= now (batch prune)',
                `2. INSERT INTO rate_limits ... count=${rate.count}/${rate.limit}`,
                `3. INSERT INTO comments (id=${id}, status='pending')`,
            ], 1, 5);
            return new Response(JSON.stringify({ id, articleKey, status: 'pending', nickname, createdAt: nowIso }), { status: 201, headers: { 'Content-Type': 'application/json' } });
        }
        if (method === 'POST' && path === '/api/likes') {
            const data = JSON.parse(String(init?.body ?? '{}'));
            const articleKey = normalizeArticleKey(String(data.articleKey ?? '/'), ['en']);
            const targetType = data.targetType ?? 'article';
            const targetId = targetType === 'article' ? '' : String(data.targetId ?? '');
            const visitorToken = String(data.visitorToken ?? '');
            const rate = await this.#consumeRate('like');
            if (!rate.allowed) {
                return new Response(JSON.stringify({ error: `Rate limit exceeded: max ${rate.limit} like changes/min.` }), { status: 429 });
            }
            const idx = this.likes.findIndex((l) => l.articleKey === articleKey &&
                l.targetType === targetType &&
                l.targetId === targetId &&
                l.visitorToken === visitorToken);
            let liked;
            if (idx >= 0) {
                this.likes.splice(idx, 1);
                liked = false;
            }
            else {
                this.likes.push({
                    articleKey,
                    targetType,
                    targetId,
                    visitorToken,
                    createdAt: new Date().toISOString(),
                });
                liked = true;
            }
            const count = this.likes.filter((l) => l.articleKey === articleKey && l.targetType === targetType && l.targetId === targetId).length;
            this.#recordTelemetry(`POST /api/likes (${targetType})`, 'write', [
                `1. batch([DELETE expired rate_limits, UPSERT rate_limits count=${rate.count}/${rate.limit}])`,
                `2. batch([${liked ? 'INSERT OR IGNORE' : 'DELETE'} likes, SELECT COUNT(*) = ${count}])`,
            ], 2, 4);
            return new Response(JSON.stringify({ articleKey, targetType, targetId, liked, count }), {
                status: 200,
                headers: { 'Content-Type': 'application/json' },
            });
        }
        return new Response(JSON.stringify({ error: 'Not found' }), { status: 404 });
    }
    async approveComment(id) {
        const comment = this.comments.find((c) => c.id === id);
        if (!comment || comment.status === 'approved')
            return;
        const nowIso = new Date().toISOString();
        comment.status = 'approved';
        comment.updatedAt = nowIso;
        let enqueued = 0;
        if (comment.replyToId) {
            const target = this.comments.find((c) => c.id === comment.replyToId);
            if (target &&
                target.articleKey === comment.articleKey &&
                target.status === 'approved' &&
                !target.deletedAt &&
                target.notifyOnReply &&
                target.notificationEmail) {
                const already = this.replyNotices.some((n) => n.commentId === comment.id && n.targetCommentId === target.id);
                if (!already) {
                    const token = await browserHmacBase64Url(`unsub:${target.id}:${target.notificationEmail.toLowerCase()}`, this.#hmacSecret);
                    const unsubUrl = `https://comments.example.com/api/unsubscribe?comment_id=${encodeURIComponent(target.id)}&token=${encodeURIComponent(token)}`;
                    this.replyNotices.unshift({
                        id: this.#nextNoticeId++,
                        commentId: comment.id,
                        targetCommentId: target.id,
                        articleKey: comment.articleKey,
                        recipientEmail: target.notificationEmail,
                        replierNickname: comment.nickname,
                        replyBody: comment.body,
                        status: 'pending',
                        attemptCount: 0,
                        unsubscribeToken: token,
                        unsubscribeUrl: unsubUrl,
                        createdAt: nowIso,
                        sentAt: null,
                    });
                    enqueued = 1;
                }
            }
        }
        this.#recordTelemetry(`POST /api/admin/comments/${id}/approve`, 'write', [
            `1. UPDATE comments SET status='approved' WHERE id='${id}'`,
            enqueued
                ? `2. TRIGGER trg_comments_after_approve_reply_notice -> INSERT OR IGNORE reply_notices`
                : `2. TRIGGER skipped (no opt-in reply target)`,
        ], 1, 1 + enqueued * 2);
    }
    rejectOrDeleteComment(id, cascade = false) {
        const comment = this.comments.find((c) => c.id === id);
        if (!comment)
            return { mode: 'deleted', removedLikes: 0 };
        const approvedChildren = this.comments.filter((c) => c.parentId === id && c.status === 'approved' && !c.deletedAt);
        if (approvedChildren.length > 0 && !cascade) {
            const nowIso = new Date().toISOString();
            comment.nickname = '[deleted]';
            comment.body = '[deleted]';
            comment.notificationEmail = null;
            comment.notifyOnReply = false;
            comment.deletedAt = nowIso;
            comment.updatedAt = nowIso;
            const beforeLikes = this.likes.length;
            this.likes = this.likes.filter((l) => !(l.targetType === 'comment' && l.targetId === id));
            const removedLikes = beforeLikes - this.likes.length;
            for (const notice of this.replyNotices) {
                if (notice.targetCommentId === id && notice.status === 'pending') {
                    notice.status = 'cancelled';
                }
            }
            this.#recordTelemetry(`DELETE /api/admin/comments/${id} (tombstone)`, 'write', [
                `1. UPDATE comments SET nickname='[deleted]', body='[deleted]', deleted_at=now`,
                `2. DELETE FROM likes WHERE target_type='comment' AND target_id='${id}' (-${removedLikes})`,
                `3. UPDATE reply_notices SET status='cancelled' WHERE target_comment_id='${id}'`,
            ], 1, 2 + removedLikes);
            return { mode: 'tombstoned', removedLikes };
        }
        const doomedIds = new Set(this.comments.filter((c) => c.id === id || c.parentId === id || c.replyToId === id).map((c) => c.id));
        const beforeLikes = this.likes.length;
        this.likes = this.likes.filter((l) => !(l.targetType === 'comment' && doomedIds.has(l.targetId)));
        const removedLikes = beforeLikes - this.likes.length;
        this.replyNotices = this.replyNotices.filter((n) => !doomedIds.has(n.commentId) && !doomedIds.has(n.targetCommentId));
        this.comments = this.comments.filter((c) => !doomedIds.has(c.id));
        this.#recordTelemetry(`DELETE /api/admin/comments/${id}?cascade=${cascade}`, 'write', [
            `1. batch([DELETE orphaned likes (${removedLikes}), DELETE reply_notices, DELETE comments (${doomedIds.size})])`,
        ], 1, doomedIds.size + removedLikes);
        return { mode: 'deleted', removedLikes };
    }
    flushNoticeQueue() {
        if (this.readerMailProvider === 'none')
            return 0;
        let sent = 0;
        const nowIso = new Date().toISOString();
        for (const notice of this.replyNotices) {
            if (notice.status === 'pending') {
                notice.status = 'sent';
                notice.sentAt = nowIso;
                sent += 1;
            }
        }
        if (sent > 0) {
            this.#recordTelemetry('Cron */5 * * * * (processReplyNoticesQueue)', 'cron', [`1. UPDATE reply_notices SET status='sent' (${sent} email(s) via ${this.readerMailProvider})`], sent, sent);
        }
        return sent;
    }
    unsubscribeByTarget(commentId) {
        const comment = this.comments.find((c) => c.id === commentId);
        if (!comment)
            return false;
        comment.notificationEmail = null;
        comment.notifyOnReply = false;
        let cancelled = 0;
        for (const notice of this.replyNotices) {
            if (notice.targetCommentId === commentId && notice.status === 'pending') {
                notice.status = 'cancelled';
                cancelled += 1;
            }
        }
        this.#recordTelemetry(`GET /api/unsubscribe?comment_id=${commentId}`, 'write', [
            `1. Verify HMAC-SHA256 signature`,
            `2. batch([UPDATE comments SET notification_email=NULL, notify_on_reply=0; UPDATE reply_notices SET status='cancelled' (${cancelled})])`,
        ], 1, 1 + cancelled);
        return true;
    }
}
function getEl(id) {
    const el = document.getElementById(id);
    if (!el)
        throw new Error(`Missing DOM element #${id}`);
    return el;
}
export function initWorkbench() {
    const sim = new BrowserD1Simulator();
    window.__D1_ANON_FETCH__ = (input, init) => sim.handleFetch(input, init);
    registerD1AnonComments();
    const params = new URLSearchParams(window.location.search);
    let uiLang = params.get('lang') === 'zh' ? 'zh' : 'en';
    const tabParam = params.get('tab');
    let activeTab = tabParam === 'capacity' ? 'capacity' : tabParam === 'telemetry' ? 'telemetry' : 'thread';
    let drawerOpen = params.get('drawer') === 'moderation';
    let deployModalOpen = params.get('deploy') === '1';
    let modFilter = 'pending';
    const routeParam = params.get('route');
    let activeRoute = routeParam === 'en' ? 'en' : routeParam === 'zh' ? 'zh' : uiLang;
    let theme = params.get('theme') === 'dark' ? 'dark' : 'light';
    let rateProbeStatus = null;
    const widget = getEl('live-comment-widget');
    const articleLikeEl = getEl('live-article-like');
    widget.fetchImpl = (input, init) => sim.handleFetch(input, init);
    const tabThreadBtn = getEl('tab-btn-thread');
    const tabCapacityBtn = getEl('tab-btn-capacity');
    const tabTelemetryBtn = getEl('tab-btn-telemetry');
    const panelThread = getEl('panel-thread');
    const panelCapacity = getEl('panel-capacity');
    const panelTelemetry = getEl('panel-telemetry');
    const openDeployBtn = getEl('open-deploy-btn');
    const heroDeployBtn = getEl('hero-deploy-btn');
    const panelDeployBtn = getEl('panel-deploy-btn');
    const deployOverlay = getEl('deploy-modal-overlay');
    const deployCloseBtn = getEl('close-deploy-btn');
    const drawerBtn = getEl('open-moderation-btn');
    const heroModerationBtn = getEl('hero-moderation-btn');
    const panelModerationBtn = getEl('panel-moderation-btn');
    const heroCapacityBtn = getEl('hero-capacity-btn');
    const heroTelemetryBtn = getEl('hero-telemetry-btn');
    const inspectTelemetryBtn = getEl('inspect-telemetry-btn');
    const drawerOverlay = getEl('moderation-drawer-overlay');
    const drawerCloseBtn = getEl('close-moderation-btn');
    const langBtnEn = getEl('lang-btn-en');
    const langBtnZh = getEl('lang-btn-zh');
    const routeToggleBtn = getEl('route-toggle-btn');
    const mailProviderToggleBtn = getEl('mail-toggle-btn');
    const rateLimitTestBtn = getEl('rate-limit-test-btn');
    const rateLimitResetBtn = getEl('rate-limit-reset-btn');
    const themeToggleBtn = getEl('theme-toggle-btn');
    const resetDemoBtn = getEl('reset-demo-btn');
    // Capacity calculator inputs (default to 65k PV x 60% scroll -> 1V safe vs 3V over 100k limit!)
    const capInputs = {
        dailyPageviews: 65_000,
        widgetLoadRate: 0.6,
        dailyComments: 25,
        dailyLikeChanges: 90,
        cronIntervalMinutes: 5,
        avgApprovedCommentsPerPost: 15,
        totalPosts: 140,
        replyNoticeOptInRate: 0.25,
    };
    function syncUrlState() {
        try {
            const nextUrl = new URL(window.location.href);
            nextUrl.searchParams.set('lang', uiLang);
            if (activeTab === 'thread') {
                nextUrl.searchParams.delete('tab');
            }
            else {
                nextUrl.searchParams.set('tab', activeTab);
            }
            if (drawerOpen) {
                nextUrl.searchParams.set('drawer', 'moderation');
            }
            else {
                nextUrl.searchParams.delete('drawer');
            }
            if (deployModalOpen) {
                nextUrl.searchParams.set('deploy', '1');
            }
            else {
                nextUrl.searchParams.delete('deploy');
            }
            if (theme === 'dark') {
                nextUrl.searchParams.set('theme', 'dark');
            }
            else {
                nextUrl.searchParams.delete('theme');
            }
            window.history.replaceState(null, '', `${nextUrl.pathname}${nextUrl.search}${nextUrl.hash}`);
        }
        catch {
            // Ignore in restricted history contexts
        }
    }
    function applyStaticCopy() {
        const copy = WORKBENCH_COPY[uiLang];
        document.documentElement.lang = copy.htmlLang;
        document.title = copy.pageTitle;
        getEl('brand-title').textContent = copy.brandTitle;
        getEl('version-pill').textContent = copy.versionPill;
        getEl('nav-tabs').setAttribute('aria-label', copy.navAria);
        tabThreadBtn.textContent = copy.tabThread;
        tabCapacityBtn.textContent = copy.tabCapacity;
        tabTelemetryBtn.textContent = copy.tabTelemetry;
        openDeployBtn.textContent = copy.openDeployBtn;
        getEl('open-moderation-label').textContent = copy.openModerationBtn;
        getEl('lang-switch-group').setAttribute('aria-label', copy.langSwitchAria);
        langBtnEn.textContent = copy.langBtnEnLabel;
        langBtnZh.textContent = copy.langBtnZhLabel;
        langBtnEn.classList.toggle('active', uiLang === 'en');
        langBtnZh.classList.toggle('active', uiLang === 'zh');
        langBtnEn.setAttribute('aria-pressed', uiLang === 'en' ? 'true' : 'false');
        langBtnZh.setAttribute('aria-pressed', uiLang === 'zh' ? 'true' : 'false');
        // Hero Onboarding
        getEl('hero-eyebrow').textContent = copy.heroEyebrow;
        getEl('hero-headline').textContent = copy.heroHeadline;
        getEl('hero-subheadline').textContent = copy.heroSubheadline;
        heroDeployBtn.textContent = copy.heroDeployCta;
        getEl('hero-moderation-label').textContent = copy.heroModerationCta;
        heroCapacityBtn.textContent = copy.heroCapacityCta;
        heroTelemetryBtn.textContent = copy.heroTelemetryCta;
        getEl('steps-title').textContent = copy.stepsTitle;
        getEl('step-1-cmd').textContent = copy.step1Cmd;
        getEl('step-1-desc').textContent = copy.step1Desc;
        getEl('step-2-cmd').textContent = copy.step2Cmd;
        getEl('step-2-desc').textContent = copy.step2Desc;
        getEl('step-3-cmd').textContent = copy.step3Cmd;
        getEl('step-3-desc').textContent = copy.step3Desc;
        getEl('cross-link-prefix').textContent = copy.crossLinkPrefix;
        getEl('cross-link-name').textContent = copy.crossLinkName;
        getEl('cross-link-suffix').textContent = copy.crossLinkSuffix;
        // Realistic Blog Embed + Widget
        getEl('blog-masthead-site').textContent = copy.blogMastheadSite;
        getEl('blog-masthead-section').textContent = copy.blogMastheadSection;
        getEl('blog-meta-author').textContent = copy.blogMetaAuthor;
        getEl('blog-meta-date').textContent = copy.blogMetaDate;
        getEl('blog-meta-read-time').textContent = copy.blogMetaReadTime;
        getEl('demo-post-title').textContent = copy.postTitle;
        getEl('demo-post-subtitle').textContent = copy.postSubtitle;
        getEl('demo-post-p1').textContent = copy.postExcerptP1;
        getEl('demo-post-p2').textContent = copy.postExcerptP2;
        getEl('discussion-divider-label').textContent = copy.discussionDivider;
        getEl('like-bar-lead').textContent = copy.likeBarLead;
        // Right column: Cloudflare D1 Workshop & Moderation
        getEl('controls-card').setAttribute('aria-label', copy.controlsAria);
        getEl('controls-title').textContent = copy.controlsTitle;
        getEl('deploy-card-title').textContent = copy.deployCardTitle;
        getEl('deploy-card-desc').textContent = copy.deployCardDesc;
        panelDeployBtn.textContent = copy.deployCardBtn;
        getEl('mod-box-title').textContent = copy.modBoxTitle;
        getEl('panel-moderation-label').textContent = copy.modBoxBtn;
        getEl('route-control-title').textContent = copy.routeControlTitle;
        getEl('canonical-key-label').textContent = copy.canonicalKeyLabel;
        getEl('mail-control-title').textContent = copy.mailControlTitle;
        getEl('rate-limit-title').textContent = copy.rateLimitTitle;
        rateLimitTestBtn.textContent = copy.rateLimitTestBtn;
        rateLimitResetBtn.textContent = copy.rateLimitResetBtn;
        getEl('guarantees-title').textContent = copy.guaranteesTitle;
        const gList = getEl('guarantees-list');
        gList.replaceChildren();
        for (const itemText of copy.guarantees) {
            const li = document.createElement('li');
            li.textContent = itemText;
            gList.appendChild(li);
        }
        inspectTelemetryBtn.textContent = copy.inspectTelemetryBtn;
        // Deploy Guide Modal
        getEl('deploy-modal-panel').setAttribute('aria-label', copy.deployModalAria);
        getEl('deploy-modal-title').textContent = copy.deployModalTitle;
        getEl('deploy-modal-subtitle').textContent = copy.deployModalSubtitle;
        deployCloseBtn.textContent = copy.deployModalClose;
        getEl('deploy-modal-footer-note').textContent = copy.deployModalFooterNote;
        copy.deploySteps.forEach((step, idx) => {
            const n = idx + 1;
            getEl(`deploy-step-${n}-badge`).textContent = step.stepNumber;
            getEl(`deploy-step-${n}-title`).textContent = step.title;
            getEl(`deploy-step-${n}-summary`).textContent = step.summary;
            getEl(`deploy-step-${n}-code`).textContent = step.code;
            const copyBtn = getEl(`deploy-copy-${n}`);
            if (copyBtn.dataset.copied !== '1') {
                copyBtn.textContent = copy.deployCopyBtn;
            }
            else {
                copyBtn.textContent = copy.deployCopiedBtn;
            }
        });
        // Capacity Calculator static labels
        getEl('cap-lbl-effective-v').textContent = copy.capEffectiveVLabel;
        getEl('cap-lbl-saved-req').textContent = copy.capSavedReqLabel;
        getEl('cap-lbl-saved-reads').textContent = copy.capSavedReadsLabel;
        getEl('cap-lbl-db-size').textContent = copy.capDbSizeLabel;
        getEl('cap-assumptions-title').textContent = copy.capAssumptionsTitle;
        getEl('preset-blog-btn').textContent = copy.presetBlog;
        getEl('preset-spike-btn').textContent = copy.presetSpike;
        getEl('preset-viral-btn').textContent = copy.presetViral;
        getEl('lbl-pv').textContent = copy.sliderPv;
        getEl('lbl-scroll').textContent = copy.sliderScroll;
        getEl('lbl-comments').textContent = copy.sliderComments;
        getEl('lbl-likes').textContent = copy.sliderLikes;
        getEl('lbl-avg-comments').textContent = copy.sliderAvgComments;
        getEl('lbl-posts').textContent = copy.sliderPosts;
        getEl('lbl-cron').textContent = copy.sliderCron;
        getEl('opt-cron-0').textContent = copy.cron0;
        getEl('opt-cron-5').textContent = copy.cron5;
        getEl('opt-cron-1').textContent = copy.cron1;
        getEl('opt-cron-15').textContent = copy.cron15;
        getEl('card-1v-title').textContent = copy.card1vTitle;
        getEl('card-1v-desc').textContent = copy.card1vDesc;
        getEl('card-3v-title').textContent = copy.card3vTitle;
        getEl('card-3v-desc').textContent = copy.card3vDesc;
        getEl('lbl-1v-req').textContent = copy.meterWorkerReq;
        getEl('lbl-1v-read').textContent = copy.meterRowsRead;
        getEl('lbl-1v-write').textContent = copy.meterRowsWritten;
        getEl('lbl-3v-req').textContent = copy.meterWorkerReq;
        getEl('lbl-3v-read').textContent = copy.meterRowsRead;
        getEl('lbl-3v-write').textContent = copy.meterRowsWritten;
        getEl('cap-warnings-title').textContent = copy.capWarningsTitle;
        getEl('cap-warnings-intro').textContent = copy.capWarningsIntro;
        // Developer SQL & Batch Telemetry tab
        panelTelemetry.setAttribute('aria-label', copy.telAria);
        getEl('tel-panel-title').textContent = copy.telPanelTitle;
        getEl('tel-panel-subtitle').textContent = copy.telPanelSubtitle;
        getEl('lbl-kpi-batch').textContent = copy.kpiBatchCalls;
        getEl('lbl-kpi-stmts').textContent = copy.kpiStmts;
        getEl('lbl-kpi-approved-pending').textContent = copy.kpiApprovedPending;
        getEl('lbl-kpi-rate-status').textContent = copy.kpiRateStatus;
        getEl('tel-canonical-key-label').textContent = copy.canonicalKeyLabel;
        getEl('tel-tables-label').textContent = copy.telTablesLabel;
        getEl('tel-index-title').textContent = copy.telIndexTitle;
        getEl('tel-index-desc').textContent = copy.telIndexDesc;
        getEl('tel-trace-title').textContent = copy.telTraceTitle;
        // Moderation Drawer static copy
        getEl('drawer-panel').setAttribute('aria-label', copy.drawerAria);
        getEl('drawer-title').textContent = copy.drawerTitle;
        getEl('drawer-subtitle').textContent = copy.drawerSubtitle;
        drawerCloseBtn.textContent = copy.drawerClose;
        getEl('filter-pending-btn').textContent = copy.filterPending;
        getEl('filter-approved-btn').textContent = copy.filterApproved;
        getEl('filter-all-btn').textContent = copy.filterAll;
        resetDemoBtn.textContent = copy.resetDemo;
        getEl('drawer-queue-title').textContent = copy.queueTitle;
        getEl('drawer-mail-title').textContent = copy.mailInspectorTitle;
        getEl('drawer-telemetry-title').textContent = copy.drawerTelemetryTitle;
    }
    function syncTopUi() {
        const copy = WORKBENCH_COPY[uiLang];
        applyStaticCopy();
        document.documentElement.setAttribute('data-theme', theme);
        themeToggleBtn.textContent = theme === 'dark' ? copy.themeDark : copy.themeLight;
        mailProviderToggleBtn.textContent =
            sim.readerMailProvider === 'none'
                ? copy.mailToggleNone
                : sim.readerMailProvider === 'webhook'
                    ? copy.mailToggleWebhook
                    : copy.mailToggleResend;
        getEl('mail-control-hint').textContent =
            sim.readerMailProvider === 'none'
                ? copy.mailHintNone
                : sim.readerMailProvider === 'webhook'
                    ? copy.mailHintWebhook
                    : copy.mailHintResend;
        const cRate = sim.getRateStatus('comment');
        const lRate = sim.getRateStatus('like');
        getEl('rate-limit-desc').textContent = copy.rateLimitDesc(cRate.used, cRate.limit, lRate.used, lRate.limit);
        const rateStatusEl = getEl('rate-limit-status');
        if (rateProbeStatus?.blocked) {
            rateStatusEl.textContent = copy.rateLimitStatusBlocked(rateProbeStatus.statusCode, rateProbeStatus.message);
            rateStatusEl.className = 'rate-probe-status is-blocked';
        }
        else {
            rateStatusEl.textContent = copy.rateLimitStatusIdle;
            rateStatusEl.className = 'rate-probe-status';
        }
        const seed = createDemoSeedData();
        const currentInputPath = activeRoute === 'en' ? seed.enPath : seed.zhPath;
        const normalized = normalizeArticleKey(currentInputPath, ['en']);
        routeToggleBtn.textContent = activeRoute === 'en' ? copy.routeToggleEn : copy.routeToggleZh;
        getEl('article-path-badge').textContent = currentInputPath;
        getEl('normalized-key-output').textContent = normalized;
        getEl('normalized-key-output-inline').textContent = normalized;
        if (widget.getAttribute('article-key') !== currentInputPath) {
            widget.setAttribute('article-key', currentInputPath);
        }
        const widgetLang = uiLang === 'zh' ? 'zh-CN' : 'en';
        if (widget.getAttribute('lang') !== widgetLang) {
            widget.setAttribute('lang', widgetLang);
        }
        if (articleLikeEl.getAttribute('lang') !== widgetLang) {
            articleLikeEl.setAttribute('lang', widgetLang);
        }
        const pendingItems = sim.comments.filter((c) => c.status === 'pending');
        const pendingCount = pendingItems.length;
        getEl('pending-count-badge').textContent = String(pendingCount);
        getEl('hero-pending-badge').textContent = String(pendingCount);
        getEl('panel-pending-badge').textContent = String(pendingCount);
        // Update pending queue summary in right column
        const modSummaryEl = getEl('mod-box-summary');
        const modPreviewEl = getEl('mod-preview-list');
        modPreviewEl.replaceChildren();
        if (pendingCount === 0) {
            modSummaryEl.textContent = copy.modBoxEmpty;
        }
        else {
            modSummaryEl.textContent = copy.modBoxSummary(pendingCount);
            for (const item of pendingItems.slice(0, 2)) {
                const row = document.createElement('div');
                row.className = 'mod-preview-item';
                const author = document.createElement('strong');
                author.textContent = item.nickname;
                const snippet = document.createElement('span');
                snippet.className = 'muted-sm';
                snippet.textContent =
                    item.body.length > 74 ? ` — ${item.body.slice(0, 74)}…` : ` — ${item.body}`;
                row.append(author, snippet);
                modPreviewEl.appendChild(row);
            }
            if (pendingCount > 2) {
                const more = document.createElement('div');
                more.className = 'muted-sm';
                more.textContent = copy.modBoxMorePending(pendingCount - 2);
                modPreviewEl.appendChild(more);
            }
        }
        tabThreadBtn.classList.toggle('active', activeTab === 'thread');
        tabCapacityBtn.classList.toggle('active', activeTab === 'capacity');
        tabTelemetryBtn.classList.toggle('active', activeTab === 'telemetry');
        panelThread.hidden = activeTab !== 'thread';
        panelCapacity.hidden = activeTab !== 'capacity';
        panelTelemetry.hidden = activeTab !== 'telemetry';
        drawerOverlay.hidden = !drawerOpen;
        drawerOverlay.setAttribute('aria-hidden', drawerOpen ? 'false' : 'true');
        deployOverlay.hidden = !deployModalOpen;
        deployOverlay.setAttribute('aria-hidden', deployModalOpen ? 'false' : 'true');
    }
    function renderTelemetryAndStats() {
        const copy = WORKBENCH_COPY[uiLang];
        const approvedCount = sim.comments.filter((c) => c.status === 'approved' && c.deletedAt === null).length;
        const pendingCount = sim.comments.filter((c) => c.status === 'pending').length;
        const cRate = sim.getRateStatus('comment');
        const lRate = sim.getRateStatus('like');
        getEl('kpi-batch-calls').textContent = String(sim.batchCallCount);
        getEl('kpi-stmts').textContent = String(sim.totalStatements);
        getEl('kpi-approved-pending').textContent = `${approvedCount} / ${pendingCount}`;
        getEl('kpi-rate-status').textContent = `${cRate.used}/${cRate.limit} · ${lRate.used}/${lRate.limit}`;
        const tableCounts = getEl('d1-table-counts');
        tableCounts.textContent = `comments=${sim.comments.length} · likes=${sim.likes.length} · reply_notices=${sim.replyNotices.length} · rate_limits=${sim.rateBuckets.size}`;
        const feedIds = ['telemetry-feed', 'drawer-telemetry-feed'];
        for (const id of feedIds) {
            const container = document.getElementById(id);
            if (!container)
                continue;
            container.replaceChildren();
            if (sim.telemetryLog.length === 0) {
                const empty = document.createElement('p');
                empty.className = 'muted-sm';
                empty.textContent = copy.telWaiting;
                container.appendChild(empty);
                continue;
            }
            for (const entry of sim.telemetryLog.slice(0, 6)) {
                const item = document.createElement('div');
                item.className = 'telemetry-entry';
                const top = document.createElement('div');
                top.className = 'telemetry-top';
                const ep = document.createElement('strong');
                ep.textContent = `${entry.endpoint}`;
                const pill = document.createElement('span');
                pill.className = 'mini-pill';
                pill.textContent = `${copy.telModeLabel(entry.mode)} · ${copy.telStmtsUnit(entry.statements.length)} · ${entry.rowsRead}R/${entry.rowsWritten}W`;
                top.append(ep, pill);
                item.appendChild(top);
                const list = document.createElement('ul');
                list.className = 'sql-list';
                for (const sql of entry.statements) {
                    const li = document.createElement('li');
                    li.textContent = sql;
                    list.appendChild(li);
                }
                item.appendChild(list);
                container.appendChild(item);
            }
        }
    }
    function renderModerationDrawer() {
        const copy = WORKBENCH_COPY[uiLang];
        const filterButtons = document.querySelectorAll('[data-mod-filter]');
        filterButtons.forEach((btn) => {
            const val = btn.dataset.modFilter;
            btn.classList.toggle('active', val === modFilter);
        });
        const listEl = getEl('moderation-queue-list');
        listEl.replaceChildren();
        const filtered = sim.comments.filter((c) => {
            if (modFilter === 'all')
                return true;
            return c.status === modFilter;
        });
        if (filtered.length === 0) {
            const p = document.createElement('p');
            p.className = 'muted-sm';
            p.textContent = copy.queueEmpty(modFilter);
            listEl.appendChild(p);
        }
        else {
            for (const c of filtered) {
                const card = document.createElement('div');
                card.className = 'mod-card';
                const head = document.createElement('div');
                head.className = 'mod-card-head';
                const left = document.createElement('div');
                left.className = 'mod-meta';
                const nameEl = document.createElement('strong');
                nameEl.textContent = c.deletedAt ? '[deleted]' : c.nickname;
                const statusBadge = document.createElement('span');
                statusBadge.className = `status-pill status-${c.deletedAt ? 'deleted' : c.status}`;
                statusBadge.textContent = c.deletedAt
                    ? copy.statusTombstone
                    : c.status === 'approved'
                        ? copy.statusApproved
                        : copy.statusPending;
                const sourceBadge = document.createElement('span');
                sourceBadge.className = 'mini-pill';
                sourceBadge.textContent = c.source;
                left.append(nameEl, statusBadge, sourceBadge);
                if (c.notifyOnReply && c.notificationEmail) {
                    const emailBadge = document.createElement('span');
                    emailBadge.className = 'mini-pill';
                    emailBadge.textContent = `${copy.optInPrefix}: ${maskEmail(c.notificationEmail)}`;
                    left.appendChild(emailBadge);
                }
                const timeEl = document.createElement('span');
                timeEl.className = 'muted-sm';
                timeEl.textContent = c.createdAt.slice(0, 16).replace('T', ' ');
                head.append(left, timeEl);
                card.appendChild(head);
                if (c.replyToId) {
                    const replyNote = document.createElement('div');
                    replyNote.className = 'muted-sm';
                    replyNote.textContent = copy.replyToNote(c.replyToId, c.parentId);
                    card.appendChild(replyNote);
                }
                const bodyEl = document.createElement('p');
                bodyEl.className = 'mod-body';
                bodyEl.textContent = c.deletedAt ? '[deleted]' : c.body;
                card.appendChild(bodyEl);
                const actions = document.createElement('div');
                actions.className = 'mod-actions';
                if (c.status === 'pending') {
                    const approveBtn = document.createElement('button');
                    approveBtn.type = 'button';
                    approveBtn.className = 'btn btn-sm btn-primary';
                    approveBtn.textContent = copy.btnApprove;
                    approveBtn.dataset.action = 'approve';
                    approveBtn.dataset.id = c.id;
                    approveBtn.addEventListener('click', () => {
                        void (async () => {
                            await sim.approveComment(c.id);
                            renderAll();
                            await widget.loadThread();
                        })();
                    });
                    actions.appendChild(approveBtn);
                }
                const hasApprovedChildren = sim.comments.some((child) => child.parentId === c.id && child.status === 'approved' && !child.deletedAt);
                const deleteBtn = document.createElement('button');
                deleteBtn.type = 'button';
                deleteBtn.className = 'btn btn-sm btn-danger';
                deleteBtn.textContent =
                    c.status === 'pending'
                        ? copy.btnReject
                        : hasApprovedChildren && !c.deletedAt
                            ? copy.btnTombstone
                            : copy.btnDeletePrune;
                deleteBtn.dataset.action = 'delete';
                deleteBtn.dataset.id = c.id;
                deleteBtn.addEventListener('click', () => {
                    void (async () => {
                        sim.rejectOrDeleteComment(c.id, false);
                        renderAll();
                        await widget.loadThread();
                    })();
                });
                actions.appendChild(deleteBtn);
                if (hasApprovedChildren) {
                    const cascadeBtn = document.createElement('button');
                    cascadeBtn.type = 'button';
                    cascadeBtn.className = 'btn btn-sm';
                    cascadeBtn.textContent = copy.btnCascadePurge;
                    cascadeBtn.addEventListener('click', () => {
                        void (async () => {
                            sim.rejectOrDeleteComment(c.id, true);
                            renderAll();
                            await widget.loadThread();
                        })();
                    });
                    actions.appendChild(cascadeBtn);
                }
                card.appendChild(actions);
                listEl.appendChild(card);
            }
        }
        // Mail Inspector: Owner Alert + Reply Notices + Unsubscribe Token
        const mailBox = getEl('mail-inspector-box');
        mailBox.replaceChildren();
        const latestAlert = sim.ownerAlerts[0];
        if (latestAlert) {
            const alertCard = document.createElement('div');
            alertCard.className = 'mail-preview-card';
            const title = document.createElement('div');
            title.className = 'mail-preview-title';
            title.textContent = `${copy.ownerAlertTitle} (${copy.ownerAlertTransport})`;
            const pre = document.createElement('pre');
            pre.className = 'mail-pre';
            pre.textContent =
                `${copy.ownerAlertSubjectLine(latestAlert.articleKey)}\n` +
                    `${copy.ownerAlertAuthorLine(latestAlert.nickname, latestAlert.commentId)}\n` +
                    `${copy.ownerAlertBodyLine(latestAlert.body)}`;
            alertCard.append(title, pre);
            mailBox.appendChild(alertCard);
        }
        const noticesHeader = document.createElement('div');
        noticesHeader.className = 'notices-head';
        const noticesTitle = document.createElement('strong');
        noticesTitle.textContent = copy.noticesQueueTitle(sim.replyNotices.length);
        const flushBtn = document.createElement('button');
        flushBtn.type = 'button';
        flushBtn.className = 'btn btn-sm btn-primary';
        flushBtn.id = 'flush-cron-btn';
        flushBtn.textContent = copy.btnFlushCron;
        flushBtn.disabled =
            !sim.replyNotices.some((n) => n.status === 'pending') || sim.readerMailProvider === 'none';
        flushBtn.addEventListener('click', () => {
            sim.flushNoticeQueue();
            renderAll();
        });
        noticesHeader.append(noticesTitle, flushBtn);
        mailBox.appendChild(noticesHeader);
        if (sim.replyNotices.length === 0) {
            const hint = document.createElement('p');
            hint.className = 'muted-sm';
            hint.textContent = copy.noticesEmptyHint;
            mailBox.appendChild(hint);
        }
        else {
            for (const notice of sim.replyNotices) {
                const card = document.createElement('div');
                card.className = 'mail-preview-card';
                const top = document.createElement('div');
                top.className = 'mail-preview-title';
                const providerLabel = sim.readerMailProvider === 'webhook'
                    ? 'webhook'
                    : sim.readerMailProvider === 'none'
                        ? 'none'
                        : 'resend';
                top.textContent = copy.noticeCardTitle(notice.id, copy.noticeStatusLabel(notice.status), maskEmail(notice.recipientEmail), providerLabel);
                const pre = document.createElement('pre');
                pre.className = 'mail-pre';
                pre.textContent =
                    sim.readerMailProvider === 'webhook'
                        ? copy.noticeWebhookText(notice.recipientEmail, notice.articleKey, notice.replierNickname, notice.replyBody, notice.unsubscribeUrl)
                        : copy.noticeMailText(notice.recipientEmail, notice.articleKey, notice.replierNickname, notice.replyBody, notice.unsubscribeUrl);
                card.append(top, pre);
                const targetComment = sim.comments.find((c) => c.id === notice.targetCommentId);
                if (targetComment?.notificationEmail) {
                    const unsubBtn = document.createElement('button');
                    unsubBtn.type = 'button';
                    unsubBtn.className = 'btn btn-sm';
                    unsubBtn.textContent = copy.btnSimulateUnsub;
                    unsubBtn.addEventListener('click', () => {
                        sim.unsubscribeByTarget(notice.targetCommentId);
                        renderAll();
                    });
                    card.appendChild(unsubBtn);
                }
                else {
                    const done = document.createElement('div');
                    done.className = 'muted-sm';
                    done.textContent = copy.unsubDone;
                    card.appendChild(done);
                }
                mailBox.appendChild(card);
            }
        }
    }
    function renderCapacityCalculator() {
        const copy = WORKBENCH_COPY[uiLang];
        const report = computeCapacityBudget(capInputs);
        const setBar = (id, pct) => {
            const el = getEl(id);
            const clamped = Math.min(100, pct);
            el.style.width = `${clamped}%`;
            el.classList.toggle('bar-danger', pct > 100);
            el.classList.toggle('bar-warn', pct > 80 && pct <= 100);
        };
        getEl('cap-effective-v').textContent = copy.capEffectiveVValue(report.effectiveWidgetLoadsV);
        getEl('cap-saved-req').textContent = copy.capSavedReqValue(report.requestsSavedPerDay);
        getEl('cap-saved-reads').textContent = copy.capSavedReadsValue(report.rowsReadSavedPerDay);
        getEl('cap-db-size').textContent = copy.capDbSizeValue(Math.round(report.estimatedDbBytes / 1024), report.estimatedDbUtilizationPct);
        // 1V card
        getEl('cap-1v-req').textContent = `${report.batched1V.workerRequestsPerDay.toLocaleString()} / 100,000 (${report.batched1V.workerRequestUtilizationPct}%)`;
        setBar('bar-1v-req', report.batched1V.workerRequestUtilizationPct);
        getEl('cap-1v-read').textContent = `${report.batched1V.d1RowsReadPerDay.toLocaleString()} / 5,000,000 (${report.batched1V.d1RowsReadUtilizationPct}%)`;
        setBar('bar-1v-read', report.batched1V.d1RowsReadUtilizationPct);
        getEl('cap-1v-write').textContent = `${report.batched1V.d1RowsWrittenPerDay.toLocaleString()} / 100,000 (${report.batched1V.d1RowsWrittenUtilizationPct}%)`;
        setBar('bar-1v-write', report.batched1V.d1RowsWrittenUtilizationPct);
        const badge1v = getEl('badge-1v-status');
        badge1v.textContent = report.batched1V.exceedsFreeTier ? copy.statusExceeds : copy.statusWithin;
        badge1v.className = `status-pill ${report.batched1V.exceedsFreeTier ? 'status-deleted' : 'status-approved'}`;
        // 3V card
        getEl('cap-3v-req').textContent = `${report.naive3V.workerRequestsPerDay.toLocaleString()} / 100,000 (${report.naive3V.workerRequestUtilizationPct}%)`;
        setBar('bar-3v-req', report.naive3V.workerRequestUtilizationPct);
        getEl('cap-3v-read').textContent = `${report.naive3V.d1RowsReadPerDay.toLocaleString()} / 5,000,000 (${report.naive3V.d1RowsReadUtilizationPct}%)`;
        setBar('bar-3v-read', report.naive3V.d1RowsReadUtilizationPct);
        getEl('cap-3v-write').textContent = `${report.naive3V.d1RowsWrittenPerDay.toLocaleString()} / 100,000 (${report.naive3V.d1RowsWrittenUtilizationPct}%)`;
        setBar('bar-3v-write', report.naive3V.d1RowsWrittenUtilizationPct);
        const badge3v = getEl('badge-3v-status');
        badge3v.textContent = report.naive3V.exceedsFreeTier ? copy.statusBreaches : copy.statusWithin;
        badge3v.className = `status-pill ${report.naive3V.exceedsFreeTier ? 'status-deleted' : 'status-approved'}`;
        const warnBox = getEl('cap-warnings-list');
        warnBox.replaceChildren();
        const allWarnings = [...report.naive3V.warnings, ...report.batched1V.warnings];
        if (allWarnings.length === 0) {
            const ok = document.createElement('p');
            ok.className = 'muted-sm';
            ok.textContent = copy.capWarningsOk;
            warnBox.appendChild(ok);
        }
        else {
            for (const w of allWarnings) {
                const div = document.createElement('div');
                div.className = 'warn-line';
                div.textContent = copy.translateCapacityWarning(w);
                warnBox.appendChild(div);
            }
        }
    }
    function renderAll() {
        syncTopUi();
        renderTelemetryAndStats();
        renderModerationDrawer();
        renderCapacityCalculator();
        syncUrlState();
    }
    const switchTab = (next) => {
        activeTab = next;
        syncTopUi();
        if (next === 'capacity')
            renderCapacityCalculator();
        if (next === 'telemetry')
            renderTelemetryAndStats();
        syncUrlState();
    };
    const openDrawer = () => {
        deployModalOpen = false;
        drawerOpen = true;
        renderAll();
    };
    const openDeployModal = () => {
        drawerOpen = false;
        deployModalOpen = true;
        syncTopUi();
        syncUrlState();
    };
    const closeDeployModal = () => {
        deployModalOpen = false;
        syncTopUi();
        syncUrlState();
    };
    async function copySnippet(text) {
        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
            try {
                await navigator.clipboard.writeText(text);
                return;
            }
            catch {
                // Fallback below
            }
        }
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
    }
    // Bind controls
    tabThreadBtn.addEventListener('click', () => switchTab('thread'));
    tabCapacityBtn.addEventListener('click', () => switchTab('capacity'));
    tabTelemetryBtn.addEventListener('click', () => switchTab('telemetry'));
    heroCapacityBtn.addEventListener('click', () => switchTab('capacity'));
    heroTelemetryBtn.addEventListener('click', () => switchTab('telemetry'));
    inspectTelemetryBtn.addEventListener('click', () => switchTab('telemetry'));
    openDeployBtn.addEventListener('click', openDeployModal);
    heroDeployBtn.addEventListener('click', openDeployModal);
    panelDeployBtn.addEventListener('click', openDeployModal);
    deployCloseBtn.addEventListener('click', closeDeployModal);
    deployOverlay.addEventListener('click', (e) => {
        if (e.target === deployOverlay) {
            closeDeployModal();
        }
    });
    document.querySelectorAll('[data-deploy-copy]').forEach((btn) => {
        btn.addEventListener('click', () => {
            const idx = btn.dataset.deployCopy;
            if (!idx)
                return;
            const codeEl = document.getElementById(`deploy-step-${idx}-code`);
            if (!codeEl)
                return;
            void copySnippet(codeEl.textContent ?? '').then(() => {
                btn.dataset.copied = '1';
                btn.textContent = WORKBENCH_COPY[uiLang].deployCopiedBtn;
                window.setTimeout(() => {
                    btn.dataset.copied = '0';
                    btn.textContent = WORKBENCH_COPY[uiLang].deployCopyBtn;
                }, 1800);
            });
        });
    });
    drawerBtn.addEventListener('click', openDrawer);
    heroModerationBtn.addEventListener('click', openDrawer);
    panelModerationBtn.addEventListener('click', openDrawer);
    drawerCloseBtn.addEventListener('click', () => {
        drawerOpen = false;
        syncTopUi();
        syncUrlState();
    });
    drawerOverlay.addEventListener('click', (e) => {
        if (e.target === drawerOverlay) {
            drawerOpen = false;
            syncTopUi();
            syncUrlState();
        }
    });
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            if (deployModalOpen)
                closeDeployModal();
            if (drawerOpen) {
                drawerOpen = false;
                syncTopUi();
                syncUrlState();
            }
        }
    });
    document.querySelectorAll('[data-mod-filter]').forEach((btn) => {
        btn.addEventListener('click', () => {
            const f = btn.dataset.modFilter;
            if (f === 'pending' || f === 'approved' || f === 'all') {
                modFilter = f;
                renderModerationDrawer();
            }
        });
    });
    const switchLanguage = (nextLang) => {
        if (uiLang === nextLang)
            return;
        uiLang = nextLang;
        activeRoute = nextLang;
        renderAll();
    };
    langBtnEn.addEventListener('click', () => switchLanguage('en'));
    langBtnZh.addEventListener('click', () => switchLanguage('zh'));
    routeToggleBtn.addEventListener('click', () => {
        activeRoute = activeRoute === 'zh' ? 'en' : 'zh';
        syncTopUi();
    });
    mailProviderToggleBtn.addEventListener('click', () => {
        sim.readerMailProvider =
            sim.readerMailProvider === 'resend'
                ? 'webhook'
                : sim.readerMailProvider === 'webhook'
                    ? 'none'
                    : 'resend';
        syncTopUi();
        renderModerationDrawer();
        void widget.loadThread();
    });
    rateLimitTestBtn.addEventListener('click', () => {
        void (async () => {
            const seed = createDemoSeedData();
            const targetPath = activeRoute === 'en' ? seed.enPath : seed.zhPath;
            let lastRes = null;
            for (let i = 0; i < COMMENT_RATE_LIMIT_PER_HOUR + 1; i += 1) {
                lastRes = await sim.handleFetch('/api/comments', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        articleKey: targetPath,
                        nickname: `Rate Probe #${i + 1}`,
                        body: `Salted-IP rate limit probe request #${i + 1}`,
                        notifyOnReply: false,
                    }),
                });
                if (lastRes.status === 429) {
                    const payload = (await lastRes.json());
                    rateProbeStatus = {
                        blocked: true,
                        statusCode: 429,
                        message: payload.error ?? 'Rate limit exceeded: max 5 comments/hour.',
                    };
                    break;
                }
            }
            renderAll();
        })();
    });
    rateLimitResetBtn.addEventListener('click', () => {
        sim.resetRateLimits();
        rateProbeStatus = null;
        renderAll();
    });
    themeToggleBtn.addEventListener('click', () => {
        theme = theme === 'light' ? 'dark' : 'light';
        syncTopUi();
        syncUrlState();
    });
    resetDemoBtn.addEventListener('click', () => {
        sim.reset();
        rateProbeStatus = null;
        renderAll();
        void widget.loadThread();
    });
    window.addEventListener('d1-anon:hydrated', () => {
        syncTopUi();
        renderTelemetryAndStats();
    });
    window.addEventListener('d1-anon:like-updated', () => {
        syncTopUi();
        renderTelemetryAndStats();
    });
    widget.addEventListener('d1-anon:submitted', () => renderAll());
    // Wire Capacity Sliders
    const bindSlider = (sliderId, labelId, initial, format, apply) => {
        const input = getEl(sliderId);
        const label = getEl(labelId);
        input.value = String(initial);
        label.textContent = format(initial);
        input.addEventListener('input', () => {
            const num = Number(input.value);
            apply(num);
            label.textContent = format(num);
            renderCapacityCalculator();
        });
    };
    const syncSlidersFromCapInputs = () => {
        getEl('slider-pv').value = String(capInputs.dailyPageviews);
        getEl('val-pv').textContent = capInputs.dailyPageviews.toLocaleString();
        getEl('slider-scroll').value = String(Math.round(capInputs.widgetLoadRate * 100));
        getEl('val-scroll').textContent = `${Math.round(capInputs.widgetLoadRate * 100)}%`;
        getEl('slider-comments').value = String(capInputs.dailyComments);
        getEl('val-comments').textContent = String(capInputs.dailyComments);
        getEl('slider-likes').value = String(capInputs.dailyLikeChanges);
        getEl('val-likes').textContent = String(capInputs.dailyLikeChanges);
        getEl('slider-avg-comments').value = String(capInputs.avgApprovedCommentsPerPost);
        getEl('val-avg-comments').textContent = String(capInputs.avgApprovedCommentsPerPost);
        getEl('slider-posts').value = String(capInputs.totalPosts);
        getEl('val-posts').textContent = String(capInputs.totalPosts);
        getEl('select-cron').value = String(capInputs.cronIntervalMinutes);
    };
    bindSlider('slider-pv', 'val-pv', capInputs.dailyPageviews, (v) => v.toLocaleString(), (v) => {
        capInputs.dailyPageviews = v;
    });
    bindSlider('slider-scroll', 'val-scroll', Math.round(capInputs.widgetLoadRate * 100), (v) => `${v}%`, (v) => {
        capInputs.widgetLoadRate = v / 100;
    });
    bindSlider('slider-comments', 'val-comments', capInputs.dailyComments, (v) => String(v), (v) => {
        capInputs.dailyComments = v;
    });
    bindSlider('slider-likes', 'val-likes', capInputs.dailyLikeChanges, (v) => String(v), (v) => {
        capInputs.dailyLikeChanges = v;
    });
    bindSlider('slider-avg-comments', 'val-avg-comments', capInputs.avgApprovedCommentsPerPost, (v) => String(v), (v) => {
        capInputs.avgApprovedCommentsPerPost = v;
    });
    bindSlider('slider-posts', 'val-posts', capInputs.totalPosts, (v) => String(v), (v) => {
        capInputs.totalPosts = v;
    });
    const cronSelect = getEl('select-cron');
    cronSelect.addEventListener('change', () => {
        capInputs.cronIntervalMinutes = Number(cronSelect.value);
        renderCapacityCalculator();
    });
    document.querySelectorAll('[data-preset]').forEach((btn) => {
        btn.addEventListener('click', () => {
            const p = btn.dataset.preset;
            if (p === 'blog') {
                capInputs.dailyPageviews = 10_000;
                capInputs.widgetLoadRate = 0.35;
                capInputs.dailyComments = 8;
                capInputs.dailyLikeChanges = 25;
                capInputs.avgApprovedCommentsPerPost = 10;
                capInputs.totalPosts = 80;
            }
            else if (p === 'spike') {
                capInputs.dailyPageviews = 65_000;
                capInputs.widgetLoadRate = 0.6;
                capInputs.dailyComments = 25;
                capInputs.dailyLikeChanges = 90;
                capInputs.avgApprovedCommentsPerPost = 15;
                capInputs.totalPosts = 140;
            }
            else if (p === 'viral') {
                capInputs.dailyPageviews = 140_000;
                capInputs.widgetLoadRate = 0.55;
                capInputs.dailyComments = 120;
                capInputs.dailyLikeChanges = 450;
                capInputs.avgApprovedCommentsPerPost = 28;
                capInputs.totalPosts = 200;
            }
            document.querySelectorAll('[data-preset]').forEach((b) => {
                b.classList.toggle('btn-primary', b === btn);
            });
            syncSlidersFromCapInputs();
            renderCapacityCalculator();
        });
    });
    renderAll();
}
if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => initWorkbench());
    }
    else {
        initWorkbench();
    }
}
