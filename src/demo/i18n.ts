export type WorkbenchLocale = 'en' | 'zh';

export interface DeployStepCopy {
  stepNumber: string;
  title: string;
  summary: string;
  code: string;
}

export interface WorkbenchCopy {
  htmlLang: string;
  pageTitle: string;
  brandTitle: string;
  versionPill: string;
  navAria: string;
  tabThread: string;
  tabCapacity: string;
  tabTelemetry: string;
  openDeployBtn: string;
  openModerationBtn: string;
  langBtnEnLabel: string;
  langBtnZhLabel: string;
  langSwitchAria: string;
  themeLight: string;
  themeDark: string;
  // Hero onboarding
  heroEyebrow: string;
  heroHeadline: string;
  heroSubheadline: string;
  heroDeployCta: string;
  heroModerationCta: string;
  heroCapacityCta: string;
  heroTelemetryCta: string;
  stepsTitle: string;
  step1Cmd: string;
  step1Desc: string;
  step2Cmd: string;
  step2Desc: string;
  step3Cmd: string;
  step3Desc: string;
  crossLinkPrefix: string;
  crossLinkName: string;
  crossLinkSuffix: string;
  // Realistic blog embed preview
  blogMastheadSite: string;
  blogMastheadSection: string;
  blogMetaAuthor: string;
  blogMetaDate: string;
  blogMetaReadTime: string;
  postTitle: string;
  postSubtitle: string;
  postExcerptP1: string;
  postExcerptP2: string;
  discussionDivider: string;
  likeBarLead: string;
  // Right column: Cloudflare D1 Edge Workshop & Moderation
  controlsAria: string;
  controlsTitle: string;
  deployCardTitle: string;
  deployCardDesc: string;
  deployCardBtn: string;
  modBoxTitle: string;
  modBoxEmpty: string;
  modBoxSummary: (pendingCount: number) => string;
  modBoxMorePending: (extra: number) => string;
  modBoxBtn: string;
  routeControlTitle: string;
  routeToggleZh: string;
  routeToggleEn: string;
  canonicalKeyLabel: string;
  mailControlTitle: string;
  mailToggleResend: string;
  mailToggleWebhook: string;
  mailToggleNone: string;
  mailHintResend: string;
  mailHintWebhook: string;
  mailHintNone: string;
  rateLimitTitle: string;
  rateLimitDesc: (cUsed: number, cLimit: number, lUsed: number, lLimit: number) => string;
  rateLimitTestBtn: string;
  rateLimitResetBtn: string;
  rateLimitStatusIdle: string;
  rateLimitStatusBlocked: (statusCode: number, errorMsg: string) => string;
  guaranteesTitle: string;
  guarantees: [string, string, string, string];
  inspectTelemetryBtn: string;
  // Deploy Guide Modal
  deployModalAria: string;
  deployModalTitle: string;
  deployModalSubtitle: string;
  deployModalClose: string;
  deployCopyBtn: string;
  deployCopiedBtn: string;
  deploySteps: [DeployStepCopy, DeployStepCopy, DeployStepCopy, DeployStepCopy];
  deployModalFooterNote: string;
  // Capacity Calculator
  capEffectiveVLabel: string;
  capSavedReqLabel: string;
  capSavedReadsLabel: string;
  capDbSizeLabel: string;
  capEffectiveVValue: (v: number) => string;
  capSavedReqValue: (req: number) => string;
  capSavedReadsValue: (rows: number) => string;
  capDbSizeValue: (kb: number, pct: number) => string;
  capAssumptionsTitle: string;
  presetBlog: string;
  presetSpike: string;
  presetViral: string;
  sliderPv: string;
  sliderScroll: string;
  sliderComments: string;
  sliderLikes: string;
  sliderAvgComments: string;
  sliderPosts: string;
  sliderCron: string;
  cron0: string;
  cron5: string;
  cron1: string;
  cron15: string;
  card1vTitle: string;
  card1vDesc: string;
  card3vTitle: string;
  card3vDesc: string;
  meterWorkerReq: string;
  meterRowsRead: string;
  meterRowsWritten: string;
  statusWithin: string;
  statusExceeds: string;
  statusBreaches: string;
  capWarningsTitle: string;
  capWarningsIntro: string;
  capWarningsOk: string;
  translateCapacityWarning: (warning: string) => string;
  // Developer SQL & Telemetry Tab
  telAria: string;
  telPanelTitle: string;
  telPanelSubtitle: string;
  kpiBatchCalls: string;
  kpiStmts: string;
  kpiApprovedPending: string;
  kpiRateStatus: string;
  telTablesLabel: string;
  telIndexTitle: string;
  telIndexDesc: string;
  telTraceTitle: string;
  telWaiting: string;
  telModeLabel: (mode: 'batch (1V)' | 'write' | 'cron') => string;
  telStmtsUnit: (count: number) => string;
  // Moderation Drawer
  drawerAria: string;
  drawerTitle: string;
  drawerSubtitle: string;
  drawerClose: string;
  filterPending: string;
  filterApproved: string;
  filterAll: string;
  resetDemo: string;
  queueTitle: string;
  queueEmpty: (filter: 'pending' | 'approved' | 'all') => string;
  statusPending: string;
  statusApproved: string;
  statusTombstone: string;
  optInPrefix: string;
  replyToNote: (replyToId: string, parentId: string | null) => string;
  btnApprove: string;
  btnReject: string;
  btnTombstone: string;
  btnDeletePrune: string;
  btnCascadePurge: string;
  mailInspectorTitle: string;
  ownerAlertTitle: string;
  ownerAlertTransport: string;
  ownerAlertSubjectLine: (articleKey: string) => string;
  ownerAlertAuthorLine: (nickname: string, commentId: string) => string;
  ownerAlertBodyLine: (body: string) => string;
  noticesQueueTitle: (count: number) => string;
  btnFlushCron: string;
  noticesEmptyHint: string;
  noticeCardTitle: (
    id: number,
    statusLabel: string,
    maskedEmail: string | null,
    providerLabel: string,
  ) => string;
  noticeStatusLabel: (status: string) => string;
  noticeMailText: (
    recipientEmail: string,
    articleKey: string,
    replierNickname: string,
    replyBody: string,
    unsubscribeUrl: string,
  ) => string;
  noticeWebhookText: (
    recipientEmail: string,
    articleKey: string,
    replierNickname: string,
    replyBody: string,
    unsubscribeUrl: string,
  ) => string;
  btnSimulateUnsub: string;
  unsubDone: string;
  drawerTelemetryTitle: string;
}

const DEPLOY_CODE_D1 = `npx wrangler d1 create d1_anon_comments
npx wrangler d1 migrations apply d1_anon_comments --remote
# Or execute the initial schema directly:
npx wrangler d1 execute d1_anon_comments --remote --file=migrations/0001_init.sql`;

const DEPLOY_CODE_TOML = `name = "d1-anon-comments-worker"
main = "src/worker/index.ts"
compatibility_date = "2026-12-01"

[[d1_databases]]
binding = "DB"
database_name = "d1_anon_comments"
database_id = "<YOUR_D1_DATABASE_ID>"
migrations_dir = "migrations"

[vars]
SITE_PUBLIC_ORIGIN = "https://your-site.com"
ALLOWED_ORIGINS = "https://your-site.com"
ARTICLE_LOCALES = "en"
READER_MAIL_PROVIDER = "none"`;

const DEPLOY_CODE_ASTRO = `---
// src/components/Comments.astro (works in Astro output: 'static')
import AnonComments from 'd1-anon-comments/astro';

interface Props {
  slug: string;
}
const { slug } = Astro.props;
---
<AnonComments
  apiBase="https://comments.your-site.com"
  articleKey={slug}
  locales="en"
  locale="zh-CN"
  showArticleLike
/>

<!-- In your astro-fourfold post layout: -->
<Comments slug={slug} />`;

const DEPLOY_CODE_SECRETS = `npx wrangler secret put ADMIN_TOKEN
npx wrangler secret put IP_HASH_SALT
# Optional alias also accepted by the Worker:
# npx wrangler secret put IP_SALT
# Recommended when reader reply notifications are enabled:
npx wrangler secret put UNSUBSCRIBE_SECRET`;

export const WORKBENCH_COPY: Record<WorkbenchLocale, WorkbenchCopy> = {
  en: {
    htmlLang: 'en',
    pageTitle: 'd1-anon-comments — Cloudflare D1 Anonymous Comments & Likes Workshop',
    brandTitle: 'd1-anon-comments',
    versionPill: 'v1.2.0 · Cloudflare D1',
    navAria: 'Workbench Views',
    tabThread: 'Blog Embed Demo',
    tabCapacity: 'Free-Tier Capacity',
    tabTelemetry: 'SQL & Batch Trace',
    openDeployBtn: 'Deploy Guide',
    openModerationBtn: 'Moderation',
    langBtnEnLabel: 'EN',
    langBtnZhLabel: '中文',
    langSwitchAria: 'Interface Language',
    themeLight: 'Light',
    themeDark: 'Dark',

    heroEyebrow: 'Cloudflare Edge Workshop · Zero-Login · Astro Static Ready',
    heroHeadline:
      'Drop-in zero-login anonymous comments & likes for Astro / static blogs on Cloudflare D1 Free Tier',
    heroSubheadline:
      'Plain-text XSS-safe Web Component (~8.5 KB gzipped), single-request 1V DB.batch hydration, salted-IP rate limits, and $0 owner alerts.',
    heroDeployCta: 'Deploy to Your Astro / Cloudflare Site',
    heroModerationCta: 'Open Moderation Drawer',
    heroCapacityCta: 'Free-Tier Capacity Calculator',
    heroTelemetryCta: 'SQL & Batch Trace',
    stepsTitle: '3-Step Edge Integration',
    step1Cmd: '1. npx wrangler d1 create + migrate',
    step1Desc: 'Create your D1 database and apply migrations/0001_init.sql with 3 composite indexes.',
    step2Cmd: '2. bind D1 in wrangler.toml + secrets',
    step2Desc: 'Bind DB and set ADMIN_TOKEN + IP_HASH_SALT (or IP_SALT) for salted rate limits.',
    step3Cmd: '3. drop <Comments slug={slug} />',
    step3Desc: "Mounts cleanly in astro-fourfold (output: 'static'), GitHub Pages, or plain HTML.",
    crossLinkPrefix:
      'Need mid/large-scale UGC moderation, dual-zone lexicons, and Search/AI retraction architecture? See ',
    crossLinkName: 'comment-101-engine',
    crossLinkSuffix: '.',

    blogMastheadSite: 'liyuk.com',
    blogMastheadSection: 'Field Notes · Static Astro Embed',
    blogMetaAuthor: 'By Liyuk',
    blogMetaDate: 'Oct 28, 2026',
    blogMetaReadTime: '6 min read',
    postTitle: 'Building an Anonymous Comments MVP with AI: Think It Through, Then Build It',
    postSubtitle:
      'Both /writing/... and /en/writing/... normalize to one canonical article_key, sharing the same D1 discussion and likes.',
    postExcerptP1:
      'Static blogs hosted on GitHub Pages or Cloudflare Pages stay fast and cheap, yet Giscus forces every reader through GitHub OAuth before leaving a short note or heart. Since Cusdis was archived, a lightweight plain-text D1 Worker fills that gap without running a persistent VPS.',
    postExcerptP2:
      'The entire thread below—root comments, two-level replies, approved count, article likes, and comment likes—hydrates in one env.DB.batch([...]) call, while the standalone like button syncs over a single DOM event.',
    discussionDivider: 'Embedded Reader Discussion',
    likeBarLead: 'Standalone <d1-article-like> syncs via d1-anon:hydrated (0 extra reads):',

    controlsAria: 'Cloudflare D1 Edge Workshop and Moderation Controls',
    controlsTitle: 'Cloudflare D1 Workshop',
    deployCardTitle: 'Deploy to Your Astro / Cloudflare Site',
    deployCardDesc:
      'Copy-ready D1 SQL migration, wrangler.toml binding, astro-fourfold <Comments slug={slug} /> snippet, and Wrangler secret commands.',
    deployCardBtn: 'Open Copy-Ready Deploy Guide →',
    modBoxTitle: 'Pending Moderation Queue',
    modBoxEmpty:
      'All comments reviewed! Submit a new comment on the left to test the pending → approved gate.',
    modBoxSummary: (pendingCount) =>
      `${pendingCount} comment${pendingCount === 1 ? '' : 's'} waiting for owner approval before appearing publicly.`,
    modBoxMorePending: (extra) => `+${extra} more pending item${extra === 1 ? '' : 's'} in drawer`,
    modBoxBtn: 'Open Moderation & Mail Drawer',
    routeControlTitle: 'Bilingual Canonical Route Check',
    routeToggleZh: 'Simulated Route: /writing/... (Default)',
    routeToggleEn: 'Simulated Route: /en/writing/... (Locale)',
    canonicalKeyLabel: 'Canonical article_key:',
    mailControlTitle: 'Reader Reply Notification Transport',
    mailToggleResend: 'Reply Transport: Resend (Email Opt-In)',
    mailToggleWebhook: 'Reply Transport: Webhook (JSON Preview)',
    mailToggleNone: 'Reply Transport: None ($0 CF Free)',
    mailHintResend:
      'Opt-in email checkbox is shown in the widget; owner alerts remain on free send_email.',
    mailHintWebhook:
      'Enqueued replies dispatch signed JSON payloads to READER_MAIL_WEBHOOK_URL on cron flush.',
    mailHintNone:
      'The widget auto-hides the reply email checkbox so readers never leave unserviceable emails.',
    rateLimitTitle: 'Salted-IP Rate Limit Probe',
    rateLimitDesc: (cUsed, cLimit, lUsed, lLimit) =>
      `Active salted SHA-256 buckets: ${cUsed}/${cLimit} comments/hr · ${lUsed}/${lLimit} likes/min`,
    rateLimitTestBtn: 'Test 429 Rate Limit',
    rateLimitResetBtn: 'Reset Buckets',
    rateLimitStatusIdle: 'Submit comments or click Test 429 Rate Limit to trigger HTTP 429.',
    rateLimitStatusBlocked: (statusCode, errorMsg) => `HTTP ${statusCode} — ${errorMsg}`,
    guaranteesTitle: 'Edge Workshop Guarantees',
    guarantees: [
      'Plain-text DOM .textContent rendering — zero HTML/Markdown XSS surface',
      'Moderation-first (pending → approved) + [deleted] parent tombstoning',
      '1V single env.DB.batch([...]) load + d1-anon:hydrated event sync',
      'Salted SHA-256 IP-hash rate limits (5 comments/hr, 5 likes/min)',
    ],
    inspectTelemetryBtn: 'Inspect Worker SQL & 1V Batch Trace →',

    deployModalAria: 'Deploy to Your Astro or Cloudflare Site Guide',
    deployModalTitle: 'Deploy to Your Astro / Cloudflare Site',
    deployModalSubtitle:
      'Copy each step into your terminal or repository to run zero-login comments on Cloudflare Workers + D1 Free Tier.',
    deployModalClose: 'Close',
    deployCopyBtn: 'Copy',
    deployCopiedBtn: 'Copied ✓',
    deploySteps: [
      {
        stepNumber: 'Step 1',
        title: 'Create D1 Database & Apply Schema',
        summary:
          'Provision d1_anon_comments and run migrations/0001_init.sql to create comments, likes, rate_limits, reply_notices, triggers, and 3 composite indexes.',
        code: DEPLOY_CODE_D1,
      },
      {
        stepNumber: 'Step 2',
        title: 'Bind D1 in wrangler.toml',
        summary:
          'Paste the D1 binding and public origin vars into wrangler.toml (or see packages/astro/wrangler.jsonc.example for JSONC).',
        code: DEPLOY_CODE_TOML,
      },
      {
        stepNumber: 'Step 3',
        title: 'Add <Comments slug={slug} /> to astro-fourfold',
        summary:
          "Drop this wrapper into your Astro static post layout (output: 'static' preserved — zero SSR adapter required).",
        code: DEPLOY_CODE_ASTRO,
      },
      {
        stepNumber: 'Step 4',
        title: 'Configure Wrangler Secrets (ADMIN_TOKEN & IP_SALT / IP_HASH_SALT)',
        summary:
          'Store moderation auth and salted IP-hashing secrets outside version control before deploying your Worker.',
        code: DEPLOY_CODE_SECRETS,
      },
    ],
    deployModalFooterNote:
      'Need to import existing GitHub Discussions? Run `npx d1-anon-comments migrate:giscus --input export.json --out seed.sql`.',

    capEffectiveVLabel: 'Effective Widget Loads (V/day)',
    capSavedReqLabel: 'Requests Saved by 1V Batching',
    capSavedReadsLabel: 'D1 Rows Read Saved by Indexes',
    capDbSizeLabel: '1-Year D1 Storage Estimate',
    capEffectiveVValue: (v) => `${v.toLocaleString()} loads/day`,
    capSavedReqValue: (req) => `-${req.toLocaleString()} Worker req/day`,
    capSavedReadsValue: (rows) => `-${rows.toLocaleString()} D1 rows_read/day`,
    capDbSizeValue: (kb, pct) => `${kb.toLocaleString()} KB (${pct}% of 500 MB)`,
    capAssumptionsTitle: 'Traffic & Workload Assumptions',
    presetBlog: 'Personal Blog (10k PV)',
    presetSpike: 'Traffic Spike (65k PV)',
    presetViral: 'Viral Day (140k PV)',
    sliderPv: 'Daily Pageviews',
    sliderScroll: 'Scroll-to-Comments Rate (V / PV)',
    sliderComments: 'Daily New Comments (C)',
    sliderLikes: 'Daily Like Toggles (L)',
    sliderAvgComments: 'Avg Approved Comments / Post',
    sliderPosts: 'Published Posts',
    sliderCron: 'Cron Queue Interval (O)',
    cron0: 'Disabled (0 req/day — owner-only alerts)',
    cron5: 'Every 5 minutes (288 req/day)',
    cron1: 'Every 1 minute (1,440 req/day)',
    cron15: 'Every 15 minutes (96 req/day)',
    card1vTitle: 'Batched 1V (env.DB.batch)',
    card1vDesc: 'R = 1V + C + L + O + 3 composite D1 indexes',
    card3vTitle: 'Naive 3V (Unbatched)',
    card3vDesc: 'R = 3V + C + L + O + unindexed COUNT(*) scans',
    meterWorkerReq: 'Worker Req / Day (100k cap)',
    meterRowsRead: 'D1 Rows Read / Day (5M cap)',
    meterRowsWritten: 'D1 Rows Written / Day (100k cap)',
    statusWithin: 'WITHIN FREE TIER',
    statusExceeds: 'EXCEEDS FREE TIER',
    statusBreaches: 'BREACHES FREE TIER',
    capWarningsTitle: 'Quota Warnings & Why 1V Matters',
    capWarningsIntro:
      'Cloudflare Workers Free counts Cache API hits toward the 100,000 req/day cap. Collapsing comments, replies, approved total, article likes, and comment likes into one env.DB.batch([...]) call plus the shared d1-anon:hydrated browser event triples free-tier traffic headroom compared to naive 3V endpoints.',
    capWarningsOk:
      'Both configurations stay under Cloudflare Free Tier limits at this traffic level.',
    translateCapacityWarning: (w) => w,

    telAria: 'Developer SQL and Batch Telemetry',
    telPanelTitle: 'Developer SQL & Batch Telemetry',
    telPanelSubtitle:
      'Inspect how every comment load, submission, like toggle, and moderation action maps to Cloudflare D1 queries and composite index scans.',
    kpiBatchCalls: 'DB.batch Calls (1V Reads)',
    kpiStmts: 'Statements Executed',
    kpiApprovedPending: 'Approved / Pending',
    kpiRateStatus: 'IP Hash Limits (hr / min)',
    telTablesLabel: 'D1 Tables:',
    telIndexTitle: '1V Hydration Query Plan',
    telIndexDesc:
      'GET /api/comments runs 5 SQL statements in 1 env.DB.batch([...]) call against idx_comments_article_status_created, idx_comments_thread_replies, and idx_likes_article_target.',
    telTraceTitle: 'Live SQL & Batch Execution Trace',
    telWaiting: 'Waiting for Worker API traffic...',
    telModeLabel: (mode) => mode,
    telStmtsUnit: (count) => `${count} stmts`,

    drawerAria: 'Owner Moderation Drawer',
    drawerTitle: 'Owner Moderation Drawer',
    drawerSubtitle:
      'Moderation-first (pending → approved), orphan-safe deletion, and split mail / webhook inspector',
    drawerClose: 'Close',
    filterPending: 'Pending',
    filterApproved: 'Approved',
    filterAll: 'All',
    resetDemo: 'Reset Demo Thread',
    queueTitle: 'Moderation Queue',
    queueEmpty: (filter) => `No comments in "${filter}" queue.`,
    statusPending: 'pending',
    statusApproved: 'approved',
    statusTombstone: 'tombstone',
    optInPrefix: 'opt-in',
    replyToNote: (replyToId, parentId) =>
      `Reply to comment ${replyToId} (parent: ${parentId ?? 'none'})`,
    btnApprove: 'Approve & Publish',
    btnReject: 'Reject & Delete',
    btnTombstone: 'Tombstone ([deleted])',
    btnDeletePrune: 'Delete & Prune Likes',
    btnCascadePurge: 'Cascade Purge Thread',
    mailInspectorTitle: 'Split Mail / Webhook Transports & HMAC Unsubscribe Inspector',
    ownerAlertTitle: 'Owner Alert',
    ownerAlertTransport: 'Cloudflare send_email binding ($0 free -> owner@example.com)',
    ownerAlertSubjectLine: (articleKey) =>
      `Subject: [d1-anon-comments] Pending comment on ${articleKey}`,
    ownerAlertAuthorLine: (nickname, commentId) => `Author: ${nickname} (${commentId})`,
    ownerAlertBodyLine: (body) => `Body: ${body}`,
    noticesQueueTitle: (count) => `Reader Reply Notification Queue (${count})`,
    btnFlushCron: 'Run Cron Flush (*/5)',
    noticesEmptyHint:
      "No reply notices queued yet. Approve Kenji T.'s pending reply above to fire the D1 AFTER UPDATE trigger and generate a signed unsubscribe email or webhook payload.",
    noticeCardTitle: (id, statusLabel, maskedEmail, providerLabel) =>
      `Notice #${id} · ${providerLabel} · status=${statusLabel} · to=${maskedEmail ?? '***'}`,
    noticeStatusLabel: (status) => status,
    noticeMailText: (recipientEmail, articleKey, replierNickname, replyBody, unsubscribeUrl) =>
      `To: ${recipientEmail}\n` +
      `Subject: New reply to your comment on ${articleKey}\n` +
      `Body: ${replierNickname} replied: "${replyBody}"\n` +
      `HMAC-SHA256 Unsubscribe URL:\n${unsubscribeUrl}`,
    noticeWebhookText: (recipientEmail, articleKey, replierNickname, replyBody, unsubscribeUrl) =>
      `POST https://hooks.your-site.com/d1-reply-notify\n` +
      JSON.stringify(
        {
          event: 'reply_notice',
          to: recipientEmail,
          articleKey,
          replierNickname,
          replyBody,
          unsubscribeUrl,
        },
        null,
        2,
      ),
    btnSimulateUnsub: 'Simulate Reader Clicking Unsubscribe Link',
    unsubDone:
      'Unsubscribed: notification_email wiped to NULL and pending notices cancelled.',
    drawerTelemetryTitle: 'Worker env.DB.batch SQL Telemetry',
  },

  zh: {
    htmlLang: 'zh-CN',
    pageTitle: 'd1-anon-comments — Cloudflare D1 静态博客匿名评论与点赞工作坊',
    brandTitle: 'd1-anon-comments',
    versionPill: 'v1.2.0 · Cloudflare D1',
    navAria: '工作台视图切换',
    tabThread: '博客嵌入预览',
    tabCapacity: '免费额度测算',
    tabTelemetry: 'SQL 与批处理追踪',
    openDeployBtn: '接入我的博客',
    openModerationBtn: '站主审核',
    langBtnEnLabel: 'EN',
    langBtnZhLabel: '中文',
    langSwitchAria: '切换界面语言',
    themeLight: '浅色',
    themeDark: '深色',

    heroEyebrow: 'Cloudflare 边缘工作坊 · 零登录 · 适配 Astro 纯静态构建',
    heroHeadline: '5 分钟给 Astro 静态博客加上零登录匿名评论与点赞（Cloudflare D1 免费版直出）',
    heroSubheadline:
      '零第三方运行时依赖（约 8.5 KB gzipped 组件），纯文本防 XSS 渲染，1V 单批读取、加盐 IP 限流与 $0 站主邮件提醒。',
    heroDeployCta: '接入我的博客 / 部署指南',
    heroModerationCta: '打开站主审核抽屉',
    heroCapacityCta: '免费额度测算',
    heroTelemetryCta: 'SQL 与批处理追踪',
    stepsTitle: '三步边缘接入概览',
    step1Cmd: '1. npx wrangler d1 create + migrate',
    step1Desc: '创建 D1 数据库并执行 migrations/0001_init.sql（含 4 张表与 3 个复合索引）。',
    step2Cmd: '2. 配置 wrangler.toml 与 Secret',
    step2Desc: '绑定 DB 数据库并设置 ADMIN_TOKEN 与 IP_HASH_SALT（支持 IP_SALT 别名）。',
    step3Cmd: '3. 插入 <Comments slug={slug} />',
    step3Desc: "即插即用于 astro-fourfold（output: 'static'）、GitHub Pages 或任意静态站点。",
    crossLinkPrefix: '需要中大型 UGC 内容审核、双区词库与搜索/AI 撤回架构？请参阅 ',
    crossLinkName: 'comment-101-engine',
    crossLinkSuffix: '。',

    blogMastheadSite: 'liyuk.com',
    blogMastheadSection: '现场笔记 · Astro 静态文章嵌入预览',
    blogMetaAuthor: '作者 Liyuk',
    blogMetaDate: '2026 年 10 月 28 日',
    blogMetaReadTime: '阅读约 6 分钟',
    postTitle: '用 AI 做匿名评论 MVP：先想清楚，再让它实现',
    postSubtitle:
      '中文主路由与 /en/ 路由规范化为同一个 article_key，共用一套 D1 评论与点赞数据。',
    postExcerptP1:
      '放在 GitHub Pages 或 Cloudflare Pages 上的静态博客轻快省心，但 Giscus 会把每位只想留句短评或点个赞的读者拦在 GitHub OAuth 登录门外。Cusdis 归档之后，一个只渲染纯文本的 D1 Worker 正好补上这块空白，还不用维护常驻 VPS。',
    postExcerptP2:
      '下方整套讨论区——包括主评论、两层回复、已审核总数、文章点赞与评论点赞——全部折叠在 1 次 env.DB.batch([...]) 调用里，独立文章点赞按钮再通过单个浏览器事件同步。',
    discussionDivider: '文末嵌入式评论区',
    likeBarLead: '独立 <d1-article-like> 按钮通过 d1-anon:hydrated 同步（0 次额外读取）：',

    controlsAria: 'Cloudflare D1 工作坊与审核控制台',
    controlsTitle: 'Cloudflare D1 边缘控制台',
    deployCardTitle: '接入我的博客 / 部署指南',
    deployCardDesc:
      '一键复制 D1 建库与建表命令、wrangler.toml 绑定配置、astro-fourfold <Comments slug={slug} /> 组件及 Wrangler Secret 命令。',
    deployCardBtn: '打开一键复制部署指南 →',
    modBoxTitle: '待审核评论队列',
    modBoxEmpty: '待审队列已清空！可在左侧提交一条新评论，体验「先审后发」流程。',
    modBoxSummary: (pendingCount) =>
      `当前有 ${pendingCount} 条匿名评论等待站主审核通过后公开显示。`,
    modBoxMorePending: (extra) => `抽屉内另有 ${extra} 条待审核记录`,
    modBoxBtn: '打开站主审核与邮件抽屉',
    routeControlTitle: '双语路径归一化验证',
    routeToggleZh: '模拟页面路由：/writing/...（默认主路径）',
    routeToggleEn: '模拟页面路由：/en/writing/...（英文子路径）',
    canonicalKeyLabel: '归一化 article_key：',
    mailControlTitle: '读者回复通知通道模式',
    mailToggleResend: '读者通知：Resend 邮件（已开启勾选）',
    mailToggleWebhook: '读者通知：Webhook 回调（JSON 预览）',
    mailToggleNone: '读者通知：关闭（$0 免费版模式）',
    mailHintResend: '评论框显示回复通知勾选项；站主新评论提醒仍走免费的 send_email。',
    mailHintWebhook: '定时任务触发时向 READER_MAIL_WEBHOOK_URL 推送带退订链接的 JSON 载荷。',
    mailHintNone: '评论框自动隐藏邮箱勾选项，避免收集免费版无法外发的读者邮箱。',
    rateLimitTitle: '加盐 IP 哈希限流测试',
    rateLimitDesc: (cUsed, cLimit, lUsed, lLimit) =>
      `当前加盐 SHA-256 计数桶：评论 ${cUsed}/${cLimit} 次/小时 · 点赞 ${lUsed}/${lLimit} 次/分钟`,
    rateLimitTestBtn: '触发 429 限流测试',
    rateLimitResetBtn: '重置计数桶',
    rateLimitStatusIdle: '提交评论或点击「触发 429 限流测试」，实时验证加盐 IP 频次拦截。',
    rateLimitStatusBlocked: (statusCode, errorMsg) => `HTTP ${statusCode} 已拦截 — ${errorMsg}`,
    guaranteesTitle: '边缘工作坊内置保障',
    guarantees: [
      '纯文本 .textContent 渲染 — 彻底杜绝 HTML / Markdown XSS 注入面',
      '先审后发（待审核 → 已通过）与 [已删除] 父评论墓碑保留上下文',
      '单次 env.DB.batch([...]) 1V 加载 + d1-anon:hydrated 事件同步点赞',
      '加盐 SHA-256 IP 哈希限流（每小时 5 条评论、每分钟 5 次点赞）',
    ],
    inspectTelemetryBtn: '查看 Worker SQL 与 1V 批处理追踪 →',

    deployModalAria: '接入我的博客部署指南弹窗',
    deployModalTitle: '接入我的博客 / Astro + Cloudflare D1 部署指南',
    deployModalSubtitle:
      '按以下 4 步一键复制命令与代码，即可在 Cloudflare Workers + D1 免费版上线零登录评论区。',
    deployModalClose: '关闭',
    deployCopyBtn: '复制',
    deployCopiedBtn: '已复制 ✓',
    deploySteps: [
      {
        stepNumber: '第 1 步',
        title: '创建 D1 数据库并初始化 SQL 表结构',
        summary:
          '创建 d1_anon_comments 数据库并执行 migrations/0001_init.sql，一次性建好 4 张表、清理触发器与 3 个复合索引。',
        code: DEPLOY_CODE_D1,
      },
      {
        stepNumber: '第 2 步',
        title: '在 wrangler.toml 中绑定 D1 数据库',
        summary:
          '将 D1 绑定与公开站点变量写入 wrangler.toml（偏好 JSONC 可参考 packages/astro/wrangler.jsonc.example）。',
        code: DEPLOY_CODE_TOML,
      },
      {
        stepNumber: '第 3 步',
        title: '在 astro-fourfold 中接入 <Comments slug={slug} />',
        summary:
          "将组件放入 Astro 静态文章布局即可生效，全程保持 output: 'static' 纯静态输出，无需 SSR 适配器。",
        code: DEPLOY_CODE_ASTRO,
      },
      {
        stepNumber: '第 4 步',
        title: '写入 ADMIN_TOKEN 与 IP_HASH_SALT（IP_SALT）密钥',
        summary:
          '使用 Wrangler Secret 保管站主审核令牌与 IP 加盐哈希密钥，避免敏感配置进入代码仓库。',
        code: DEPLOY_CODE_SECRETS,
      },
    ],
    deployModalFooterNote:
      '需要迁移历史 GitHub Discussions / Giscus 评论？运行 `npx d1-anon-comments migrate:giscus --input export.json --out seed.sql`。',

    capEffectiveVLabel: '有效组件加载量（V / 天）',
    capSavedReqLabel: '1V 批处理每日节省请求',
    capSavedReadsLabel: '复合索引每日节省行读取',
    capDbSizeLabel: '1 年期 D1 存储估算',
    capEffectiveVValue: (v) => `${v.toLocaleString()} 次加载/天`,
    capSavedReqValue: (req) => `-${req.toLocaleString()} 次 Worker 请求/天`,
    capSavedReadsValue: (rows) => `-${rows.toLocaleString()} 行 D1 读取/天`,
    capDbSizeValue: (kb, pct) => `${kb.toLocaleString()} KB（占 500 MB 的 ${pct}%）`,
    capAssumptionsTitle: '流量与负载参数假设',
    presetBlog: '个人博客（1 万 PV）',
    presetSpike: '流量突发（6.5 万 PV）',
    presetViral: '爆款单日（14 万 PV）',
    sliderPv: '日均页面浏览量（PV）',
    sliderScroll: '滚动到评论区比例（V / PV）',
    sliderComments: '每日新增评论数（C）',
    sliderLikes: '每日点赞切换次数（L）',
    sliderAvgComments: '单篇文章平均已审核评论数',
    sliderPosts: '已发布文章总数',
    sliderCron: '定时邮件队列间隔（O）',
    cron0: '关闭（0 次/天 — 仅站主提醒）',
    cron5: '每 5 分钟（288 次/天）',
    cron1: '每 1 分钟（1,440 次/天）',
    cron15: '每 15 分钟（96 次/天）',
    card1vTitle: '1V 批处理方案（env.DB.batch）',
    card1vDesc: 'R = 1V + C + L + O，配合 3 个 D1 复合索引',
    card3vTitle: '未合并 3V 朴素方案',
    card3vDesc: 'R = 3V + C + L + O，叠加无索引 COUNT(*) 全表扫描',
    meterWorkerReq: 'Worker 每日请求数（上限 10 万）',
    meterRowsRead: 'D1 每日读取行数（上限 500 万）',
    meterRowsWritten: 'D1 每日写入行数（上限 10 万）',
    statusWithin: '免费额度内',
    statusExceeds: '超出免费额度',
    statusBreaches: '已撞穿限额',
    capWarningsTitle: '额度告警与 1V 批处理原理',
    capWarningsIntro:
      'Cloudflare Workers 免费版会把 Cache API 命中同样计入每日 100,000 次请求上限。将主评论、回复、总数、文章点赞与评论点赞合并为单次 env.DB.batch([...]) 调用，并由 d1-anon:hydrated 事件同步独立点赞按钮，可将免费版承载上限提升至未合并 3V 方案的 3 倍。',
    capWarningsOk: '当前流量假设下，两种方案均未超出 Cloudflare 免费版每日限额。',
    translateCapacityWarning: (w) => {
      if (w.includes('Batched 1V Worker requests exceed 100,000')) {
        return '1V 批处理方案的 Worker 日请求数已超出 100,000 次免费限额。';
      }
      if (w.includes('Batched 1V Worker requests exceed 80%')) {
        return '1V 批处理方案的 Worker 日请求数已超过每日免费额度的 80%。';
      }
      if (w.includes('D1 rows_read exceeds 5,000,000')) {
        return 'D1 每日读取行数已超出 5,000,000 行免费限额。';
      }
      if (w.includes('D1 rows_written exceeds 100,000')) {
        return 'D1 每日写入行数已超出 100,000 行免费限额。';
      }
      if (w.includes('Naive 3V requests exceed 100,000')) {
        return '未合并 3V 方案的 Worker 日请求数已超出 100,000 次免费限额（Workers Cache 命中同样计入额度！）。';
      }
      if (w.includes('Naive unindexed/unbatched scans exceed 5,000,000')) {
        return '未建索引/未批处理的 3V 扫表每日 D1 读取行数已超出 5,000,000 行免费限额。';
      }
      return w;
    },

    telAria: '开发者 SQL 与批处理遥测',
    telPanelTitle: '开发者 SQL 与批处理遥测',
    telPanelSubtitle:
      '实时追踪评论加载、提交、点赞与审核操作对应的 Cloudflare D1 批处理语句、复合索引命中与读写行数。',
    kpiBatchCalls: 'DB.batch 调用次数（1V 读取）',
    kpiStmts: '累计执行 SQL 语句数',
    kpiApprovedPending: '已通过 / 待审核',
    kpiRateStatus: 'IP 哈希限流（每小时评 / 每分赞）',
    telTablesLabel: 'D1 数据表行数：',
    telIndexTitle: '1V 单批读取查询计划',
    telIndexDesc:
      'GET /api/comments 在单次 env.DB.batch([...]) 中执行 5 条 SQL，全部命中 idx_comments_article_status_created、idx_comments_thread_replies 与 idx_likes_article_target 复合索引。',
    telTraceTitle: '实时 SQL 与批处理执行追踪',
    telWaiting: '等待 Worker API 请求触发遥测…',
    telModeLabel: (mode) => {
      if (mode === 'batch (1V)') return '批处理 (1V)';
      if (mode === 'write') return '写入事务';
      return '定时任务';
    },
    telStmtsUnit: (count) => `${count} 条 SQL`,

    drawerAria: '站主审核抽屉',
    drawerTitle: '站主审核抽屉',
    drawerSubtitle: '先审后发（待审核 → 已通过）、零孤儿删除与邮件 / Webhook 通道检查器',
    drawerClose: '关闭',
    filterPending: '待审核',
    filterApproved: '已通过',
    filterAll: '全部',
    resetDemo: '重置示例评论',
    queueTitle: '审核队列',
    queueEmpty: (filter) => {
      const label = filter === 'pending' ? '待审核' : filter === 'approved' ? '已通过' : '全部';
      return `「${label}」队列当前为空。`;
    },
    statusPending: '待审核',
    statusApproved: '已通过',
    statusTombstone: '已墓碑化',
    optInPrefix: '订阅回复',
    replyToNote: (replyToId, parentId) =>
      `回复评论 ${replyToId}（主评论：${parentId ?? '无'}）`,
    btnApprove: '通过并公开',
    btnReject: '拒绝并删除',
    btnTombstone: '转为墓碑 ([deleted])',
    btnDeletePrune: '删除并清理点赞',
    btnCascadePurge: '级联彻底清除',
    mailInspectorTitle: '拆分邮件 / Webhook 通道与 HMAC 退订检查器',
    ownerAlertTitle: '站主新评提醒',
    ownerAlertTransport: 'Cloudflare send_email 绑定（$0 免费版 -> owner@example.com）',
    ownerAlertSubjectLine: (articleKey) =>
      `主题：[d1-anon-comments] 文章 ${articleKey} 收到待审核评论`,
    ownerAlertAuthorLine: (nickname, commentId) => `作者：${nickname}（${commentId}）`,
    ownerAlertBodyLine: (body) => `正文：${body}`,
    noticesQueueTitle: (count) => `读者回复通知队列（${count}）`,
    btnFlushCron: '执行定时投递 (*/5)',
    noticesEmptyHint:
      '暂无待发送的读者回复通知。点击上方批准 Kenji T. 的回复，即可触发 D1 AFTER UPDATE 触发器并生成带 HMAC 退订链接的邮件或 Webhook 载荷。',
    noticeCardTitle: (id, statusLabel, maskedEmail, providerLabel) =>
      `通知 #${id} · ${providerLabel} · 状态=${statusLabel} · 收件人=${maskedEmail ?? '***'}`,
    noticeStatusLabel: (status) => {
      if (status === 'pending') return '待投递';
      if (status === 'sent') return '已投递';
      if (status === 'cancelled') return '已取消';
      if (status === 'failed') return '失败';
      return status;
    },
    noticeMailText: (recipientEmail, articleKey, replierNickname, replyBody, unsubscribeUrl) =>
      `收件人：${recipientEmail}\n` +
      `主题：您在 ${articleKey} 的评论收到了新回复\n` +
      `正文：${replierNickname} 回复道：“${replyBody}”\n` +
      `HMAC-SHA256 一键退订链接：\n${unsubscribeUrl}`,
    noticeWebhookText: (recipientEmail, articleKey, replierNickname, replyBody, unsubscribeUrl) =>
      `POST https://hooks.your-site.com/d1-reply-notify\n` +
      JSON.stringify(
        {
          event: 'reply_notice',
          to: recipientEmail,
          articleKey,
          replierNickname,
          replyBody,
          unsubscribeUrl,
        },
        null,
        2,
      ),
    btnSimulateUnsub: '模拟读者点击退订链接',
    unsubDone: '已退订：目标评论的 notification_email 已清空为 NULL，待发通知已标记取消。',
    drawerTelemetryTitle: 'Worker env.DB.batch SQL 实时追踪',
  },
};
