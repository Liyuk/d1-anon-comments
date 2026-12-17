---
title: "d1-anon-comments：把静态博客匿名评论从一次性原型做成 Cloudflare Workers + D1 独立套件"
seoTitle: "d1-anon-comments：Cloudflare D1 静态博客匿名评论"
description: "从 Giscus 的 GitHub 登录门槛和 Cusdis 归档后的空白出发，把博客评论与点赞原型收拢成零运行时依赖的 Cloudflare Workers + D1 开源组件：1V 批处理读取、孤儿数据清理、拆分邮件通道与免费额度测算。"
primaryQuery: "Cloudflare D1 静态博客匿名评论"
searchIntent: project
relatedQueries:
  - "Giscus 替代方案 匿名评论"
  - "Cusdis 归档 替代方案"
  - "Cloudflare Workers D1 评论系统"
  - "静态站点 评论点赞 容量估算"
createdAt: 2026-12-14
locale: zh-CN
translationStatus: original
status: active
repositoryUrl: https://github.com/Liyuk/d1-anon-comments
draft: true
tags: [open-source, typescript, static-site, privacy, community, capacity-planning, astro, architecture]
translationKey: 2026/12/d1-anon-comments
---

[GitHub 仓库](https://github.com/Liyuk/d1-anon-comments) · [在线 Cloudflare 边缘工作坊与容量测算器](https://liyuk.github.io/d1-anon-comments/) · [v1.2.0 发布说明](https://github.com/Liyuk/d1-anon-comments/releases/tag/v1.2.0)

十月底写[《用 AI 做匿名评论 MVP：先想清楚，再让它实现》](https://liyuk.com/writing/2026/10/comments-and-likes-for-a-static-blog/)时，我在博客预览环境搭了一套 Cloudflare Workers + D1 的匿名评论与点赞原型，最后却把生产站点留在了 Giscus 上。那篇文章讨论的是“动手前怎么用约束框住需求”，但原型代码当时直接耦合在博客仓库的功能开关里，还留着一个删评论可能产生孤儿数据的已知边界，也没有做成能给别人直接接进静态站点的独立包。

回头重新梳理一遍时，外部生态刚好也多了一个现实变化：长期代表“小体积嵌入、免登录、先审后发”的 **Cusdis**（2,773 星）已经在 2026 年 7 月归档，官网 `cusdis.com` 年底也已下线。还想在纯静态站点上找一个不用跑 VPS 容器、又不逼读者登录 GitHub 的评论方案，眼前能选的并不顺手。于是我把当时站里的设计约束、容量公式和遗留问题抽出来，做成独立的 MIT 开源仓库 [d1-anon-comments](https://github.com/Liyuk/d1-anon-comments)。

## 为什么现有 Cloudflare D1 和开源方案总差一口气

2026 年 12 月实际核对过主流商业、传统自托管和 Cloudflare D1 同类项目后，发现生态刚好在中间断开：

| 项目 / 服务 | 授权与成本（2026-12） | 部署与运行门槛 | 核心优势 | 放到静态博客上的现实代价 |
| --- | --- | --- | --- | --- |
| **Giscus** | MIT / 免费（GitHub Discussions） | 单段 `<script>`，零数据库维护 | 零运维、自带 GitHub 回复通知与 GraphQL 导出 | 强制读者先授权 GitHub OAuth，非开发背景读者容易被挡在门外 |
| **Cusdis** | GPL-3.0 / 已归档且托管离线 | 曾是极简嵌入标杆（~5 KB gzipped） | 零登录、先审后发的心智最贴近个人博客 | 2026 年 7 月作者已归档仓库，`cusdis.com` 离线，无维护与 D1 支持 |
| **Remark42** | MIT / 免费自托管 | Go 单二进制 / Docker + BoltDB 持久化卷 | 匿名加多 OAuth、反垃圾与导出极成熟 | 需要常驻 VPS/容器与反向代理，无法无服务器跑在 Workers 上 |
| **Waline** | GPL-2.0 / 自托管或 Vercel | Node 后端 + 外部数据库（~100 KB 客户端） | 生态大、带表情反应与阅读量统计 | 富文本 Markdown 解析扩大 XSS 面（2026 年 12 月报告 `CVE-2026-64671`）；GPL-2.0 传染性 |
| **Artalk** | MIT / 免费自托管 | Go 服务 + SQLite/Postgres（~40 KB 客户端） | 界面干净，带多站点与丰富导入器 | 依然需要常驻 Go 进程和数据库备份，不是 D1 边缘架构 |
| **Garrul** | Apache-2.0 / Cloudflare 免费额度 | Worker + D1 + KV + Turnstile + 可选 DO/R2 | 最完整的 D1 评论平台，带 Workers AI 评分与 6 种导入器 | 绑定组件多，默认要求 Turnstile 且保留 Markdown 清洗器，超出最小可审计规模 |
| **StaticLayer** | Elastic License 2.0（非 OSI 开源） | 多包 TS monorepo + D1（11 份迁移）+ OAuth 后台 | 无原始 IP 落库，Web Worker PoW 防刷很扎实 | ELv2 限制商用或托管复用；移除了读者回复邮件；缺双语 `article_key` 统一 |
| **edge-comments** | MIT / Cloudflare 免费额度 | Rust/WASM + Alchemy + D1 + Turnstile | 体积紧凑，有 `[deleted]` 墓碑和 CF `send_email` | 默认先发后审；受 CF Free 限制只能给站主发邮件，无法通知读者 |
| **YuuComments** | MIT / Cloudflare 免费额度 | Worker + D1 + Turnstile + `/admin/` | 内嵌与 iframe 双模式，支持中英文和点赞 | 引入 Markdown + LaTeX 渲染扩大客户端复杂度；缺回复重试队列和路由归一化 |
| **astro-d1-comments** | MIT / 免费开源 | Astro 5 + `@astrojs/cloudflare` SSR 适配器 | Astro 开发者接入顺滑，统一处理末尾斜杠 | 强绑定 SSR 适配器，纯静态 SSG 站点用不了；无回复层级、无点赞、无邮件通知 |
| **Disqus / Hyvor Talk** | 商业闭源（Disqus 免费含广告 / Hyvor €5/月起） | 单段嵌入脚本，零运维 | 省事、支持多语言与托管反垃圾 | Disqus 免费版带广告与第三方追踪且游客仍要邮箱；Hyvor 无永久免费档 |
| **`d1-anon-comments`** | MIT / 免费开源 | 纯静态页 + 单 Worker + D1（零运行时依赖） | `1V` 批处理读取、零孤儿删除、双语键统一、拆分邮件通道与容量测算 | 刻意不做用户资料、富文本 Markdown、多管理员后台与全能反垃圾平台 |

## 架构设计：把预览原型里的四个隐患补齐

整个仓库只依赖 Node 24（测试期用内置 `node:sqlite` 跑通完整 D1 契约）和 TypeScript 编译器，运行时零第三方 npm 包。整套数据流围绕“静态站不建文章表、请求尽量合在一批里”展开：

```mermaid
flowchart LR
    StaticPages["Static Pages (Astro / Hugo / HTML)"] --> WebWidget["&lt;d1-anon-comments&gt; &amp; &lt;d1-article-like&gt;"]
    WebWidget -- "GET /api/comments (1V)" --> Worker["Cloudflare Worker API"]
    WebWidget -- "d1-anon:hydrated event (0 reads)" --> LikeBtn["Standalone Article Like"]
    Worker -- "1 env.DB.batch([5 queries])" --> D1[("Cloudflare D1 (SQLite)")]
    Worker -- "Best-effort alert ($0)" --> OwnerMail["OwnerAlertTransport (send_email)"]
    D1 -- "AFTER UPDATE trigger" --> Notices["reply_notices queue"]
    Cron["Cron Trigger (*/5)"] -- "Claims + 5x retry + HMAC unsub" --> ReaderMail["ReaderReplyTransport (Resend / Webhook / None)"]
```

把原型改成公开库的过程中，有四处决定如果换一种看起来更常见的写法，上线后都会踩坑：

1. **为什么把首屏请求从 `3V` 压成 `1` 次 `env.DB.batch([...])`（`1V`），而不是靠 Workers Cache API 缓存？**  
   原型文章里记过一个经验公式：`R = 3V + C + L + O`，因为评论列表、评论区里的文章点赞数和页尾独立点赞按钮各自请求了一次接口。但 2026 年 12 月核对 Cloudflare Workers Free 定价文档时确认，**Workers Cache 命中依然计入每天 10 万次的免费请求限额**——只加边缘缓存省得了数据库扫描，省不了 Worker 请求次数。所以 `src/worker/routes.ts` 把根评论游标分页、两层回复（附带 `replyToNickname`）、已审核总数、文章点赞数和评论点赞聚合全部放进**单次 `env.DB.batch([5 statements])`**，同时前端通过 `d1-anon:hydrated` 浏览器事件把点赞数同步给页面上的 `<d1-article-like>`，把日请求数从 `3V` 直接压成 `1V`。

2. **为什么拆成 `OwnerAlertTransport` 和可选 `ReaderReplyTransport`，并且在配置为 `none` 时隐藏邮箱输入？**  
   Cloudflare 原生 `send_email` 绑定在免费版下会返回 `E_RECIPIENT_PLAN_RESTRICTED`——只能发往账户下已验证的站主地址，不能发给任意评论读者。如果把两种邮件揉进同一个发信器，要么免费版一上线就报错，要么前端收了读者邮箱却永远发不出去。拆开以后，`OwnerAlertTransport` 默认走免费的 `send_email` 绑定提醒站主；`ReaderReplyTransport` 显式设为 `none | resend | mailchannels | webhook`，只要后端返回 `replyNotificationsEnabled: false`，Web Component 就直接隐藏“有回复时通知我”勾选框，不收集兑现不了的联系方式。

3. **为什么删除评论要在 `ON DELETE CASCADE` 之外再写 `[deleted]` 墓碑与显式批处理清理？**  
   原文章里 AI 曾提示过删评论时的孤儿数据风险。SQLite 和 D1 默认关闭 `recursive_triggers`，意味着当父评论触发 `ON DELETE CASCADE` 级联删除子回复时，子回复对应的 `AFTER DELETE` 触发器并不会自动执行，结果多态 `likes` 表里会留下打不开的僵尸点赞行。在 `migrations/0001_init.sql` 加上触发器后，审核接口又按两种情形兜底：如果已审核根评论下面已经挂了已审核回复，默认转为 `[deleted]` 墓碑（清空昵称、正文、通知邮箱和自身点赞，保住子回复上下文）；如果管理员明确传 `cascade=true` 或删除叶子节点，则在一次 `db.batch([...])` 里显式清掉本条与子回复的所有多态 `likes` 和 `reply_notices`。

4. **为什么宁愿只渲染纯文本 `textContent`，也不用 DOMPurify / sanitize-html 支持 Markdown？**  
   2026 年 12 月 Waline 客户端刚刚披露了存储在 `@waline/client <= 3.16.3` 里的 `CVE-2026-64671` 跨站脚本漏洞。对于不需要贴长代码块的个人博客轻量讨论，把客户端 `<d1-anon-comments>` 锁死在浏览器原生 `.textContent` 上，能直接绕开一整类 HTML 清洗器逃逸风险，也把 gzip 体积压到 `8.5 KB` 左右。

## 用线上边缘工作坊跑通全链路与容量测算

为了不依赖真实 Cloudflare 账户就能把全链路跑一遍，仓库带了基于 `node:sqlite` 的内存 D1 适配器（`src/testing/d1-memory.ts`），在纯静态演示页 [`docs/index.html`](https://liyuk.github.io/d1-anon-comments/) 里则内置了同构的浏览器 D1 模拟器，装入一组确定性的可复现示例数据：3 条由 Giscus GraphQL 导入的中文/英文历史讨论、2 条匿名已审核评论（其中 Alice Lin 勾选了回复通知）、2 条待审核提交（Kenji T. 的有效回复与一条垃圾外链），以及 28 个文章赞和 18 个评论赞。

![Cloudflare 边缘工作坊中文主视图，展示真实静态博客文章嵌入预览、d1-anon-comments 评论表单、一键复制部署指南入口与加盐 IP 限流探针](./screenshots/hero-zh.webp)
*主视图（支持 `?lang=zh|en` 全双语切换）：以温润石纸底色（`#FAFAF9`）与 Cloudflare 橙（`#D95B16`）高对比风格将左侧框定为真实的静态博客文章与文末评论流，右侧提供「接入我的博客」一键复制部署指南弹窗（覆盖 `wrangler d1 create` + `migrations/0001_init.sql`、`wrangler.toml` 绑定、`astro-fourfold` `<Comments slug={slug} />` 以及 `ADMIN_TOKEN` / `IP_SALT` Secret）、站主审核入口、通知通道切换（Resend / Webhook / 关闭）与加盐 IP 429 限流探针；底层 `env.DB.batch` SQL 追踪则收进独立的「SQL 与批处理追踪」标签页。*

打开右上角或右侧控制区的 **站主审核** 抽屉后，可以直接对两类待审记录执行批准或删除。批准 Kenji T. 的回复时，触发器立即把通知写进 `reply_notices`，点击 **执行定时投递 (*/5)** 可以看到带 **HMAC-SHA256 退订链接** 的完整回复邮件或 Webhook JSON 载荷；点一下模拟退订按钮，就会清除目标评论里的 `notification_email` 并把未发出的通知标记为 `cancelled`。

![站主审核抽屉打开状态，展示待审核评论、send_email 站主提醒预览、已发送的读者回复通知与 HMAC 退订链接、以及 D1 批处理追踪](./screenshots/moderation-drawer.webp)
*站主审核抽屉：一次操作里把“是否公开内容（`comments.status`）”和“是否成功投递邮件（`reply_notices.status`）”严格隔离开。*

切换到 **免费额度测算**（`Free-Tier Capacity`）标签页（对应 CLI 命令 `node bin/d1-anon-comments.mjs budget`），可以按日均浏览量、滚动加载率、每日新评论数、点赞频次和 Cron 间隔对比免费额度消耗。在默认模拟的 **65,000 PV/天、60% 滚动到达率**（`V = 39,000` 次组件加载）场景下，未合并的 `3V` 方案一天消耗 `117,431` 次 Worker 请求，直接撞穿 10 万次免费墙，且无复合索引扫表会导致 D1 行读取超过 `4,329` 万行（上限 `500` 万）；而 `1V` 批处理加三个复合索引只占请求额度的 `39.43%`（`39,431` 次）和读取额度的 `29.27%`（`146` 万行）。

![Cloudflare 免费额度测算器，并排对比 1V 批处理与 3V 朴素方案在 65k PV 突发流量下的每日请求与行读取百分比](./screenshots/capacity-calculator.webp)
*容量测算对比：绿色条为 `1V` 批处理与复合索引方案（安全落在免费额度内），红色条为未合并的 `3V` 方案（请求数与行读取双双超限）。*

## 为什么 `liyuk.com` 生产站目前依然留在 Giscus

把这个项目整理成独立开源仓库，并不代表我自己已经把个人主站切了过去。正如当初那篇复盘末尾写的：预览版做完后回头查看 Giscus 统计，确实能看到读者已经在使用 GitHub Discussions 评论和点赞；在一个读者基数还很小的个人站点上，根本分不出两组有统计意义的 A/B 对照样本，也就无法证明“匿名能不能真正多换来有效讨论”。

反过来算切换账却很清楚：如果全量迁移，即使有仓库自带的 `migrate:giscus` 脚本帮我把旧讨论按 `article_key` 导进 D1，我依然要自己承担老读者的通知习惯迁移（原来靠 GitHub 站内通知，现在变成可选留邮箱）、每条匿名评论的人工审核，以及外部邮件接口的日常维护。把 `d1-anon-comments` 拆成独立项目，是为了让真正被 GitHub 登录门槛卡住、或者想找回 Cusdis 手感的静态站作者有一套开箱可审的方案，而不是替我自己制造一笔没必要换的运维债务。

## 当前状态与明确不做的边界

`v1.2.0` 已在 Node 24 与 GitHub Actions CI 下跑通全部类型检查、基于 `node:sqlite` 真实执行 `migrations/0001_init.sql` 与全双语 UI 一致性检查的 `17` 项单元与端到端契约测试（含 `EXPLAIN QUERY PLAN` 索引命中验证）、`npm pack --dry-run` 干净打包校验以及静态交互工作坊构建，并补齐了 `CONTRIBUTING.md`、`SECURITY.md` 与 GitHub Issue 模板；后续 Astro 生态集成与分发路线统一记录在 [Issue #1](https://github.com/Liyuk/d1-anon-comments/issues/1)。

需要先把边界说清楚：

- **读者群本来就在 GitHub 且愿意留言的博客，别换掉 Giscus**——零数据库维护成本在个人站上依然是最划算的选择。
- **需要富文本 Markdown、R2 贴图、Workers AI 自动审稿、多管理员 RBAC 或强防刷赞的站点，不要用 `d1-anon-comments`**：这个仓库故意停在纯文本渲染、单管理员令牌和弱浏览器 `visitor_token` 点赞去重上，需要全功能边缘评论系统请直接用 **Garrul**，需要传统 VPS 全家桶请用 **Remark42** 或 **Artalk**，希望彻底外包合规与运维可考虑 **Hyvor Talk**。
- **需要中大型 UGC 内容审核、双区词库与搜索/AI 撤回架构？** 请参阅 [`comment-101-engine`](https://github.com/Liyuk/comment-101-engine)。
