import { normalizeArticleKey } from "../shared/article-key.js";
export const DEMO_SEED = 20261214;
export const DEMO_ARTICLE_PATH_ZH = '/writing/2026/10/comments-and-likes-for-a-static-blog/';
export const DEMO_ARTICLE_PATH_EN = '/en/writing/2026/10/comments-and-likes-for-a-static-blog/';
export function createDemoSeedData() {
    const normalizedArticleKey = normalizeArticleKey(DEMO_ARTICLE_PATH_ZH, ['en']);
    const comments = [
        {
            id: 'gis_demo_root_1',
            articleKey: normalizedArticleKey,
            nickname: 'linus_chen',
            body: 'Keeping production on Giscus after validating the D1 prototype is the most useful takeaway here. Too many write-ups force a migration just to justify the weekend build.',
            status: 'approved',
            parentId: null,
            replyToId: null,
            notificationEmail: null,
            notifyOnReply: false,
            source: 'giscus',
            externalId: 'DC_kwDO_root_1',
            deletedAt: null,
            createdAt: '2026-11-02T09:15:00.000Z',
            updatedAt: '2026-11-02T09:15:00.000Z',
        },
        {
            id: 'gis_demo_reply_1',
            articleKey: normalizedArticleKey,
            nickname: 'Liyuk',
            body: 'Yes — once readers were already using GitHub Discussions, breaking reply notifications and discussion continuity without clear evidence of login drop-off did not add up.',
            status: 'approved',
            parentId: 'gis_demo_root_1',
            replyToId: 'gis_demo_root_1',
            notificationEmail: null,
            notifyOnReply: false,
            source: 'giscus',
            externalId: 'DC_kwDO_reply_1',
            deletedAt: null,
            createdAt: '2026-11-02T14:22:00.000Z',
            updatedAt: '2026-11-02T14:22:00.000Z',
        },
        {
            id: 'gis_demo_root_2',
            articleKey: normalizedArticleKey,
            nickname: 'mira_k',
            body: 'Question on the D1 free tier math: did you count Workers Cache hits against the 100k/day request cap? Cloudflare still bills cached hits as Worker invocations.',
            status: 'approved',
            parentId: null,
            replyToId: null,
            notificationEmail: null,
            notifyOnReply: false,
            source: 'giscus',
            externalId: 'DC_kwDO_root_2',
            deletedAt: null,
            createdAt: '2026-11-05T18:40:00.000Z',
            updatedAt: '2026-11-05T18:40:00.000Z',
        },
        {
            id: 'cmt_web_alice_01',
            articleKey: normalizedArticleKey,
            nickname: 'Alice Lin',
            body: 'I read from a company laptop without logging into personal GitHub, so zero-OAuth commenting helps a lot. Checked "notify me on reply" to test the optional email path.',
            status: 'approved',
            parentId: null,
            replyToId: null,
            notificationEmail: 'alice.lin@example.org',
            notifyOnReply: true,
            source: 'web',
            externalId: null,
            deletedAt: null,
            createdAt: '2026-12-10T10:12:00.000Z',
            updatedAt: '2026-12-10T10:18:00.000Z',
        },
        {
            id: 'cmt_web_lantern_02',
            articleKey: normalizedArticleKey,
            nickname: 'Quiet Lantern #42',
            body: 'Leaving the nickname field blank generated this handle cleanly on the server. Also glad plain-text rendering drops raw <script> tags without pulling in a Markdown sanitizer.',
            status: 'approved',
            parentId: null,
            replyToId: null,
            notificationEmail: null,
            notifyOnReply: false,
            source: 'web',
            externalId: null,
            deletedAt: null,
            createdAt: '2026-12-12T16:05:00.000Z',
            updatedAt: '2026-12-12T16:20:00.000Z',
        },
        {
            id: 'cmt_web_reply_pending_03',
            articleKey: normalizedArticleKey,
            nickname: 'Kenji T.',
            body: 'Agree on corporate laptops! Approving this reply fires the D1 AFTER UPDATE trigger and enqueues a signed unsubscribe email for Alice without touching newsletter subscribers.',
            status: 'pending',
            parentId: 'cmt_web_alice_01',
            replyToId: 'cmt_web_alice_01',
            notificationEmail: null,
            notifyOnReply: false,
            source: 'web',
            externalId: null,
            deletedAt: null,
            createdAt: '2026-12-14T07:45:00.000Z',
            updatedAt: '2026-12-14T07:45:00.000Z',
        },
        {
            id: 'cmt_web_spam_pending_04',
            articleKey: normalizedArticleKey,
            nickname: 'SEO Booster 99',
            body: 'Best cheap backlinks & casino traffic packages at spam-promo.invalid — DM now!',
            status: 'pending',
            parentId: null,
            replyToId: null,
            notificationEmail: null,
            notifyOnReply: false,
            source: 'web',
            externalId: null,
            deletedAt: null,
            createdAt: '2026-12-14T08:10:00.000Z',
            updatedAt: '2026-12-14T08:10:00.000Z',
        },
    ];
    const likes = [];
    for (let i = 1; i <= 28; i += 1) {
        likes.push({
            articleKey: normalizedArticleKey,
            targetType: 'article',
            targetId: '',
            visitorToken: `vt_seed_art_${String(i).padStart(3, '0')}`,
            createdAt: '2026-12-01T12:00:00.000Z',
        });
    }
    for (let i = 1; i <= 6; i += 1) {
        likes.push({
            articleKey: normalizedArticleKey,
            targetType: 'comment',
            targetId: 'gis_demo_root_1',
            visitorToken: `vt_seed_c1_${i}`,
            createdAt: '2026-12-02T12:00:00.000Z',
        });
    }
    for (let i = 1; i <= 4; i += 1) {
        likes.push({
            articleKey: normalizedArticleKey,
            targetType: 'comment',
            targetId: 'gis_demo_root_2',
            visitorToken: `vt_seed_c2_${i}`,
            createdAt: '2026-12-06T12:00:00.000Z',
        });
    }
    for (let i = 1; i <= 5; i += 1) {
        likes.push({
            articleKey: normalizedArticleKey,
            targetType: 'comment',
            targetId: 'cmt_web_alice_01',
            visitorToken: `vt_seed_alice_${i}`,
            createdAt: '2026-12-11T12:00:00.000Z',
        });
    }
    for (let i = 1; i <= 3; i += 1) {
        likes.push({
            articleKey: normalizedArticleKey,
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
        normalizedArticleKey,
        comments,
        likes,
    };
}
