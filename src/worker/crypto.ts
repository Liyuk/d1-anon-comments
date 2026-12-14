import {
  NEUTRAL_NICKNAME_ADJECTIVES,
  NEUTRAL_NICKNAME_NOUNS,
} from '../shared/constants.ts';

function toHex(bytes: Uint8Array): string {
  let out = '';
  for (const byte of bytes) {
    out += byte.toString(16).padStart(2, '0');
  }
  return out;
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromBase64Url(input: string): Uint8Array | null {
  try {
    const padded = input.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((input.length + 3) % 4);
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  } catch {
    return null;
  }
}

export async function sha256Hex(input: string): Promise<string> {
  const encoded = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', encoded);
  return toHex(new Uint8Array(digest));
}

export async function saltedIpHash(ip: string, salt: string): Promise<string> {
  if (!salt) {
    throw new Error('IP_HASH_SALT must not be empty.');
  }
  return sha256Hex(`${salt}:${ip.trim() || 'unknown'}`);
}

export async function signHmac(payload: string, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const signature = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payload));
  return toBase64Url(new Uint8Array(signature));
}

export async function verifyHmac(payload: string, signature: string, secret: string): Promise<boolean> {
  const expected = await signHmac(payload, secret);
  return timingSafeEqual(expected, signature);
}

export function timingSafeEqual(a: string, b: string): boolean {
  const bytesA = new TextEncoder().encode(a);
  const bytesB = new TextEncoder().encode(b);
  if (bytesA.length !== bytesB.length) return false;
  let diff = 0;
  for (let i = 0; i < bytesA.length; i += 1) {
    diff |= (bytesA[i] ?? 0) ^ (bytesB[i] ?? 0);
  }
  return diff === 0;
}

export function createCommentId(): string {
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  return `cmt_${toHex(bytes)}`;
}

export function generateNeutralNickname(): string {
  const bytes = new Uint8Array(4);
  crypto.getRandomValues(bytes);
  const adj = NEUTRAL_NICKNAME_ADJECTIVES[(bytes[0] ?? 0) % NEUTRAL_NICKNAME_ADJECTIVES.length] ?? 'Quiet';
  const noun = NEUTRAL_NICKNAME_NOUNS[(bytes[1] ?? 0) % NEUTRAL_NICKNAME_NOUNS.length] ?? 'Reader';
  const num = (((bytes[2] ?? 0) << 8) | (bytes[3] ?? 0)) % 90 + 10;
  return `${adj} ${noun} #${num}`;
}

export async function createSignedMountToken(issuedAtMs: number, secret: string): Promise<string> {
  const payload = String(issuedAtMs);
  const sig = await signHmac(`mount:${payload}`, secret);
  return `${payload}.${sig}`;
}

export async function verifySignedMountToken(
  token: string,
  secret: string,
  nowMs: number,
  minElapsedMs: number,
  maxAgeMs = 24 * 60 * 60 * 1000,
): Promise<{ ok: boolean; reason?: string }> {
  const dot = token.indexOf('.');
  if (dot <= 0) return { ok: false, reason: 'Malformed mount token.' };
  const rawTs = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  const issuedAtMs = Number(rawTs);
  if (!Number.isFinite(issuedAtMs)) return { ok: false, reason: 'Invalid mount timestamp.' };
  const valid = await verifyHmac(`mount:${rawTs}`, sig, secret);
  if (!valid) return { ok: false, reason: 'Invalid mount token signature.' };
  const elapsed = nowMs - issuedAtMs;
  if (elapsed < minElapsedMs) {
    return { ok: false, reason: `Submitted too quickly (${elapsed}ms < ${minElapsedMs}ms).` };
  }
  if (elapsed > maxAgeMs) {
    return { ok: false, reason: 'Mount token expired; please reload the thread.' };
  }
  return { ok: true };
}

export async function createUnsubscribeToken(
  commentId: string,
  email: string,
  secret: string,
): Promise<string> {
  return signHmac(`unsub:${commentId}:${email.toLowerCase()}`, secret);
}

export async function verifyUnsubscribeToken(
  commentId: string,
  email: string,
  token: string,
  secret: string,
): Promise<boolean> {
  return verifyHmac(`unsub:${commentId}:${email.toLowerCase()}`, token, secret);
}

export function encodeCursor(createdAt: string, id: string): string {
  const raw = JSON.stringify({ c: createdAt, i: id });
  return toBase64Url(new TextEncoder().encode(raw));
}

export function decodeCursor(cursor: string): { createdAt: string; id: string } | null {
  const bytes = fromBase64Url(cursor);
  if (!bytes) return null;
  try {
    const parsed = JSON.parse(new TextDecoder().decode(bytes)) as { c?: unknown; i?: unknown };
    if (typeof parsed.c === 'string' && typeof parsed.i === 'string' && parsed.c && parsed.i) {
      return { createdAt: parsed.c, id: parsed.i };
    }
    return null;
  } catch {
    return null;
  }
}
