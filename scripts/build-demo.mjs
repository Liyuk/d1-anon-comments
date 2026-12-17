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
  <title>d1-anon-comments — Cloudflare D1 Anonymous Comments &amp; Likes Workshop</title>
  <style>
    :root {
      --bg: #fafaf9;
      --surface: #ffffff;
      --surface-2: #f5f5f4;
      --ink: #18181b;
      --muted: #52525b;
      --border: #e7e5e4;
      --border-strong: #d6d3d1;
      --accent: #d95b16;
      --accent-hover: #c2410c;
      --accent-soft: #ffedd5;
      --accent-ink: #ffffff;
      --danger: #b91c1c;
      --danger-soft: #fee2e2;
      --warn: #b45309;
      --warn-soft: #fef3c7;
      --ok: #15803d;
      --ok-soft: #dcfce7;
      --code-bg: #18181b;
      --code-ink: #fafaf9;
      --shadow: 0 12px 32px rgba(24, 24, 27, 0.08);
    }
    html[data-theme="dark"] {
      --bg: #141413;
      --surface: #1c1b1a;
      --surface-2: #262422;
      --ink: #f4f4f5;
      --muted: #a1a1aa;
      --border: #35322f;
      --border-strong: #4a4540;
      --accent: #f97316;
      --accent-hover: #ea580c;
      --accent-soft: #431407;
      --accent-ink: #ffffff;
      --danger: #f87171;
      --danger-soft: #450a0a;
      --warn: #fbbf24;
      --warn-soft: #451a03;
      --ok: #4ade80;
      --ok-soft: #052e16;
      --code-bg: #0f0f0e;
      --code-ink: #f4f4f5;
      --shadow: 0 14px 36px rgba(0, 0, 0, 0.5);
    }
    *, *::before, *::after { box-sizing: border-box; }
    [hidden] { display: none !important; }
    body {
      margin: 0;
      font-family: ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      background: var(--bg);
      color: var(--ink);
      line-height: 1.55;
      -webkit-font-smoothing: antialiased;
    }
    a { color: var(--accent); text-decoration: underline; text-underline-offset: 2px; }
    a:hover { opacity: 0.85; }
    .topbar {
      position: sticky;
      top: 0;
      z-index: 30;
      background: color-mix(in srgb, var(--surface) 92%, transparent);
      backdrop-filter: blur(8px);
      border-bottom: 1px solid var(--border);
      padding: 9px 20px;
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
    .brand-mark {
      width: 22px;
      height: 22px;
      border-radius: 6px;
      background: var(--accent);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      color: var(--accent-ink);
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 0.72rem;
      font-weight: 800;
      letter-spacing: -0.04em;
    }
    .brand-title {
      font-size: 0.98rem;
      font-weight: 800;
      letter-spacing: -0.02em;
    }
    .version-pill {
      font-size: 0.7rem;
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
      flex-wrap: wrap;
      gap: 3px;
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
      font-size: 0.78rem;
      font-weight: 600;
      padding: 5px 10px;
      border-radius: 7px;
      cursor: pointer;
      white-space: nowrap;
    }
    .tab-btn.active {
      background: var(--surface);
      color: var(--ink);
      box-shadow: 0 1px 2px rgba(24, 24, 27, 0.08);
    }
    .controls {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px;
    }
    .lang-switch {
      display: inline-flex;
      align-items: center;
      background: var(--surface-2);
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 2px;
      gap: 2px;
    }
    .lang-btn {
      border: 0;
      background: transparent;
      color: var(--muted);
      font: inherit;
      font-size: 0.75rem;
      font-weight: 700;
      padding: 3px 8px;
      border-radius: 6px;
      cursor: pointer;
    }
    .lang-btn.active {
      background: var(--surface);
      color: var(--accent);
      box-shadow: 0 1px 2px rgba(24, 24, 27, 0.08);
    }
    .btn {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--ink);
      font: inherit;
      font-size: 0.78rem;
      font-weight: 600;
      padding: 6px 11px;
      border-radius: 8px;
      cursor: pointer;
      white-space: nowrap;
      transition: border-color 120ms ease, background 120ms ease;
    }
    .btn:hover:not(:disabled) { border-color: var(--accent); }
    .btn:disabled { opacity: 0.5; cursor: not-allowed; }
    .btn-primary {
      background: var(--accent);
      border-color: var(--accent);
      color: var(--accent-ink);
    }
    .btn-primary:hover:not(:disabled) {
      background: var(--accent-hover);
      border-color: var(--accent-hover);
    }
    .btn-subtle-accent {
      background: var(--accent-soft);
      border-color: color-mix(in srgb, var(--accent) 30%, var(--border));
      color: var(--accent);
    }
    .btn-danger {
      color: var(--danger);
      border-color: var(--danger);
      background: var(--danger-soft);
    }
    .btn-sm { padding: 4px 10px; font-size: 0.75rem; }
    .badge {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-width: 18px;
      height: 18px;
      padding: 0 5px;
      border-radius: 999px;
      background: var(--accent-soft);
      color: var(--accent);
      font-size: 0.72rem;
      font-weight: 800;
    }
    .btn-primary .badge {
      background: var(--accent-ink);
      color: var(--accent);
    }
    .container {
      max-width: 1380px;
      margin: 0 auto;
      padding: 12px 20px 36px;
    }
    .card {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 14px 16px;
    }
    /* Workshop Onboarding Strip */
    .hero-banner {
      background: var(--surface);
      border: 1px solid var(--border);
      border-top: 3px solid var(--accent);
      border-radius: 12px;
      padding: 12px 18px;
      margin-bottom: 12px;
      box-shadow: 0 2px 12px rgba(24, 24, 27, 0.03);
    }
    .hero-top {
      display: flex;
      flex-wrap: wrap;
      align-items: flex-start;
      justify-content: space-between;
      gap: 12px;
      margin-bottom: 9px;
    }
    .hero-copy {
      flex: 1 1 540px;
    }
    .hero-eyebrow {
      display: inline-block;
      font-size: 0.7rem;
      font-weight: 700;
      padding: 2px 8px;
      border-radius: 999px;
      background: var(--accent-soft);
      color: var(--accent);
      margin-bottom: 4px;
      letter-spacing: 0.01em;
    }
    .hero-headline {
      margin: 0 0 3px;
      font-size: 1.24rem;
      line-height: 1.24;
      letter-spacing: -0.025em;
      font-weight: 800;
    }
    .hero-subheadline {
      margin: 0;
      font-size: 0.84rem;
      color: var(--muted);
    }
    .hero-actions {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
      padding-top: 2px;
    }
    .steps-label {
      font-size: 0.7rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: var(--muted);
      margin: 0 0 6px;
    }
    .steps-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 8px;
      margin-bottom: 8px;
    }
    .step-card {
      background: var(--surface-2);
      border: 1px solid var(--border);
      border-radius: 9px;
      padding: 8px 11px;
    }
    .step-cmd {
      display: block;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 0.76rem;
      font-weight: 700;
      color: var(--accent);
      margin-bottom: 2px;
    }
    .step-desc {
      margin: 0;
      font-size: 0.75rem;
      color: var(--muted);
      line-height: 1.38;
    }
    .cross-link-callout {
      padding: 6px 11px;
      border-radius: 8px;
      background: var(--surface-2);
      border-left: 3px solid var(--accent);
      font-size: 0.78rem;
      color: var(--muted);
    }
    .cross-link-callout a { font-weight: 700; }

    /* Primary Workspace: Realistic Blog Embed + Edge Workshop Sidebar */
    .grid-main {
      display: grid;
      grid-template-columns: minmax(0, 1.52fr) minmax(330px, 1fr);
      gap: 18px;
      align-items: start;
    }
    .blog-embed-card {
      padding: 0;
      overflow: hidden;
    }
    .blog-masthead {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 10px 20px;
      background: var(--surface-2);
      border-bottom: 1px solid var(--border);
      font-size: 0.78rem;
    }
    .blog-masthead-left {
      display: flex;
      align-items: center;
      gap: 8px;
      font-weight: 700;
    }
    .blog-site-dot {
      width: 8px;
      height: 8px;
      border-radius: 999px;
      background: var(--accent);
      display: inline-block;
    }
    .blog-masthead-section {
      color: var(--muted);
      font-weight: 600;
    }
    .mono-chip {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 0.73rem;
      padding: 2px 8px;
      border-radius: 6px;
      background: var(--surface);
      border: 1px solid var(--border);
      color: var(--ink);
    }
    .blog-article-body {
      padding: 20px 22px 18px;
    }
    .blog-meta-row {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 10px;
      font-size: 0.78rem;
      color: var(--muted);
      margin-bottom: 8px;
    }
    .article-title {
      margin: 0 0 8px;
      font-size: 1.32rem;
      line-height: 1.3;
      letter-spacing: -0.02em;
      font-weight: 800;
    }
    .article-subtitle {
      margin: 0 0 12px;
      color: var(--muted);
      font-size: 0.85rem;
      padding-bottom: 12px;
      border-bottom: 1px solid var(--border);
    }
    .article-prose {
      font-size: 0.91rem;
      color: var(--ink);
      line-height: 1.65;
      margin: 0 0 10px;
    }
    .article-prose.secondary {
      color: var(--muted);
      margin-bottom: 14px;
    }
    .discussion-divider {
      display: flex;
      align-items: center;
      gap: 10px;
      margin: 14px 0 10px;
      font-size: 0.73rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      color: var(--accent);
    }
    .discussion-divider::after {
      content: "";
      flex: 1;
      height: 1px;
      background: var(--border);
    }
    .like-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 8px;
      padding: 9px 12px;
      margin-bottom: 14px;
      border-radius: 9px;
      background: var(--surface-2);
      border: 1px solid var(--border);
    }

    /* Right Controls & Edge Workshop Sidebar */
    .control-group {
      border: 1px solid var(--border);
      background: var(--surface-2);
      border-radius: 10px;
      padding: 12px 13px;
      margin-bottom: 12px;
    }
    .control-group.deploy-highlight {
      background: var(--accent-soft);
      border-color: color-mix(in srgb, var(--accent) 35%, var(--border));
    }
    .control-group-title {
      font-size: 0.83rem;
      font-weight: 700;
      margin: 0 0 6px;
    }
    .mod-preview-list {
      display: flex;
      flex-direction: column;
      gap: 6px;
      margin: 8px 0 10px;
    }
    .mod-preview-item {
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 7px 10px;
      font-size: 0.77rem;
    }
    .rate-probe-actions {
      display: flex;
      gap: 6px;
      flex-wrap: wrap;
      margin: 8px 0 6px;
    }
    .rate-probe-status {
      font-size: 0.76rem;
      color: var(--muted);
      padding: 6px 8px;
      border-radius: 7px;
      background: var(--surface);
      border: 1px solid var(--border);
    }
    .rate-probe-status.is-blocked {
      background: var(--danger-soft);
      border-color: var(--danger);
      color: var(--danger);
      font-weight: 600;
    }
    .guarantees-list {
      margin: 0;
      padding-left: 18px;
      font-size: 0.79rem;
      color: var(--muted);
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    /* Deploy Guide Modal */
    .modal-overlay[hidden] { display: none !important; }
    .modal-overlay {
      position: fixed;
      inset: 0;
      z-index: 70;
      background: rgba(24, 24, 27, 0.56);
      backdrop-filter: blur(3px);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 18px;
    }
    .modal-panel {
      width: min(860px, 100%);
      max-height: 90vh;
      overflow-y: auto;
      background: var(--surface);
      border: 1px solid var(--border-strong);
      border-radius: 14px;
      box-shadow: var(--shadow);
      padding: 20px 22px 22px;
      display: flex;
      flex-direction: column;
      gap: 14px;
    }
    .modal-head {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 12px;
      padding-bottom: 12px;
      border-bottom: 1px solid var(--border);
    }
    .modal-head h2 {
      margin: 0 0 3px;
      font-size: 1.15rem;
      font-weight: 800;
    }
    .deploy-steps-list {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .deploy-step-card {
      background: var(--surface-2);
      border: 1px solid var(--border);
      border-radius: 10px;
      padding: 12px 14px;
    }
    .deploy-step-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
      margin-bottom: 5px;
    }
    .deploy-step-title-group {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
    }
    .deploy-step-badge {
      font-size: 0.7rem;
      font-weight: 800;
      padding: 2px 8px;
      border-radius: 999px;
      background: var(--accent);
      color: var(--accent-ink);
    }
    .deploy-step-title {
      font-size: 0.9rem;
      font-weight: 700;
    }
    .deploy-code-pre {
      margin: 8px 0 0;
      padding: 10px 12px;
      border-radius: 8px;
      background: var(--code-bg);
      color: var(--code-ink);
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 0.75rem;
      line-height: 1.5;
      overflow-x: auto;
      white-space: pre;
    }
    .deploy-modal-foot {
      padding: 10px 12px;
      border-radius: 9px;
      background: var(--surface-2);
      border: 1px solid var(--border);
      font-size: 0.78rem;
      color: var(--muted);
    }

    /* Telemetry Tab */
    .telemetry-header { margin-bottom: 14px; }
    .telemetry-grid {
      display: grid;
      grid-template-columns: minmax(0, 1fr) minmax(0, 1.4fr);
      gap: 18px;
      align-items: start;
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
      font-size: 0.95rem;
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
      background: rgba(24, 24, 27, 0.45);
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
    .slider-row { margin-bottom: 12px; }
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
      .steps-grid, .grid-main, .telemetry-grid, .cap-grid, .compare-cards, .savings-banner {
        grid-template-columns: 1fr;
      }
    }
  </style>
</head>
<body>
  <header class="topbar">
    <div class="topbar-inner">
      <div class="brand">
        <span class="brand-mark" aria-hidden="true">D1</span>
        <span class="brand-title" id="brand-title">d1-anon-comments</span>
        <span class="version-pill" id="version-pill">v1.2.0 · Cloudflare D1</span>
      </div>

      <nav class="nav-tabs" id="nav-tabs" aria-label="Workbench Views">
        <button type="button" class="tab-btn active" id="tab-btn-thread">Blog Embed Demo</button>
        <button type="button" class="tab-btn" id="tab-btn-capacity">Free-Tier Capacity</button>
        <button type="button" class="tab-btn" id="tab-btn-telemetry">SQL &amp; Batch Trace</button>
      </nav>

      <div class="controls">
        <button type="button" class="btn btn-primary" id="open-deploy-btn">Deploy Guide</button>
        <button type="button" class="btn btn-subtle-accent" id="open-moderation-btn">
          <span id="open-moderation-label">Moderation</span>
          <span class="badge" id="pending-count-badge">2</span>
        </button>
        <div class="lang-switch" id="lang-switch-group" role="group" aria-label="Interface Language">
          <button type="button" class="lang-btn active" id="lang-btn-en" aria-pressed="true">EN</button>
          <button type="button" class="lang-btn" id="lang-btn-zh" aria-pressed="false">中文</button>
        </div>
        <button type="button" class="btn" id="theme-toggle-btn">Light</button>
      </div>
    </div>
  </header>

  <main class="container">
    <!-- TAB 1: REALISTIC BLOG EMBED & CLOUDFLARE EDGE WORKSHOP -->
    <section id="panel-thread">
      <div class="hero-banner">
        <div class="hero-top">
          <div class="hero-copy">
            <span class="hero-eyebrow" id="hero-eyebrow">Cloudflare Edge Workshop · Zero-Login · Astro Static Ready</span>
            <h1 class="hero-headline" id="hero-headline">
              Drop-in zero-login anonymous comments &amp; likes for Astro / static blogs on Cloudflare D1 Free Tier
            </h1>
            <p class="hero-subheadline" id="hero-subheadline">
              Plain-text XSS-safe Web Component (~8.5 KB gzipped), single-request 1V DB.batch hydration, salted-IP rate limits, and $0 owner alerts.
            </p>
          </div>
          <div class="hero-actions">
            <button type="button" class="btn btn-primary" id="hero-deploy-btn">Deploy to Your Astro / Cloudflare Site</button>
            <button type="button" class="btn" id="hero-moderation-btn">
              <span id="hero-moderation-label">Open Moderation Drawer</span>
              <span class="badge" id="hero-pending-badge">2</span>
            </button>
            <button type="button" class="btn" id="hero-capacity-btn">Free-Tier Capacity Calculator</button>
            <button type="button" class="btn" id="hero-telemetry-btn">SQL &amp; Batch Trace</button>
          </div>
        </div>

        <h2 class="steps-label" id="steps-title">3-Step Edge Integration</h2>
        <div class="steps-grid">
          <div class="step-card">
            <code class="step-cmd" id="step-1-cmd">1. npx wrangler d1 create + migrate</code>
            <p class="step-desc" id="step-1-desc">
              Create your D1 database and apply migrations/0001_init.sql with 3 composite indexes.
            </p>
          </div>
          <div class="step-card">
            <code class="step-cmd" id="step-2-cmd">2. bind D1 in wrangler.toml + secrets</code>
            <p class="step-desc" id="step-2-desc">
              Bind DB and set ADMIN_TOKEN + IP_HASH_SALT (or IP_SALT) for salted rate limits.
            </p>
          </div>
          <div class="step-card">
            <code class="step-cmd" id="step-3-cmd">3. drop &lt;Comments slug={slug} /&gt;</code>
            <p class="step-desc" id="step-3-desc">
              Mounts cleanly in astro-fourfold (output: 'static'), GitHub Pages, or plain HTML.
            </p>
          </div>
        </div>

        <div class="cross-link-callout">
          <span id="cross-link-prefix">Need mid/large-scale UGC moderation, dual-zone lexicons, and Search/AI retraction architecture? See </span><a id="cross-link-name" href="https://github.com/Liyuk/comment-101-engine" target="_blank" rel="noopener noreferrer">comment-101-engine</a><span id="cross-link-suffix">.</span>
        </div>
      </div>

      <div class="grid-main">
        <!-- LEFT: REALISTIC BLOG ARTICLE EMBED -->
        <article class="card blog-embed-card">
          <div class="blog-masthead">
            <div class="blog-masthead-left">
              <span class="blog-site-dot" aria-hidden="true"></span>
              <span id="blog-masthead-site">liyuk.com</span>
              <span class="blog-masthead-section" id="blog-masthead-section">Field Notes · Static Astro Embed</span>
            </div>
            <span class="mono-chip" id="article-path-badge">/en/writing/2026/10/comments-and-likes-for-a-static-blog/</span>
          </div>

          <div class="blog-article-body">
            <div class="blog-meta-row">
              <span id="blog-meta-author">By Liyuk</span>
              <span>·</span>
              <span id="blog-meta-date">Oct 28, 2026</span>
              <span>·</span>
              <span id="blog-meta-read-time">6 min read</span>
            </div>

            <h2 class="article-title" id="demo-post-title">
              Building an Anonymous Comments MVP with AI: Think It Through, Then Build It
            </h2>
            <p class="article-subtitle" id="demo-post-subtitle">
              Both /writing/... and /en/writing/... normalize to one canonical article_key, sharing the same D1 discussion and likes.
            </p>

            <p class="article-prose" id="demo-post-p1">
              Static blogs hosted on GitHub Pages or Cloudflare Pages stay fast and cheap, yet Giscus forces every reader through GitHub OAuth before leaving a short note or heart. Since Cusdis was archived, a lightweight plain-text D1 Worker fills that gap without running a persistent VPS.
            </p>
            <p class="article-prose secondary" id="demo-post-p2">
              The entire thread below—root comments, two-level replies, approved count, article likes, and comment likes—hydrates in one env.DB.batch([...]) call, while the standalone like button syncs over a single DOM event.
            </p>

            <div class="discussion-divider">
              <span id="discussion-divider-label">Embedded Reader Discussion</span>
            </div>

            <div class="like-bar">
              <span class="muted-sm" id="like-bar-lead">
                Standalone &lt;d1-article-like&gt; syncs via d1-anon:hydrated (0 extra reads):
              </span>
              <d1-article-like
                id="live-article-like"
                api-base=""
                article-key="/en/writing/2026/10/comments-and-likes-for-a-static-blog/"
                locales="en"
                lang="en"
              ></d1-article-like>
            </div>

            <d1-anon-comments
              id="live-comment-widget"
              api-base=""
              article-key="/en/writing/2026/10/comments-and-likes-for-a-static-blog/"
              locales="en"
              lang="en"
              eager="true"
            ></d1-anon-comments>
          </div>
        </article>

        <!-- RIGHT: CLOUDFLARE D1 EDGE WORKSHOP & MODERATION -->
        <aside class="card" id="controls-card" aria-label="Cloudflare D1 Edge Workshop and Moderation Controls">
          <h2 class="section-title" id="controls-title">Cloudflare D1 Workshop</h2>

          <div class="control-group deploy-highlight">
            <div class="control-group-title" id="deploy-card-title">Deploy to Your Astro / Cloudflare Site</div>
            <p class="muted-sm" id="deploy-card-desc">
              Copy-ready D1 SQL migration, wrangler.toml binding, astro-fourfold &lt;Comments slug={slug} /&gt; snippet, and Wrangler secret commands.
            </p>
            <button type="button" class="btn btn-primary" id="panel-deploy-btn" style="width:100%;justify-content:center;margin-top:8px;">
              Open Copy-Ready Deploy Guide →
            </button>
          </div>

          <div class="control-group">
            <div class="control-group-title" id="mod-box-title">Pending Moderation Queue</div>
            <p class="muted-sm" id="mod-box-summary">
              2 comments waiting for owner approval before appearing publicly.
            </p>
            <div class="mod-preview-list" id="mod-preview-list"></div>
            <button type="button" class="btn btn-primary" id="panel-moderation-btn" style="width:100%;justify-content:center;">
              <span id="panel-moderation-label">Open Moderation &amp; Mail Drawer</span>
              <span class="badge" id="panel-pending-badge">2</span>
            </button>
          </div>

          <div class="control-group">
            <div class="control-group-title" id="route-control-title">Bilingual Canonical Route Check</div>
            <button type="button" class="btn" id="route-toggle-btn" style="width:100%;justify-content:space-between;margin-bottom:6px;">
              Simulated Route: /en/writing/... (Locale)
            </button>
            <div class="key-row" style="margin:0;">
              <span class="muted-sm" id="canonical-key-label">Canonical article_key:</span>
              <code id="normalized-key-output-inline">/writing/2026/10/comments-and-likes-for-a-static-blog/</code>
            </div>
          </div>

          <div class="control-group">
            <div class="control-group-title" id="mail-control-title">Reader Reply Notification Transport</div>
            <button type="button" class="btn" id="mail-toggle-btn" style="width:100%;justify-content:space-between;margin-bottom:6px;">
              Reply Transport: Resend (Email Opt-In)
            </button>
            <p class="muted-sm" id="mail-control-hint">
              Opt-in email checkbox is shown in the widget; owner alerts remain on free send_email.
            </p>
          </div>

          <div class="control-group">
            <div class="control-group-title" id="rate-limit-title">Salted-IP Rate Limit Probe</div>
            <p class="muted-sm" id="rate-limit-desc">
              Active salted SHA-256 buckets: 0/5 comments/hr · 0/5 likes/min
            </p>
            <div class="rate-probe-actions">
              <button type="button" class="btn btn-sm btn-subtle-accent" id="rate-limit-test-btn">
                Test 429 Rate Limit
              </button>
              <button type="button" class="btn btn-sm" id="rate-limit-reset-btn">
                Reset Buckets
              </button>
            </div>
            <div class="rate-probe-status" id="rate-limit-status">
              Submit comments or click Test 429 Rate Limit to trigger HTTP 429.
            </div>
          </div>

          <div class="control-group" style="margin-bottom:10px;">
            <div class="control-group-title" id="guarantees-title">Edge Workshop Guarantees</div>
            <ul class="guarantees-list" id="guarantees-list">
              <li>Plain-text DOM .textContent rendering — zero HTML/Markdown XSS surface</li>
              <li>Moderation-first (pending → approved) + [deleted] parent tombstoning</li>
              <li>1V single env.DB.batch([...]) load + d1-anon:hydrated event sync</li>
              <li>Salted SHA-256 IP-hash rate limits (5 comments/hr, 5 likes/min)</li>
            </ul>
          </div>

          <button type="button" class="btn" id="inspect-telemetry-btn" style="width:100%;justify-content:center;">
            Inspect Worker SQL &amp; 1V Batch Trace →
          </button>
        </aside>
      </div>
    </section>

    <!-- TAB 2: CLOUDFLARE FREE-TIER CAPACITY CALCULATOR -->
    <section id="panel-capacity" hidden>
      <div class="savings-banner">
        <div class="kpi-card">
          <div class="kpi-label" id="cap-lbl-effective-v">Effective Widget Loads (V/day)</div>
          <div class="kpi-val" id="cap-effective-v">39,000</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label" id="cap-lbl-saved-req">Requests Saved by 1V Batching</div>
          <div class="kpi-val" id="cap-saved-req">-78,000</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label" id="cap-lbl-saved-reads">D1 Rows Read Saved by Indexes</div>
          <div class="kpi-val" id="cap-saved-reads">-20,000,000</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label" id="cap-lbl-db-size">1-Year D1 Storage Estimate</div>
          <div class="kpi-val" id="cap-db-size">240 KB</div>
        </div>
      </div>

      <div class="cap-grid">
        <div class="card">
          <h2 class="section-title" id="cap-assumptions-title">Traffic &amp; Workload Assumptions</h2>
          <div class="preset-row">
            <button type="button" class="btn btn-sm" id="preset-blog-btn" data-preset="blog">Personal Blog (10k PV)</button>
            <button type="button" class="btn btn-sm btn-primary" id="preset-spike-btn" data-preset="spike">Traffic Spike (65k PV)</button>
            <button type="button" class="btn btn-sm" id="preset-viral-btn" data-preset="viral">Viral Day (140k PV)</button>
          </div>

          <div class="slider-row">
            <div class="slider-head"><span id="lbl-pv">Daily Pageviews</span><span id="val-pv">65,000</span></div>
            <input id="slider-pv" type="range" min="1000" max="200000" step="1000">
          </div>

          <div class="slider-row">
            <div class="slider-head"><span id="lbl-scroll">Scroll-to-Comments Rate (V / PV)</span><span id="val-scroll">60%</span></div>
            <input id="slider-scroll" type="range" min="10" max="100" step="5">
          </div>

          <div class="slider-row">
            <div class="slider-head"><span id="lbl-comments">Daily New Comments (C)</span><span id="val-comments">25</span></div>
            <input id="slider-comments" type="range" min="0" max="500" step="5">
          </div>

          <div class="slider-row">
            <div class="slider-head"><span id="lbl-likes">Daily Like Toggles (L)</span><span id="val-likes">90</span></div>
            <input id="slider-likes" type="range" min="0" max="1000" step="10">
          </div>

          <div class="slider-row">
            <div class="slider-head"><span id="lbl-avg-comments">Avg Approved Comments / Post</span><span id="val-avg-comments">15</span></div>
            <input id="slider-avg-comments" type="range" min="1" max="100" step="1">
          </div>

          <div class="slider-row">
            <div class="slider-head"><span id="lbl-posts">Published Posts</span><span id="val-posts">140</span></div>
            <input id="slider-posts" type="range" min="10" max="1000" step="10">
          </div>

          <div class="slider-row">
            <div class="slider-head"><span id="lbl-cron">Cron Queue Interval (O)</span></div>
            <select id="select-cron" class="btn" style="width:100%">
              <option id="opt-cron-0" value="0">Disabled (0 req/day — owner-only alerts)</option>
              <option id="opt-cron-5" value="5" selected>Every 5 minutes (288 req/day)</option>
              <option id="opt-cron-1" value="1">Every 1 minute (1,440 req/day)</option>
              <option id="opt-cron-15" value="15">Every 15 minutes (96 req/day)</option>
            </select>
          </div>
        </div>

        <div>
          <div class="compare-cards">
            <div class="card">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                <h3 class="section-title" id="card-1v-title" style="margin:0;">Batched 1V (env.DB.batch)</h3>
                <span class="status-pill status-approved" id="badge-1v-status">WITHIN FREE TIER</span>
              </div>
              <p class="muted-sm" id="card-1v-desc">R = 1V + C + L + O + 3 composite D1 indexes</p>

              <div class="meter-group">
                <div class="meter-label"><span id="lbl-1v-req">Worker Req / Day (100k cap)</span><span id="cap-1v-req">0</span></div>
                <div class="meter-track"><div class="meter-fill" id="bar-1v-req"></div></div>
              </div>
              <div class="meter-group">
                <div class="meter-label"><span id="lbl-1v-read">D1 Rows Read / Day (5M cap)</span><span id="cap-1v-read">0</span></div>
                <div class="meter-track"><div class="meter-fill" id="bar-1v-read"></div></div>
              </div>
              <div class="meter-group">
                <div class="meter-label"><span id="lbl-1v-write">D1 Rows Written / Day (100k cap)</span><span id="cap-1v-write">0</span></div>
                <div class="meter-track"><div class="meter-fill" id="bar-1v-write"></div></div>
              </div>
            </div>

            <div class="card">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                <h3 class="section-title" id="card-3v-title" style="margin:0;">Naive 3V (Unbatched)</h3>
                <span class="status-pill status-deleted" id="badge-3v-status">BREACHES FREE TIER</span>
              </div>
              <p class="muted-sm" id="card-3v-desc">R = 3V + C + L + O + unindexed COUNT(*) scans</p>

              <div class="meter-group">
                <div class="meter-label"><span id="lbl-3v-req">Worker Req / Day (100k cap)</span><span id="cap-3v-req">0</span></div>
                <div class="meter-track"><div class="meter-fill" id="bar-3v-req"></div></div>
              </div>
              <div class="meter-group">
                <div class="meter-label"><span id="lbl-3v-read">D1 Rows Read / Day (5M cap)</span><span id="cap-3v-read">0</span></div>
                <div class="meter-track"><div class="meter-fill" id="bar-3v-read"></div></div>
              </div>
              <div class="meter-group">
                <div class="meter-label"><span id="lbl-3v-write">D1 Rows Written / Day (100k cap)</span><span id="cap-3v-write">0</span></div>
                <div class="meter-track"><div class="meter-fill" id="bar-3v-write"></div></div>
              </div>
            </div>
          </div>

          <div class="card">
            <h3 class="section-title" id="cap-warnings-title">Quota Warnings &amp; Why 1V Matters</h3>
            <p class="muted-sm" id="cap-warnings-intro">
              Cloudflare Workers Free counts Cache API hits toward the 100,000 req/day cap.
              Collapsing comments, replies, approved total, article likes, and comment likes into one
              env.DB.batch([...]) call plus the shared d1-anon:hydrated browser event
              triples free-tier traffic headroom compared to naive 3V endpoints.
            </p>
            <div id="cap-warnings-list"></div>
          </div>
        </div>
      </div>
    </section>

    <!-- TAB 3: DEVELOPER SQL & BATCH TELEMETRY -->
    <section id="panel-telemetry" hidden aria-label="Developer SQL and Batch Telemetry">
      <div class="card telemetry-header">
        <h2 class="section-title" id="tel-panel-title" style="font-size:1.12rem;margin-bottom:4px;">
          Developer SQL &amp; Batch Telemetry
        </h2>
        <p class="muted-sm" id="tel-panel-subtitle">
          Inspect how every comment load, submission, like toggle, and moderation action maps to Cloudflare D1 queries and composite index scans.
        </p>
      </div>

      <div class="telemetry-grid">
        <div class="card">
          <div class="kpi-grid">
            <div class="kpi-card">
              <div class="kpi-label" id="lbl-kpi-batch">DB.batch Calls (1V Reads)</div>
              <div class="kpi-val" id="kpi-batch-calls">0</div>
            </div>
            <div class="kpi-card">
              <div class="kpi-label" id="lbl-kpi-stmts">Statements Executed</div>
              <div class="kpi-val" id="kpi-stmts">0</div>
            </div>
            <div class="kpi-card">
              <div class="kpi-label" id="lbl-kpi-approved-pending">Approved / Pending</div>
              <div class="kpi-val" id="kpi-approved-pending">0 / 0</div>
            </div>
            <div class="kpi-card">
              <div class="kpi-label" id="lbl-kpi-rate-status">IP Hash Limits (hr / min)</div>
              <div class="kpi-val" id="kpi-rate-status">0/5 · 0/5</div>
            </div>
          </div>

          <div class="key-box">
            <div class="key-row">
              <span class="muted-sm" id="tel-canonical-key-label">Canonical article_key:</span>
              <code id="normalized-key-output">/writing/2026/10/comments-and-likes-for-a-static-blog/</code>
            </div>
            <div class="key-row">
              <span class="muted-sm" id="tel-tables-label">D1 Tables:</span>
              <span class="mono-chip" id="d1-table-counts">comments=0 · likes=0</span>
            </div>
          </div>

          <div class="key-box" style="margin-bottom:0;">
            <div class="control-group-title" id="tel-index-title">1V Hydration Query Plan</div>
            <p class="muted-sm" id="tel-index-desc">
              GET /api/comments runs 5 SQL statements in 1 env.DB.batch([...]) call against idx_comments_article_status_created, idx_comments_thread_replies, and idx_likes_article_target.
            </p>
          </div>
        </div>

        <div class="card">
          <h3 class="section-title" id="tel-trace-title">Live SQL &amp; Batch Execution Trace</h3>
          <div id="telemetry-feed"></div>
        </div>
      </div>
    </section>
  </main>

  <!-- DEPLOY GUIDE MODAL -->
  <div id="deploy-modal-overlay" class="modal-overlay" hidden aria-hidden="true">
    <section class="modal-panel" id="deploy-modal-panel" role="dialog" aria-modal="true" aria-label="Deploy to Your Astro or Cloudflare Site Guide">
      <div class="modal-head">
        <div>
          <h2 id="deploy-modal-title">Deploy to Your Astro / Cloudflare Site</h2>
          <p class="muted-sm" id="deploy-modal-subtitle">
            Copy each step into your terminal or repository to run zero-login comments on Cloudflare Workers + D1 Free Tier.
          </p>
        </div>
        <button type="button" class="btn" id="close-deploy-btn">Close</button>
      </div>

      <div class="deploy-steps-list">
        <div class="deploy-step-card">
          <div class="deploy-step-head">
            <div class="deploy-step-title-group">
              <span class="deploy-step-badge" id="deploy-step-1-badge">Step 1</span>
              <span class="deploy-step-title" id="deploy-step-1-title">Create D1 Database &amp; Apply Schema</span>
            </div>
            <button type="button" class="btn btn-sm btn-primary" id="deploy-copy-1" data-deploy-copy="1">Copy</button>
          </div>
          <p class="muted-sm" id="deploy-step-1-summary"></p>
          <pre class="deploy-code-pre"><code id="deploy-step-1-code"></code></pre>
        </div>

        <div class="deploy-step-card">
          <div class="deploy-step-head">
            <div class="deploy-step-title-group">
              <span class="deploy-step-badge" id="deploy-step-2-badge">Step 2</span>
              <span class="deploy-step-title" id="deploy-step-2-title">Bind D1 in wrangler.toml</span>
            </div>
            <button type="button" class="btn btn-sm btn-primary" id="deploy-copy-2" data-deploy-copy="2">Copy</button>
          </div>
          <p class="muted-sm" id="deploy-step-2-summary"></p>
          <pre class="deploy-code-pre"><code id="deploy-step-2-code"></code></pre>
        </div>

        <div class="deploy-step-card">
          <div class="deploy-step-head">
            <div class="deploy-step-title-group">
              <span class="deploy-step-badge" id="deploy-step-3-badge">Step 3</span>
              <span class="deploy-step-title" id="deploy-step-3-title">Add &lt;Comments slug={slug} /&gt; to astro-fourfold</span>
            </div>
            <button type="button" class="btn btn-sm btn-primary" id="deploy-copy-3" data-deploy-copy="3">Copy</button>
          </div>
          <p class="muted-sm" id="deploy-step-3-summary"></p>
          <pre class="deploy-code-pre"><code id="deploy-step-3-code"></code></pre>
        </div>

        <div class="deploy-step-card">
          <div class="deploy-step-head">
            <div class="deploy-step-title-group">
              <span class="deploy-step-badge" id="deploy-step-4-badge">Step 4</span>
              <span class="deploy-step-title" id="deploy-step-4-title">Configure Wrangler Secrets (ADMIN_TOKEN &amp; IP_SALT / IP_HASH_SALT)</span>
            </div>
            <button type="button" class="btn btn-sm btn-primary" id="deploy-copy-4" data-deploy-copy="4">Copy</button>
          </div>
          <p class="muted-sm" id="deploy-step-4-summary"></p>
          <pre class="deploy-code-pre"><code id="deploy-step-4-code"></code></pre>
        </div>
      </div>

      <div class="deploy-modal-foot" id="deploy-modal-footer-note"></div>
    </section>
  </div>

  <!-- OWNER MODERATION DRAWER -->
  <div id="moderation-drawer-overlay" class="drawer-overlay" hidden aria-hidden="true">
    <aside class="drawer-panel" id="drawer-panel" role="dialog" aria-modal="true" aria-label="Owner Moderation Drawer">
      <div class="drawer-head">
        <div>
          <h2 id="drawer-title">Owner Moderation Drawer</h2>
          <span class="muted-sm" id="drawer-subtitle">Moderation-first (pending &rarr; approved), orphan-safe deletion, and split mail / webhook inspector</span>
        </div>
        <button type="button" class="btn" id="close-moderation-btn">Close</button>
      </div>

      <div class="mod-filters">
        <div style="display:flex;gap:6px;">
          <button type="button" class="btn btn-sm active" id="filter-pending-btn" data-mod-filter="pending">Pending</button>
          <button type="button" class="btn btn-sm" id="filter-approved-btn" data-mod-filter="approved">Approved</button>
          <button type="button" class="btn btn-sm" id="filter-all-btn" data-mod-filter="all">All</button>
        </div>
        <button type="button" class="btn btn-sm" id="reset-demo-btn">Reset Demo Thread</button>
      </div>

      <div>
        <h3 class="section-title" id="drawer-queue-title">Moderation Queue</h3>
        <div id="moderation-queue-list"></div>
      </div>

      <div>
        <h3 class="section-title" id="drawer-mail-title">Split Mail / Webhook Transports &amp; HMAC Unsubscribe Inspector</h3>
        <div id="mail-inspector-box"></div>
      </div>

      <div>
        <h3 class="section-title" id="drawer-telemetry-title">Worker env.DB.batch SQL Telemetry</h3>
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
