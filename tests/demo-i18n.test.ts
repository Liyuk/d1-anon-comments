import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { WORKBENCH_COPY } from '../src/demo/i18n.ts';
import { computeCapacityBudget } from '../src/shared/capacity.ts';

const CJK_RE = /[\u4e00-\u9fff]/;

describe('Bilingual workbench i18n, Deploy Guide, and Edge Workshop parity', () => {
  it('maintains complete EN/ZH key parity and 4-step copyable deploy snippets', () => {
    const enKeys = Object.keys(WORKBENCH_COPY.en).sort();
    const zhKeys = Object.keys(WORKBENCH_COPY.zh).sort();
    assert.deepEqual(enKeys, zhKeys);

    for (const locale of ['en', 'zh'] as const) {
      const copy = WORKBENCH_COPY[locale];
      assert.equal(copy.deploySteps.length, 4);
      assert.ok(copy.deploySteps[0].code.includes('npx wrangler d1 create'));
      assert.ok(copy.deploySteps[0].code.includes('migrations/0001_init.sql'));
      assert.ok(copy.deploySteps[1].code.includes('[[d1_databases]]'));
      assert.ok(copy.deploySteps[2].code.includes('<Comments slug={slug} />'));
      assert.ok(copy.deploySteps[3].code.includes('ADMIN_TOKEN'));
      assert.ok(copy.deploySteps[3].code.includes('IP_HASH_SALT'));
      assert.ok(copy.deploySteps[3].code.includes('IP_SALT'));
      assert.equal(copy.crossLinkName, 'comment-101-engine');

      // Ensure no Seed = 20261214 or Zero external CDN clutter in header copy
      assert.equal(copy.versionPill.includes('20261214'), false);
      assert.equal(copy.versionPill.includes('演示种子'), false);
      assert.equal(copy.versionPill.toLowerCase().includes('external cdn'), false);
    }
  });

  it('keeps EN UI strings free of CJK characters (except language switcher label) and localizes all ZH capacity warnings', () => {
    for (const [key, value] of Object.entries(WORKBENCH_COPY.en)) {
      if (key === 'langBtnZhLabel') continue;
      if (typeof value === 'string') {
        assert.equal(CJK_RE.test(value), false, `EN key "${key}" unexpectedly contains CJK: ${value}`);
      } else if (Array.isArray(value)) {
        for (const item of value) {
          if (typeof item === 'string') {
            assert.equal(CJK_RE.test(item), false, `EN array key "${key}" contains CJK: ${item}`);
          } else if (item && typeof item === 'object') {
            for (const field of Object.values(item)) {
              if (typeof field === 'string') {
                assert.equal(
                  CJK_RE.test(field),
                  false,
                  `EN object array "${key}" contains CJK: ${field}`,
                );
              }
            }
          }
        }
      }
    }

    assert.ok(CJK_RE.test(WORKBENCH_COPY.zh.tabThread));
    assert.ok(CJK_RE.test(WORKBENCH_COPY.zh.tabCapacity));
    assert.ok(CJK_RE.test(WORKBENCH_COPY.zh.tabTelemetry));
    assert.ok(CJK_RE.test(WORKBENCH_COPY.zh.openDeployBtn));
    assert.ok(CJK_RE.test(WORKBENCH_COPY.zh.deployModalTitle));
    assert.ok(CJK_RE.test(WORKBENCH_COPY.zh.rateLimitTestBtn));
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

  it('builds docs/index.html with Deploy Guide modal, realistic blog embed, warm stone/tangerine palette, and clean header', () => {
    const html = readFileSync(path.resolve(process.cwd(), 'docs/index.html'), 'utf8');

    assert.ok(html.includes('https://github.com/Liyuk/comment-101-engine'));
    assert.ok(html.includes('#fafaf9'));
    assert.ok(html.includes('#d95b16'));
    assert.ok(html.includes('#18181b'));
    assert.ok(html.includes('id="panel-thread"'));
    assert.ok(html.includes('id="panel-capacity"'));
    assert.ok(html.includes('id="panel-telemetry"'));
    assert.ok(html.includes('id="deploy-modal-overlay"'));
    assert.ok(html.includes('id="deploy-copy-1"'));
    assert.ok(html.includes('id="deploy-copy-4"'));
    assert.ok(html.includes('id="rate-limit-test-btn"'));
    assert.ok(html.includes('id="lang-btn-en"'));
    assert.ok(html.includes('id="lang-btn-zh"'));
    assert.ok(html.includes('id="hero-moderation-btn"'));
    assert.ok(html.includes('id="panel-moderation-btn"'));

    // Ensure Seed = 20261214 / 演示种子 / Zero external CDN clutter are removed from UI HTML
    assert.equal(html.includes('Seed = 20261214'), false);
    assert.equal(html.includes('演示种子'), false);
    assert.equal(html.toLowerCase().includes('zero external cdn'), false);

    // Ensure raw SQL telemetry feed lives in Tab 3 (#panel-telemetry) and Drawer, NOT in Tab 1 (#panel-thread)
    const threadSectionStart = html.indexOf('<section id="panel-thread">');
    const capacitySectionStart = html.indexOf('<section id="panel-capacity"');
    const telemetrySectionStart = html.indexOf('<section id="panel-telemetry"');
    assert.ok(
      threadSectionStart >= 0 &&
        capacitySectionStart > threadSectionStart &&
        telemetrySectionStart > capacitySectionStart,
    );

    const threadHtml = html.slice(threadSectionStart, capacitySectionStart);
    assert.equal(threadHtml.includes('id="telemetry-feed"'), false);

    const telemetryHtml = html.slice(telemetrySectionStart);
    assert.ok(telemetryHtml.includes('id="telemetry-feed"'));

    // Default static HTML should be pure English aside from the "中文" switcher button
    const htmlWithoutZhSwitcher = html.replace('id="lang-btn-zh" aria-pressed="false">中文</button>', '');
    assert.equal(CJK_RE.test(htmlWithoutZhSwitcher), false, 'Default docs/index.html contains unexpected CJK text');
  });
});
