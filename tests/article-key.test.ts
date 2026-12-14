import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { normalizeArticleKey } from '../src/shared/article-key.ts';

describe('normalizeArticleKey', () => {
  it('unifies bilingual paths and trailing-slash variations', () => {
    const zh = normalizeArticleKey('/writing/2026/10/comments-and-likes-for-a-static-blog');
    const zhSlash = normalizeArticleKey('/writing/2026/10/comments-and-likes-for-a-static-blog/');
    const en = normalizeArticleKey('/en/writing/2026/10/comments-and-likes-for-a-static-blog/');
    const fullUrl = normalizeArticleKey(
      'https://liyuk.com/en/writing/2026/10/comments-and-likes-for-a-static-blog?utm_source=hn#comments',
    );

    assert.equal(zh, '/writing/2026/10/comments-and-likes-for-a-static-blog/');
    assert.equal(zhSlash, zh);
    assert.equal(en, zh);
    assert.equal(fullUrl, zh);
  });

  it('normalizes root paths, duplicate slashes, and custom locales', () => {
    assert.equal(normalizeArticleKey('/'), '/');
    assert.equal(normalizeArticleKey('/en'), '/');
    assert.equal(normalizeArticleKey('/en/'), '/');
    assert.equal(normalizeArticleKey('///EN//projects/d1-anon-comments///'), '/projects/d1-anon-comments/');
    assert.equal(
      normalizeArticleKey('/zh-cn/notes/hello', ['en', 'zh-cn']),
      '/notes/hello/',
    );
  });

  it('rejects empty keys, traversal segments, and overly long keys', () => {
    assert.throws(() => normalizeArticleKey('   '), /empty/);
    assert.throws(() => normalizeArticleKey('/writing/../secret'), /relative/);
    assert.throws(() => normalizeArticleKey(`/${'a'.repeat(520)}/`), /exceeds/);
  });
});
