import { MIN_ELAPSED_SUBMIT_MS } from '../shared/constants.ts';
import { verifySignedMountToken } from './crypto.ts';
import type { TurnstileVerifier, WorkerEnv } from './types.ts';

export function parseAllowedOrigins(env: WorkerEnv, requestUrl: URL): Set<string> {
  const allowed = new Set<string>([requestUrl.origin]);
  if (env.SITE_PUBLIC_ORIGIN) {
    try {
      allowed.add(new URL(env.SITE_PUBLIC_ORIGIN).origin);
    } catch {
      // ignore malformed env value
    }
  }
  if (env.ALLOWED_ORIGINS) {
    for (const part of env.ALLOWED_ORIGINS.split(',')) {
      const trimmed = part.trim();
      if (!trimmed) continue;
      try {
        allowed.add(new URL(trimmed).origin);
      } catch {
        // ignore malformed origin
      }
    }
  }
  return allowed;
}

export function validateMutationOrigin(request: Request, env: WorkerEnv): { ok: boolean; origin: string | null } {
  const originHeader = request.headers.get('Origin');
  const refererHeader = request.headers.get('Referer');
  const allowed = parseAllowedOrigins(env, new URL(request.url));

  if (env.ALLOWED_ORIGINS === '*') {
    return { ok: true, origin: originHeader ?? '*' };
  }

  if (originHeader) {
    return { ok: allowed.has(originHeader), origin: originHeader };
  }

  if (refererHeader) {
    try {
      const refOrigin = new URL(refererHeader).origin;
      return { ok: allowed.has(refOrigin), origin: refOrigin };
    } catch {
      return { ok: false, origin: null };
    }
  }

  // Non-browser curl/API calls without Origin or Referer are rejected unless ALLOWED_ORIGINS includes '*'
  // or caller explicitly supplies a matching Origin header.
  return { ok: false, origin: null };
}

export function createTurnstileVerifier(
  secretKey: string,
  fetchImpl: typeof fetch = fetch,
): TurnstileVerifier {
  return {
    async verify(token: string, remoteIp: string | null): Promise<boolean> {
      if (!token.trim()) return false;
      const body = new URLSearchParams({
        secret: secretKey,
        response: token.trim(),
      });
      if (remoteIp) body.set('remoteip', remoteIp);
      const response = await fetchImpl('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: body.toString(),
      });
      if (!response.ok) return false;
      const data = (await response.json()) as { success?: boolean };
      return data.success === true;
    },
  };
}

export interface AntiSpamCheckInput {
  honeypot?: unknown;
  mountToken?: unknown;
  turnstileToken?: unknown;
  remoteIp: string | null;
  nowMs: number;
  env: WorkerEnv;
  turnstileVerifier?: TurnstileVerifier;
}

export async function runProgressiveAntiSpam(
  input: AntiSpamCheckInput,
): Promise<{ ok: boolean; status: number; error?: string }> {
  // 1. Honeypot: bots blindly fill hidden `website` / `hp` inputs
  if (typeof input.honeypot === 'string' && input.honeypot.trim().length > 0) {
    return { ok: false, status: 400, error: 'Submission rejected by anti-spam filter.' };
  }

  // 2. Stateless elapsed-time check when mount token is supplied (or configured via MOUNT_TOKEN_SECRET)
  const minElapsedRaw = input.env.MIN_ELAPSED_SUBMIT_MS;
  const minElapsedMs =
    minElapsedRaw !== undefined && minElapsedRaw !== ''
      ? Math.max(0, Number(minElapsedRaw))
      : MIN_ELAPSED_SUBMIT_MS;

  if (input.env.MOUNT_TOKEN_SECRET && minElapsedMs > 0) {
    if (typeof input.mountToken !== 'string' || !input.mountToken) {
      return { ok: false, status: 400, error: 'Missing widget mount token.' };
    }
    const timing = await verifySignedMountToken(
      input.mountToken,
      input.env.MOUNT_TOKEN_SECRET,
      input.nowMs,
      minElapsedMs,
    );
    if (!timing.ok) {
      return { ok: false, status: 400, error: timing.reason ?? 'Invalid mount timing.' };
    }
  }

  // 3. Optional Turnstile verification hook (disabled by default until escalated)
  if (input.env.TURNSTILE_SECRET_KEY || input.turnstileVerifier) {
    const token = typeof input.turnstileToken === 'string' ? input.turnstileToken : '';
    const verifier =
      input.turnstileVerifier ?? createTurnstileVerifier(input.env.TURNSTILE_SECRET_KEY ?? '');
    const passed = await verifier.verify(token, input.remoteIp);
    if (!passed) {
      return { ok: false, status: 403, error: 'Human verification check failed.' };
    }
  }

  return { ok: true, status: 200 };
}
