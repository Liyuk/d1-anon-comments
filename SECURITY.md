# Security Policy

## Supported Versions

| Version | Supported |
| --- | --- |
| `1.2.x` | Yes |
| `1.1.x` | Security fixes only |
| `< 1.1.0` | No |

## Reporting a Vulnerability

If you discover a security vulnerability in `d1-anon-comments`, **please do not open a public GitHub issue** with exploit details.

Instead, report it privately via GitHub Security Advisories:
- Go to **Security → Advisories → Report a vulnerability** in [Liyuk/d1-anon-comments](https://github.com/Liyuk/d1-anon-comments/security/advisories).

Include:
1. Affected component (`src/worker/`, `packages/web/`, `migrations/0001_init.sql`, or CLI).
2. Reproduction steps or minimal test case (ideally runnable against `src/testing/d1-memory.ts`).
3. Expected vs. actual security boundary behavior.

We aim to acknowledge reports within 72 hours and coordinate a patched release before public disclosure.

## Built-In Security Boundaries

- **XSS Prevention:** `<d1-anon-comments>` renders all user-supplied fields (`nickname`, `body`, `replyToNickname`) strictly via DOM `.textContent`, avoiding HTML/Markdown parser bypasses.
- **Request & Payload Bounds:** `POST /api/comments` enforces an `8,192 B` request body cap, `4,000` body character limit, `40` nickname character limit, and `Origin` validation (`ALLOWED_ORIGINS`).
- **Privacy-Preserving Rate Limiting:** Client IPs are never persisted in raw form; `rate_limits` stores salted SHA-256 hashes using `IP_HASH_SALT` (or `IP_SALT`).
- **Admin & Unsubscribe Auth:** `/api/admin/*` requires constant-time bearer verification against `ADMIN_TOKEN`; one-click reader unsubscribe links are signed with `HMAC-SHA256` (`UNSUBSCRIBE_SECRET`).
- **Pre-Moderation Default:** All public submissions enter `pending` state until explicitly approved by the site owner.
