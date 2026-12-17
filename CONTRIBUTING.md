# Contributing to `d1-anon-comments`

Thanks for helping improve `d1-anon-comments`! This repository is intentionally compact, auditable, and zero-dependency at runtime. Before opening an issue or pull request, please review the invariants and checks below.

## Architecture Invariants

1. **Zero external runtime dependencies:** The project runs on Node 24 (`v24.18.0` via `.node-version`) and strict TypeScript. Only `typescript` and `@types/node` belong in `devDependencies`.
2. **Plain-text safety (`textContent` only):** Comment `nickname` and `body` must always be rendered via DOM `.textContent`—never `.innerHTML`, HTML sanitizers, or Markdown parsers.
3. **Single-source `article_key` normalization:** `src/shared/article-key.ts` (`normalizeArticleKey`) is shared across the Worker API (`src/worker/`), Web Component (`packages/web/`), Giscus importer (`src/migration/giscus.ts`), and interactive demo (`src/demo/workbench.ts`).
4. **`1V` Batched Hydration:** `GET /api/comments` executes in **one** `env.DB.batch([...])` call (`5` statements) and dispatches `d1-anon:hydrated` so standalone `<d1-article-like>` buttons make zero extra initial reads.
5. **Orphan-safe deletion:** `migrations/0001_init.sql` owns all tables, composite indexes, `ON DELETE CASCADE`, and triggers. Because SQLite/D1 defaults to `recursive_triggers = OFF`, any deletion code path must keep `[deleted]` tombstoning and explicit `db.batch` cleanup intact.
6. **Split mail transports:** Keep `OwnerAlertTransport` (Cloudflare `send_email` binding) separate from optional `ReaderReplyTransport` (`none | resend | mailchannels | webhook`).

## Local Setup & Verification

```bash
npm ci
npm run typecheck
npm run build
npm test
npm run build:demo
npm pack --dry-run
```

If you modify `src/demo/` or `scripts/build-demo.mjs`:
- Maintain 100% EN/ZH bilingual parity in `src/demo/i18n.ts` (`npm test` verifies zero CJK leakage in EN mode and localized ZH strings).
- Rebuild `docs/` with `npm run build:demo` and include the updated `docs/` artifacts in your PR.

## Platform Adapters & Ecosystem Recipes

Want to add a wrapper or starter recipe for another static-site generator (Astro themes like `astro-fourfold`, Hugo, Eleventy, Hexo, Plain HTML) or a new reply notification transport? Open an issue using the **Platform Adapter / Integration Request** template, or reference [Issue #1](https://github.com/Liyuk/d1-anon-comments/issues/1) for the Astro ecosystem launch track.
