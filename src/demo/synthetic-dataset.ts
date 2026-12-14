import { convertGiscusExport } from '../migration/giscus.ts';
import type { MemoryD1Database } from '../testing/d1-memory.ts';

export const DEMO_SEED = 20261214;
export const DEMO_ARTICLE_PATH_ZH = '/writing/2026/10/comments-and-likes-for-a-static-blog/';
export const DEMO_ARTICLE_PATH_EN = '/en/writing/2026/10/comments-and-likes-for-a-static-blog/';

export interface SeedCommentFixture {
  id: string;
  articleKey: string;
  nickname: string;
  body: string;
  status: 'pending' | 'approved';
  parentId: string | null;
  replyToId: string | null;
  notificationEmail: string | null;
  notifyOnReply: boolean;
  source: 'web' | 'giscus';
  externalId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SeedLikeFixture {
  articleKey: string;
  targetType: 'article' | 'comment';
  targetId: string;
  visitorToken: string;
  createdAt: string;
}

export interface DemoDatasetSnapshot {
  seed: number;
  zhPath: string;
  enPath: string;
  normalizedArticleKey: string;
  giscusRawExport: unknown;
  comments: SeedCommentFixture[];
  likes: SeedLikeFixture[];
}

/**
 * Deterministic synthetic dataset (`Seed = 20261214`) modeling a bilingual static blog post
 * with Giscus-migrated history, anonymous approved comments, reply-notice opt-ins,
 * pending moderation submissions, and polymorphic article/comment likes.
 */
export async function buildSyntheticDemoDataset(): Promise<DemoDatasetSnapshot> {
  const giscusRawExport = {
    data: {
      repository: {
        discussions: [
          {
            id: 'D_kwDODemo01',
            title: 'writing/2026/10/comments-and-likes-for-a-static-blog/',
            url: 'https://github.com/Liyuk/liyuk.github.io/discussions/42',
            comments: {
              nodes: [
                {
                  id: 'DC_kwDO_root_1',
                  author: { login: 'linus_chen' },
                  bodyText:
                    'Keeping production on Giscus after validating the D1 prototype is the most useful takeaway here. Too many write-ups force a migration just to justify the weekend build.',
                  createdAt: '2026-11-02T09:15:00.000Z',
                  replies: {
                    nodes: [
                      {
                        id: 'DC_kwDO_reply_1',
                        author: { login: 'Liyuk' },
                        bodyText:
                          'Yes — once readers were already using GitHub Discussions, breaking reply notifications and discussion continuity without clear evidence of login drop-off did not add up.',
                        createdAt: '2026-11-02T14:22:00.000Z',
                        replyTo: { id: 'DC_kwDO_root_1' },
                      },
                    ],
                  },
                },
                {
                  id: 'DC_kwDO_root_2',
                  author: { login: 'mira_k' },
                  bodyText:
                    'Question on the D1 free tier math: did you count Workers Cache hits against the 100k/day request cap? Cloudflare still bills cached hits as Worker invocations.',
                  createdAt: '2026-11-05T18:40:00.000Z',
                  replies: { nodes: [] },
                },
              ],
            },
          },
        ],
      },
    },
  };

  const migrated = await convertGiscusExport(giscusRawExport, { locales: ['en'] });
  const giscusRoot1 = migrated.comments[0];
  const giscusRoot2 = migrated.comments[2];

  const webComments: SeedCommentFixture[] = [
    {
      id: 'cmt_web_alice_01',
      articleKey: DEMO_ARTICLE_PATH_ZH,
      nickname: 'Alice Lin',
      body: 'I read from a company laptop without logging into personal GitHub, so zero-OAuth commenting helps a lot. Checked "notify me on reply" to test the optional email path.',
      status: 'approved',
      parentId: null,
      replyToId: null,
      notificationEmail: 'alice.lin@example.org',
      notifyOnReply: true,
      source: 'web',
      externalId: null,
      createdAt: '2026-12-10T10:12:00.000Z',
      updatedAt: '2026-12-10T10:18:00.000Z',
    },
    {
      id: 'cmt_web_lantern_02',
      articleKey: DEMO_ARTICLE_PATH_ZH,
      nickname: 'Quiet Lantern #42',
      body: 'Leaving the nickname field blank generated this handle cleanly on the server. Also glad plain-text rendering drops raw <script> tags without pulling in a Markdown sanitizer.',
      status: 'approved',
      parentId: null,
      replyToId: null,
      notificationEmail: null,
      notifyOnReply: false,
      source: 'web',
      externalId: null,
      createdAt: '2026-12-12T16:05:00.000Z',
      updatedAt: '2026-12-12T16:20:00.000Z',
    },
    {
      id: 'cmt_web_reply_pending_03',
      articleKey: DEMO_ARTICLE_PATH_ZH,
      nickname: 'Kenji T.',
      body: 'Agree on corporate laptops! Approving this reply fires the D1 AFTER UPDATE trigger and enqueues a signed unsubscribe email for Alice without touching newsletter subscribers.',
      status: 'pending',
      parentId: 'cmt_web_alice_01',
      replyToId: 'cmt_web_alice_01',
      notificationEmail: null,
      notifyOnReply: false,
      source: 'web',
      externalId: null,
      createdAt: '2026-12-14T07:45:00.000Z',
      updatedAt: '2026-12-14T07:45:00.000Z',
    },
    {
      id: 'cmt_web_spam_pending_04',
      articleKey: DEMO_ARTICLE_PATH_ZH,
      nickname: 'SEO Booster 99',
      body: 'Best cheap backlinks & casino traffic packages at spam-promo.invalid — DM now!',
      status: 'pending',
      parentId: null,
      replyToId: null,
      notificationEmail: null,
      notifyOnReply: false,
      source: 'web',
      externalId: null,
      createdAt: '2026-12-14T08:10:00.000Z',
      updatedAt: '2026-12-14T08:10:00.000Z',
    },
  ];

  const comments: SeedCommentFixture[] = [
    ...migrated.comments.map((c) => ({
      ...c,
      notificationEmail: null,
      notifyOnReply: false,
    })),
    ...webComments,
  ];

  const likes: SeedLikeFixture[] = [];
  // 28 deterministic article likes
  for (let i = 1; i <= 28; i += 1) {
    likes.push({
      articleKey: DEMO_ARTICLE_PATH_ZH,
      targetType: 'article',
      targetId: '',
      visitorToken: `vt_seed_art_${String(i).padStart(3, '0')}`,
      createdAt: '2026-12-01T12:00:00.000Z',
    });
  }
  // Comment likes on Giscus & Web comments
  if (giscusRoot1) {
    for (let i = 1; i <= 6; i += 1) {
      likes.push({
        articleKey: DEMO_ARTICLE_PATH_ZH,
        targetType: 'comment',
        targetId: giscusRoot1.id,
        visitorToken: `vt_seed_c1_${i}`,
        createdAt: '2026-12-02T12:00:00.000Z',
      });
    }
  }
  if (giscusRoot2) {
    for (let i = 1; i <= 4; i += 1) {
      likes.push({
        articleKey: DEMO_ARTICLE_PATH_ZH,
        targetType: 'comment',
        targetId: giscusRoot2.id,
        visitorToken: `vt_seed_c2_${i}`,
        createdAt: '2026-12-06T12:00:00.000Z',
      });
    }
  }
  for (let i = 1; i <= 5; i += 1) {
    likes.push({
      articleKey: DEMO_ARTICLE_PATH_ZH,
      targetType: 'comment',
      targetId: 'cmt_web_alice_01',
      visitorToken: `vt_seed_alice_${i}`,
      createdAt: '2026-12-11T12:00:00.000Z',
    });
  }
  for (let i = 1; i <= 3; i += 1) {
    likes.push({
      articleKey: DEMO_ARTICLE_PATH_ZH,
      targetType: 'comment',
      targetId: 'cmt_web_lantern_02',
      visitorToken: `vt_seed_lan_${i}`,
      createdAt: '2026-12-13T12:00:00.000Z',
    });
  }

  return {
    seed: DEMO_SEED,
    zhPath: DEMO_ARTICLE_PATH_ZH,
    enPath: DEMO_ARTICLE_PATH_EN,
    normalizedArticleKey: DEMO_ARTICLE_PATH_ZH,
    giscusRawExport,
    comments,
    likes,
  };
}

export async function seedMemoryD1WithDemo(db: MemoryD1Database): Promise<DemoDatasetSnapshot> {
  const dataset = await buildSyntheticDemoDataset();
  const stmts = [
    ...dataset.comments.map((c) =>
      db
        .prepare(
          `INSERT INTO comments (
             id, article_key, nickname, body, status, parent_id, reply_to_id,
             notification_email, notify_on_reply, source, external_id, deleted_at, created_at, updated_at
           ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?, ?)`,
        )
        .bind(
          c.id,
          c.articleKey,
          c.nickname,
          c.body,
          c.status,
          c.parentId,
          c.replyToId,
          c.notificationEmail,
          c.notifyOnReply ? 1 : 0,
          c.source,
          c.externalId,
          c.createdAt,
          c.updatedAt,
        ),
    ),
    ...dataset.likes.map((l) =>
      db
        .prepare(
          `INSERT INTO likes (article_key, target_type, target_id, visitor_token, created_at)
           VALUES (?, ?, ?, ?, ?)`,
        )
        .bind(l.articleKey, l.targetType, l.targetId, l.visitorToken, l.createdAt),
    ),
  ];
  await db.batch(stmts);
  db.resetTelemetry();
  return dataset;
}
