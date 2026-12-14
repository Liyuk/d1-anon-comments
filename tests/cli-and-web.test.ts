import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import { runCli } from '../src/cli.ts';

describe('CLI and documentation invariants', () => {
  it('runs budget and migrate:giscus CLI subcommands cleanly', async () => {
    const tmp = mkdtempSync(path.join(tmpdir(), 'd1-anon-cli-'));
    try {
      const inputJson = path.join(tmp, 'export.json');
      const outSql = path.join(tmp, 'seed.sql');
      writeFileSync(
        inputJson,
        JSON.stringify([
          {
            title: '/en/writing/hello-world/',
            comments: [
              {
                id: 'C1',
                author: { login: 'dev1' },
                bodyText: 'Hello from Giscus',
                createdAt: '2026-12-01T00:00:00Z',
                replies: [],
              },
            ],
          },
        ]),
        'utf8',
      );

      assert.equal(await runCli(['--help']), 0);
      assert.equal(await runCli(['budget', '--pv', '65000', '--load-rate', '0.6', '--json']), 0);
      assert.equal(
        await runCli(['migrate:giscus', '--input', inputJson, '--out', outSql]),
        0,
      );

      const sql = readFileSync(outSql, 'utf8');
      assert.ok(sql.includes("'/writing/hello-world/'"));
      assert.ok(sql.includes("'giscus'"));
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });

  it('keeps docs/PROJECT_STORY.md seoTitle within the 60-column visual width budget', () => {
    const story = readFileSync(
      path.resolve(process.cwd(), 'docs/PROJECT_STORY.md'),
      'utf8',
    );
    const match = story.match(/^seoTitle:\s*"([^"]+)"/m);
    assert.ok(match && match[1], 'docs/PROJECT_STORY.md must specify seoTitle');
    let width = 0;
    for (const ch of match[1]) {
      const code = ch.codePointAt(0) ?? 0;
      const wide =
        (code >= 0x1100 && code <= 0x115f) ||
        (code >= 0x2e80 && code <= 0xa4cf) ||
        (code >= 0xac00 && code <= 0xd7a3) ||
        (code >= 0xf900 && code <= 0xfaff) ||
        (code >= 0xfe30 && code <= 0xfe6f) ||
        (code >= 0xff00 && code <= 0xff60) ||
        (code >= 0xffe0 && code <= 0xffe6);
      width += wide ? 2 : 1;
    }
    assert.ok(width <= 60, `seoTitle width ${width} exceeds 60 columns`);
    assert.ok(/^draft:\s*true$/m.test(story), 'docs/PROJECT_STORY.md must keep draft: true');
  });
});
