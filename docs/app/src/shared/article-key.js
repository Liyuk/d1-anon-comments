import { DEFAULT_LOCALES } from "./constants.js";
const MAX_ARTICLE_KEY_LENGTH = 512;
function extractPathname(rawPath) {
    const trimmed = rawPath.trim();
    if (!trimmed) {
        throw new Error('Article key cannot be empty.');
    }
    if (/^https?:\/\//i.test(trimmed)) {
        const parsed = new URL(trimmed);
        return parsed.pathname;
    }
    const withoutHash = trimmed.split('#')[0] ?? '';
    const withoutQuery = withoutHash.split('?')[0] ?? '';
    return withoutQuery;
}
/**
 * Canonicalizes a page URL or path into a bilingual-unified `article_key`.
 *
 * Rules:
 * 1. Strips origin, query parameters, and hash fragments.
 * 2. Collapses duplicate slashes and rejects path traversal (`..`).
 * 3. Strips one matching leading locale prefix (e.g. `/en/`) so translated pages
 *    share one discussion thread.
 * 4. Always includes a leading `/` and a trailing `/` (root stays `/`).
 */
export function normalizeArticleKey(rawPath, locales = DEFAULT_LOCALES) {
    const rawPathname = extractPathname(rawPath);
    const collapsed = rawPathname.replace(/\/{2,}/g, '/');
    let decoded = collapsed;
    try {
        decoded = decodeURI(collapsed);
    }
    catch {
        throw new Error('Article key contains invalid percent-encoding.');
    }
    const segments = decoded
        .split('/')
        .map((segment) => segment.trim())
        .filter((segment) => segment.length > 0);
    for (const segment of segments) {
        if (segment === '.' || segment === '..') {
            throw new Error('Article key cannot contain relative path segments.');
        }
    }
    const normalizedLocales = new Set(locales
        .map((locale) => locale.replace(/^\/+|\/+$/g, '').trim().toLowerCase())
        .filter(Boolean));
    if (segments.length > 0 && normalizedLocales.has((segments[0] ?? '').toLowerCase())) {
        segments.shift();
    }
    const canonical = segments.length === 0 ? '/' : `/${segments.join('/')}/`;
    if (canonical.length > MAX_ARTICLE_KEY_LENGTH) {
        throw new Error(`Article key exceeds ${MAX_ARTICLE_KEY_LENGTH} characters.`);
    }
    return canonical;
}
