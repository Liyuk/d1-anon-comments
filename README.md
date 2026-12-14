# `d1-anon-comments`

**Zero-login, moderation-first comments & likes for static sites on Cloudflare Workers + D1.**

[![CI](https://github.com/Liyuk/d1-anon-comments/actions/workflows/ci.yml/badge.svg)](https://github.com/Liyuk/d1-anon-comments/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-0f766e.svg)](./LICENSE)

[Live Interactive Workbench & Capacity Calculator (Seed = 20261214)](https://liyuk.github.io/d1-anon-comments/) · [简体中文](./README.zh-CN.md) · [Competitive Landscape](./docs/COMPETITIVE_LANDSCAPE.md) · [Project Story (中文草稿)](./docs/PROJECT_STORY.md)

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
- **Split mail transports:** `OwnerAlertTransport` works at `$0` via Cloudflare's native `send_email` binding (owner-only per `E_RECIPIENT_PLAN_RESTRICTED`), while `ReaderReplyTransport` (`none | resend | mailchannels | webhook`) is strictly optional and auto-hides the opt-in email field when `none`.
- **In-memory D1 test adapter (`node:sqlite`):** runs real SQLite migrations, triggers, foreign keys, `EXPLAIN QUERY PLAN` composite-index verification, and `db.batch()` semantics cleanly under `node --test` without a Cloudflare account.

---

## Screenshots (Live Workbench, `v1.1.0` · Seed = 20261214)

![Interactive Workbench Hero View (EN)](./docs/screenshots/hero.png)
*English workbench (`?lang=en`): 3-second product onboarding banner, 3-step deploy cheat sheet (`wrangler d1 migrations apply`, Cloudflare Pages Function, `<AnonComments />`), architectural cross-link to `comment-101-engine`, `<d1-anon-comments>` + `<d1-article-like>`, and front-and-center Owner Moderation summary (`Developer SQL & Batch Telemetry` moved to its own tab).*

![Interactive Workbench Hero View (ZH)](./docs/screenshots/hero-zh.png)
*Chinese workbench (`?lang=zh` / `中文` toggle): 100% pure Chinese UI chrome across onboarding, widget, moderation drawer, capacity calculator, and developer telemetry.*

![Owner Moderation Drawer and Mail Inspector](./docs/screenshots/moderation-drawer.png)
*Owner Moderation Drawer displaying pending items, `OwnerAlertTransport` (`send_email`), `ReaderReplyTransport` queue (`reply_notices`), HMAC-SHA256 unsubscribe URL, and batch SQL trace.*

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
npm test
npm run build:demo
```

### 2. Deploy Worker & D1 Schema

1. Copy [`packages/astro/wrangler.jsonc.example`](./packages/astro/wrangler.jsonc.example) to `wrangler.jsonc` and bind your D1 `database_id`.
2. Apply [`migrations/0001_init.sql`](./migrations/0001_init.sql):
   ```bash
   npx wrangler d1 migrations apply d1_anon_comments --remote
   ```
3. Configure secrets:
   ```bash
   npx wrangler secret put IP_HASH_SALT
   npx wrangler secret put ADMIN_TOKEN
   npx wrangler secret put UNSUBSCRIBE_SECRET
   ```
4. Mount [`packages/astro/AnonComments.astro`](./packages/astro/AnonComments.astro) (in `output: 'static'` builds) or `<d1-anon-comments>` from [`packages/web/d1-anon-comments.ts`](./packages/web/d1-anon-comments.ts) in any static site.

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

## Roadmap & Astro Ecosystem Launch

Following the `v1.1.0` onboarding & bilingual UI release, distribution and ecosystem integration tasks are tracked in **[Issue #1 — Distribution & Promotion Playbook: Astro Ecosystem Launch](https://github.com/Liyuk/d1-anon-comments/issues/1)**:

- Submit to the official `astro.build/integrations` directory and `awesome-astro`.
- Add an optional opt-in integration recipe for `Liyuk/astro-fourfold` users (`output: 'static'`).
- Publish `@liyuk/d1-anon-comments` on npm and submit a Cloudflare Workers/D1 blog starter recipe.
- Share in Astro Discord `#showcase` and Astro monthly showcase/newsletter, funneling template adopters to [`liyuk.com` FIELD NOTES](https://liyuk.com/).

---

## License

[MIT](./LICENSE) © 2026 Liyuk
