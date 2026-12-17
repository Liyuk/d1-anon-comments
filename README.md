# `d1-anon-comments`

**Zero-login, moderation-first comments & likes for static sites on Cloudflare Workers + D1.**

[![CI](https://github.com/Liyuk/d1-anon-comments/actions/workflows/ci.yml/badge.svg)](https://github.com/Liyuk/d1-anon-comments/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-d95b16.svg)](./LICENSE)

[Live Cloudflare Edge Workshop & Capacity Calculator](https://liyuk.github.io/d1-anon-comments/) · [简体中文](./README.zh-CN.md) · [Competitive Landscape](./docs/COMPETITIVE_LANDSCAPE.md) · [Project Story (中文草稿)](./docs/PROJECT_STORY.md)

---

## Why `d1-anon-comments` Exists

Static blogs hosted on GitHub Pages or Cloudflare Pages commonly default to **Giscus** (GitHub Discussions). Giscus is zero-ops and reliable, yet it requires every reader to authorize via GitHub OAuth before posting a comment or reaction.

Meanwhile, **Cusdis** (`djyde/cusdis`, 2,773 stars)—long the simplest tiny embed for zero-login, moderation-first comments—was archived in July 2026 and `cusdis.com` went offline in late 2026. Existing alternatives either demand persistent VPS containers (`Remark42`, `Artalk`, `Isso`), widen XSS surfaces with rich Markdown parsers (`Waline` CVE-2026-64671), lock Astro sites into SSR adapters (`astro-d1-comments`), or carry multi-binding complexity (`Garrul`, `StaticLayer`).

`d1-anon-comments` keeps a tight, auditable boundary:

- **Zero external runtime dependencies** (Node 24 + strict TypeScript; ~8.5 KB gzipped `<d1-anon-comments>` Web Component).
- **Zero-OAuth, plain-text-only rendering** (`textContent`, never `innerHTML`) capped at `8,192 B` request bodies, `4,000` body chars, and `40` nickname chars (server generates a neutral random handle when blank).
- **Moderation-first (`pending` → `approved`)** with orphan-safe deletion: `ON DELETE CASCADE`, `AFTER DELETE` polymorphic like cleanup, `[deleted]` parent tombstoning when approved replies exist, and atomic `env.DB.batch` cascade purge.
- **Single-request `1V` initial load** (`R = 1V + C + L + O`): `GET /api/comments` bundles roots, 2-level replies, total approved count, article likes, and comment likes into **one `env.DB.batch([...])` call** and emits `d1-anon:hydrated` so standalone `<d1-article-like>` buttons cost zero extra reads. (Crucial because Cloudflare Workers Free counts **Cache API hits** toward the 100k req/day cap.)
- **Bilingual canonical `article_key`:** shared `normalizeArticleKey(path, locales)` strips origin, query/hash, trailing-slash drift, and locale prefixes (`/en/...` → `/...`) across frontend, API, and Giscus migrations.
- **Split mail & webhook transports:** `OwnerAlertTransport` works at `$0` via Cloudflare's native `send_email` binding (owner-only per `E_RECIPIENT_PLAN_RESTRICTED`), while `ReaderReplyTransport` (`none | resend | mailchannels | webhook`) is strictly optional and auto-hides the opt-in email field when `none`.
- **In-memory D1 test adapter (`node:sqlite`):** runs real SQLite migrations, triggers, foreign keys, `EXPLAIN QUERY PLAN` composite-index verification, and `db.batch()` semantics cleanly under `node --test` without a Cloudflare account.

---

## Screenshots (Cloudflare Edge Workshop, `v1.2.0`)

![Cloudflare Edge Workshop & Realistic Blog Embed (EN)](./docs/screenshots/hero.png)
*English workshop (`?lang=en`): warm stone paper (`#FAFAF9`) + Cloudflare tangerine (`#D95B16`) visual identity framing a realistic Astro blog post with `<d1-article-like>` + `<d1-anon-comments>`, paired with the 1-click **Deploy Guide** modal trigger, **Moderation Drawer**, **Reply Transport** (`Resend` / `Webhook` / `None`), and **Salted-IP Rate Limit Probe**.*

![Cloudflare Edge Workshop & Realistic Blog Embed (ZH)](./docs/screenshots/hero-zh.png)
*Chinese workshop (`?lang=zh` / `中文` toggle): 100% pure Chinese UI chrome across the blog embed, **接入我的博客** deploy guide, moderation queue, salted-IP probe, capacity calculator, and SQL trace.*

![Owner Moderation Drawer and Mail Inspector](./docs/screenshots/moderation-drawer.png)
*Owner Moderation Drawer displaying pending items, `OwnerAlertTransport` (`send_email`), `ReaderReplyTransport` queue (`reply_notices`, supporting both email and webhook JSON payload previews), HMAC-SHA256 unsubscribe URL, and batch SQL trace.*

![Cloudflare Free-Tier Capacity Calculator](./docs/screenshots/capacity-calculator.png)
*Interactive Free-Tier Capacity Calculator contrasting `1V` batched reads (`39.43%` of 100k Worker req/day) against `3V` naive unbatched reads (`117.43%` over quota) during a `65k PV/day` spike.*

---

## Architecture

```mermaid
flowchart LR
    StaticSite["Static Site (Astro / Hugo / HTML)"] --> Widget["&lt;d1-anon-comments&gt; &amp; &lt;d1-article-like&gt;"]
    Widget -- "GET /api/comments (1V)" --> Worker["Cloudflare Worker API"]
    Widget -- "d1-anon:hydrated (0 extra reads)" --> LikeBtn["Standalone Article Like"]
    Worker -- "1 env.DB.batch([5 queries])" --> D1[("Cloudflare D1 (SQLite)")]
    Worker -- "POST pending alert ($0)" --> OwnerMail["OwnerAlertTransport (send_email)"]
    D1 -- "AFTER UPDATE trigger" --> Queue["reply_notices table"]
    Cron["Cron Trigger (*/5)"] -- "Claims + 5x retry + HMAC unsub" --> ReaderMail["ReaderReplyTransport (Resend / Webhook / None)"]
```

---

## Quickstart

### 1. Verify Locally (Zero Cloudflare Account Required)

```bash
npm ci
npm run typecheck
npm run build
npm test
npm run build:demo
npm pack --dry-run
```

### 2. Deploy Worker & D1 Schema (or Copy from the Live Deploy Guide Modal)

1. Create your D1 database and apply [`migrations/0001_init.sql`](./migrations/0001_init.sql):
   ```bash
   npx wrangler d1 create d1_anon_comments
   npx wrangler d1 migrations apply d1_anon_comments --remote
   ```
2. Add the D1 binding to `wrangler.toml` (or copy [`packages/astro/wrangler.jsonc.example`](./packages/astro/wrangler.jsonc.example) to `wrangler.jsonc` for JSONC).
3. Configure Wrangler secrets (`IP_SALT` is also accepted as an alias for `IP_HASH_SALT`):
   ```bash
   npx wrangler secret put ADMIN_TOKEN
   npx wrangler secret put IP_HASH_SALT
   npx wrangler secret put UNSUBSCRIBE_SECRET
   ```
4. Drop [`packages/astro/AnonComments.astro`](./packages/astro/AnonComments.astro) (`d1-anon-comments/astro`) into `astro-fourfold` or any `output: 'static'` Astro layout via `<Comments slug={slug} />`, or mount `<d1-anon-comments>` from `d1-anon-comments/web`.

### 3. CLI Utilities

```bash
# Estimate Cloudflare Free-Tier utilization (1V vs 3V)
node bin/d1-anon-comments.mjs budget --pv 65000 --load-rate 0.6 --comments 25 --likes 90

# Convert exported GitHub Discussions / Giscus GraphQL JSON to normalized D1 SQL seed
node bin/d1-anon-comments.mjs migrate:giscus --input giscus-export.json --out seed-giscus.sql

# Moderate comments from terminal
node bin/d1-anon-comments.mjs moderate list --url https://comments.example.com --token "$ADMIN_TOKEN"
node bin/d1-anon-comments.mjs moderate approve --url https://comments.example.com --token "$ADMIN_TOKEN" --id cmt_...
```

---

## Who Should NOT Use This

`d1-anon-comments` was built from a strict MVP scope—and in [`comments-and-likes-for-a-static-blog`](https://liyuk.com/en/writing/2026/10/comments-and-likes-for-a-static-blog/), the author deliberately kept `liyuk.com` production on **Giscus** after validating this D1 prototype:

- **Use Giscus** if your readers are developers who already use GitHub and actively comment today—you get zero database ops, zero spam moderation overhead, and native GitHub reply threads.
- **Use Garrul** (`KingPin/Garrul`) if you want an all-in-one Cloudflare D1 system *right now* with OAuth, Markdown, R2 uploads, Workers AI spam scoring, and operator bots.
- **Use Remark42 / Artalk / Isso** if you run a VPS/Docker host and want mature multi-OAuth, full admin dashboards, and RSS feeds.
- **Use Hyvor Talk or FastComments** if you want fully managed EU/GDPR hosting and an SLA for a small monthly fee.
- **Need mid/large-scale UGC moderation, dual-zone lexicons, and Search/AI retraction architecture?** See [`comment-101-engine`](https://github.com/Liyuk/comment-101-engine).

---

## Contributing, Security & Astro Ecosystem Launch

- **Contributing:** See [CONTRIBUTING.md](./CONTRIBUTING.md) for architecture invariants and local verification commands. New adapters/transports can be proposed via the [Platform Adapter issue form](./.github/ISSUE_TEMPLATE/platform-adapter.yml).
- **Security:** See [SECURITY.md](./SECURITY.md) for vulnerability reporting and built-in security boundaries.
- **Astro Ecosystem Roadmap:** Tracked in **[Issue #1 — Distribution & Promotion Playbook: Astro Ecosystem Launch](https://github.com/Liyuk/d1-anon-comments/issues/1)** (official `astro.build/integrations` listing, `Liyuk/astro-fourfold` static recipe, `@liyuk/d1-anon-comments` npm release, and `awesome-astro`).

---

## License

[MIT](./LICENSE) © 2026 Liyuk
