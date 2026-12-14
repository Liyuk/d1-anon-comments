import { readFile, writeFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';
import { convertGiscusExport } from './migration/giscus.ts';
import { computeCapacityBudget } from './shared/capacity.ts';

function printHelp(): void {
  console.log(`d1-anon-comments CLI

Usage:
  d1-anon-comments migrate:giscus --input <export.json> [--out <seed.sql>] [--locales en]
  d1-anon-comments budget [--pv 10000] [--load-rate 0.35] [--comments 20] [--likes 80] [--cron 5] [--json]
  d1-anon-comments moderate <list|approve|reject|delete> --url <workerUrl> --token <adminToken> [--id <commentId>] [--status pending|approved|all] [--cascade]
  d1-anon-comments export --url <workerUrl> --token <adminToken> [--out <backup.json>]
  d1-anon-comments --help
`);
}

async function handleMigrateGiscus(args: string[]): Promise<number> {
  const parsed = parseArgs({
    args,
    options: {
      input: { type: 'string' },
      out: { type: 'string' },
      locales: { type: 'string', default: 'en' },
      json: { type: 'boolean', default: false },
    },
  });

  if (!parsed.values.input) {
    console.error('Error: --input <export.json> is required.');
    return 1;
  }

  const raw = JSON.parse(await readFile(parsed.values.input, 'utf8')) as unknown;
  const locales = parsed.values.locales
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const result = await convertGiscusExport(raw, { locales });

  if (parsed.values.out) {
    await writeFile(parsed.values.out, result.sqlText, 'utf8');
  }

  if (parsed.values.json) {
    console.log(JSON.stringify(result.summary, null, 2));
  } else if (!parsed.values.out) {
    console.log(result.sqlText);
  } else {
    console.log(
      `Imported ${result.summary.rootCommentsImported} roots + ${result.summary.repliesImported} replies across ${result.summary.articleKeys.length} article key(s) -> ${parsed.values.out}`,
    );
  }
  return 0;
}

function handleBudget(args: string[]): number {
  const parsed = parseArgs({
    args,
    options: {
      pv: { type: 'string', default: '10000' },
      'load-rate': { type: 'string', default: '0.35' },
      comments: { type: 'string', default: '20' },
      likes: { type: 'string', default: '80' },
      cron: { type: 'string', default: '5' },
      'avg-comments': { type: 'string', default: '12' },
      posts: { type: 'string', default: '120' },
      'opt-in': { type: 'string', default: '0.25' },
      json: { type: 'boolean', default: false },
    },
  });

  const report = computeCapacityBudget({
    dailyPageviews: Number(parsed.values.pv),
    widgetLoadRate: Number(parsed.values['load-rate']),
    dailyComments: Number(parsed.values.comments),
    dailyLikeChanges: Number(parsed.values.likes),
    cronIntervalMinutes: Number(parsed.values.cron),
    avgApprovedCommentsPerPost: Number(parsed.values['avg-comments']),
    totalPosts: Number(parsed.values.posts),
    replyNoticeOptInRate: Number(parsed.values['opt-in']),
  });

  if (parsed.values.json) {
    console.log(JSON.stringify(report, null, 2));
    return 0;
  }

  console.log(`Cloudflare Free-Tier Capacity Budget (V = ${report.effectiveWidgetLoadsV}/day)`);
  console.log(
    `  1V Batched (env.DB.batch): ${report.batched1V.workerRequestsPerDay.toLocaleString()} req/day (${report.batched1V.workerRequestUtilizationPct}% of 100k) | ${report.batched1V.d1RowsReadPerDay.toLocaleString()} rows_read/day (${report.batched1V.d1RowsReadUtilizationPct}% of 5M) | ${report.batched1V.d1RowsWrittenPerDay.toLocaleString()} rows_written/day (${report.batched1V.d1RowsWrittenUtilizationPct}% of 100k)`,
  );
  console.log(
    `  3V Naive (Unbatched):      ${report.naive3V.workerRequestsPerDay.toLocaleString()} req/day (${report.naive3V.workerRequestUtilizationPct}% of 100k) | ${report.naive3V.d1RowsReadPerDay.toLocaleString()} rows_read/day (${report.naive3V.d1RowsReadUtilizationPct}% of 5M)`,
  );
  console.log(
    `  Savings from 1V batching:  -${report.requestsSavedPerDay.toLocaleString()} Worker req/day, -${report.rowsReadSavedPerDay.toLocaleString()} D1 rows_read/day`,
  );
  for (const w of report.naive3V.warnings) console.log(`  [3V Warning] ${w}`);
  for (const w of report.batched1V.warnings) console.log(`  [1V Warning] ${w}`);
  return 0;
}

async function handleModerate(args: string[]): Promise<number> {
  const action = args[0];
  if (!action || !['list', 'approve', 'reject', 'delete'].includes(action)) {
    console.error('Error: moderate subcommand must be one of list | approve | reject | delete.');
    return 1;
  }

  const parsed = parseArgs({
    args: args.slice(1),
    options: {
      url: { type: 'string' },
      token: { type: 'string' },
      id: { type: 'string' },
      status: { type: 'string', default: 'pending' },
      cascade: { type: 'boolean', default: false },
    },
  });

  const baseUrl = (parsed.values.url ?? process.env.D1_COMMENTS_URL ?? '').replace(/\/+$/, '');
  const token = parsed.values.token ?? process.env.D1_COMMENTS_ADMIN_TOKEN ?? '';
  if (!baseUrl || !token) {
    console.error('Error: --url and --token (or D1_COMMENTS_URL / D1_COMMENTS_ADMIN_TOKEN) are required.');
    return 1;
  }

  const headers = {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  };

  if (action === 'list') {
    const res = await fetch(
      `${baseUrl}/api/admin/comments?status=${encodeURIComponent(parsed.values.status)}`,
      { headers },
    );
    const data = await res.json();
    console.log(JSON.stringify(data, null, 2));
    return res.ok ? 0 : 1;
  }

  if (!parsed.values.id) {
    console.error('Error: --id <commentId> is required for approve/reject/delete.');
    return 1;
  }

  const res = await fetch(`${baseUrl}/api/admin/moderate`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      id: parsed.values.id,
      action,
      cascade: parsed.values.cascade,
    }),
  });
  const data = await res.json();
  console.log(JSON.stringify(data, null, 2));
  return res.ok ? 0 : 1;
}

async function handleExport(args: string[]): Promise<number> {
  const parsed = parseArgs({
    args,
    options: {
      url: { type: 'string' },
      token: { type: 'string' },
      out: { type: 'string' },
    },
  });
  const baseUrl = (parsed.values.url ?? process.env.D1_COMMENTS_URL ?? '').replace(/\/+$/, '');
  const token = parsed.values.token ?? process.env.D1_COMMENTS_ADMIN_TOKEN ?? '';
  if (!baseUrl || !token) {
    console.error('Error: --url and --token are required.');
    return 1;
  }
  const res = await fetch(`${baseUrl}/api/admin/export`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const text = await res.text();
  if (!res.ok) {
    console.error(text);
    return 1;
  }
  if (parsed.values.out) {
    await writeFile(parsed.values.out, text, 'utf8');
    console.log(`Exported backup -> ${parsed.values.out}`);
  } else {
    console.log(text);
  }
  return 0;
}

export async function runCli(argv: string[]): Promise<number> {
  const [cmd, ...rest] = argv;
  if (!cmd || cmd === '--help' || cmd === '-h') {
    printHelp();
    return 0;
  }
  if (cmd === 'migrate:giscus') return handleMigrateGiscus(rest);
  if (cmd === 'budget') return handleBudget(rest);
  if (cmd === 'moderate') return handleModerate(rest);
  if (cmd === 'export') return handleExport(rest);

  console.error(`Unknown command: ${cmd}`);
  printHelp();
  return 1;
}
