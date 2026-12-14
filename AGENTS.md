# AGENTS.md — Repository Contract for `d1-anon-comments`

This repository implements a lightweight, zero-SSR anonymous comments & likes kit for static blogs on Cloudflare Workers + D1.

## Architecture Invariants

- **Runtime & dependencies:** Node `24.18.0` (`.node-version`) + strict TypeScript (`tsconfig.json`, `tsconfig.web.json`) with **zero external runtime dependencies**. Only `typescript` and `@types/node` belong in `devDependencies`.
- **Single-source `article_key` normalization:** `src/shared/article-key.ts` (`normalizeArticleKey`) is shared across the Worker API (`src/worker/`), Web Component (`packages/web/`), Giscus importer (`src/migration/giscus.ts`), and browser workbench (`src/demo/workbench.ts`). Never duplicate path/locale stripping logic elsewhere.
- **Plain-text safety:** Comment `nickname` and `body` must ALWAYS be rendered via DOM `.textContent` (never `.innerHTML`). Never add Markdown or raw HTML rendering in v1.
- **`1V` Batched Hydration:** Initial thread hydration (`GET /api/comments`) executes in **one** `env.DB.batch([...])` call (`5` statements) and broadcasts `d1-anon:hydrated` so standalone `<d1-article-like>` elements make zero extra initial reads.
- **Schema & Orphan Cleanup:** `migrations/0001_init.sql` owns all tables, composite indexes, `ON DELETE CASCADE`, and triggers. Because SQLite/D1 leaves `recursive_triggers = OFF`, any deletion path in `src/worker/routes.ts` must preserve the tombstone-if-approved-children / atomic-`batch` purge guarantees so zero polymorphic `likes` or `reply_notices` are orphaned.
- **Split Mail Transports:** Keep `OwnerAlertTransport` (works free via Cloudflare `send_email` binding) cleanly separated from optional `ReaderReplyTransport`. When `READER_MAIL_PROVIDER === 'none'`, the API must report `capabilities.replyNotificationsEnabled = false` and reject `notifyOnReply: true` payloads.

## Verification Commands

- `npm run typecheck` — strict `tsc --noEmit` across Node, Worker, Web, and tests
- `npm test` — Node 24 native test runner (`node --test tests/*.test.ts`) backed by `node:sqlite` in-memory D1 adapter (`src/testing/d1-memory.ts`)
- `npm run build:demo` — rebuilds deterministic `Seed = 20261214` interactive GitHub Pages workbench into `docs/`
- `npm run ci` — full verification chain (`typecheck` + `test` + `build:demo`)

Do not commit `node_modules/`, `dist/`, `.wrangler/`, or secrets.
