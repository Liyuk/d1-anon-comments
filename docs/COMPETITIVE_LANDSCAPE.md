# Competitive Landscape: `d1-anon-comments`

- **Audit Date:** 2026-12-14
- **Origin Essay:** [`comments-and-likes-for-a-static-blog`](https://liyuk.com/writing/2026/10/comments-and-likes-for-a-static-blog/) (published 2026-10-30)
- **Scope:** Verified OSS, federated, legacy, commercial, and Cloudflare D1-native comment systems evaluated before designing and shipping `d1-anon-comments`.

---

## 1. The Problem Space & Why This Exists

Most static-blog comment evaluations stall between two poles:

1. **GitHub-backed embeds (Giscus / Utterances):** Zero database maintenance and clean spam protection, but readers must authorize via GitHub OAuth before leaving a quick note or like.
2. **Full social comment stacks (Waline / Remark42 / Artalk / Garrul):** Support anonymous comments, reactions, and moderation, at the cost of persistent VPS/Docker hosting, multi-service setups (KV + Turnstile + OAuth + Durable Objects), or rich Markdown HTML sanitizers with recurring XSS CVEs.

Meanwhile, **Cusdis** (`djyde/cusdis`, 2,773 stars)—historically the closest philosophical match for a tiny embed, zero reader login, and moderation-before-publish—was **archived on 2026-07-17**, and `cusdis.com` went offline in late 2026.

`d1-anon-comments` targets the resulting gap: an auditable, zero-SSR, MIT-licensed Workers + D1 kit with strict MVP boundaries, `1V` single-request `env.DB.batch([...])` hydration, normalized bilingual `article_key` mapping, split owner/reader mail transports, and explicit Cloudflare Free-tier quota math.

---

## 2. Primary Benchmark Matrix (Verified 2026-12-14)

| Name & URL | License / Pricing | Verified 2026-12 Traction & Status | Core Positioning | Architecture & Ops Friction | Privacy / Data Boundary | AI Integration | Real Strengths | Real Limitations |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| **Giscus**<br>https://github.com/giscus/giscus | MIT / Free (GitHub Discussions) | **12,280 stars**, 495 forks; active (`2026-05-26`) | Zero-backend static comments & reactions backed by GitHub Discussions | Single `<script>` pointing to `giscus.app`; requires public GitHub repo + Discussions | No ads or tracking cookies; **requires GitHub OAuth**; hosted on GitHub | None | Zero DB/server ops; GraphQL export; native GitHub thread notifications | Excludes non-GitHub readers; public repo required; path changes risk breaking mappings |
| **Remark42**<br>https://github.com/umputun/remark42 | MIT / Free self-hosted | **5,663 stars**, 469 forks; active (`v1.19.0`, `2026-12-09`) | Privacy-first full self-hosted comment engine | Single Go binary/Docker + embedded **BoltDB**; needs persistent VPS + backups | Zero trackers; optional anon posting; keyed IP hash; multi-OAuth; GDPR APIs | None (rule-based filters) | Battle-tested security; multi-OAuth + anon; Telegram/Slack/email; mature importers | Requires always-on VPS/Docker container & BoltDB volume; not Workers/D1 native |
| **Waline**<br>https://github.com/walinejs/waline | GPL-2.0 / Free self-hosted | **3,169 stars**, 659 forks; active (`2026-12-14`) | Serverless Valine successor with accounts, reactions, pageviews | Node/TS backend + external DB (Postgres/MySQL/SQLite/LeanCloud); ~100 KB gzipped client | Anonymous or logged-in; Akismet / cloud content-safety APIs optional | None native | Mature Hexo/Hugo/Astro ecosystem; reactions & pageviews; $0 on Vercel + managed DB | Rich Markdown/HTML surface (**CVE-2026-64671** stored XSS in `@waline/client <= 3.16.3`); GPL-2.0 copyleft; heavier bundle |
| **Artalk**<br>https://github.com/ArtalkJS/Artalk | MIT / Free self-hosted | **2,382 stars**, 214 forks; active (`v2.10.1`, `2026-10-25`) | Lightweight Go + Vanilla JS self-hosted comments & pageviews | Go binary/Docker + SQLite/MySQL/Postgres; ~40 KB JS client | Self-hosted data; pending-by-default option; CAPTCHA + Akismet/cloud checks | None native | Clean 40 KB client; full admin sidebar, multi-site, broad importers | Needs persistent Go server/VPS + backups; not Cloudflare Workers + D1 |
| **Cusdis**<br>https://github.com/djyde/cusdis | GPL-3.0 / **Archived & Host Down** | **2,773 stars**; **archived `2026-07-17`**; `cusdis.com` offline Oct–Dec 2026 | Tiny (~5 KB gzipped) embed, zero reader login, moderation-first | Legacy Next.js/Node + Postgres/SQLite | Minimal fields; moderation queue | None | Validated demand for tiny zero-login moderated embeds | **Dead/unmaintained**; no security fixes; Railway + Postgres ops; no likes or D1 |
| **Garrul**<br>https://github.com/KingPin/Garrul | Apache-2.0 / Free on Cloudflare | **66 stars**, 16 forks; active (`v2.52.0`, `2026-12-13`) | Full-featured Cloudflare-native comment platform | Single Worker + D1 + KV + Turnstile (+ optional DO, R2, Resend/Brevo, bots); <=30 KB widget | Anon or OAuth (5 providers); salted IP hashes; double-opt-in digests | **First-class:** Workers AI (`clef-flash` / `clef`) + OpenRouter + Akismet | Richest active D1 platform: reaction-only bar, 6 importers, AI spam scoring, operator bots | Large operational/feature surface (KV + Turnstile + OAuth + admin UI + DO); requires Turnstile by default |
| **Disqus**<br>https://disqus.com | Proprietary / Free (ads) or **\$12–\$180+/mo** | Legacy commercial incumbent (Zeta Global) | Turnkey hosted comment network | Single JS snippet; zero backend ops | **High privacy cost on Free:** required ads, third-party trackers, guest email required | **Pro (\$115+/mo):** AI moderation | Fast drop-in; 65+ languages; cross-site network | Free tier injects ads & tracker bloat; paid tiers scale by **total pageviews** |
| **Hyvor Talk**<br>https://hyvor.com/talk/pricing | Proprietary (EU) / **€5–€40+/mo** (no free plan) | Commercial privacy-focused SaaS | GDPR-compliant, ad-free hosted comments & reactions | Single embed snippet; EU-hosted | No ad trackers; EU data residency; guest commenting; SSO (Business €40/mo) | **FortGuard** ML spam filter | Zero maintenance; bills by embed credits rather than raw pageviews; WCAG | **€50/yr minimum**; Personal capped at 2,500 credits/mo; closed source |

---

## 3. Extended Landscape (D1 Peers, Classic OSS & Niche Alternatives)

| Name & URL | License / Pricing | Verified 2026-12 Status | Key Strengths | Key Limitations vs `d1-anon-comments` |
| --- | --- | --- | --- | --- |
| **Utterances**<br>https://github.com/utterance/utterances | MIT / Free | **9,713 stars**; stale (`2024-08-15`) | Pioneered GitHub Issues comments | Pollutes repo Issues; no nested replies; effectively superseded by Giscus |
| **Isso**<br>https://github.com/isso-comments/isso | MIT / Free | **5,313 stars**; maintained (`2026-12-08`) | Classic Python + SQLite lightweight self-host | Requires always-on Python WSGI/Docker host; cannot run on Cloudflare Workers + D1 |
| **Twikoo & Twikoo-Cloudflare**<br>https://github.com/twikoojs/twikoo-cloudflare | MIT / Free | **2,320 stars** (`twikoo`); **70 stars** (`twikoo-cloudflare`) | Strong Chinese static-blog community; R2 image uploads | Node-to-Worker shim strips `jsdom`/`nodemailer` to fit 1 MiB cap; **trailing slashes (`/post` vs `/post/`) are not normalized** |
| **Comentario**<br>https://gitlab.com/comentario/comentario | MIT / Free | **110 GitLab stars**; active 2026 | Actively maintained Go + Angular successor to dead Commento/Commento++ | Requires persistent Go + DB host; not Workers/D1 native |
| **StaticLayer**<br>https://github.com/Abla25/StaticLayer | **Elastic License 2.0 (ELv2)** *(not OSI)* | **10 stars**; pushed `2026-09-03` | Zero IP persistence; Web Worker PoW; `D1 batch()`; polls | **ELv2 restricts commercial/hosted reuse**; **no reader reply emails**; no bilingual `article_key` normalization |
| **edge-comments**<br>https://github.com/umstek/edge-comments | MIT / Free | **8 stars**; Rust/WASM; pushed `2026-12-09` | Compact Rust/WASM; `[deleted]` tombstones; 5-emoji reactions | **Post-moderated (open) by default**; **owner-only emails** via CF `send_email` (cannot email readers) |
| **YuuComments**<br>https://github.com/zxykevin/YuuComments | MIT / Free | **4 stars**; JS; pushed `2026-06-14` | Inline + iframe mode; nested replies, likes, EN/ZH UI | Markdown + LaTeX widens XSS/bundle surface; requires Turnstile; no bilingual `article_key` or retry queue |
| **astro-d1-comments**<br>https://github.com/jedibrillo/astro-d1-comments | MIT / Free | **1 star**; TS; pushed `2026-07-02` | Clean Astro 5 UX; canonicalizes trailing slashes | **Locks Astro to `@astrojs/cloudflare` SSR**; **no replies/threads, no likes, no email notifications** |
| **Cactus Comments**<br>https://cactus.chat | LGPL-3.0 / AGPL-3.0 | **37 GitLab stars**; backend stagnant May 2022 | Federated in Matrix chat rooms | Heavy Matrix Synapse + appservice ops; stagnant backend |
| **FastComments**<br>https://fastcomments.com/traffic-pricing | Proprietary / **\$0.99/mo+** Flex | Commercial SaaS | Cheapest hosted usage-billed option; GDPR DPA | Closed source; \$10/mo per extra site on Flex |

---

## 4. Concrete Architectural Differentiators Implemented in `d1-anon-comments`

1. **Orphaned-Reply & Polymorphic-Like Deletion Fix (`migrations/0001_init.sql` + `src/worker/routes.ts`):**
   - `comments` enforces `ON DELETE CASCADE` on `parent_id` and `reply_to_id`, while `trg_comments_after_delete_likes` cleans polymorphic `likes`.
   - Because SQLite/D1 disables `recursive_triggers` by default, moderation deletion defaults to `[deleted]` tombstones when an approved root has approved children (wiping PII and likes cleanly while keeping replies anchored), and `cascade=true` performs an explicit atomic `env.DB.batch([...])` purge leaving zero dangling likes or notices.
2. **Single-Request `1V` Hydration (`env.DB.batch([...])` + `d1-anon:hydrated`):**
   - Collapses 3 naive Worker requests (`comments`, `comments` widget article-likes, standalone `article-like` widget) into **one** `GET /api/comments` request executing 5 indexed statements in a single `env.DB.batch([...])` round-trip.
   - Crucial because Cloudflare Workers Free counts **Workers Cache hits** against the 100,000 req/day quota.
3. **Bilingual `article_key` Normalizer (`src/shared/article-key.ts`):**
   - Strips origin, query/hash, duplicate slashes, and configured locale prefixes (`/en/...` -> `/...`) consistently across the Web Component, Worker API, and Giscus importer—eliminating `twikoo-cloudflare`'s trailing-slash/locale split bug.
4. **Split Mail Transports (`OwnerAlertTransport` + optional `ReaderReplyTransport`):**
   - Directly accounts for Cloudflare's `E_RECIPIENT_PLAN_RESTRICTED` rule: `OwnerAlertTransport` works at `$0` via Cloudflare native `send_email` binding to the verified owner address, while `ReaderReplyTransport` (`none | resend | mailchannels | webhook`) is strictly optional—automatically hiding the UI email checkbox when `none`.
5. **First-Class Free-Tier Capacity Budgeter (`src/shared/capacity.ts` + CLI + Interactive Docs):**
   - Models `1V` batched vs `3V` naive Worker requests, indexed vs unindexed D1 `rows_read`, index write amplification (`rows_written`), and Cron polling overhead before deployment.

---

## 5. Honest "Who Should NOT Use This" Guide

| If your site matches this profile… | Use instead… | Why |
| --- | --- | --- |
| Developer blog whose audience already uses GitHub and actively comments today | **Giscus** | Zero DB, zero migrations, native GitHub notifications, zero spam ops |
| You want an all-in-one Cloudflare D1 system *right now* with OAuth, Markdown, R2 images, Workers AI spam scoring, and operator bots | **Garrul** | Apache-2.0 and actively maintained (`v2.52.0`); solves the full suite at higher complexity |
| You run a VPS/Docker stack and want multi-OAuth, full admin UI, RSS, and mature importers | **Remark42**, **Artalk**, or **Isso** | Years of production hardening without Cloudflare lock-in |
| You want zero maintenance, EU GDPR compliance, SLA, and don't mind paying | **Hyvor Talk** (€5/mo+) or **FastComments** (\$0.99/mo+) | Outsources moderation UI, email deliverability, and spam models |
| You require strong sybil-proof likes, rich Markdown/HTML comments, or multi-moderator RBAC | **Remark42** / **Artalk** / **Garrul** | `d1-anon-comments` intentionally uses browser-local `visitor_token` likes and plain-text `textContent` rendering |
