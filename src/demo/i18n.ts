export type WorkbenchLocale = 'en' | 'zh';

export interface WorkbenchCopy {
  htmlLang: string;
  pageTitle: string;
  brandTitle: string;
  seedPill: string;
  navAria: string;
  tabThread: string;
  tabCapacity: string;
  tabTelemetry: string;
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
  // Post preview & widget panel
  postEyebrow: string;
  postTitle: string;
  postSubtitle: string;
  likeBarLead: string;
  // Right column: Owner Moderation & Controls
  controlsAria: string;
  controlsTitle: string;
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
  mailToggleNone: string;
  mailHintResend: string;
  mailHintNone: string;
  guaranteesTitle: string;
  guarantees: [string, string, string, string];
  inspectTelemetryBtn: string;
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
  resetSeed: string;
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
  noticeCardTitle: (id: number, statusLabel: string, maskedEmail: string | null) => string;
  noticeStatusLabel: (status: string) => string;
  noticeMailText: (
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

export const WORKBENCH_COPY: Record<WorkbenchLocale, WorkbenchCopy> = {
  en: {
    htmlLang: 'en',
    pageTitle: 'd1-anon-comments — Zero-Login Astro & Static Blog Comments on Cloudflare D1',
    brandTitle: 'd1-anon-comments',
    seedPill: 'v1.1.0 · Seed = 20261214',
    navAria: 'Workbench Views',
    tabThread: 'Live Demo & Quickstart',
    tabCapacity: 'Free-Tier Capacity Calculator',
    tabTelemetry: 'Developer SQL & Batch Telemetry',
    openModerationBtn: 'Owner Moderation',
    langBtnEnLabel: 'EN',
    langBtnZhLabel: '中文',
    langSwitchAria: 'Interface Language',
    themeLight: 'Light',
    themeDark: 'Dark',

    heroEyebrow: 'Zero-SSR · Zero-Login · Cloudflare D1 Free Tier',
    heroHeadline:
      'Drop-in zero-login anonymous comments & likes for Astro / static blogs on Cloudflare D1 Free Tier — 3-step deploy',
    heroSubheadline:
      'Zero runtime dependencies (~8.5 KB gzipped Web Component), plain-text XSS-safe rendering, single-batch 1V hydration, and $0 owner email alerts.',
    heroModerationCta: 'Open Owner Moderation Drawer',
    heroCapacityCta: 'Free-Tier Capacity Calculator',
    heroTelemetryCta: 'Developer SQL Telemetry',
    stepsTitle: '3-Step Deploy Cheat Sheet',
    step1Cmd: '1. wrangler d1 migrations apply',
    step1Desc:
      'Create comments, likes, rate_limits & reply_notices tables with 3 composite indexes.',
    step2Cmd: '2. deploy Cloudflare Pages Function',
    step2Desc:
      'Expose /api/comments, /api/likes & /api/admin/* with D1 + free send_email binding.',
    step3Cmd: '3. drop <AnonComments /> into Astro',
    step3Desc:
      "Works in output: 'static' Astro builds, GitHub Pages, or any static HTML page.",
    crossLinkPrefix:
      'Need mid/large-scale UGC moderation, dual-zone lexicons, and Search/AI retraction architecture? See ',
    crossLinkName: 'comment-101-engine',
    crossLinkSuffix: '.',

    postEyebrow: 'Static Astro Post Preview',
    postTitle: 'Building an Anonymous Comments MVP with AI: Think It Through, Then Build It',
    postSubtitle:
      'Both /writing/... and /en/writing/... normalize to one canonical article_key, sharing the same D1 discussion and likes.',
    likeBarLead: 'Standalone <d1-article-like> syncs via d1-anon:hydrated (0 extra reads):',

    controlsAria: 'Owner Moderation and Controls',
    controlsTitle: 'Owner Moderation & Live Controls',
    modBoxTitle: 'Pending Moderation Queue',
    modBoxEmpty:
      'All comments reviewed! Submit a new comment on the left to test the pending → approved gate.',
    modBoxSummary: (pendingCount) =>
      `${pendingCount} comment${pendingCount === 1 ? '' : 's'} waiting for owner approval before appearing publicly.`,
    modBoxMorePending: (extra) => `+${extra} more pending item${extra === 1 ? '' : 's'} in drawer`,
    modBoxBtn: 'Open Owner Moderation Drawer',
    routeControlTitle: 'Bilingual Canonical Route Check',
    routeToggleZh: 'Simulated Route: /writing/... (Default)',
    routeToggleEn: 'Simulated Route: /en/writing/... (Locale)',
    canonicalKeyLabel: 'Canonical article_key:',
    mailControlTitle: 'Reader Reply Email Mode',
    mailToggleResend: 'Reader Mail: Resend (Opt-In Active)',
    mailToggleNone: 'Reader Mail: None ($0 CF Free)',
    mailHintResend:
      'Opt-in email checkbox is shown in the widget; owner alerts remain on free send_email.',
    mailHintNone:
      'The widget auto-hides the reply email checkbox so readers never leave unserviceable emails.',
    guaranteesTitle: 'Built-In Architecture Guarantees',
    guarantees: [
      'Plain-text DOM .textContent rendering — zero HTML/Markdown XSS surface',
      'Moderation-first (pending → approved) + [deleted] parent tombstoning',
      '1V single env.DB.batch([...]) load + d1-anon:hydrated event sync',
      'Salted SHA-256 IP-hash rate limits (5 comments/hr, 5 likes/min)',
    ],
    inspectTelemetryBtn: 'Inspect Worker SQL & 1V Batch Telemetry →',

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
      'Moderation-first (pending → approved), orphan-safe deletion, and split mail inspector',
    drawerClose: 'Close',
    filterPending: 'Pending',
    filterApproved: 'Approved',
    filterAll: 'All',
    resetSeed: 'Reset Seed = 20261214',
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
    mailInspectorTitle: 'Split Mail Transports & HMAC Unsubscribe Inspector',
    ownerAlertTitle: 'Owner Alert',
    ownerAlertTransport: 'Cloudflare send_email binding ($0 free -> owner@example.com)',
    ownerAlertSubjectLine: (articleKey) =>
      `Subject: [d1-anon-comments] Pending comment on ${articleKey}`,
    ownerAlertAuthorLine: (nickname, commentId) => `Author: ${nickname} (${commentId})`,
    ownerAlertBodyLine: (body) => `Body: ${body}`,
    noticesQueueTitle: (count) => `Reader Reply Notification Queue (${count})`,
    btnFlushCron: 'Run Cron Flush (*/5)',
    noticesEmptyHint:
      "No reply notices queued yet. Approve Kenji T.'s pending reply above to fire the D1 AFTER UPDATE trigger and generate a signed unsubscribe email.",
    noticeCardTitle: (id, statusLabel, maskedEmail) =>
      `Notice #${id} · status=${statusLabel} · to=${maskedEmail ?? '***'}`,
    noticeStatusLabel: (status) => status,
    noticeMailText: (recipientEmail, articleKey, replierNickname, replyBody, unsubscribeUrl) =>
      `To: ${recipientEmail}\n` +
      `Subject: New reply to your comment on ${articleKey}\n` +
      `Body: ${replierNickname} replied: "${replyBody}"\n` +
      `HMAC-SHA256 Unsubscribe URL:\n${unsubscribeUrl}`,
    btnSimulateUnsub: 'Simulate Reader Clicking Unsubscribe Link',
    unsubDone:
      'Unsubscribed: notification_email wiped to NULL and pending notices cancelled.',
    drawerTelemetryTitle: 'Worker env.DB.batch SQL Telemetry',
  },

  zh: {
    htmlLang: 'zh-CN',
    pageTitle: 'd1-anon-comments — 5 分钟给 Astro 静态博客加上零登录匿名评论与点赞',
    brandTitle: 'd1-anon-comments',
    seedPill: 'v1.1.0 · 演示种子 20261214',
    navAria: '工作台视图切换',
    tabThread: '在线体验与快速接入',
    tabCapacity: '免费额度测算',
    tabTelemetry: '开发者 SQL 与批处理遥测',
    openModerationBtn: '站主审核',
    langBtnEnLabel: 'EN',
    langBtnZhLabel: '中文',
    langSwitchAria: '切换界面语言',
    themeLight: '浅色',
    themeDark: '深色',

    heroEyebrow: '零 SSR · 零登录 · Cloudflare D1 免费版直出',
    heroHeadline: '5 分钟给 Astro 静态博客加上零登录匿名评论与点赞（Cloudflare D1 免费版直出）',
    heroSubheadline:
      '零第三方运行时依赖（约 8.5 KB gzipped Web Component），纯文本防 XSS 渲染，1V 单批读取与 $0 站主邮件提醒。',
    heroModerationCta: '打开站主审核抽屉',
    heroCapacityCta: '免费额度测算',
    heroTelemetryCta: '开发者 SQL 遥测',
    stepsTitle: '三步快速部署指南',
    step1Cmd: '1. wrangler d1 migrations apply',
    step1Desc: '初始化评论、点赞、频次限制与回复通知 4 张表及 3 个复合索引。',
    step2Cmd: '2. deploy Cloudflare Pages Function',
    step2Desc: '部署接口路由，绑定 D1 数据库与免费的 send_email 站主通知。',
    step3Cmd: '3. drop <AnonComments /> into Astro',
    step3Desc: "支持 Astro 纯静态构建（output: 'static'）、GitHub Pages 或任意静态页。",
    crossLinkPrefix: '需要中大型 UGC 内容审核、双区词库与搜索/AI 撤回架构？请参阅 ',
    crossLinkName: 'comment-101-engine',
    crossLinkSuffix: '。',

    postEyebrow: '静态 Astro 文章预览',
    postTitle: '用 AI 做匿名评论 MVP：先想清楚，再让它实现',
    postSubtitle:
      '中文主路由与 /en/ 路由规范化为同一个 article_key，共用一套 D1 评论与点赞数据。',
    likeBarLead: '独立 <d1-article-like> 按钮通过 d1-anon:hydrated 同步（0 次额外读取）：',

    controlsAria: '站主审核与交互控制台',
    controlsTitle: '站主审核与交互控制台',
    modBoxTitle: '待审核评论队列',
    modBoxEmpty: '待审队列已清空！可在左侧提交一条新评论，体验「先审后发」流程。',
    modBoxSummary: (pendingCount) =>
      `当前有 ${pendingCount} 条匿名评论等待站主审核通过后公开显示。`,
    modBoxMorePending: (extra) => `抽屉内另有 ${extra} 条待审核记录`,
    modBoxBtn: '打开站主审核抽屉',
    routeControlTitle: '双语路径归一化验证',
    routeToggleZh: '模拟页面路由：/writing/...（默认主路径）',
    routeToggleEn: '模拟页面路由：/en/writing/...（英文子路径）',
    canonicalKeyLabel: '归一化 article_key：',
    mailControlTitle: '读者回复邮件通道开关',
    mailToggleResend: '读者邮件：Resend（已开启勾选通知）',
    mailToggleNone: '读者邮件：关闭（$0 免费版模式）',
    mailHintResend: '评论框显示回复通知勾选项；站主新评论提醒仍走免费的 send_email。',
    mailHintNone: '评论框自动隐藏邮箱勾选项，避免收集免费版无法外发的读者邮箱。',
    guaranteesTitle: '内置安全与免费额度保障',
    guarantees: [
      '纯文本 .textContent 渲染 — 彻底杜绝 HTML / Markdown XSS 注入面',
      '先审后发（待审核 → 已通过）与 [已删除] 父评论墓碑保留上下文',
      '单次 env.DB.batch([...]) 1V 加载 + d1-anon:hydrated 事件同步点赞',
      '加盐 SHA-256 IP 哈希限流（每小时 5 条评论、每分钟 5 次点赞）',
    ],
    inspectTelemetryBtn: '查看开发者 SQL 与 1V 批处理遥测 →',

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
    drawerSubtitle: '先审后发（待审核 → 已通过）、零孤儿删除与拆分邮件通道检查器',
    drawerClose: '关闭',
    filterPending: '待审核',
    filterApproved: '已通过',
    filterAll: '全部',
    resetSeed: '重置演示数据 (Seed=20261214)',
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
    mailInspectorTitle: '拆分邮件通道与 HMAC 退订检查器',
    ownerAlertTitle: '站主新评提醒',
    ownerAlertTransport: 'Cloudflare send_email 绑定（$0 免费版 -> owner@example.com）',
    ownerAlertSubjectLine: (articleKey) =>
      `主题：[d1-anon-comments] 文章 ${articleKey} 收到待审核评论`,
    ownerAlertAuthorLine: (nickname, commentId) => `作者：${nickname}（${commentId}）`,
    ownerAlertBodyLine: (body) => `正文：${body}`,
    noticesQueueTitle: (count) => `读者回复邮件通知队列（${count}）`,
    btnFlushCron: '执行定时投递 (*/5)',
    noticesEmptyHint:
      '暂无待发送的读者回复通知。点击上方批准 Kenji T. 的回复，即可触发 D1 AFTER UPDATE 触发器并生成带 HMAC 退订链接的通知邮件。',
    noticeCardTitle: (id, statusLabel, maskedEmail) =>
      `通知 #${id} · 状态=${statusLabel} · 收件人=${maskedEmail ?? '***'}`,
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
    btnSimulateUnsub: '模拟读者点击退订链接',
    unsubDone: '已退订：目标评论的 notification_email 已清空为 NULL，待发通知已标记取消。',
    drawerTelemetryTitle: 'Worker env.DB.batch SQL 实时追踪',
  },
};
