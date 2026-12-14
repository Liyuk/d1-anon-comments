-- d1-anon-comments initial Cloudflare D1 schema (SQLite)
-- Normalized tables solving orphaned-reply & polymorphic-like deletion gaps,
-- exact composite indexes matching read paths, and idempotent reply-notice triggers.

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS comments (
  id TEXT PRIMARY KEY,
  article_key TEXT NOT NULL,
  nickname TEXT NOT NULL,
  body TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved')),
  parent_id TEXT REFERENCES comments(id) ON DELETE CASCADE,
  reply_to_id TEXT REFERENCES comments(id) ON DELETE CASCADE,
  notification_email TEXT,
  notify_on_reply INTEGER NOT NULL DEFAULT 0 CHECK (notify_on_reply IN (0, 1)),
  source TEXT NOT NULL DEFAULT 'web' CHECK (source IN ('web', 'giscus')),
  external_id TEXT,
  deleted_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS likes (
  article_key TEXT NOT NULL,
  target_type TEXT NOT NULL CHECK (target_type IN ('article', 'comment')),
  target_id TEXT NOT NULL,
  visitor_token TEXT NOT NULL,
  created_at TEXT NOT NULL,
  PRIMARY KEY (article_key, target_type, target_id, visitor_token)
);

CREATE TABLE IF NOT EXISTS rate_limits (
  scope TEXT NOT NULL CHECK (scope IN ('comment', 'like')),
  ip_hash TEXT NOT NULL,
  bucket_start INTEGER NOT NULL,
  count INTEGER NOT NULL DEFAULT 1,
  expires_at INTEGER NOT NULL,
  PRIMARY KEY (scope, ip_hash, bucket_start)
);

CREATE TABLE IF NOT EXISTS reply_notices (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  comment_id TEXT NOT NULL REFERENCES comments(id) ON DELETE CASCADE,
  target_comment_id TEXT NOT NULL REFERENCES comments(id) ON DELETE CASCADE,
  article_key TEXT NOT NULL,
  recipient_email TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'sending', 'sent', 'failed', 'cancelled')),
  attempt_count INTEGER NOT NULL DEFAULT 0,
  last_error TEXT,
  next_attempt_at TEXT,
  sent_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE (comment_id, target_comment_id)
);

-- Exact composite indexes tailored to Worker read paths
CREATE INDEX IF NOT EXISTS idx_comments_article_status_created
  ON comments (article_key, status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_comments_thread_replies
  ON comments (article_key, parent_id, status, created_at ASC);

CREATE INDEX IF NOT EXISTS idx_likes_article_target
  ON likes (article_key, target_type, target_id);

-- Supporting operational indexes
CREATE UNIQUE INDEX IF NOT EXISTS idx_comments_external_id
  ON comments (external_id)
  WHERE external_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_rate_limits_expires
  ON rate_limits (expires_at);

CREATE INDEX IF NOT EXISTS idx_reply_notices_status_next
  ON reply_notices (status, next_attempt_at);

-- Clean up polymorphic likes when a comment row is deleted directly
CREATE TRIGGER IF NOT EXISTS trg_comments_after_delete_likes
AFTER DELETE ON comments
BEGIN
  DELETE FROM likes
  WHERE target_type = 'comment'
    AND target_id = OLD.id;
END;

-- Enqueue reader reply notice only on the pending -> approved boundary,
-- idempotently guarded by UNIQUE(comment_id, target_comment_id)
CREATE TRIGGER IF NOT EXISTS trg_comments_after_approve_reply_notice
AFTER UPDATE OF status ON comments
WHEN OLD.status = 'pending'
  AND NEW.status = 'approved'
  AND NEW.reply_to_id IS NOT NULL
  AND NEW.deleted_at IS NULL
BEGIN
  INSERT OR IGNORE INTO reply_notices (
    comment_id,
    target_comment_id,
    article_key,
    recipient_email,
    status,
    attempt_count,
    next_attempt_at,
    created_at,
    updated_at
  )
  SELECT
    NEW.id,
    target.id,
    NEW.article_key,
    target.notification_email,
    'pending',
    0,
    NEW.updated_at,
    NEW.updated_at,
    NEW.updated_at
  FROM comments AS target
  WHERE target.id = NEW.reply_to_id
    AND target.article_key = NEW.article_key
    AND target.status = 'approved'
    AND target.deleted_at IS NULL
    AND target.notify_on_reply = 1
    AND target.notification_email IS NOT NULL
    AND length(trim(target.notification_email)) > 3;
END;
