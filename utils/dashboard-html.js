// Builds the standalone dashboard page published as the GitHub Pages homepage.
// All data is embedded as JSON and rendered client-side, so the page has no dependencies.

const BROWSERS = ['chromium', 'firefox', 'webkit'];

// Site identity. Defaults describe the curated suite; another repo publishing this dashboard
// (e.g. the agent sandbox) overrides them through the `site` option.
// url is the public Pages URL (trailing slash), used for absolute og:image / og:url tags.
const DEFAULT_SITE = {
  url: 'https://mindaugslibietis.github.io/Saucedemo_playwright_autotests/',
  heading: 'SauceDemo Playwright tests',
  title: 'SauceDemo Playwright – Test Dashboard',
  ogTitle: 'SauceDemo – End-to-End Test Suite (Playwright + TypeScript)',
  description: 'Live CI dashboard for a Playwright + TypeScript end-to-end test suite of SauceDemo: ' +
  'pass-rate history across Chromium, Firefox and WebKit, plus the full HTML report.',
  // Optional link to a related dashboard, shown next to the report button: { href, label }.
  companion: null
};

// Escapes text for use inside HTML text or a double-quoted attribute.
const escHtml = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// Where the planning section's "how is this calculated" link points.
const LEARN_URL = 'https://github.com/MindaugsLibietis/Saucedemo_playwright_autotests/blob/main/LEARN.md#7-test-planning-estimation--prioritization-istqb';

function buildDashboardHtml({ run, history, tests, failures, reportHref, planning = null, site = {} }) {
  const cfg = { ...DEFAULT_SITE, ...Object.fromEntries(Object.entries(site).filter(([, v]) => v)) };
  const SITE_URL = escHtml(cfg.url);
  const SITE_DESCRIPTION = escHtml(cfg.description);
  const companionLink = cfg.companion && cfg.companion.href
    ? `<a class="btn btn-secondary" href="${escHtml(cfg.companion.href)}">${escHtml(cfg.companion.label || 'Related dashboard →')}</a>`
    : '';
  // Escape '<' so test titles or error text can never close the <script> tag.
  const payload = JSON.stringify({ run, history, tests, failures, reportHref, planning, browsers: BROWSERS })
    .replace(/</g, '\\u003c');

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escHtml(cfg.title)}</title>
<meta name="description" content="${SITE_DESCRIPTION}">
<link rel="icon" href="favicon.svg" type="image/svg+xml">
<!-- Link previews (LinkedIn, Slack, X). og:image must be an absolute URL. -->
<meta property="og:type" content="website">
<meta property="og:url" content="${SITE_URL}">
<meta property="og:title" content="${escHtml(cfg.ogTitle)}">
<meta property="og:description" content="${SITE_DESCRIPTION}">
<meta property="og:image" content="${SITE_URL}og-image.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="627">
<meta property="og:image:alt" content="SauceDemo end-to-end test suite: Playwright, TypeScript, GitHub Actions CI across Chromium, Firefox and WebKit">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${SITE_URL}og-image.png">
<style>
  :root {
    color-scheme: light;
    --bg: #f6f6f6; --surface: #ffffff; --text: #191919; --text-2: #666666;
    --grid: #e7e7e7; --axis: #c2c2c2; --border: rgba(11,11,11,0.10);
    --good: #0aac23; --warn: #fbb315; --bad: #dc3c3d; --skip: #9c9c9c;
    --good-text: #006c10; --bad-text: #b3261e; --link: #1f6fd1;
  }
  @media (prefers-color-scheme: dark) {
    :root {
      color-scheme: dark;
      --bg: #111111; --surface: #191919; --text: #efefef; --text-2: #9c9c9c;
      --grid: #303030; --axis: #474747; --border: rgba(255,255,255,0.10);
      --skip: #6f6f6f; --good-text: #53c556; --bad-text: #ff8a80; --link: #6aa8f7;
    }
  }
  * { box-sizing: border-box; }
  body { margin: 0; background: var(--bg); color: var(--text);
         font: 14px/1.45 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; }
  main { max-width: 1120px; margin: 0 auto; padding: 24px 16px 48px; }
  a { color: var(--link); }
  h1 { font-size: 22px; margin: 0; }
  h2 { font-size: 15px; margin: 0 0 12px; }
  .muted { color: var(--text-2); }
  header { display: flex; flex-wrap: wrap; gap: 12px 24px; align-items: center; justify-content: space-between; margin-bottom: 20px; }
  .meta { font-size: 13px; color: var(--text-2); margin-top: 4px; }
  .badge { display: inline-flex; align-items: center; gap: 6px; font-weight: 600; font-size: 13px;
           padding: 3px 10px; border-radius: 999px; border: 1px solid var(--border); margin-left: 8px; vertical-align: 3px; }
  .badge .dot { width: 8px; height: 8px; border-radius: 50%; }
  .btn { display: inline-block; padding: 8px 14px; border-radius: 8px; background: var(--link); color: #fff;
         text-decoration: none; font-weight: 600; }
  .btn-secondary { background: transparent; color: var(--link); border: 1px solid var(--link); padding: 7px 13px; }
  .actions { display: flex; flex-wrap: wrap; gap: 8px; }
  .card { background: var(--surface); border: 1px solid var(--border); border-radius: 12px; padding: 16px; }
  .tiles { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 12px; margin-bottom: 16px; }
  .tile .label { font-size: 12px; color: var(--text-2); display: flex; align-items: center; gap: 6px; }
  .tile .value { font-size: 28px; font-weight: 650; font-variant-numeric: tabular-nums; margin: 2px 0; }
  .tile .delta { font-size: 12px; color: var(--text-2); }
  .delta.good { color: var(--good-text); } .delta.bad { color: var(--bad-text); }
  .sw { width: 10px; height: 10px; border-radius: 3px; display: inline-block; flex: none; }
  .row { display: grid; grid-template-columns: minmax(280px, 1fr) minmax(0, 2fr); gap: 16px; margin-bottom: 16px; }
  @media (max-width: 760px) { .row { grid-template-columns: 1fr; } }
  .donut-wrap { display: flex; gap: 16px; align-items: center; flex-wrap: wrap; }
  .legend { list-style: none; margin: 0; padding: 0; font-size: 13px; }
  .legend li { display: flex; align-items: center; gap: 8px; padding: 2px 0; }
  .legend .n { margin-left: auto; padding-left: 12px; font-variant-numeric: tabular-nums; color: var(--text-2); }
  .browsers { margin-top: 16px; border-top: 1px solid var(--grid); padding-top: 12px; }
  .bline { display: grid; grid-template-columns: 72px 1fr 48px; gap: 8px; align-items: center; font-size: 13px; margin: 6px 0; }
  .bbar { display: flex; gap: 2px; height: 10px; }
  .bbar span { border-radius: 3px; }
  .chart { position: relative; }
  .chart svg { display: block; width: 100%; height: auto; overflow: visible; }
  .tip { position: absolute; pointer-events: none; background: var(--surface); color: var(--text);
         border: 1px solid var(--border); border-radius: 8px; padding: 8px 10px; font-size: 12px;
         box-shadow: 0 4px 16px rgba(0,0,0,.15); white-space: nowrap; display: none; z-index: 2; }
  .tip b { display: block; margin-bottom: 4px; }
  .tip div { display: flex; align-items: center; gap: 6px; }
  details.alt { margin-top: 8px; font-size: 13px; }
  table { border-collapse: collapse; width: 100%; font-size: 13px; }
  th, td { padding: 7px 8px; border-bottom: 1px solid var(--grid); text-align: left; }
  th { font-size: 12px; color: var(--text-2); font-weight: 600; }
  td.c, th.c { text-align: center; }
  tr.group td { background: var(--bg); font-weight: 600; font-size: 12px; color: var(--text-2); }
  .cell { display: inline-flex; align-items: center; gap: 5px; text-decoration: none; color: var(--text);
          padding: 2px 8px; border-radius: 6px; border: 1px solid transparent; }
  .cell:hover { border-color: var(--border); background: var(--bg); }
  .ic { font-weight: 700; width: 1em; text-align: center; }
  .ic.passed { color: var(--good-text); } .ic.failed { color: var(--bad-text); }
  .ic.flaky { color: #b7790a; } .ic.skipped { color: var(--text-2); }
  .tools { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; margin-bottom: 10px; }
  .tools input[type=search] { flex: 1; min-width: 200px; padding: 7px 10px; border-radius: 8px;
          border: 1px solid var(--axis); background: var(--surface); color: var(--text); font: inherit; }
  .fail { border-top: 1px solid var(--grid); padding: 8px 0; }
  .fail summary { cursor: pointer; font-weight: 600; }
  .fail pre { white-space: pre-wrap; word-break: break-word; font-size: 12px; background: var(--bg);
              padding: 10px; border-radius: 8px; max-height: 320px; overflow: auto; }
  .empty { color: var(--text-2); padding: 12px 0; }
  /* The matrix scrolls inside its card instead of widening the whole page. */
  .table-wrap { overflow-x: auto; -webkit-overflow-scrolling: touch; }
  /* Test planning (ISTQB) */
  .plan-intro { margin: -4px 0 14px; font-size: 13px; color: var(--text-2); }
  .plan-intro b { color: var(--text); }
  h3 { font-size: 13px; margin: 0 0 4px; }
  .sub { font-size: 12px; color: var(--text-2); margin: 0 0 10px; }
  .tiles.plan-tiles { margin-bottom: 16px; }
  .row.even { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .row.risk { grid-template-columns: minmax(240px, 1fr) minmax(0, 2fr); }
  .row.even > *, .row.risk > * { min-width: 0; }
  @media (max-width: 760px) { .row.even, .row.risk { grid-template-columns: minmax(0, 1fr); } }
  .await { border-left: 3px solid var(--warn); background: var(--bg); border-radius: 0 8px 8px 0;
            padding: 8px 12px; font-size: 13px; margin: 0 0 14px; }
  .tabs { display: flex; gap: 4px; border-bottom: 1px solid var(--grid); margin-bottom: 14px; overflow-x: auto; }
  .tabs button { font: inherit; font-weight: 600; background: none; border: 0; border-bottom: 2px solid transparent;
                 color: var(--text-2); padding: 8px 12px; cursor: pointer; white-space: nowrap; }
  .tabs button[aria-selected="true"] { color: var(--text); border-bottom-color: var(--link); }
  .tabpanel[hidden] { display: none; }
  .rmatrix { display: grid; grid-template-columns: 22px repeat(5, minmax(0, 1fr)); gap: 3px; font-size: 11px; }
  .rmatrix .cellm { min-height: 44px; border-radius: 6px; padding: 4px; display: flex; flex-wrap: wrap; gap: 3px; align-content: flex-start; }
  .rmatrix .ax { color: var(--text-2); display: flex; align-items: center; justify-content: center; }
  .chip { display: inline-block; font-size: 11px; font-weight: 600; padding: 1px 6px; border-radius: 999px;
          background: var(--surface); border: 1px solid var(--border); color: var(--text); white-space: nowrap; }
  .lvl { display: inline-flex; align-items: center; gap: 6px; white-space: nowrap; }
  .num { text-align: right; font-variant-numeric: tabular-nums; }
  table.ranked tr.more { display: none; }
  table.ranked.all tr.more { display: table-row; }
  .linkbtn { font: inherit; background: none; border: 0; color: var(--link); cursor: pointer; padding: 8px 0 0; }
  .chips { display: flex; flex-wrap: wrap; gap: 6px; margin: 6px 0 12px; }
  @media (max-width: 600px) {
    main { padding: 16px 10px 32px; }
    h1 { font-size: 19px; }
    .badge { margin-left: 4px; }
    header .actions, header .btn { width: 100%; text-align: center; }
    .card { padding: 12px; }
    .tiles { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
    .tile .value { font-size: 22px; }
    .donut-wrap { justify-content: center; }
    th, td { padding: 6px 4px; }
    /* Icons only in the matrix; the status stays in the cell's title/aria-label. */
    .cell { padding: 4px 6px; }
    .cell .lbl { display: none; }
    .tools input[type=search] { min-width: 0; width: 100%; }
    .fail summary { font-size: 13px; overflow-wrap: anywhere; }
  }
</style>
</head>
<body>
<main>
  <header>
    <div>
      <h1>${escHtml(cfg.heading)} <span id="badge" class="badge"></span></h1>
      <div class="meta" id="meta"></div>
    </div>
    <nav class="actions">
      ${companionLink}
      <a class="btn" id="reportLink" href="#">Open full Playwright report →</a>
    </nav>
  </header>

  <section class="tiles" id="tiles" aria-label="Run totals"></section>

  <section class="row">
    <div class="card">
      <h2>This run</h2>
      <div class="donut-wrap">
        <svg id="donut" viewBox="0 0 120 120" width="140" height="140" role="img"></svg>
        <ul class="legend" id="donutLegend"></ul>
      </div>
      <div class="browsers" id="browsers"></div>
    </div>
    <div class="card">
      <h2>Failed &amp; flaky tests – last <span id="histCount"></span> runs on main</h2>
      <ul class="legend" style="display:flex;gap:16px;margin-bottom:8px"><li><span class="sw" style="background:var(--bad)"></span>Failed</li><li><span class="sw" style="background:var(--warn)"></span>Flaky</li><li class="muted" id="trendHint">Hover a bar for full counts</li></ul>
      <div class="chart" id="trend"><div class="tip" id="tip"></div></div>
      <details class="alt"><summary>Show as table</summary><div id="trendTable"></div></details>
    </div>
  </section>

  <section class="card" style="margin-bottom:16px">
    <h2>Tests by action <span class="muted" style="font-weight:400">– click a result to open it in the full report</span></h2>
    <div class="tools">
      <input type="search" id="q" placeholder="Search tests…" aria-label="Search tests">
      <label><input type="checkbox" id="onlyProblems"> Only failed / flaky</label>
    </div>
    <div class="table-wrap"><table id="matrix"></table></div>
  </section>

  <section class="card" id="failCard" style="margin-bottom:16px">
    <h2>Failed tests</h2>
    <div id="failures"></div>
  </section>

  <section id="planning" aria-labelledby="planTitle">
    <h2 id="planTitle" style="font-size:17px;margin-top:8px">Test planning (ISTQB) – estimation &amp; prioritization</h2>
    <p class="plan-intro">Calculated on every CI run from the test code, the run history and the files in
      <code>test-management/</code>. <a href="${LEARN_URL}">How each number is calculated →</a></p>
    <section class="tiles plan-tiles" id="planTiles" aria-label="Planning estimates"></section>

    <section class="card" style="margin-bottom:16px">
      <h3>Extrapolation – CI duration</h3>
      <p class="sub" id="xSub"></p>
      <ul class="legend" id="xLegend" style="display:flex;flex-wrap:wrap;gap:4px 16px;margin-bottom:8px">
        <li><svg width="18" height="10" aria-hidden="true"><line x1="0" x2="18" y1="5" y2="5" stroke="var(--link)" stroke-width="2"/><circle cx="9" cy="5" r="3" fill="var(--link)"/></svg>Measured CI runs</li>
        <li><svg width="18" height="10" aria-hidden="true"><line x1="0" x2="18" y1="5" y2="5" stroke="var(--text-2)" stroke-dasharray="4 3"/></svg><span id="xModel">Model for today's suite</span></li>
      </ul>
      <div class="chart" id="xChart"></div>
      <details class="alt"><summary>Show as table</summary><div id="xTable"></div></details>
    </section>

    <section class="card">
      <h3>Test prioritization</h3>
      <p class="sub" id="pSub"></p>
      <div class="tabs" role="tablist" id="ptabs">
        <button role="tab" id="tb-risk" aria-controls="tp-risk" aria-selected="true">Risk-based</button>
        <button role="tab" id="tb-req" aria-controls="tp-req" aria-selected="false">Requirements-based</button>
        <button role="tab" id="tb-cov" aria-controls="tp-cov" aria-selected="false">Coverage-based</button>
      </div>
      <div class="tabpanel" role="tabpanel" id="tp-risk" aria-labelledby="tb-risk"></div>
      <div class="tabpanel" role="tabpanel" id="tp-req" aria-labelledby="tb-req" hidden></div>
      <div class="tabpanel" role="tabpanel" id="tp-cov" aria-labelledby="tb-cov" hidden></div>
    </section>
  </section>
</main>

<script>
const D = ${payload};
const STATUS = {
  passed:  { label: 'Passed',  icon: '✓', color: 'var(--good)' },
  failed:  { label: 'Failed',  icon: '✕', color: 'var(--bad)' },
  flaky:   { label: 'Flaky',   icon: '!', color: 'var(--warn)' },
  skipped: { label: 'Skipped', icon: '–', color: 'var(--skip)' },
};
const ORDER = ['passed', 'flaky', 'failed', 'skipped'];
const BNAME = { chromium: 'Chromium', firefox: 'Firefox', webkit: 'WebKit' };
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const NS = 'http://www.w3.org/2000/svg';
const el = (tag, attrs = {}) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); return e; };
const fmtDate = iso => new Date(iso).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
const r = D.run;
const prev = D.history.length > 1 ? D.history[D.history.length - 2] : null;

// Header
const runFailed = r.failed > 0;
$('badge').innerHTML = '<span class="dot" style="background:' + (runFailed ? 'var(--bad)' : 'var(--good)') + '"></span>' + (runFailed ? 'Failed' : 'Passed');
$('reportLink').href = D.reportHref;
$('meta').innerHTML = [
  'Run ' + esc(fmtDate(r.timestamp)),
  r.branch ? 'branch <b>' + esc(r.branch) + '</b>' : '',
  r.sha ? 'commit <code>' + esc(r.sha.slice(0, 7)) + '</code>' : '',
  r.runUrl ? '<a href="' + esc(r.runUrl) + '">GitHub Actions run</a>' : '',
].filter(Boolean).join(' · ');

// Stat tiles with change vs previous run
function tile(label, value, key, lowerIsBetter, swatch, suffix = '') {
  let delta = '<span class="delta">no previous run</span>';
  if (prev && prev[key] !== undefined) {
    const d = +(Number(value) - Number(prev[key])).toFixed(2);
    if (d === 0) delta = '<span class="delta">same as last run</span>';
    else {
      const better = lowerIsBetter ? d < 0 : d > 0;
      delta = '<span class="delta ' + (better ? 'good' : 'bad') + '">' + (d > 0 ? '▲ +' : '▼ ') + d + suffix + ' vs last run</span>';
    }
  }
  const sw = swatch ? '<span class="sw" style="background:' + swatch + '"></span>' : '';
  return '<div class="card tile"><div class="label">' + sw + label + '</div><div class="value">' + value + suffix + '</div>' + delta + '</div>';
}
$('tiles').innerHTML =
  tile('Total tests', r.total, 'total', false) +
  tile('Passed', r.passed, 'passed', false, STATUS.passed.color) +
  tile('Failed', r.failed, 'failed', true, STATUS.failed.color) +
  tile('Flaky', r.flaky, 'flaky', true, STATUS.flaky.color) +
  tile('Duration', Number(r.durationSec).toFixed(1), 'durationSec', true, null, 's');

// Donut ("pizza") for this run
(function donut() {
  const svg = $('donut');
  const parts = ORDER.map(k => ({ k, n: r[k] || 0 })).filter(p => p.n > 0);
  const total = parts.reduce((a, p) => a + p.n, 0) || 1;
  const R = 50, C = 2 * Math.PI * R, gap = parts.length > 1 ? 2 : 0;
  let off = 0;
  svg.appendChild(el('circle', { cx: 60, cy: 60, r: R, fill: 'none', stroke: 'var(--grid)', 'stroke-width': 16 }));
  for (const p of parts) {
    const len = (p.n / total) * C;
    const seg = el('circle', { cx: 60, cy: 60, r: R, fill: 'none', stroke: STATUS[p.k].color, 'stroke-width': 16,
      'stroke-dasharray': Math.max(len - gap, 0.5) + ' ' + C, 'stroke-dashoffset': -off, transform: 'rotate(-90 60 60)' });
    const t = el('title'); t.textContent = STATUS[p.k].label + ': ' + p.n; seg.appendChild(t);
    svg.appendChild(seg);
    off += len;
  }
  const pct = Math.round(((r.passed + r.flaky) / total) * 100);
  const big = el('text', { x: 60, y: 60, 'text-anchor': 'middle', 'font-size': 22, 'font-weight': 650, fill: 'var(--text)' }); big.textContent = pct + '%';
  const small = el('text', { x: 60, y: 77, 'text-anchor': 'middle', 'font-size': 10, fill: 'var(--text-2)' }); small.textContent = 'passed';
  svg.append(big, small);
  svg.setAttribute('aria-label', parts.map(p => STATUS[p.k].label + ' ' + p.n).join(', '));
  $('donutLegend').innerHTML = ORDER.map(k =>
    '<li><span class="sw" style="background:' + STATUS[k].color + '"></span>' + STATUS[k].label + '<span class="n">' + (r[k] || 0) + '</span></li>').join('');

  // Per-browser split
  let html = '<div class="muted" style="font-size:12px;margin-bottom:4px">By browser</div>';
  for (const b of D.browsers) {
    const c = { passed: 0, flaky: 0, failed: 0, skipped: 0 };
    D.tests.forEach(t => { const s = t.results[b]; if (s) c[s]++; });
    const n = ORDER.reduce((a, k) => a + c[k], 0);
    if (!n) continue;
    const bar = ORDER.filter(k => c[k]).map(k =>
      '<span title="' + STATUS[k].label + ': ' + c[k] + '" style="flex:' + c[k] + ';background:' + STATUS[k].color + '"></span>').join('');
    html += '<div class="bline"><span>' + BNAME[b] + '</span><div class="bbar">' + bar + '</div><span class="muted" style="text-align:right">' + (c.passed + c.flaky) + '/' + n + '</span></div>';
  }
  $('browsers').innerHTML = html;
})();

// Trend: stacked bars, one per run (oldest left)
(function trend() {
  const H = D.history;
  $('histCount').textContent = H.length;
  // Only problems are stacked: passed bars would dwarf a single failure.
  const PROBLEMS = ['failed', 'flaky'];
  const max = Math.max(4, ...H.map(h => (h.failed || 0) + (h.flaky || 0)));
  const tip = $('tip'), box = $('trend');
  // Touch screens have no hover: a tap shows the counts, a second tap on the same bar opens the run.
  const touchOnly = window.matchMedia('(hover: none)').matches;
  $('trendHint').textContent = touchOnly ? 'Tap a bar for full counts' : 'Hover a bar for full counts';
  let active = -1;

  function showTip(h, clientX, clientY) {
    const rows = ORDER.map(k => '<div><span class="sw" style="background:' + STATUS[k].color + '"></span>' + STATUS[k].label + ': ' + (h[k] || 0) + '</div>').join('');
    tip.innerHTML = '<b>' + esc(fmtDate(h.timestamp)) + (h.sha ? ' · ' + esc(h.sha.slice(0, 7)) : '') + '</b>' + rows +
      '<div class="muted">Duration: ' + Number(h.durationSec).toFixed(1) + 's</div>' +
      (touchOnly && h.runUrl ? '<div class="muted">Tap again to open the run</div>' : '');
    tip.style.display = 'block';
    const bb = box.getBoundingClientRect();
    let left = clientX - bb.left + 12;
    if (left + tip.offsetWidth > bb.width) left = clientX - bb.left - tip.offsetWidth - 12;
    left = Math.max(0, Math.min(left, bb.width - tip.offsetWidth));
    tip.style.left = left + 'px';
    tip.style.top = Math.max(0, clientY - bb.top - 20) + 'px';
  }
  function hideTip() { tip.style.display = 'none'; active = -1; }

  // Draw at the container's real pixel width so 11px labels stay 11px on a phone.
  function draw() {
    const old = box.querySelector('svg'); if (old) old.remove();
    hideTip();
    const W = Math.max(box.clientWidth, 240), Ht = W < 480 ? 180 : 220, m = { t: 10, r: 8, b: 28, l: 34 };
    const iw = W - m.l - m.r, ih = Ht - m.t - m.b;
    const svg = el('svg', { viewBox: '0 0 ' + W + ' ' + Ht, role: 'img', 'aria-label': 'Failed and flaky tests for the last ' + H.length + ' runs' });
    const y = v => m.t + ih - (v / max) * ih;
    for (let i = 0; i <= 4; i++) {
      const v = Math.round((max / 4) * i), yy = y(v);
      svg.appendChild(el('line', { x1: m.l, x2: W - m.r, y1: yy, y2: yy, stroke: i ? 'var(--grid)' : 'var(--axis)', 'stroke-width': 1 }));
      const tx = el('text', { x: m.l - 6, y: yy + 4, 'text-anchor': 'end', 'font-size': 11, fill: 'var(--text-2)' }); tx.textContent = v; svg.appendChild(tx);
    }
    const slot = iw / Math.max(H.length, 1), bw = Math.min(28, slot * 0.7);
    // Date labels are ~44px wide: label every bar only when they fit, else just the first and last.
    const labelAll = H.length <= 8 && slot >= 44;
    H.forEach((h, i) => {
      const x = m.l + slot * i + (slot - bw) / 2;
      let acc = 0;
      const g = el('g');
      PROBLEMS.forEach(k => {
        const n = h[k] || 0; if (!n) return;
        const y1 = y(acc + n), y0 = y(acc);
        g.appendChild(el('rect', { x, y: y1, width: bw, height: Math.max(y0 - y1 - 2, 1), rx: 3, fill: STATUS[k].color }));
        acc += n;
      });
      const hit = el('rect', { x: m.l + slot * i, y: m.t, width: slot, height: ih, fill: 'transparent' });
      hit.addEventListener('pointermove', ev => { if (ev.pointerType === 'mouse') showTip(h, ev.clientX, ev.clientY); });
      hit.addEventListener('pointerleave', ev => { if (ev.pointerType === 'mouse') hideTip(); });
      hit.addEventListener('click', ev => {
        ev.stopPropagation();
        if (touchOnly && active !== i) { active = i; showTip(h, ev.clientX, ev.clientY); return; }
        if (h.runUrl) window.open(h.runUrl, '_blank');
      });
      if (h.runUrl) hit.style.cursor = 'pointer';
      g.appendChild(hit);
      svg.appendChild(g);
      if (i === 0 || i === H.length - 1 || labelAll) {
        const anchor = labelAll ? 'middle' : i === 0 ? 'start' : 'end';
        const lx = el('text', { x: anchor === 'start' ? x : anchor === 'end' ? x + bw : x + bw / 2, y: Ht - 8,
          'text-anchor': anchor, 'font-size': 11, fill: 'var(--text-2)' });
        lx.textContent = new Date(h.timestamp).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
        svg.appendChild(lx);
      }
    });
    box.prepend(svg);
  }
  draw();
  let lastW = box.clientWidth, timer;
  window.addEventListener('resize', () => {
    clearTimeout(timer);
    timer = setTimeout(() => { if (box.clientWidth !== lastW) { lastW = box.clientWidth; draw(); } }, 150);
  });
  document.addEventListener('click', hideTip);

  $('trendTable').innerHTML = '<table><tr><th>Run</th><th class="c">Total</th><th class="c">Passed</th><th class="c">Flaky</th><th class="c">Failed</th><th class="c">Duration</th></tr>' +
    H.slice().reverse().map(h => '<tr><td>' + (h.runUrl ? '<a href="' + esc(h.runUrl) + '">' + esc(fmtDate(h.timestamp)) + '</a>' : esc(fmtDate(h.timestamp))) +
      '</td><td class="c">' + h.total + '</td><td class="c">' + h.passed + '</td><td class="c">' + (h.flaky || 0) + '</td><td class="c">' + h.failed + '</td><td class="c">' + Number(h.durationSec).toFixed(1) + 's</td></tr>').join('') + '</table>';
})();

// Matrix: one row per test action, one column per browser, in test-file order
function renderMatrix() {
  const q = $('q').value.trim().toLowerCase();
  const only = $('onlyProblems').checked;
  const rows = D.tests.filter(t => {
    if (q && !(t.title + ' ' + t.group + ' ' + t.file).toLowerCase().includes(q)) return false;
    if (only && !Object.values(t.results).some(s => s === 'failed' || s === 'flaky')) return false;
    return true;
  });
  let html = '<tr><th>Test action</th>' + D.browsers.map(b => '<th class="c">' + BNAME[b] + '</th>').join('') + '</tr>';
  let lastGroup = null;
  for (const t of rows) {
    const g = t.file + (t.group ? ' › ' + t.group : '');
    if (g !== lastGroup) { html += '<tr class="group"><td colspan="' + (D.browsers.length + 1) + '">' + esc(g) + '</td></tr>'; lastGroup = g; }
    html += '<tr><td>' + esc(t.title) + '</td>' + D.browsers.map(b => {
      const s = t.results[b];
      if (!s) return '<td class="c muted">–</td>';
      const href = D.reportHref + '#?q=' + encodeURIComponent('p:' + b + ' ' + t.title);
      const name = BNAME[b] + ': ' + STATUS[s].label;
      return '<td class="c"><a class="cell" href="' + href + '" title="' + name + '" aria-label="' + name + '"><span class="ic ' + s + '" aria-hidden="true">' + STATUS[s].icon + '</span><span class="lbl">' + STATUS[s].label + '</span></a></td>';
    }).join('') + '</tr>';
  }
  if (!rows.length) html += '<tr><td colspan="' + (D.browsers.length + 1) + '" class="empty">No tests match.</td></tr>';
  $('matrix').innerHTML = html;
}
$('q').addEventListener('input', renderMatrix);
$('onlyProblems').addEventListener('change', renderMatrix);
renderMatrix();

// Failures
if (!D.failures.length) $('failures').innerHTML = '<div class="empty">🎉 No failed tests in this run.</div>';
else $('failures').innerHTML = D.failures.map(f =>
  '<details class="fail"><summary><span class="ic failed">✕</span> ' + esc(f.title) + '</summary><pre>' + esc(f.error) + '</pre></details>').join('');

// ---------- Test planning (ISTQB): estimation & prioritization ----------
// Data is computed in utils/planning.js; this only draws it. LEARN.md section 7 explains the maths.
(function planning() {
  const P = D.planning;
  if (!P || !P.prioritization) { $('planning').remove(); return; }
  const X = P.extrapolation, PR = P.prioritization;
  const fmtS = s => (s >= 120 ? (s / 60).toFixed(1) + ' min' : Math.round(s) + 's');
  const LEVEL = {
    high: { label: 'High', color: 'var(--bad)' }, medium: { label: 'Medium', color: 'var(--warn)' },
    low: { label: 'Low', color: 'var(--good)' }, none: { label: 'None', color: 'var(--skip)' },
  };
  const lvl = k => '<span class="lvl"><span class="sw" style="background:' + LEVEL[k].color + '"></span>' + LEVEL[k].label + '</span>';
  const statusCell = s => STATUS[s]
    ? '<span class="ic ' + s + '" title="' + STATUS[s].label + '" aria-label="' + STATUS[s].label + '">' + STATUS[s].icon + '</span>'
    : '<span class="muted" title="No result">–</span>';
  const testName = t => esc(t.title) + '<div class="muted" style="font-size:11px">' + esc(t.file) + '</div>';

  // Nice axis ticks: 0, step, 2·step… with step in {1, 2, 5}·10^n.
  function ticks(max) {
    const raw = max / 4, p = Math.pow(10, Math.floor(Math.log10(raw || 1)));
    const step = [1, 2, 5, 10].map(k => k * p).find(s => s >= raw);
    const out = []; for (let v = 0; v < max + step - 1e-9; v += step) out.push(+v.toFixed(6));
    return out;
  }
  // One tooltip per chart box; mouse hovers, touch taps.
  function tipper(box) {
    const tip = document.createElement('div'); tip.className = 'tip'; box.appendChild(tip);
    const hide = () => { tip.style.display = 'none'; };
    document.addEventListener('click', hide);
    function show(html, ev) {
      tip.innerHTML = html; tip.style.display = 'block';
      const bb = box.getBoundingClientRect();
      let left = ev.clientX - bb.left + 12;
      if (left + tip.offsetWidth > bb.width) left = ev.clientX - bb.left - tip.offsetWidth - 12;
      tip.style.left = Math.max(0, Math.min(left, bb.width - tip.offsetWidth)) + 'px';
      tip.style.top = Math.max(0, ev.clientY - bb.top - tip.offsetHeight - 10) + 'px';
    }
    const bind = (node, html) => {
      node.style.cursor = 'default';
      node.addEventListener('pointermove', ev => { if (ev.pointerType === 'mouse') show(html, ev); });
      node.addEventListener('pointerleave', ev => { if (ev.pointerType === 'mouse') hide(); });
      node.addEventListener('click', ev => { ev.stopPropagation(); show(html, ev); });
    };
    bind.hide = hide;
    return bind;
  }
  // Redraw at the box's real width (so 11px labels stay 11px), and again when it changes.
  const redraws = [];
  function responsive(box, draw) {
    let w = -1;
    const run = () => { if (box.clientWidth && box.clientWidth !== w) { w = box.clientWidth; draw(); } };
    redraws.push(run); run();
  }
  let rt; window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => redraws.forEach(f => f()), 150); });
  const text = (svg, x, y, s, attrs = {}) => { const t = el('text', Object.assign({ x, y, 'font-size': 11, fill: 'var(--text-2)' }, attrs)); t.textContent = s; svg.appendChild(t); return t; };

  // ---- Tiles ----
  const ptile = (label, value, sub) => '<div class="card tile"><div class="label">' + label + '</div><div class="value">' + value + '</div><div class="delta">' + sub + '</div></div>';
  let tiles = '';
  if (X) {
    tiles += ptile('Time per test run', X.secPerExec.mean.toFixed(2) + 's', '± ' + X.secPerExec.sd.toFixed(2) + 's over ' + X.runs + ' CI runs');
    tiles += ptile('Each added test', '+' + X.perAddedTest.sec.toFixed(1) + 's', 'of CI time (1 test × ' + X.browsers + ' browsers)');
  }
  tiles += ptile('Coverage items', PR.coverage.pct + '%', PR.coverage.covered + ' of ' + PR.coverage.totalItems + ' checked by a test');
  const nRisk = PR.riskTrace.length, nReq = PR.requirementTrace.length;
  const scored = nRisk - PR.unscoredRisks.length, prioritized = nReq - PR.unprioritizedReqs.length;
  tiles += ptile('Stakeholder scores set', (scored + prioritized) + ' / ' + (nRisk + nReq), scored + ' of ' + nRisk + ' risks · ' + prioritized + ' of ' + nReq + ' requirements');
  $('planTiles').innerHTML = tiles;

  // ---- Extrapolation: measured run durations against the per-test-run model ----
  if (!X) {
    $('xSub').textContent = 'No run history yet: the estimate appears after the first CI run.';
    $('xChart').closest('.card').querySelector('details').remove();
    $('xLegend').remove();
  } else {
    $('xModel').textContent = 'Model for today\\'s suite ≈ ' + fmtS(X.current.estimateSec);
    $('xSub').innerHTML = 'Measured: <b>' + X.secPerExec.mean.toFixed(2) + 's</b> per test run (one test in one browser), averaged over ' + X.runs + ' CI runs. ' +
      'Extrapolated: each test added to the suite costs about <b>+' + X.perAddedTest.sec.toFixed(1) + 's</b> of CI time' +
      (X.perAddedTest.sdSec !== null ? ' (± ' + X.perAddedTest.sdSec.toFixed(1) + 's)' : '') + '.';
    const box = $('xChart'), bind = tipper(box);
    responsive(box, function () {
      box.querySelectorAll('svg').forEach(s => s.remove()); bind.hide();
      const S = X.series, W = box.clientWidth, H = W < 480 ? 190 : 220, m = { t: 16, r: 10, b: 28, l: 40 };
      const iw = W - m.l - m.r, ih = H - m.t - m.b, slots = S.length;
      const tk = ticks(Math.max(X.current.estimateSec, ...S.map(r => r.durationSec)) * 1.05), max = tk[tk.length - 1];
      const y = v => m.t + ih - (v / max) * ih, sx = i => m.l + (iw * (i + 0.5)) / slots;
      const svg = el('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img',
        'aria-label': 'CI duration of the last ' + S.length + ' runs; model for the current suite: ' + Math.round(X.current.estimateSec) + ' seconds' });
      tk.forEach((v, i) => {
        svg.appendChild(el('line', { x1: m.l, x2: W - m.r, y1: y(v), y2: y(v), stroke: i ? 'var(--grid)' : 'var(--axis)' }));
        text(svg, m.l - 6, y(v) + 4, v + 's', { 'text-anchor': 'end' });
      });
      const ym = y(X.current.estimateSec);
      svg.appendChild(el('line', { x1: m.l, x2: W - m.r, y1: ym, y2: ym, stroke: 'var(--text-2)', 'stroke-dasharray': '4 4' }));
      svg.appendChild(el('polyline', { points: S.map((r, i) => sx(i) + ',' + y(r.durationSec)).join(' '), fill: 'none', stroke: 'var(--link)', 'stroke-width': 2, 'stroke-linejoin': 'round' }));
      S.forEach((r, i) => svg.appendChild(el('circle', { cx: sx(i), cy: y(r.durationSec), r: 4, fill: 'var(--link)', stroke: 'var(--surface)', 'stroke-width': 2 })));
      const day = iso => new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
      text(svg, sx(0), H - 8, day(S[0].timestamp), { 'text-anchor': S.length > 1 ? 'start' : 'middle' });
      if (S.length > 1) text(svg, sx(S.length - 1), H - 8, day(S[S.length - 1].timestamp), { 'text-anchor': 'end' });
      // Hit targets: a full-height slot per run, bigger than the dot.
      S.forEach((r, i) => {
        const hit = el('rect', { x: m.l + (iw * i) / slots, y: m.t, width: iw / slots, height: ih, fill: 'transparent' });
        bind(hit, '<b>' + esc(fmtDate(r.timestamp)) + '</b><div>Duration: ' + r.durationSec.toFixed(1) + 's</div><div>' + r.total + ' test runs · ' + r.secPerExec.toFixed(2) + 's each</div>');
        svg.appendChild(hit);
      });
      box.prepend(svg);
    });
    $('xTable').innerHTML = '<table><tr><th>Run</th><th class="num">Test runs</th><th class="num">Duration</th><th class="num">Per test run</th></tr>' +
      X.series.map(r => '<tr><td>' + esc(fmtDate(r.timestamp)) + '</td><td class="num">' + r.total + '</td><td class="num">' + r.durationSec.toFixed(1) + 's</td><td class="num">' + r.secPerExec.toFixed(3) + 's</td></tr>').join('') +
      '<tr><td><b>Mean</b></td><td></td><td></td><td class="num"><b>' + X.secPerExec.mean.toFixed(3) + 's</b></td></tr></table>' +
      '<p class="sub" style="margin-top:8px">Method: ' + (X.method === 'ratio'
        ? 'ratio (every run had the same number of tests, so duration ÷ test runs is the only measurable rate).'
        : 'linear regression: duration ≈ ' + X.fit.overheadSec + 's + ' + X.fit.secPerExec + 's × test runs.') +
      (X.trendSecPerRun !== null ? ' Trend: ' + (X.trendSecPerRun >= 0 ? '+' : '') + X.trendSecPerRun + 's per run.' : '') + '</p>';
  }

  // ---- Prioritization tabs ----
  const n = PR.coverage.order.length;
  $('pSub').textContent = 'Three ways to decide which of the ' + n + ' tests run first when time is short. The "Last" column shows each test\\'s worst result across browsers in this run.';
  const TOP = 10;
  function ranked(id, head, rows) {
    return '<div class="table-wrap"><table class="ranked" id="' + id + '"><tr>' + head.map(h => '<th' + (h[1] ? ' class="' + h[1] + '"' : '') + '>' + h[0] + '</th>').join('') + '</tr>' +
      rows.map((cells, i) => '<tr' + (i >= TOP ? ' class="more"' : '') + '>' + cells.map(c => '<td' + (c[1] ? ' class="' + c[1] + '"' : '') + '>' + c[0] + '</td>').join('') + '</tr>').join('') +
      '</table></div>' + (rows.length > TOP ? '<button class="linkbtn" data-toggle="' + id + '">Show all ' + rows.length + ' tests</button>' : '');
  }

  // Risk-based: likelihood × impact matrix, risk register, ranked tests – once every risk is scored.
  const zero = '<span style="color:var(--bad-text)">0 ⚠</span>';
  (function () {
    const intro = '<p class="sub">Each product risk is scored <b>likelihood × impact</b> (1–5 each). A test gets the score of the highest risk it covers, so tests protecting the riskiest areas run first.</p>';
    const register = scoredCols => '<div class="table-wrap"><table><tr><th>Risk</th>' + (scoredCols ? '<th class="c">L × I</th><th>Level</th>' : '') + '<th class="c">Tests</th><th class="c">Last</th></tr>' +
      PR.riskTrace.map(r => '<tr><td><b>' + esc(r.id) + '</b> ' + esc(r.title) + '</td>' +
        (scoredCols ? '<td class="c">' + r.likelihood + ' × ' + r.impact + ' = ' + r.score + '</td><td>' + lvl(r.level) + '</td>' : '') +
        '<td class="c">' + (r.tests || zero) + '</td><td class="c">' + statusCell(r.status) + '</td></tr>').join('') + '</table></div>';
    if (!PR.risk) {
      $('tp-risk').innerHTML = intro +
        '<div class="await"><b>Not ranked yet.</b> Likelihood and impact are stakeholder decisions and are still missing for ' + PR.unscoredRisks.length + ' of ' + nRisk +
        ' risks. Set them in <code>test-management/catalog.json</code>; the risk matrix and execution order appear once every risk is scored.</div>' +
        '<h3>Risks and the tests that cover them</h3>' + register(false);
      return;
    }
    let mx = '<div class="rmatrix" role="img" aria-label="Risk matrix: likelihood across, impact up">';
    for (let imp = 5; imp >= 1; imp--) {
      mx += '<div class="ax">' + imp + '</div>';
      for (let lik = 1; lik <= 5; lik++) {
        const lv = lik * imp >= PR.levels.high ? 'high' : lik * imp >= PR.levels.medium ? 'medium' : 'low';
        const here = PR.riskTrace.filter(r => r.likelihood === lik && r.impact === imp);
        mx += '<div class="cellm" style="background:color-mix(in srgb, ' + LEVEL[lv].color + ' 16%, transparent)" title="Likelihood ' + lik + ' × impact ' + imp + ' = ' + lik * imp + ' (' + LEVEL[lv].label + ')">' +
          here.map(r => '<span class="chip" title="' + esc(r.id + ': ' + r.title + ' (' + r.likelihood + ' × ' + r.impact + ' = ' + r.score + ')') + '">' + esc(r.id.replace('RISK-', 'R')) + '</span>').join('') + '</div>';
      }
    }
    mx += '<div></div>' + [1, 2, 3, 4, 5].map(l => '<div class="ax">' + l + '</div>').join('') + '</div>' +
      '<div class="sub" style="margin-top:6px;display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap"><span>↑ impact · likelihood →</span><span>' +
      ['high', 'medium', 'low'].map(lvl).join(' &nbsp;') + '</span></div>';
    $('tp-risk').innerHTML = intro +
      '<div class="row risk"><div>' + mx + '</div>' + register(true) + '</div>' +
      '<h3 style="margin-top:4px">Execution order</h3>' +
      ranked('rk-risk', [['#', 'c'], ['Test'], ['Risks covered'], ['Level'], ['Last', 'c']],
        PR.risk.map(t => [[t.rank, 'c'], [testName(t)], [t.risks.map(r => esc(r.id) + ' <span class="muted">(' + r.score + ')</span>').join('<br>') || '<span class="muted">none</span>'], [lvl(t.level)], [statusCell(t.status), 'c']]));
  })();

  // Requirements-based: traceability table, plus ranked tests once every requirement has a priority.
  (function () {
    const w = PR.weights, ranked_ = !!PR.requirements;
    const trace = '<div class="table-wrap"><table><tr><th>Requirement</th>' + (ranked_ ? '<th>Priority</th>' : '') + '<th class="c">Tests</th><th class="c">Last</th></tr>' +
      PR.requirementTrace.map(r => '<tr><td><b>' + esc(r.id) + '</b> ' + esc(r.title) + '</td>' + (ranked_ ? '<td>' + esc(r.priority) + '</td>' : '') +
        '<td class="c">' + (r.tests || zero) + '</td><td class="c">' + statusCell(r.status) + '</td></tr>').join('') + '</table></div>';
    const intro = '<p class="sub">Each requirement has a business priority (MoSCoW: ' + Object.keys(w).map(k => esc(k) + ' = ' + w[k]).join(', ') +
      '). A test inherits the priority of the most important requirement it verifies.</p>';
    if (!ranked_) {
      $('tp-req').innerHTML = intro +
        '<div class="await"><b>Not ranked yet.</b> Priorities are stakeholder decisions and are still missing for ' + PR.unprioritizedReqs.length + ' of ' + nReq +
        ' requirements. Set them in <code>test-management/catalog.json</code>; the execution order appears once every requirement has one.</div>' +
        '<h3>Requirements traceability</h3>' + trace;
      return;
    }
    $('tp-req').innerHTML = intro +
      '<div class="row even"><div><h3>Requirements traceability</h3>' + trace + '</div><div><h3>Execution order</h3>' +
      ranked('rk-req', [['#', 'c'], ['Test'], ['Priority'], ['Requirements'], ['Last', 'c']],
        PR.requirements.map(t => [[t.rank, 'c'], [testName(t)], [esc(t.priority)], [t.reqs.map(esc).join('<br>')], [statusCell(t.status), 'c']])) + '</div></div>';
  })();

  // Coverage-based: cumulative coverage curve, gaps, ranked tests.
  (function () {
    const C = PR.coverage;
    $('tp-cov').innerHTML =
      '<p class="sub">' + C.totalItems + ' coverage items (pages, buttons, personas). <b>Additional-coverage</b> order: each next test is the one that adds the most items not yet covered, so coverage climbs as fast as possible.</p>' +
      '<div class="chart" id="covChart"></div>' +
      '<p class="sub" style="margin:10px 0 0">Not covered by any test (' + C.uncovered.length + '):</p><div class="chips">' +
      (C.uncovered.map(c => '<span class="chip" title="' + esc(c.title) + '">' + esc(c.id) + '</span>').join('') || '<span class="muted">none 🎉</span>') + '</div>' +
      ranked('rk-cov', [['#', 'c'], ['Test'], ['New items added'], ['Cumulative', 'num']],
        C.order.map(t => [[t.rank, 'c'], [testName(t)], [t.added.length ? t.added.map(esc).join(', ') : '<span class="muted">nothing new</span>'], [t.pct + '%', 'num']]));
    const box = $('covChart'), bind = tipper(box);
    responsive(box, function () {
      box.querySelectorAll('svg').forEach(s => s.remove()); bind.hide();
      const O = C.order, W = box.clientWidth, H = W < 480 ? 180 : 200, m = { t: 12, r: 10, b: 26, l: 40 };
      const iw = W - m.l - m.r, ih = H - m.t - m.b;
      const x = i => m.l + (iw * i) / O.length, y = v => m.t + ih - (v / 100) * ih;
      const svg = el('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': 'Cumulative coverage reaches ' + C.pct + '% after ' + O.filter(t => t.added.length).length + ' tests' });
      [0, 25, 50, 75, 100].forEach(v => {
        svg.appendChild(el('line', { x1: m.l, x2: W - m.r, y1: y(v), y2: y(v), stroke: v ? 'var(--grid)' : 'var(--axis)' }));
        text(svg, m.l - 6, y(v) + 4, v + '%', { 'text-anchor': 'end' });
      });
      // Step line: coverage holds flat until the next test adds something.
      let d = 'M' + x(0) + ',' + y(0);
      O.forEach((t, i) => { d += ' V' + y(t.pct) + ' H' + x(i + 1); });
      svg.appendChild(el('path', { d, fill: 'none', stroke: 'var(--link)', 'stroke-width': 2, 'stroke-linejoin': 'round' }));
      O.forEach((t, i) => { if (t.added.length) svg.appendChild(el('circle', { cx: x(i + 0.5), cy: y(t.pct), r: 4, fill: 'var(--link)', stroke: 'var(--surface)', 'stroke-width': 2 })); });
      text(svg, x(0.5), H - 8, '1st test', { 'text-anchor': 'start' });
      text(svg, x(O.length), H - 8, O.length + 'th', { 'text-anchor': 'end' });
      O.forEach((t, i) => {
        const hit = el('rect', { x: x(i), y: m.t, width: iw / O.length, height: ih, fill: 'transparent' });
        bind(hit, '<b>#' + t.rank + ' ' + esc(t.title) + '</b><div>' + (t.added.length ? '+' + t.added.length + ': ' + esc(t.added.join(', ')) : 'adds nothing new') + '</div><div>Coverage: ' + t.pct + '%</div>');
        svg.appendChild(hit);
      });
      box.prepend(svg);
    });
  })();

  document.querySelectorAll('[data-toggle]').forEach(b => b.addEventListener('click', () => {
    const t = $(b.dataset.toggle), all = t.classList.toggle('all');
    b.textContent = all ? 'Show top ' + TOP : 'Show all ' + (t.rows.length - 1) + ' tests';
  }));
  const tabs = ['risk', 'req', 'cov'];
  function select(k, focus) {
    tabs.forEach(t => {
      const on = t === k;
      $('tb-' + t).setAttribute('aria-selected', on); $('tb-' + t).tabIndex = on ? 0 : -1;
      $('tp-' + t).hidden = !on;
    });
    if (focus) $('tb-' + k).focus();
    redraws.forEach(f => f()); // a chart drawn while hidden had no width
  }
  tabs.forEach((t, i) => {
    $('tb-' + t).addEventListener('click', () => select(t));
    $('tb-' + t).addEventListener('keydown', ev => {
      if (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft') select(tabs[(i + (ev.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length], true);
    });
  });
  select('risk');
})();
</script>
</body>
</html>
`;
}

module.exports = { buildDashboardHtml, BROWSERS };
