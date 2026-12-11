// ISTQB test planning in the terminal.
//
//   npm run plan                            extrapolation + the priority orders
//   npm run plan -- --history <file>        use another history.json (e.g. the one from the Pages site)
//   npm run test:risk-high [-- <pw args>]   run only tests that mitigate a high risk
//   npm run test:must [-- <pw args>]        run only tests that verify a Must requirement
//   node utils/plan.js --run risk=medium    risk=high|medium|low, req=Must|Should|Could
//
// Test metadata comes from `playwright test --list`, so it always matches the current code.
// Statuses come from the last local run (playwright-report/results.json) when there is one.

const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const planning = require('./planning');

const ROOT = path.join(__dirname, '..');
const PW_CLI = path.join(path.dirname(require.resolve('@playwright/test/package.json')), 'cli.js');
const BROWSERS = 3; // chromium, firefox, webkit – see playwright.config.ts

const args = process.argv.slice(2);
const opt = name => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined; };
const runArg = opt('--run');
// Everything after our own options goes straight to Playwright.
const passThrough = args.filter((a, i) => !['--run', '--history'].includes(a) && !['--run', '--history'].includes(args[i - 1]));

function listTests() {
  // dotenv prints a banner on stdout, so the JSON goes to a file instead.
  const out = path.join(os.tmpdir(), `pw-list-${process.pid}.json`);
  const res = spawnSync(process.execPath, [PW_CLI, 'test', '--list', '--reporter=json'], {
    cwd: ROOT, env: { ...process.env, PLAYWRIGHT_JSON_OUTPUT_FILE: out }, stdio: ['ignore', 'ignore', 'inherit'],
  });
  if (res.status !== 0 || !fs.existsSync(out)) { console.error('Could not list tests.'); process.exit(1); }
  const tests = planning.collectTests(JSON.parse(fs.readFileSync(out, 'utf8')));
  fs.unlinkSync(out);

  const resultsPath = path.join(ROOT, 'playwright-report/results.json');
  if (fs.existsSync(resultsPath)) {
    const last = new Map(planning.collectTests(JSON.parse(fs.readFileSync(resultsPath, 'utf8')))
      .map(t => [t.file + '|' + t.group + '|' + t.title, t.status]));
    tests.forEach(t => { t.status = last.get(t.file + '|' + t.group + '|' + t.title) ?? null; });
  }
  return tests;
}

function grepFor(selector, catalog) {
  const [kind, value] = (selector || '').split('=');
  let ids = [];
  if (kind === 'risk') {
    const unscored = catalog.risks.filter(r => r.likelihood == null || r.impact == null).map(r => r.id);
    if (unscored.length) { console.error('Risks are not scored yet (' + unscored.join(', ') + '): set likelihood and impact in test-management/catalog.json.'); process.exit(1); }
    ids = catalog.risks.filter(r => planning.riskLevel(r.likelihood * r.impact, catalog.riskLevels) === value).map(r => r.id);
  } else if (kind === 'req') {
    const missing = catalog.requirements.filter(r => !r.priority).map(r => r.id);
    if (missing.length) { console.error('Requirements have no priority yet (' + missing.join(', ') + '): set priority in test-management/catalog.json.'); process.exit(1); }
    ids = catalog.requirements.filter(r => r.priority.toLowerCase() === String(value).toLowerCase()).map(r => r.id);
  } else {
    console.error(`Unknown selector "${selector}". Use risk=high|medium|low or req=Must|Should|Could.`);
    process.exit(1);
  }
  if (!ids.length) { console.error(`No ${kind} IDs match "${value}".`); process.exit(1); }
  // (?![\w-]) stops @RISK-1 from also matching @RISK-10.
  return { ids, grep: ids.map(id => `@${id}(?![\\w-])`).join('|') };
}

const catalog = planning.loadCatalog();
if (!catalog) { console.error('test-management/catalog.json not found.'); process.exit(1); }

if (runArg) {
  const { ids, grep } = grepFor(runArg, catalog);
  console.log(`Running tests tagged ${ids.join(', ')}\n`);
  const res = spawnSync(process.execPath, [PW_CLI, 'test', '--grep', grep, ...passThrough], { cwd: ROOT, stdio: 'inherit' });
  process.exit(res.status ?? 1);
}

// ---------- report ----------
const tests = listTests();
const historyPath = opt('--history') || path.join(ROOT, 'playwright-report/history.json');
let history = [];
if (fs.existsSync(historyPath)) {
  const parsed = JSON.parse(fs.readFileSync(historyPath, 'utf8'));
  history = Array.isArray(parsed) ? parsed : [parsed];
}
const x = planning.extrapolate({ history, specCount: tests.length, browsers: BROWSERS });
const p = planning.prioritize(tests, catalog);
const short = s => (s.length > 60 ? s.slice(0, 57) + '…' : s);
const h = t => console.log('\n\x1b[1m' + t + '\x1b[0m');

h('ESTIMATION – Extrapolation (CI execution time)');
if (!x) console.log(`No run history at ${historyPath}. Run the suite, then node utils/generate-summary.js, or pass --history.`);
else {
  console.log(`Based on ${x.runs} earlier run(s), method: ${x.method}.`);
  console.log(`Time per test run (one test, one browser): mean ${x.secPerExec.mean}s, sd ${x.secPerExec.sd}s (min ${x.secPerExec.min}s, max ${x.secPerExec.max}s).`);
  if (x.fit) console.log(`Fit: duration ≈ ${x.fit.overheadSec}s + ${x.fit.secPerExec}s × test runs.`);
  if (x.trendSecPerRun !== null) console.log(`Trend: ${x.trendSecPerRun >= 0 ? '+' : ''}${x.trendSecPerRun}s per run.`);
  console.log(`Now: ${x.current.specs} tests × ${x.browsers} browsers = ${x.current.executions} test runs ≈ ${x.current.estimateSec}s (last run ${x.current.lastSec}s).`);
  console.log(`Each added test ≈ +${x.perAddedTest.sec}s${x.perAddedTest.sdSec !== null ? ` (± ${x.perAddedTest.sdSec}s)` : ''} of CI time.`);
}

h('PRIORITIZATION 1 – Risk-based (likelihood × impact)');
if (p.risk) console.table(p.risk.map(r => ({ rank: r.rank, test: short(r.title), risks: r.risks.map(k => `${k.id}=${k.score}`).join(' '), level: r.level, last: r.status || '–' })));
else {
  console.log(`Not ranked yet: likelihood and impact missing for ${p.unscoredRisks.join(', ')} (test-management/catalog.json).`);
  console.table(p.riskTrace.map(r => ({ risk: r.id, title: short(r.title), tests: r.tests, last: r.status || '–' })));
}

h('PRIORITIZATION 2 – Requirements-based (MoSCoW)');
if (p.requirements) console.table(p.requirements.map(r => ({ rank: r.rank, test: short(r.title), priority: r.priority, reqs: r.reqs.join(' '), last: r.status || '–' })));
else {
  console.log(`Not ranked yet: priority missing for ${p.unprioritizedReqs.join(', ')} (test-management/catalog.json).`);
  console.table(p.requirementTrace.map(r => ({ requirement: r.id, title: short(r.title), tests: r.tests, last: r.status || '–' })));
}

h('PRIORITIZATION 3 – Coverage-based (additional coverage)');
console.table(p.coverage.order.map(r => ({ rank: r.rank, test: short(r.title), 'adds': r.added.join(', ') || '–', 'coverage %': r.pct })));
console.log(`Covered ${p.coverage.covered}/${p.coverage.totalItems} items (${p.coverage.pct}%). Not covered: ${p.coverage.uncovered.map(c => c.id).join(', ') || 'none'}.`);

if (p.warnings.length) { h('Warnings'); p.warnings.forEach(w => console.log('  ! ' + w)); }
