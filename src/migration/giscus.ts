import { normalizeArticleKey } from '../shared/article-key.ts';
import { DEFAULT_LOCALES, MAX_COMMENT_BODY_CHARS, MAX_NICKNAME_CHARS } from '../shared/constants.ts';
import { sha256Hex } from '../worker/crypto.ts';

export interface GiscusAuthorNode {
  login?: string;
}

export interface GiscusReplyNode {
  id: string;
  body?: string;
  bodyText?: string;
  createdAt: string;
  updatedAt?: string;
  author?: GiscusAuthorNode | null;
  replyTo?: { id?: string } | null;
}

export interface GiscusCommentNode {
  id: string;
  body?: string;
  bodyText?: string;
  createdAt: string;
  updatedAt?: string;
  author?: GiscusAuthorNode | null;
  replies?: { nodes?: GiscusReplyNode[] } | GiscusReplyNode[];
}

export interface GiscusDiscussionNode {
  id?: string;
  title?: string;
  url?: string;
  createdAt?: string;
  comments?: { nodes?: GiscusCommentNode[] } | GiscusCommentNode[];
}

export interface ImportedGiscusComment {
  id: string;
  externalId: string;
  articleKey: string;
  nickname: string;
  body: string;
  status: 'approved';
  parentId: string | null;
  replyToId: string | null;
  source: 'giscus';
  createdAt: string;
  updatedAt: string;
}

export interface GiscusImportResult {
  comments: ImportedGiscusComment[];
  sqlStatements: string[];
  sqlText: string;
  summary: {
    discussionsProcessed: number;
    discussionsSkipped: number;
    rootCommentsImported: number;
    repliesImported: number;
    articleKeys: string[];
  };
}

function sqlString(value: string | null): string {
  if (value === null) return 'NULL';
  return `'${value.replace(/'/g, "''")}'`;
}

function extractDiscussionPath(discussion: GiscusDiscussionNode): string | null {
  // Giscus typically sets discussion `title` to the pathname (e.g. `writing/2026/10/post/`)
  // or `zh-CN` / `en` URL. Prefer a pathname-looking title when present, else parse `url`.
  const title = discussion.title?.trim() ?? '';
  if (title) {
    if (title.startsWith('/') || /^https?:\/\//i.test(title)) return title;
    if (/^[a-z0-9/_-]+$/i.test(title)) return `/${title}`;
  }
  if (discussion.url) {
    try {
      const parsed = new URL(discussion.url);
      if (!parsed.pathname.includes('/discussions/')) {
        return parsed.pathname;
      }
    } catch {
      // ignore invalid URL
    }
  }
  return null;
}

function unwrapNodes<T>(input: { nodes?: T[] } | T[] | undefined): T[] {
  if (!input) return [];
  if (Array.isArray(input)) return input;
  return Array.isArray(input.nodes) ? input.nodes : [];
}

function cleanBody(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.length <= MAX_COMMENT_BODY_CHARS) return trimmed;
  return `${trimmed.slice(0, MAX_COMMENT_BODY_CHARS - 3)}...`;
}

function cleanNickname(author?: GiscusAuthorNode | null): string {
  const login = author?.login?.trim() || 'GitHub Reader';
  if (login.length <= MAX_NICKNAME_CHARS) return login;
  return login.slice(0, MAX_NICKNAME_CHARS);
}

/**
 * Converts exported GitHub Discussions / Giscus GraphQL JSON into normalized
 * `comments` rows and idempotent SQL seed statements.
 */
export async function convertGiscusExport(
  rawExport: unknown,
  options: { locales?: readonly string[] } = {},
): Promise<GiscusImportResult> {
  const locales = options.locales ?? DEFAULT_LOCALES;
  let discussions: GiscusDiscussionNode[] = [];

  if (Array.isArray(rawExport)) {
    discussions = rawExport as GiscusDiscussionNode[];
  } else if (rawExport && typeof rawExport === 'object') {
    const obj = rawExport as {
      discussions?: GiscusDiscussionNode[] | { nodes?: GiscusDiscussionNode[] };
      data?: { repository?: { discussions?: { nodes?: GiscusDiscussionNode[] } } };
    };
    if (obj.discussions) {
      discussions = unwrapNodes(obj.discussions);
    } else if (obj.data?.repository?.discussions) {
      discussions = unwrapNodes(obj.data.repository.discussions);
    }
  }

  const imported: ImportedGiscusComment[] = [];
  const articleKeys = new Set<string>();
  let discussionsProcessed = 0;
  let discussionsSkipped = 0;
  let rootCommentsImported = 0;
  let repliesImported = 0;

  for (const discussion of discussions) {
    const rawPath = extractDiscussionPath(discussion);
    if (!rawPath) {
      discussionsSkipped += 1;
      continue;
    }

    let articleKey: string;
    try {
      articleKey = normalizeArticleKey(rawPath, locales);
    } catch {
      discussionsSkipped += 1;
      continue;
    }

    discussionsProcessed += 1;
    articleKeys.add(articleKey);

    const rootNodes = unwrapNodes(discussion.comments);
    const idMap = new Map<string, string>();

    for (const root of rootNodes) {
      const body = cleanBody(root.bodyText ?? root.body ?? '');
      if (!body) continue;
      const hash = await sha256Hex(`giscus:${root.id}`);
      const rootId = `gis_${hash.slice(0, 20)}`;
      idMap.set(root.id, rootId);

      imported.push({
        id: rootId,
        externalId: root.id,
        articleKey,
        nickname: cleanNickname(root.author),
        body,
        status: 'approved',
        parentId: null,
        replyToId: null,
        source: 'giscus',
        createdAt: new Date(root.createdAt).toISOString(),
        updatedAt: new Date(root.updatedAt ?? root.createdAt).toISOString(),
      });
      rootCommentsImported += 1;

      const replyNodes = unwrapNodes(root.replies);
      for (const reply of replyNodes) {
        const replyBody = cleanBody(reply.bodyText ?? reply.body ?? '');
        if (!replyBody) continue;
        const replyHash = await sha256Hex(`giscus:${reply.id}`);
        const replyId = `gis_${replyHash.slice(0, 20)}`;
        idMap.set(reply.id, replyId);

        const rawTarget = reply.replyTo?.id;
        const mappedTarget = rawTarget ? (idMap.get(rawTarget) ?? rootId) : rootId;

        imported.push({
          id: replyId,
          externalId: reply.id,
          articleKey,
          nickname: cleanNickname(reply.author),
          body: replyBody,
          status: 'approved',
          parentId: rootId,
          replyToId: mappedTarget,
          source: 'giscus',
          createdAt: new Date(reply.createdAt).toISOString(),
          updatedAt: new Date(reply.updatedAt ?? reply.createdAt).toISOString(),
        });
        repliesImported += 1;
      }
    }
  }

  const sqlStatements = imported.map(
    (c) =>
      `INSERT OR IGNORE INTO comments (id, article_key, nickname, body, status, parent_id, reply_to_id, notification_email, notify_on_reply, source, external_id, deleted_at, created_at, updated_at) VALUES (${sqlString(c.id)}, ${sqlString(c.articleKey)}, ${sqlString(c.nickname)}, ${sqlString(c.body)}, 'approved', ${sqlString(c.parentId)}, ${sqlString(c.replyToId)}, NULL, 0, 'giscus', ${sqlString(c.externalId)}, NULL, ${sqlString(c.createdAt)}, ${sqlString(c.updatedAt)});`,
  );

  const sqlText = [
    '-- Generated by d1-anon-comments Giscus migration helper',
    '-- Historical Giscus entries import as approved with notify_on_reply=0 so no backfill emails fire.',
    ...sqlStatements,
    '',
  ].join('\n');

  return {
    comments: imported,
    sqlStatements,
    sqlText,
    summary: {
      discussionsProcessed,
      discussionsSkipped,
      rootCommentsImported,
      repliesImported,
      articleKeys: [...articleKeys].sort(),
    },
  };
}
