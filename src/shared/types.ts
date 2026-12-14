export type CommentStatus = 'pending' | 'approved';
export type CommentSource = 'web' | 'giscus';
export type LikeTargetType = 'article' | 'comment';
export type ReplyNoticeStatus = 'pending' | 'sending' | 'sent' | 'failed' | 'cancelled';
export type ReaderMailProvider = 'none' | 'resend' | 'mailchannels' | 'webhook';

export interface PublicComment {
  id: string;
  articleKey: string;
  nickname: string;
  body: string;
  parentId: string | null;
  replyToId: string | null;
  replyToNickname: string | null;
  source: CommentSource;
  isDeletedTombstone: boolean;
  likes: number;
  viewerLiked: boolean;
  createdAt: string;
}

export interface ThreadCapabilities {
  replyNotificationsEnabled: boolean;
  turnstileEnabled: boolean;
  minElapsedMs: number;
}

export interface ThreadTelemetry {
  batchCalls: number;
  statementsExecuted: number;
  requestCount: number;
}

export interface PublicThreadResponse {
  articleKey: string;
  comments: PublicComment[];
  repliesByParent: Record<string, PublicComment[]>;
  nextCursor: string | null;
  hasMore: boolean;
  totalApproved: number;
  articleLikes: {
    count: number;
    viewerLiked: boolean;
  };
  capabilities: ThreadCapabilities;
  telemetry: ThreadTelemetry;
  mountToken: string | null;
}

export interface AdminCommentRecord {
  id: string;
  articleKey: string;
  nickname: string;
  body: string;
  status: CommentStatus;
  parentId: string | null;
  replyToId: string | null;
  notifyOnReply: boolean;
  hasNotificationEmail: boolean;
  maskedNotificationEmail: string | null;
  source: CommentSource;
  deletedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ReplyNoticeRecord {
  id: number;
  commentId: string;
  targetCommentId: string;
  articleKey: string;
  recipientEmail: string;
  status: ReplyNoticeStatus;
  attemptCount: number;
  lastError: string | null;
  nextAttemptAt: string | null;
  sentAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface LikeToggleResponse {
  articleKey: string;
  targetType: LikeTargetType;
  targetId: string;
  liked: boolean;
  count: number;
}

export interface ModerationActionResponse {
  id: string;
  action: 'approve' | 'reject' | 'delete';
  mode: 'approved' | 'tombstoned' | 'deleted';
  deletedRows: number;
  orphanedLikesRemoved: number;
  queuedNotices: number;
}
