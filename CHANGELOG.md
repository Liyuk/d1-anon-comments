# Changelog

All notable changes to `d1-anon-comments` are documented in this file.

## [1.2.0] - 2026-12-17

### Changed
- **Cloudflare Edge Workshop & Realistic Blog Embed (`docs/index.html`, `scripts/build-demo.mjs`, `packages/web/d1-anon-comments.ts`):**
  - Replaced generic slate/teal styling with a distinct warm stone paper (`#FAFAF9`), Cloudflare tangerine (`#D95B16`), and crisp charcoal ink (`#18181B`) visual identity across both the workshop shell and `<d1-anon-comments>` / `<d1-article-like>` default tokens.
  - Framed the primary workspace as a realistic static Astro blog post excerpt (`liyuk.com` masthead, reading metadata, article prose) flowing directly into the embedded `<d1-article-like>` and `<d1-anon-comments>` discussion stream, paired with the Cloudflare D1 workshop & moderation sidebar.
  - Removed `Seed = 20261214` / `演示种子 20261214` and developer CDN clutter from the top header and drawer controls.
- **Package Packaging & CLI Resolution (`package.json`, `bin/d1-anon-comments.mjs`):**
  - Bumped version to `1.2.0`, added `"files"` (`bin/`, `dist/`, `packages/`, `migrations/`, `README.md`, `README.zh-CN.md`, `CHANGELOG.md`, `LICENSE`), mapped subpath `"exports"` to built `dist/` declarations/modules plus `"./astro"`, added `prepack` build hook, and updated `bin/d1-anon-comments.mjs` to resolve `src/cli.ts` in source checkouts or `dist/src/cli.js` in installed packages.
- **Worker Secret Alias (`src/worker/types.ts`, `src/worker/routes.ts`, `src/worker/mail.ts`):**
  - Accepted optional `IP_SALT` fallback alongside `IP_HASH_SALT` for salted SHA-256 IP hashing.

### Added
- **Copy-Ready "Deploy to Your Astro / Cloudflare Site" Modal (`src/demo/i18n.ts`, `src/demo/workbench.ts`):**
  - Added bilingual EN/ZH modal (`Deploy Guide` / `接入我的博客`) with 1-click Copy buttons for: (1) `npx wrangler d1 create` + `migrations/0001_init.sql` execution, (2) `wrangler.toml` `[[d1_databases]]` binding, (3) `astro-fourfold` `<Comments slug={slug} />` static component snippet, and (4) `ADMIN_TOKEN` + `IP_HASH_SALT` / `IP_SALT` Wrangler secret commands.
- **Interactive Salted-IP Rate Limit Probe & Webhook Payload Preview (`src/demo/workbench.ts`, `src/demo/i18n.ts`):**
  - Added a 1-click **Test 429 Rate Limit** / **Reset Buckets** probe in the workshop sidebar to demonstrate the `5 comments/hour` salted SHA-256 bucket returning HTTP `429`.
  - Extended Reply Notification Transport toggling (`Resend` / `Webhook` / `None`) with live JSON webhook payload previews inside the Moderation Drawer.
- **Open-Source Governance Files (`CONTRIBUTING.md`, `SECURITY.md`, `.github/ISSUE_TEMPLATE/`):**
  - Added `CONTRIBUTING.md`, `SECURITY.md`, and structured YAML issue templates (`platform-adapter.yml`, `bug-report.yml`, `config.yml`).

## [1.1.0] - 2026-12-14

### Changed
- **3-Second Product Onboarding Redesign (`docs/index.html`, `scripts/build-demo.mjs`, `src/demo/workbench.ts`):**
  - Replaced first-screen raw SQL telemetry with a clear EN/ZH 3-second value proposition banner (*"Drop-in zero-login anonymous comments & likes for Astro / static blogs on Cloudflare D1 Free Tier — 3-step deploy"* / *"5 分钟给 Astro 静态博客加上零登录匿名评论与点赞（Cloudflare D1 免费版直出）"*), paired with the 3-step deploy cheat sheet (`1. wrangler d1 migrations apply`, `2. deploy Cloudflare Pages Function`, `3. drop <AnonComments /> into Astro`), interactive comment widget, and front-and-center **Owner Moderation Drawer** entry & queue preview.
  - Moved low-level `Worker env.DB.batch` SQL trace & schema telemetry to a dedicated **Developer SQL & Batch Telemetry** / **开发者 SQL 与批处理遥测** tab alongside **Free-Tier Capacity Calculator** / **免费额度测算**.
  - Added an architectural cross-link callout pointing mid/large-scale UGC moderation needs to [`comment-101-engine`](https://github.com/Liyuk/comment-101-engine).
- **Full ZH/EN Bilingual Interactive UI (`src/demo/i18n.ts`, `packages/web/d1-anon-comments.ts`):**
  - Added `EN | 中文` segmented toggle synchronized with `?lang=en|zh` URL state. Every header, tab, button, placeholder, badge, capacity warning, telemetry label, and moderation drawer control renders in pure English (`?lang=en`) or pure idiomatic Chinese (`?lang=zh`) with zero mixed-language UI chrome.
  - Localized fallback error strings and `aria-label` in `<d1-anon-comments>` / `<d1-article-like>`, plus CSS variable dark-mode theming for `<d1-article-like>`.

### Added
- **Bilingual Parity & Onboarding Tests (`tests/demo-i18n.test.ts`):** Automated checks verifying EN/ZH key parity, absence of CJK leakage in EN UI chrome, localized ZH capacity quota warnings, and first-screen layout separation.
- **Astro Ecosystem Promotion Playbook (`README.md`, `README.zh-CN.md`):** Documented launch roadmap tracking [Issue #1](https://github.com/Liyuk/d1-anon-comments/issues/1).

## [1.0.0] - 2026-12-14

### Added
- **D1 Schema & Migrations (`migrations/0001_init.sql`):** Normalized `comments`, `likes`, `rate_limits`, and `reply_notices` tables with composite indexes `(article_key, status, created_at DESC)`, `(article_key, parent_id, status, created_at ASC)`, and `(article_key, target_type, target_id)`, `ON DELETE CASCADE`, polymorphic like cleanup trigger, and idempotent `AFTER UPDATE` reply-notice queue trigger.
- **Shared Canonical `article_key` & Capacity Model (`src/shared/`):** Bilingual path normalizer stripping origin, query/hash, trailing-slash drift, and locale prefixes (`/en/...` -> `/...`), plus `computeCapacityBudget` modeling `1V` batched vs `3V` naive Worker requests and D1 row reads/writes.
- **Cloudflare Workers API (`src/worker/`):**
  - `GET /api/comments` collapsing comments, 2-level replies, approved totals, article likes, and comment likes into **1 `env.DB.batch([...])` call** (`1V`) with stable `(created_at, id)` keyset pagination.
  - `POST /api/comments` enforcing 8,192-byte body cap, 4,000-char body cap, 40-char nickname cap, server-generated neutral nicknames, `Origin` verification, same-article approved reply-target checks, progressive anti-spam hooks (honeypot, optional signed mount-timing token, optional Turnstile hook), salted SHA-256 IP-hash rate limits (`5/hr`) with automatic expired-bucket pruning, and `pending` default status.
  - `GET / POST / PUT / DELETE /api/likes` for polymorphic article & comment likes (`5 changes/min` per salted IP hash).
  - Protected `/api/admin/*` endpoints for `approve` / `reject` / `delete` (with `[deleted]` parent tombstoning when approved replies exist or atomic `cascade=true` purge), `reply_notices` queue flushing, and JSON export.
  - Split `OwnerAlertTransport` (native Cloudflare `send_email` binding / webhook) and optional `ReaderReplyTransport` (Resend / MailChannels / webhook) with 5-attempt backoff and HMAC-SHA256 `/api/unsubscribe`.
- **Giscus Migration Helper & CLI (`src/migration/giscus.ts`, `bin/d1-anon-comments.mjs`):** Imports exported GitHub Discussions GraphQL JSON into idempotent SQL seeds with normalized `article_key` and `notify_on_reply = 0`.
- **In-Memory D1 Test Adapter (`src/testing/d1-memory.ts`):** Built on Node 24's `node:sqlite` (`DatabaseSync`) supporting `prepare/bind/all/first/run/batch`, foreign keys, triggers, query-plan inspection, and batch telemetry.
- **Zero-SSR Frontend Drop-ins (`packages/web/`, `packages/astro/`):** Framework-agnostic `<d1-anon-comments>` & `<d1-article-like>` Custom Elements (strict `textContent` rendering, `IntersectionObserver` lazy loading, `MutationObserver` theme sync) plus static Astro wrapper (`AnonComments.astro`) and `wrangler.jsonc.example`.
- **Interactive Workbench & Capacity Calculator (`docs/`):** Deterministic `Seed = 20261214` browser demo with live comment/reply/like simulation, Owner Moderation Drawer, Reply Notification Email + HMAC Unsubscribe inspector, `env.DB.batch` telemetry, and Cloudflare Free-Tier Capacity Calculator.
