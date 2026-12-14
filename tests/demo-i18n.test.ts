import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { WORKBENCH_COPY } from '../src/demo/i18n.ts';
import { computeCapacityBudget } from '../src/shared/capacity.ts';

const CJK_RE = /[\u4e00-\u9fff]/;

describe('Bilingual workbench i18n and 3-second onboarding parity', () => {
  it('maintains complete EN/ZH key parity with exact value proposition headlines', () => {
    const enKeys = Object.keys(WORKBENCH_COPY.en).sort();
    const zhKeys = Object.keys(WORKBENCH_COPY.zh).sort();
    assert.deepEqual(enKeys, zhKeys);

    assert.equal(
      WORKBENCH_COPY.en.heroHeadline,
      'Drop-in zero-login anonymous comments & likes for Astro / static blogs on Cloudflare D1 Free Tier — 3-step deploy',
    );
    assert.equal(
      WORKBENCH_COPY.zh.heroHeadline,
      '5 分钟给 Astro 静态博客加上零登录匿名评论与点赞（Cloudflare D1 免费版直出）',
    );

    for (const locale of ['en', 'zh'] as const) {
      const copy = WORKBENCH_COPY[locale];
      assert.ok(copy.step1Cmd.includes('wrangler d1 migrations apply'));
      assert.ok(copy.step2Cmd.includes('deploy Cloudflare Pages Function'));
      assert.ok(copy.step3Cmd.includes('drop <AnonComments /> into Astro'));
      assert.equal(copy.crossLinkName, 'comment-101-engine');
    }
  });

  it('keeps EN UI strings free of CJK characters (except language switcher label) and localizes all ZH capacity warnings', () => {
    for (const [key, value] of Object.entries(WORKBENCH_COPY.en)) {
      if (key === 'langBtnZhLabel') continue;
      if (typeof value === 'string') {
        assert.equal(CJK_RE.test(value), false, `EN key "${key}" unexpectedly contains CJK: ${value}`);
      } else if (Array.isArray(value)) {
        for (const item of value) {
          assert.equal(CJK_RE.test(item), false, `EN array key "${key}" contains CJK: ${item}`);
        }
      }
    }

    assert.ok(CJK_RE.test(WORKBENCH_COPY.zh.tabThread));
    assert.ok(CJK_RE.test(WORKBENCH_COPY.zh.tabCapacity));
    assert.ok(CJK_RE.test(WORKBENCH_COPY.zh.tabTelemetry));
    assert.ok(CJK_RE.test(WORKBENCH_COPY.zh.drawerTitle));
    assert.ok(CJK_RE.test(WORKBENCH_COPY.zh.crossLinkPrefix));

    const viralReport = computeCapacityBudget({
      dailyPageviews: 140_000,
      widgetLoadRate: 0.85,
      dailyComments: 120,
      dailyLikeChanges: 450,
      cronIntervalMinutes: 5,
      avgApprovedCommentsPerPost: 28,
      totalPosts: 200,
      replyNoticeOptInRate: 0.25,
    });
    const allWarnings = [...viralReport.naive3V.warnings, ...viralReport.batched1V.warnings];
    assert.ok(allWarnings.length >= 2);
    for (const w of allWarnings) {
      const translated = WORKBENCH_COPY.zh.translateCapacityWarning(w);
      assert.notEqual(translated, w, `Warning was not translated to ZH: ${w}`);
      assert.ok(CJK_RE.test(translated), `Translated warning lacks CJK: ${translated}`);
    }
  });

  it('builds docs/index.html with 3-second onboarding, comment-101-engine cross-link, and separated Developer Telemetry tab', () => {
    const html = readFileSync(path.resolve(process.cwd(), 'docs/index.html'), 'utf8');

    assert.ok(html.includes('https://github.com/Liyuk/comment-101-engine'));
    assert.ok(html.includes('id="panel-thread"'));
    assert.ok(html.includes('id="panel-capacity"'));
    assert.ok(html.includes('id="panel-telemetry"'));
    assert.ok(html.includes('id="lang-btn-en"'));
    assert.ok(html.includes('id="lang-btn-zh"'));
    assert.ok(html.includes('id="hero-moderation-btn"'));
    assert.ok(html.includes('id="panel-moderation-btn"'));

    // Ensure raw SQL telemetry feed lives in Tab 3 (#panel-telemetry) and Drawer, NOT in Tab 1 (#panel-thread)
    const threadSectionStart = html.indexOf('<section id="panel-thread">');
    const capacitySectionStart = html.indexOf('<section id="panel-capacity"');
    const telemetrySectionStart = html.indexOf('<section id="panel-telemetry"');
    assert.ok(threadSectionStart >= 0 && capacitySectionStart > threadSectionStart && telemetrySectionStart > capacitySectionStart);

    const threadHtml = html.slice(threadSectionStart, capacitySectionStart);
    assert.equal(threadHtml.includes('id="telemetry-feed"'), false);

    const telemetryHtml = html.slice(telemetrySectionStart);
    assert.ok(telemetryHtml.includes('id="telemetry-feed"'));

    // Default static HTML should be pure English aside from the "中文" switcher button
    const htmlWithoutZhSwitcher = html.replace('id="lang-btn-zh" aria-pressed="false">中文</button>', '');
    assert.equal(CJK_RE.test(htmlWithoutZhSwitcher), false, 'Default docs/index.html contains unexpected CJK text');
  });
});
