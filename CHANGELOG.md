# Changelog

All notable changes to `d1-anon-comments` are documented in this file.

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
