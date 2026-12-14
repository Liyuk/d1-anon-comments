import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { buildSyntheticDemoDataset, DEMO_SEED, seedMemoryD1WithDemo } from '../src/demo/synthetic-dataset.ts';
import { computeCapacityBudget } from '../src/shared/capacity.ts';
import type { PublicThreadResponse } from '../src/shared/types.ts';
import { createMemoryD1 } from '../src/testing/d1-memory.ts';
import { createWorkerHandler } from '../src/worker/index.ts';

describe('Cloudflare Free-Tier capacity model and Seed=20261214 demo', () => {
  it('shows 1V batched staying within 100k req/day when 3V naive overflows', () => {
    const report = computeCapacityBudget({
      dailyPageviews: 100_000,
      widgetLoadRate: 0.4, // V = 40,000
      dailyComments: 40,
      dailyLikeChanges: 120,
      cronIntervalMinutes: 5, // 288 req/day
      avgApprovedCommentsPerPost: 15,
      totalPosts: 150,
      replyNoticeOptInRate: 0.25,
    });

    // 1V = ~40,492 req/day (40.49%); 3V = ~120,492 req/day (120.49% -> exceedsFreeTier)
    assert.equal(report.effectiveWidgetLoadsV, 40_000);
    assert.equal(report.batched1V.exceedsFreeTier, false);
    assert.equal(report.naive3V.exceedsFreeTier, true);
    assert.equal(report.requestsSavedPerDay, 80_000);
  });

  it('seeds deterministic Seed=20261214 dataset and serves bilingual article routes cleanly', async () => {
    const db = createMemoryD1();
    const seeded = await seedMemoryD1WithDemo(db);
    assert.equal(seeded.seed, DEMO_SEED);

    const worker = createWorkerHandler();
    const env = {
      DB: db,
      IP_HASH_SALT: 'demo-salt',
      ADMIN_TOKEN: 'demo-admin',
      ALLOWED_ORIGINS: '*',
      READER_MAIL_PROVIDER: 'webhook' as const,
      READER_MAIL_WEBHOOK_URL: 'https://mail.example.invalid/hook',
    };

    // Request via /en/ route returns exact same thread as zh-CN default route
    const enRes = await worker.fetch(
      new Request(`https://demo.invalid/api/comments?article_key=${encodeURIComponent(seeded.enPath)}`),
      env,
    );
    const enData = (await enRes.json()) as PublicThreadResponse;

    assert.equal(enData.articleKey, seeded.normalizedArticleKey);
    assert.equal(enData.totalApproved, 5); // 3 Giscus + 2 Web approved (2 pending excluded!)
    assert.equal(enData.articleLikes.count, 28);
    assert.equal(enData.telemetry.batchCalls, 1);
    assert.equal(enData.capabilities.replyNotificationsEnabled, true);

    const datasetCheck = await buildSyntheticDemoDataset();
    assert.equal(datasetCheck.comments.filter((c) => c.status === 'pending').length, 2);

    db.close();
  });
});
