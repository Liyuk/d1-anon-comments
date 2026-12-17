# `d1-anon-comments`

**面向静态博客的 Cloudflare Workers + D1 零登录、审核优先匿名评论与点赞套件。**

[![CI](https://github.com/Liyuk/d1-anon-comments/actions/workflows/ci.yml/badge.svg)](https://github.com/Liyuk/d1-anon-comments/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-d95b16.svg)](./LICENSE)

[在线 Cloudflare 边缘工作坊与免费额度测算器](https://liyuk.github.io/d1-anon-comments/) · [English](./README.md) · [竞品调研与差异化分析](./docs/COMPETITIVE_LANDSCAPE.md) · [项目故事草稿](./docs/PROJECT_STORY.md)

---

## 为什么做这个项目

放在 GitHub Pages 或 Cloudflare Pages 上的静态博客常用 **Giscus**（底层是 GitHub Discussions）。Giscus 零运维、反垃圾省心，但要求每位留言或点赞的读者都先授权 **GitHub OAuth**。

另一方面，长期占领“轻量、零登录、先审后发”生态位的 **Cusdis**（2,773 星）已于 2026 年 7 月归档，官网 `cusdis.com` 也在 2026 年底离线；而现有替代方案大多要么需要自备 VPS/Docker（Remark42、Artalk、Isso），要么引入富文本 Markdown 解析器扩大 XSS 风险（例如 Waline 2026 年 12 月爆出的 `CVE-2026-64671`），要么把 Astro 锁死在 `@astrojs/cloudflare` SSR 适配器上（`astro-d1-comments`）。

`d1-anon-comments` 保持可审计的最小闭环：

- **零第三方运行时依赖**：Node 24 + 严格模式 TypeScript；框架无关 `<d1-anon-comments>` Web Component gzip 后约 `8.5 KB`。
- **零登录、纯文本安全渲染**：仅用 `.textContent` 渲染，不执行 HTML/Markdown；请求体上限 `8,192 B`、正文 `4,000` 字符、昵称 `40` 字符（留空由服务端生成随机中性昵称）。
- **先审后发（`pending` → `approved`）与零孤儿删除**：外键 `ON DELETE CASCADE` + `AFTER DELETE` 清理多态 `likes`，当已审核父评论下存在已审核回复时默认转为 `[deleted]` 墓碑保留上下文，并支持 `cascade=true` 原子批处理清理。
- **单请求 `1V` 合并加载（`R = 1V + C + L + O`）**：`GET /api/comments` 在 **1 次 `env.DB.batch([...])`** 里完成主评论分页、2 层回复、已审核总数、文章赞数和评论赞数读取，并通过 `d1-anon:hydrated` 同步给独立的 `<d1-article-like>` 按钮（因为 Cloudflare Workers Free 对 **Cache API 命中同样计入 10 万次/天额度**）。
- **中英文统一 `article_key`**：前后端与 Giscus 迁移脚本共用 `normalizeArticleKey(path, locales)`，消除尾部斜杠与 `/en/` 前缀导致的讨论分裂。
- **拆分站主与读者通知通道**：针对 Cloudflare Workers Free `send_email` 只能发往已验证站主邮箱（`E_RECIPIENT_PLAN_RESTRICTED`）的约束，拆出 `$0` 的 `OwnerAlertTransport` 与可选的 `ReaderReplyTransport`（支持 `none | resend | mailchannels | webhook`；当为 `none` 时前端自动隐藏回复邮箱勾选框）。
- **基于 `node:sqlite` 的内存 D1 适配器**：无需 Cloudflare 账号即可在 `node --test` 中运行真实 SQLite 迁移、触发器、复合索引 `EXPLAIN QUERY PLAN` 检查与 `db.batch()` 事务测试。

---

## 交互工作坊截图（`v1.2.0`）

![Cloudflare 边缘工作坊中文主视图](./docs/screenshots/hero-zh.png)
*中文工作坊（`?lang=zh` / 顶部「中文」切换）：温润石纸底色（`#FAFAF9`）+ Cloudflare 橙（`#D95B16`）高对比视觉风格，以真实博客文章嵌入预览呈现 `<d1-article-like>` 与 `<d1-anon-comments>`，配合一键复制**接入我的博客**部署指南弹窗、**站主审核抽屉**、**读者通知通道**（`Resend` / `Webhook` / `关闭`）与**加盐 IP 限流探针**。*

![Cloudflare 边缘工作坊英文主视图](./docs/screenshots/hero.png)
*英文工作坊（`?lang=en`）：全量英文界面与组件文案，零中英混杂。*

![站主审核抽屉与邮件退订检查器](./docs/screenshots/moderation-drawer.png)
*站主审核抽屉：待审队列操作、`$0` `send_email` 站主提醒、D1 触发器生成的 `reply_notices` 队列（同时支持邮件与 Webhook JSON 载荷预览）、带 HMAC-SHA256 退订链接的回复通知与实时 SQL 追踪。*

![Cloudflare 免费额度测算器](./docs/screenshots/capacity-calculator.png)
*Cloudflare Free-Tier 容量测算器：模拟日均 `65,000 PV` 突发流量时，`1V` 批量读取占 10 万每日限额的 `39.43%`，而未合并的 `3V` 方案已达 `117.43%` 超限告警。*

---

## 快速开始

```bash
npm ci
npm run typecheck
npm run build
npm test
npm run build:demo
npm pack --dry-run

# 测算 Cloudflare 免费额度（1V vs 3V）
node bin/d1-anon-comments.mjs budget --pv 65000 --load-rate 0.6 --comments 25 --likes 90

# 将导出的 GitHub Discussions / Giscus JSON 转为规范化 D1 SQL 种子
node bin/d1-anon-comments.mjs migrate:giscus --input giscus-export.json --out seed-giscus.sql
```

静态 Astro 站点（包括 `astro-fourfold`）可直接引入 [`packages/astro/AnonComments.astro`](./packages/astro/AnonComments.astro)（`d1-anon-comments/astro`，保持 `output: 'static'` 纯静态构建）并通过 `<Comments slug={slug} />` 挂载；Worker 部署配置参考 [`packages/astro/wrangler.jsonc.example`](./packages/astro/wrangler.jsonc.example) 或直接打开在线工作坊的「接入我的博客」弹窗一键复制 4 步命令。

---

## 什么时候不该用这套方案

正如原文[《用 AI 做匿名评论 MVP：先想清楚，再让它实现》](https://liyuk.com/writing/2026/10/comments-and-likes-for-a-static-blog/)所述，我在预览环境验证完原型后，**生产站 `liyuk.com` 依然保留了 Giscus**：

- 如果读者本来就有 GitHub 账号且已有真实讨论，**继续用 Giscus**：零数据库、零审核与反垃圾运维负担。
- 如果你现在就需要 OAuth 多登录、Markdown、R2 传图、Workers AI 反垃圾与 Bot 通知的 Cloudflare 全家桶，直接选 **Garrul**（Apache-2.0）。
- 如果你已经有 VPS/Docker，想要成熟后台、多管理员和丰富迁移器，选 **Remark42 / Artalk / Isso**。
- 如果你想花少量费用把维护和欧盟 GDPR 合规完全外包，选 **Hyvor Talk** 或 **FastComments**。
- **需要中大型 UGC 内容审核、双区词库与搜索/AI 撤回架构？** 请参阅 [`comment-101-engine`](https://github.com/Liyuk/comment-101-engine)。

---

## 开源协作、安全与 Astro 生态推广计划

- **参与贡献：** 架构约束与本地验证命令见 [CONTRIBUTING.md](./CONTRIBUTING.md)，可通过 [Platform Adapter Issue 表单](./.github/ISSUE_TEMPLATE/platform-adapter.yml) 提交新静态框架适配器或通知通道建议。
- **安全政策：** 漏洞私密披露流程与内置安全边界见 [SECURITY.md](./SECURITY.md)。
- **Astro 生态分发路线：** 统一追踪于 **[Issue #1 — Distribution & Promotion Playbook: Astro Ecosystem Launch](https://github.com/Liyuk/d1-anon-comments/issues/1)**（提交 `astro.build/integrations` 目录、`Liyuk/astro-fourfold` 纯静态接入配方、npm 发布与 `awesome-astro`）。

---

## 许可证

[MIT](./LICENSE) © 2026 Liyuk
