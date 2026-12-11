// ISTQB test planning: estimation (Extrapolation) and prioritization (risk-, requirements- and coverage-based).
// Pure functions over plain data; the CLI (plan.js) and the dashboard (generate-summary.js) share them.
// LEARN.md section 7 explains every formula used here.
//
// Real data only: everything is computed from CI history, the test code and the catalog.
// Risk scores and requirement priorities are stakeholder decisions recorded in catalog.json;
// while any of them is missing, that ranking is not produced (traceability is still shown).

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const CATALOG_PATH = path.join(ROOT, 'test-management/catalog.json');

// Worst result wins when a test ran in several browsers.
const STATUS_RANK = { failed: 3, timedOut: 3, interrupted: 3, flaky: 2, passed: 1, skipped: 0 };
const normalize = s => ({ expected: 'passed', unexpected: 'failed', timedOut: 'failed', interrupted: 'failed' }[s] || s);

// ---------- small stats helpers ----------
const sum = a => a.reduce((x, y) => x + y, 0);
const mean = a => (a.length ? sum(a) / a.length : 0);
// Sample standard deviation (n - 1): the run history is a sample, not every run there will ever be.
const stdev = a => {
  if (a.length < 2) return 0;
  const m = mean(a);
  return Math.sqrt(sum(a.map(x => (x - m) ** 2)) / (a.length - 1));
};
// Ordinary least squares y = a + b·x.
function linearFit(xs, ys) {
  const mx = mean(xs), my = mean(ys);
  const sxx = sum(xs.map(x => (x - mx) ** 2));
  if (sxx === 0) return null;
  const b = sum(xs.map((x, i) => (x - mx) * (ys[i] - my))) / sxx;
  return { a: my - b * mx, b };
}
const round = (n, d = 2) => Math.round(n * 10 ** d) / 10 ** d;

function loadCatalog() {
  return fs.existsSync(CATALOG_PATH) ? JSON.parse(fs.readFileSync(CATALOG_PATH, 'utf8')) : null;
}

// ---------- tests from a Playwright JSON report (run or --list) ----------
function collectTests(report) {
  // The JSON report repeats each spec once per browser project, so merge by file + suite + title.
  const byKey = new Map();
  const walk = (suite, trail) => {
    const here = suite.title ? [...trail, suite.title] : trail;
    for (const spec of suite.specs || []) {
      const file = path.basename(spec.file || here[0] || '');
      const group = here.slice(1).join(' › ');
      const key = file + '|' + group + '|' + spec.title;
      if (!byKey.has(key)) {
        const tags = (spec.tags || []).map(t => t.replace(/^@/, ''));
        byKey.set(key, {
          file, group, title: spec.title,
          req: tags.filter(t => t.startsWith('REQ-')),
          risk: tags.filter(t => t.startsWith('RISK-')),
          covers: [], status: null,
        });
      }
      const entry = byKey.get(key);
      for (const t of spec.tests || []) {
        for (const a of t.annotations || []) {
          if (a.type !== 'covers' || !a.description) continue;
          a.description.split(',').map(s => s.trim()).filter(c => c && !entry.covers.includes(c)).forEach(c => entry.covers.push(c));
        }
        // In --list mode nothing ran and every test reports 'skipped' with no results.
        if (!t.results || !t.results.length) continue;
        const s = normalize(t.status);
        if (entry.status === null || (STATUS_RANK[s] ?? 0) > (STATUS_RANK[entry.status] ?? 0)) entry.status = s;
      }
    }
    for (const s of suite.suites || []) walk(s, here);
  };
  for (const s of report.suites || []) walk(s, []);
  return [...byKey.values()];
}

// ---------- Estimation: Extrapolation (execution time) ----------
// From the durations measured in earlier CI runs of this project: the cost of one test run,
// and so the CI time each additional test will add.
function extrapolate({ history, specCount, browsers }) {
  const runs = (history || [])
    .map(h => ({ timestamp: h.timestamp, total: Number(h.total), durationSec: Number(h.durationSec) }))
    .filter(h => h.total > 0 && h.durationSec > 0);
  if (!runs.length) return null;

  const perExec = runs.map(r => r.durationSec / r.total);
  const m = mean(perExec), sd = stdev(perExec);
  const executions = specCount * browsers;

  // With varied suite sizes a regression (duration = fixed overhead + cost per test run) is better;
  // with a constant size only the ratio is identifiable.
  const fit = new Set(runs.map(r => r.total)).size >= 2 && runs.length >= 3
    ? linearFit(runs.map(r => r.total), runs.map(r => r.durationSec)) : null;
  const perRun = fit ? fit.b : m;

  // Trend over time: is the suite getting slower run by run?
  const trend = runs.length >= 3 ? linearFit(runs.map((_, i) => i), runs.map(r => r.durationSec)) : null;

  return {
    method: fit ? 'regression' : 'ratio',
    runs: runs.length,
    series: runs.map((r, i) => ({ ...r, secPerExec: round(perExec[i], 3) })),
    secPerExec: { mean: round(m, 3), sd: round(sd, 3), min: round(Math.min(...perExec), 3), max: round(Math.max(...perExec), 3) },
    fit: fit ? { overheadSec: round(fit.a), secPerExec: round(fit.b, 3) } : null,
    trendSecPerRun: trend ? round(trend.b) : null,
    browsers,
    current: { specs: specCount, executions, estimateSec: round(fit ? fit.a + fit.b * executions : m * executions, 1), lastSec: runs[runs.length - 1].durationSec },
    // One more test case runs once per browser.
    perAddedTest: { sec: round(perRun * browsers, 2), sdSec: fit ? null : round(sd * browsers, 2) },
  };
}

// ---------- Prioritization ----------
// Standard competition ranking (1, 2, 2, 4) on an already-sorted list.
function rankBy(list, key) {
  let prevKey = null, prevRank = 0;
  return list.map((x, i) => {
    const k = key(x);
    const rank = prevKey !== null && k === prevKey ? prevRank : i + 1;
    prevKey = k; prevRank = rank;
    return { ...x, rank };
  });
}

function riskLevel(score, levels) {
  if (score === null) return null;
  return score >= levels.high ? 'high' : score >= levels.medium ? 'medium' : score > 0 ? 'low' : 'none';
}

const isScore = v => Number.isInteger(v) && v >= 1 && v <= 5;

function prioritize(tests, catalog) {
  const warnings = [];
  const weights = catalog.moscowWeights || { Must: 4, Should: 3, Could: 2, "Won't": 1 };
  const levels = catalog.riskLevels || { high: 12, medium: 6 };
  const reqById = new Map(catalog.requirements.map(r => [r.id, r]));
  const riskById = new Map(catalog.risks.map(r => [r.id, {
    ...r, score: isScore(r.likelihood) && isScore(r.impact) ? r.likelihood * r.impact : null,
  }]));
  const items = catalog.coverageItems.map(c => c.id);
  const itemSet = new Set(items);

  // Stakeholder inputs still missing. A ranking built on some of them would mislead, so it waits for all.
  const unscoredRisks = [...riskById.values()].filter(r => r.score === null).map(r => r.id);
  const unprioritizedReqs = catalog.requirements.filter(r => !(r.priority in weights)).map(r => r.id);

  tests.forEach((t, i) => {
    t.index = i;
    t.req.filter(id => !reqById.has(id)).forEach(id => warnings.push(`Unknown requirement ${id} on "${t.title}"`));
    t.risk.filter(id => !riskById.has(id)).forEach(id => warnings.push(`Unknown risk ${id} on "${t.title}"`));
    t.covers.filter(id => !itemSet.has(id)).forEach(id => warnings.push(`Unknown coverage item ${id} on "${t.title}"`));
  });
  const brief = t => ({ title: t.title, file: t.file, group: t.group, status: t.status });

  // Risk-based: a test's priority is the highest risk score (likelihood × impact) it mitigates;
  // ties broken by the total risk it covers, then by suite order.
  const risk = unscoredRisks.length ? null : rankBy(tests.map(t => {
    const rs = t.risk.map(id => riskById.get(id)).filter(Boolean);
    const score = rs.length ? Math.max(...rs.map(r => r.score)) : 0;
    return { ...brief(t), index: t.index, score, total: sum(rs.map(r => r.score)), level: riskLevel(score, levels),
             risks: rs.map(r => ({ id: r.id, score: r.score })) };
  }).sort((a, b) => b.score - a.score || b.total - a.total || a.index - b.index), x => x.score + ':' + x.total);

  // Requirements-based: priority of the most important requirement the test verifies (MoSCoW weight).
  const requirements = unprioritizedReqs.length ? null : rankBy(tests.map(t => {
    const rs = t.req.map(id => reqById.get(id)).filter(Boolean);
    const weight = rs.length ? Math.max(...rs.map(r => weights[r.priority])) : 0;
    const top = rs.find(r => weights[r.priority] === weight);
    return { ...brief(t), index: t.index, weight, priority: top ? top.priority : '–', reqs: rs.map(r => r.id) };
  }).sort((a, b) => b.weight - a.weight || a.index - b.index), x => x.weight);

  // Coverage-based ("additional coverage"): repeatedly pick the test adding the most
  // coverage items not yet covered. Tests adding nothing new follow, by total coverage.
  const remaining = tests.map(t => ({ t, items: t.covers.filter(c => itemSet.has(c)) }));
  const covered = new Set();
  const order = [];
  while (remaining.length) {
    let best = 0, bestNew = -1;
    remaining.forEach((r, i) => {
      const n = r.items.filter(c => !covered.has(c)).length;
      const better = n > bestNew || (n === bestNew && r.items.length > remaining[best].items.length);
      if (better) { best = i; bestNew = n; }
    });
    const { t, items: its } = remaining.splice(best, 1)[0];
    const added = its.filter(c => !covered.has(c));
    added.forEach(c => covered.add(c));
    order.push({ ...brief(t), rank: order.length + 1, covers: its, added, cumulative: covered.size,
                 pct: round((covered.size / items.length) * 100, 1) });
  }
  const uncovered = catalog.coverageItems.filter(c => !covered.has(c.id));

  // Traceability views: how each requirement / risk is covered, and how those tests did.
  const worst = list => list.reduce((w, s) => (s && (w === null || (STATUS_RANK[s] ?? 0) > (STATUS_RANK[w] ?? 0)) ? s : w), null);
  const requirementTrace = catalog.requirements.map(r => {
    const ts = tests.filter(t => t.req.includes(r.id));
    return { id: r.id, title: r.title, priority: r.priority in weights ? r.priority : null,
             weight: weights[r.priority] || 0, tests: ts.length, status: worst(ts.map(t => t.status)) };
  }).sort((a, b) => b.weight - a.weight);
  const riskTrace = [...riskById.values()].map(r => {
    const ts = tests.filter(t => t.risk.includes(r.id));
    return { id: r.id, title: r.title, likelihood: r.likelihood, impact: r.impact, score: r.score,
             level: riskLevel(r.score, levels), tests: ts.length, status: worst(ts.map(t => t.status)) };
  }).sort((a, b) => (b.score ?? -1) - (a.score ?? -1));

  return {
    risk, requirements, requirementTrace, riskTrace, unscoredRisks, unprioritizedReqs,
    coverage: { order, totalItems: items.length, covered: covered.size, pct: round((covered.size / items.length) * 100, 1), uncovered },
    levels, weights, warnings,
  };
}

// Everything the dashboard needs, in one call. Never throws: planning must not break the report.
function buildPlanning({ report, history, browsers }) {
  try {
    const catalog = loadCatalog();
    if (!catalog) return null;
    const tests = collectTests(report);
    return {
      extrapolation: extrapolate({ history, specCount: tests.length, browsers }),
      prioritization: prioritize(tests, catalog),
    };
  } catch (e) {
    console.warn('Planning section skipped:', e.message);
    return null;
  }
}

module.exports = { loadCatalog, collectTests, extrapolate, prioritize, buildPlanning, riskLevel, stats: { mean, stdev, linearFit } };
