import { execFileSync } from 'node:child_process';
import { cp, mkdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DOCS_DIR = path.join(ROOT, 'docs');
const APP_OUT_DIR = path.join(DOCS_DIR, 'app');

const HTML = `<!doctype html>
<html lang="en" data-theme="light">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <link rel="icon" href="data:,">
  <script>window.__D1_ANON_DEFER_REGISTER__ = true;</script>
  <title>d1-anon-comments — Interactive Workers + D1 Workbench & Free-Tier Calculator</title>
  <style>
    :root {
      --bg: #f8fafc;
      --surface: #ffffff;
      --surface-2: #f1f5f9;
      --ink: #0f172a;
      --muted: #475569;
      --border: #e2e8f0;
      --accent: #0f766e;
      --accent-soft: #ccfbf1;
      --accent-ink: #ffffff;
      --danger: #b91c1c;
      --danger-soft: #fee2e2;
      --warn: #b45309;
      --warn-soft: #fef3c7;
      --ok: #15803d;
      --ok-soft: #dcfce7;
      --shadow: 0 10px 30px rgba(15, 23, 42, 0.08);
    }
    html[data-theme="dark"] {
      --bg: #0b1120;
      --surface: #0f172a;
      --surface-2: #1e293b;
      --ink: #f1f5f9;
      --muted: #94a3b8;
      --border: #334155;
      --accent: #14b8a6;
      --accent-soft: #134e4a;
      --accent-ink: #042f2e;
      --danger: #f87171;
      --danger-soft: #450a0a;
      --warn: #fbbf24;
      --warn-soft: #451a03;
      --ok: #4ade80;
      --ok-soft: #052e16;
      --shadow: 0 12px 32px rgba(0, 0, 0, 0.45);
    }
    *, *::before, *::after { box-sizing: border-box; }
    [hidden] { display: none !important; }
    body {
      margin: 0;
      font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      background: var(--bg);
      color: var(--ink);
      line-height: 1.5;
    }
    .topbar {
      position: sticky;
      top: 0;
      z-index: 30;
      background: var(--surface);
      border-bottom: 1px solid var(--border);
      padding: 10px 20px;
    }
    .topbar-inner {
      max-width: 1380px;
      margin: 0 auto;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
    }
    .brand {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }
    .brand-title {
      font-size: 1rem;
      font-weight: 800;
      letter-spacing: -0.02em;
    }
    .seed-pill {
      font-size: 0.72rem;
      font-weight: 700;
      padding: 2px 8px;
      border-radius: 999px;
      background: var(--accent-soft);
      color: var(--accent);
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    }
    .nav-tabs {
      display: flex;
      align-items: center;
      gap: 4px;
      background: var(--surface-2);
      padding: 3px;
      border-radius: 9px;
      border: 1px solid var(--border);
    }
    .tab-btn {
      border: 0;
      background: transparent;
      color: var(--muted);
      font: inherit;
      font-size: 0.8rem;
      font-weight: 600;
      padding: 5px 11px;
      border-radius: 7px;
      cursor: pointer;
    }
    .tab-btn.active {
      background: var(--surface);
      color: var(--ink);
      box-shadow: 0 1px 2px rgba(15, 23, 42, 0.08);
    }
    .controls {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px;
    }
    .btn {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--ink);
      font: inherit;
      font-size: 0.79rem;
      font-weight: 600;
      padding: 5px 10px;
      border-radius: 8px;
      cursor: pointer;
    }
    .btn:hover:not(:disabled) { border-color: var(--accent); }
    .btn:disabled { opacity: 0.5; cursor: not-allowed; }
    .btn-primary {
      background: var(--accent);
      border-color: var(--accent);
      color: var(--accent-ink);
    }
    .btn-danger {
      color: var(--danger);
      border-color: var(--danger);
      background: var(--danger-soft);
    }
    .btn-sm { padding: 4px 10px; font-size: 0.76rem; }
    .badge {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: 18px;
      height: 18px;
      padding: 0 5px;
      border-radius: 999px;
      background: var(--accent-ink);
      color: var(--accent);
      font-size: 0.72rem;
      font-weight: 800;
    }
    .container {
      max-width: 1380px;
      margin: 0 auto;
      padding: 16px 20px 36px;
    }
    .grid-main {
      display: grid;
      grid-template-columns: minmax(0, 1.5fr) minmax(320px, 1fr);
      gap: 18px;
      align-items: start;
    }
    .card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 16px 18px;
    }
    .article-eyebrow {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
      margin-bottom: 6px;
      font-size: 0.76rem;
      color: var(--muted);
    }
    .mono-chip {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 0.74rem;
      padding: 2px 8px;
      border-radius: 6px;
      background: var(--surface-2);
      border: 1px solid var(--border);
      color: var(--ink);
    }
    .article-title {
      margin: 0 0 4px;
      font-size: 1.32rem;
      line-height: 1.28;
      letter-spacing: -0.02em;
    }
    .article-subtitle {
      margin: 0 0 10px;
      color: var(--muted);
      font-size: 0.86rem;
    }
    .article-excerpt {
      padding: 9px 12px;
      border-left: 3px solid var(--accent);
      background: var(--surface-2);
      border-radius: 0 8px 8px 0;
      font-size: 0.82rem;
      margin-bottom: 10px;
    }
    .like-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 8px;
      padding: 6px 0 10px;
      margin-bottom: 10px;
      border-bottom: 1px dashed var(--border);
    }
    .kpi-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 10px;
      margin-bottom: 14px;
    }
    .kpi-card {
      background: var(--surface-2);
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 10px 12px;
    }
    .kpi-label {
      font-size: 0.74rem;
      color: var(--muted);
      font-weight: 600;
      margin-bottom: 2px;
    }
    .kpi-val {
      font-size: 1.12rem;
      font-weight: 800;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    }
    .section-title {
      margin: 0 0 8px;
      font-size: 0.92rem;
      font-weight: 700;
    }
    .key-box {
      background: var(--surface-2);
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 9px 11px;
      margin-bottom: 12px;
      font-size: 0.78rem;
    }
    .key-row {
      display: flex;
      justify-content: space-between;
      gap: 8px;
      margin: 3px 0;
      flex-wrap: wrap;
    }
    .telemetry-entry {
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 8px 10px;
      margin-bottom: 8px;
      background: var(--surface-2);
      font-size: 0.74rem;
    }
    .telemetry-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
      margin-bottom: 4px;
    }
    .sql-list {
      margin: 0;
      padding-left: 16px;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 0.7rem;
      color: var(--muted);
    }
    .mini-pill {
      display: inline-block;
      font-size: 0.7rem;
      padding: 1px 7px;
      border-radius: 999px;
      background: var(--surface);
      border: 1px solid var(--border);
      color: var(--muted);
      font-weight: 600;
    }
    .muted-sm { font-size: 0.78rem; color: var(--muted); margin: 3px 0; }
    /* Moderation Drawer */
    .drawer-overlay[hidden] { display: none !important; }
    .drawer-overlay {
      position: fixed;
      inset: 0;
      z-index: 60;
      background: rgba(15, 23, 42, 0.45);
      backdrop-filter: blur(2px);
      display: flex;
      justify-content: flex-end;
    }
    .drawer-panel {
      width: min(740px, 100vw);
      height: 100vh;
      overflow-y: auto;
      background: var(--surface);
      border-left: 1px solid var(--border);
      box-shadow: var(--shadow);
      padding: 16px 20px 24px;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .drawer-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      padding-bottom: 10px;
      border-bottom: 1px solid var(--border);
    }
    .drawer-head h2 { margin: 0; font-size: 1.08rem; }
    .mod-filters {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }
    .mod-card {
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 10px 12px;
      background: var(--surface-2);
      margin-bottom: 8px;
    }
    .mod-card-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
      margin-bottom: 4px;
    }
    .mod-meta {
      display: flex;
      align-items: center;
      gap: 6px;
      flex-wrap: wrap;
    }
    .mod-body { margin: 4px 0 8px; font-size: 0.84rem; }
    .mod-actions { display: flex; flex-wrap: wrap; gap: 8px; }
    .status-pill {
      font-size: 0.7rem;
      font-weight: 700;
      padding: 2px 8px;
      border-radius: 999px;
      text-transform: uppercase;
    }
    .status-pending { background: var(--warn-soft); color: var(--warn); }
    .status-approved { background: var(--ok-soft); color: var(--ok); }
    .status-deleted { background: var(--danger-soft); color: var(--danger); }
    .mail-preview-card {
      border: 1px solid var(--border);
      border-radius: 9px;
      padding: 9px 11px;
      background: var(--surface-2);
      margin-top: 6px;
    }
    .mail-preview-title {
      font-size: 0.78rem;
      font-weight: 700;
      margin-bottom: 4px;
    }
    .mail-pre {
      margin: 0 0 6px;
      white-space: pre-wrap;
      overflow-wrap: anywhere;
      word-break: normal;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 0.72rem;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 6px;
      padding: 7px 9px;
    }
    .notices-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-top: 12px;
      gap: 8px;
    }
    /* Capacity Calculator */
    .cap-grid {
      display: grid;
      grid-template-columns: minmax(300px, 1fr) minmax(0, 1.5fr);
      gap: 20px;
      align-items: start;
    }
    .slider-row {
      margin-bottom: 12px;
    }
    .slider-head {
      display: flex;
      justify-content: space-between;
      font-size: 0.82rem;
      font-weight: 600;
      margin-bottom: 4px;
    }
    .slider-row input[type="range"] {
      width: 100%;
      accent-color: var(--accent);
    }
    .preset-row {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      margin-bottom: 14px;
    }
    .compare-cards {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 14px;
      margin-bottom: 14px;
    }
    .meter-group { margin: 12px 0; }
    .meter-label {
      display: flex;
      justify-content: space-between;
      font-size: 0.79rem;
      font-weight: 600;
      margin-bottom: 4px;
      gap: 6px;
    }
    .meter-track {
      height: 10px;
      border-radius: 999px;
      background: var(--surface-2);
      border: 1px solid var(--border);
      overflow: hidden;
    }
    .meter-fill {
      height: 100%;
      background: var(--accent);
      transition: width 150ms ease;
    }
    .meter-fill.bar-warn { background: #d97706; }
    .meter-fill.bar-danger { background: var(--danger); }
    .warn-line {
      padding: 8px 12px;
      border-radius: 8px;
      background: var(--warn-soft);
      color: var(--warn);
      font-size: 0.82rem;
      font-weight: 600;
      margin-top: 6px;
    }
    .savings-banner {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 10px;
      margin-bottom: 14px;
    }
    @media (max-width: 980px) {
      .grid-main, .cap-grid, .compare-cards, .savings-banner {
        grid-template-columns: 1fr;
      }
    }
  </style>
</head>
<body>
  <header class="topbar">
    <div class="topbar-inner">
      <div class="brand">
        <span class="brand-title">d1-anon-comments</span>
        <span class="seed-pill">Seed = 20261214</span>
        <span class="mini-pill">Cloudflare Workers + D1 · 1V Batching</span>
      </div>

      <nav class="nav-tabs" aria-label="Workbench Views">
        <button type="button" class="tab-btn active" id="tab-btn-thread">Live Thread &amp; Widget</button>
        <button type="button" class="tab-btn" id="tab-btn-capacity">Free-Tier Capacity Calculator</button>
      </nav>

      <div class="controls">
        <button type="button" class="btn btn-primary" id="open-moderation-btn">
          Owner Moderation <span class="badge" id="pending-count-badge">2</span>
        </button>
        <button type="button" class="btn" id="route-toggle-btn">Locale Route: /writing/...</button>
        <button type="button" class="btn" id="mail-toggle-btn">Reader Mail: Resend (Opt-In)</button>
        <button type="button" class="btn" id="theme-toggle-btn">Theme: Light</button>
      </div>
    </div>
  </header>

  <main class="container">
    <!-- TAB 1: LIVE THREAD & WIDGET -->
    <section id="panel-thread" class="grid-main">
      <div class="card">
        <div class="article-eyebrow">
          <span>Static Astro Post Preview</span>
          <span class="mono-chip" id="article-path-badge">/writing/2026/10/comments-and-likes-for-a-static-blog/</span>
        </div>
        <h1 class="article-title" id="demo-post-title">用 AI 做匿名评论 MVP：先想清楚，再让它实现</h1>
        <p class="article-subtitle" id="demo-post-subtitle">
          中文主路由与 /en/ 路由规范化为同一个 article_key，共用一套 D1 评论与点赞数据。
        </p>

        <div class="article-excerpt">
          <strong>Architectural contract:</strong> Zero OAuth, plain-text <code>textContent</code> rendering,
          <code>pending &rarr; approved</code> moderation gate, single <code>env.DB.batch([...])</code>
          hydration (<code>1V</code>), salted IP-hash rate limits, and optional reader reply notices with
          HMAC-SHA256 unsubscribe.
        </div>

        <div class="like-bar">
          <span class="muted-sm">
            Standalone <code>&lt;d1-article-like&gt;</code> syncs via <code>d1-anon:hydrated</code> (0 extra reads):
          </span>
          <d1-article-like
            api-base=""
            article-key="/writing/2026/10/comments-and-likes-for-a-static-blog/"
            locales="en"
          ></d1-article-like>
        </div>

        <d1-anon-comments
          id="live-comment-widget"
          api-base=""
          article-key="/writing/2026/10/comments-and-likes-for-a-static-blog/"
          locales="en"
          lang="zh-CN"
          eager="true"
        ></d1-anon-comments>
      </div>

      <aside class="card" aria-label="Worker Telemetry & SQL Inspector">
        <h2 class="section-title">Worker <code>env.DB.batch</code> &amp; Schema Telemetry</h2>
        <div class="kpi-grid">
          <div class="kpi-card">
            <div class="kpi-label">DB.batch Calls (1V Reads)</div>
            <div class="kpi-val" id="kpi-batch-calls">0</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">Statements Executed</div>
            <div class="kpi-val" id="kpi-stmts">0</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">Approved / Pending</div>
            <div class="kpi-val" id="kpi-approved-pending">0 / 0</div>
          </div>
          <div class="kpi-card">
            <div class="kpi-label">IP Hash Limits (hr / min)</div>
            <div class="kpi-val" id="kpi-rate-status">0/5c · 0/5l</div>
          </div>
        </div>

        <div class="key-box">
          <div class="key-row">
            <span class="muted-sm">Canonical <code>article_key</code>:</span>
            <code id="normalized-key-output">/writing/2026/10/comments-and-likes-for-a-static-blog/</code>
          </div>
          <div class="key-row">
            <span class="muted-sm">Tables:</span>
            <span class="mono-chip" id="d1-table-counts">comments=0 · likes=0</span>
          </div>
        </div>

        <h3 class="section-title">Live SQL &amp; Batch Execution Trace</h3>
        <div id="telemetry-feed"></div>
      </aside>
    </section>

    <!-- TAB 2: CLOUDFLARE FREE-TIER CAPACITY CALCULATOR -->
    <section id="panel-capacity" hidden>
      <div class="savings-banner">
        <div class="kpi-card">
          <div class="kpi-label">Effective Widget Loads (V/day)</div>
          <div class="kpi-val" id="cap-effective-v">39,000</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Requests Saved by 1V Batching</div>
          <div class="kpi-val" id="cap-saved-req">-78,000</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">D1 Rows Read Saved by Indexes</div>
          <div class="kpi-val" id="cap-saved-reads">-20,000,000</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">1-Year D1 Storage Estimate</div>
          <div class="kpi-val" id="cap-db-size">240 KB</div>
        </div>
      </div>

      <div class="cap-grid">
        <div class="card">
          <h2 class="section-title">Traffic &amp; Workload Assumptions</h2>
          <div class="preset-row">
            <button type="button" class="btn btn-sm" data-preset="blog">Personal Blog (10k PV)</button>
            <button type="button" class="btn btn-sm btn-primary" data-preset="spike">Traffic Spike (65k PV)</button>
            <button type="button" class="btn btn-sm" data-preset="viral">Viral Day (140k PV)</button>
          </div>

          <div class="slider-row">
            <div class="slider-head"><span>Daily Pageviews</span><span id="val-pv">65,000</span></div>
            <input id="slider-pv" type="range" min="1000" max="200000" step="1000">
          </div>

          <div class="slider-row">
            <div class="slider-head"><span>Scroll-to-Comments Rate (V / PV)</span><span id="val-scroll">60%</span></div>
            <input id="slider-scroll" type="range" min="10" max="100" step="5">
          </div>

          <div class="slider-row">
            <div class="slider-head"><span>Daily New Comments (C)</span><span id="val-comments">25</span></div>
            <input id="slider-comments" type="range" min="0" max="500" step="5">
          </div>

          <div class="slider-row">
            <div class="slider-head"><span>Daily Like Toggles (L)</span><span id="val-likes">90</span></div>
            <input id="slider-likes" type="range" min="0" max="1000" step="10">
          </div>

          <div class="slider-row">
            <div class="slider-head"><span>Avg Approved Comments / Post</span><span id="val-avg-comments">15</span></div>
            <input id="slider-avg-comments" type="range" min="1" max="100" step="1">
          </div>

          <div class="slider-row">
            <div class="slider-head"><span>Published Posts</span><span id="val-posts">140</span></div>
            <input id="slider-posts" type="range" min="10" max="1000" step="10">
          </div>

          <div class="slider-row">
            <div class="slider-head"><span>Cron Queue Interval (O)</span></div>
            <select id="select-cron" class="btn" style="width:100%">
              <option value="0">Disabled (0 req/day — owner-only alerts)</option>
              <option value="5" selected>Every 5 minutes (288 req/day)</option>
              <option value="1">Every 1 minute (1,440 req/day)</option>
              <option value="15">Every 15 minutes (96 req/day)</option>
            </select>
          </div>
        </div>

        <div>
          <div class="compare-cards">
            <div class="card">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                <h3 class="section-title" style="margin:0;">Batched 1V (<code>env.DB.batch</code>)</h3>
                <span class="status-pill status-approved" id="badge-1v-status">WITHIN FREE TIER</span>
              </div>
              <p class="muted-sm"><code>R = 1V + C + L + O</code> + 3 composite D1 indexes</p>

              <div class="meter-group">
                <div class="meter-label"><span>Worker Req / Day (100k cap)</span><span id="cap-1v-req">0</span></div>
                <div class="meter-track"><div class="meter-fill" id="bar-1v-req"></div></div>
              </div>
              <div class="meter-group">
                <div class="meter-label"><span>D1 Rows Read / Day (5M cap)</span><span id="cap-1v-read">0</span></div>
                <div class="meter-track"><div class="meter-fill" id="bar-1v-read"></div></div>
              </div>
              <div class="meter-group">
                <div class="meter-label"><span>D1 Rows Written / Day (100k cap)</span><span id="cap-1v-write">0</span></div>
                <div class="meter-track"><div class="meter-fill" id="bar-1v-write"></div></div>
              </div>
            </div>

            <div class="card">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                <h3 class="section-title" style="margin:0;">Naive 3V (Unbatched)</h3>
                <span class="status-pill status-deleted" id="badge-3v-status">BREACHES FREE TIER</span>
              </div>
              <p class="muted-sm"><code>R = 3V + C + L + O</code> + unindexed COUNT(*) scans</p>

              <div class="meter-group">
                <div class="meter-label"><span>Worker Req / Day (100k cap)</span><span id="cap-3v-req">0</span></div>
                <div class="meter-track"><div class="meter-fill" id="bar-3v-req"></div></div>
              </div>
              <div class="meter-group">
                <div class="meter-label"><span>D1 Rows Read / Day (5M cap)</span><span id="cap-3v-read">0</span></div>
                <div class="meter-track"><div class="meter-fill" id="bar-3v-read"></div></div>
              </div>
              <div class="meter-group">
                <div class="meter-label"><span>D1 Rows Written / Day (100k cap)</span><span id="cap-3v-write">0</span></div>
                <div class="meter-track"><div class="meter-fill" id="bar-3v-write"></div></div>
              </div>
            </div>
          </div>

          <div class="card">
            <h3 class="section-title">Quota Warnings &amp; Why 1V Matters</h3>
            <p class="muted-sm">
              Cloudflare Workers Free counts <strong>Cache API hits toward the 100,000 req/day cap</strong>.
              Collapsing comments, replies, approved total, article likes, and comment likes into one
              <code>env.DB.batch([...])</code> call plus the shared <code>d1-anon:hydrated</code> browser event
              triples free-tier traffic headroom compared to naive <code>3V</code> endpoints.
            </p>
            <div id="cap-warnings-list"></div>
          </div>
        </div>
      </div>
    </section>
  </main>

  <!-- OWNER MODERATION DRAWER -->
  <div id="moderation-drawer-overlay" class="drawer-overlay" hidden aria-hidden="true">
    <aside class="drawer-panel" aria-label="Owner Moderation Drawer">
      <div class="drawer-head">
        <div>
          <h2>Owner Moderation Drawer</h2>
          <span class="muted-sm">Moderation-first (pending &rarr; approved), orphan-safe deletion, and split mail inspector</span>
        </div>
        <button type="button" class="btn" id="close-moderation-btn">Close</button>
      </div>

      <div class="mod-filters">
        <div style="display:flex;gap:6px;">
          <button type="button" class="btn btn-sm active" data-mod-filter="pending">Pending</button>
          <button type="button" class="btn btn-sm" data-mod-filter="approved">Approved</button>
          <button type="button" class="btn btn-sm" data-mod-filter="all">All</button>
        </div>
        <button type="button" class="btn btn-sm" id="reset-seed-btn">Reset Seed = 20261214</button>
      </div>

      <div>
        <h3 class="section-title">Moderation Queue</h3>
        <div id="moderation-queue-list"></div>
      </div>

      <div>
        <h3 class="section-title">Split Mail Transports &amp; HMAC Unsubscribe Inspector</h3>
        <div id="mail-inspector-box"></div>
      </div>

      <div>
        <h3 class="section-title">Worker <code>env.DB.batch</code> SQL Telemetry</h3>
        <div id="drawer-telemetry-feed"></div>
      </div>
    </aside>
  </div>

  <script type="module" src="./app/src/demo/workbench.js"></script>
</body>
</html>
`;

async function buildDemo() {
  execFileSync('npx', ['tsc', '-p', 'tsconfig.web.json'], {
    cwd: ROOT,
    stdio: 'inherit',
  });

  await mkdir(DOCS_DIR, { recursive: true });
  await rm(APP_OUT_DIR, { recursive: true, force: true });
  await cp(path.join(ROOT, 'dist', 'web'), APP_OUT_DIR, { recursive: true });
  await writeFile(path.join(DOCS_DIR, '.nojekyll'), '', 'utf8');
  await writeFile(path.join(DOCS_DIR, 'index.html'), HTML, 'utf8');
  console.log('Built interactive workbench -> docs/index.html, docs/.nojekyll, docs/app/');
}

buildDemo().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
