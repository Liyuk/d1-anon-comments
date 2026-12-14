export const MAX_REQUEST_BODY_BYTES = 8192;
export const MAX_COMMENT_BODY_CHARS = 4000;
export const MAX_NICKNAME_CHARS = 40;
export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 50;
export const COMMENT_RATE_LIMIT_PER_HOUR = 5;
export const COMMENT_RATE_WINDOW_SECONDS = 3600;
export const LIKE_RATE_LIMIT_PER_MINUTE = 5;
export const LIKE_RATE_WINDOW_SECONDS = 60;
export const MIN_ELAPSED_SUBMIT_MS = 3000;
export const MAX_REPLY_NOTICE_RETRIES = 5;
export const DEFAULT_LOCALES = ['en'];
export const NEUTRAL_NICKNAME_ADJECTIVES = [
    'Quiet',
    'Misty',
    'Warm',
    'Brisk',
    'Silver',
    'Amber',
    'Curious',
    'Steady',
    'Breezy',
    'Calm',
    'Cedar',
    'Linen',
];
export const NEUTRAL_NICKNAME_NOUNS = [
    'Reader',
    'Finch',
    'Otter',
    'Lantern',
    'Pebble',
    'Heron',
    'Maple',
    'Sparrow',
    'Compass',
    'Harbor',
    'Badger',
    'Wren',
];
export const CLOUDFLARE_FREE_LIMITS = {
    workerRequestsPerDay: 100_000,
    d1RowsReadPerDay: 5_000_000,
    d1RowsWrittenPerDay: 100_000,
    d1DatabaseStorageBytes: 500 * 1024 * 1024,
    d1AccountStorageBytes: 5 * 1024 * 1024 * 1024,
    d1QueriesPerInvocation: 50,
};
