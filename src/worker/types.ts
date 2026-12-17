import type { ReaderMailProvider } from '../shared/types.ts';

export interface D1Meta {
  duration: number;
  changes: number;
  last_row_id: number;
  rows_read: number;
  rows_written: number;
}

export interface D1Result<T = Record<string, unknown>> {
  results: T[];
  success: boolean;
  meta: D1Meta;
}

export interface D1ExecResult {
  count: number;
  duration: number;
}

export interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  first<T = Record<string, unknown>>(colName?: string): Promise<T | null>;
  run<T = Record<string, unknown>>(): Promise<D1Result<T>>;
  all<T = Record<string, unknown>>(): Promise<D1Result<T>>;
}

export interface D1Database {
  prepare(query: string): D1PreparedStatement;
  batch<T = Record<string, unknown>>(statements: D1PreparedStatement[]): Promise<D1Result<T>[]>;
  exec(query: string): Promise<D1ExecResult>;
}

export interface SendEmailMessagePayload {
  from: string;
  to: string;
  subject: string;
  text: string;
  html?: string;
}

export interface SendEmailBinding {
  send(message: SendEmailMessagePayload): Promise<void>;
}

export interface ExecutionContextLike {
  waitUntil(promise: Promise<unknown>): void;
}

export interface TurnstileVerifier {
  verify(token: string, remoteIp: string | null): Promise<boolean>;
}

export interface OwnerAlertPayload {
  commentId: string;
  articleKey: string;
  nickname: string;
  body: string;
  replyToId: string | null;
  createdAt: string;
  moderationHint: string;
}

export interface OwnerAlertTransport {
  readonly kind: string;
  sendOwnerAlert(payload: OwnerAlertPayload): Promise<void>;
}

export interface ReaderReplyMailPayload {
  noticeId: number;
  to: string;
  articleKey: string;
  articleUrl: string;
  replierNickname: string;
  replyBody: string;
  unsubscribeUrl: string;
}

export interface ReaderReplyTransport {
  readonly kind: ReaderMailProvider;
  readonly enabled: boolean;
  sendReplyNotice(payload: ReaderReplyMailPayload): Promise<void>;
}

export interface WorkerEnv {
  DB: D1Database;
  IP_HASH_SALT: string;
  IP_SALT?: string;
  ADMIN_TOKEN?: string;
  UNSUBSCRIBE_SECRET?: string;
  MOUNT_TOKEN_SECRET?: string;
  ALLOWED_ORIGINS?: string;
  SITE_PUBLIC_ORIGIN?: string;
  ARTICLE_LOCALES?: string;
  MIN_ELAPSED_SUBMIT_MS?: string;
  TURNSTILE_SECRET_KEY?: string;
  OWNER_EMAIL?: string;
  FROM_EMAIL?: string;
  OWNER_ALERT_WEBHOOK_URL?: string;
  OWNER_EMAIL_SEND?: SendEmailBinding;
  READER_MAIL_PROVIDER?: ReaderMailProvider;
  RESEND_API_KEY?: string;
  MAILCHANNELS_API_KEY?: string;
  READER_MAIL_WEBHOOK_URL?: string;
}

export interface WorkerRuntimeOverrides {
  now?: () => Date;
  randomId?: () => string;
  randomNickname?: () => string;
  fetchImpl?: typeof fetch;
  turnstileVerifier?: TurnstileVerifier;
  ownerAlertTransport?: OwnerAlertTransport;
  readerReplyTransport?: ReaderReplyTransport;
}
