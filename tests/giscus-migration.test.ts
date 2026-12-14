import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { convertGiscusExport } from '../src/migration/giscus.ts';
import { createMemoryD1 } from '../src/testing/d1-memory.ts';

describe('Giscus GraphQL JSON migration helper', () => {
  it('imports bilingual discussions into normalized comments SQL without triggering reply notices', async () => {
    const fixture = {
      data: {
        repository: {
          discussions: [
            {
              id: 'D_1',
              title: 'en/writing/2026/10/comments-and-likes-for-a-static-blog/',
              url: 'https://github.com/Liyuk/liyuk.github.io/discussions/10',
              comments: {
                nodes: [
                  {
                    id: 'C_1',
                    author: { login: 'octocat' },
                    bodyText: "It's a great write-up!",
                    createdAt: '2026-11-01T10:00:00Z',
                    replies: {
                      nodes: [
                        {
                          id: 'R_1',
                          author: { login: 'Liyuk' },
                          bodyText: 'Thank you!',
                          createdAt: '2026-11-01T11:00:00Z',
                          replyTo: { id: 'C_1' },
                        },
                      ],
                    },
                  },
                ],
              },
            },
          ],
        },
      },
    };

    const result = await convertGiscusExport(fixture, { locales: ['en'] });
    assert.equal(result.summary.discussionsProcessed, 1);
    assert.equal(result.summary.rootCommentsImported, 1);
    assert.equal(result.summary.repliesImported, 1);
    assert.deepEqual(result.summary.articleKeys, ['/writing/2026/10/comments-and-likes-for-a-static-blog/']);

    // Verify SQL escapes quotes cleanly and executes idempotently inside MemoryD1
    const db = createMemoryD1();
    await db.exec(result.sqlText);
    await db.exec(result.sqlText);

    const countRow = db.raw.prepare('SELECT COUNT(*) AS cnt FROM comments').get() as { cnt: number };
    const noticeRow = db.raw.prepare('SELECT COUNT(*) AS cnt FROM reply_notices').get() as { cnt: number };
    assert.equal(countRow.cnt, 2);
    assert.equal(noticeRow.cnt, 0);

    db.close();
  });
});
