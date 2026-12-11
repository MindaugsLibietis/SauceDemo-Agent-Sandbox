#!/usr/bin/env node
// Picks agent tests that are ready to offer to the main repo.
//
//   node promote-select.js <runsDir> <mainRepoTestsDir> <out.json>
//
// <runsDir> holds one sub-folder per scheduled explore run, each with the baseline
// results.json that run produced on main (downloaded by promote.yml).
// A test is "stable" when it lives under tests/agent/, appears in at least MIN_RUNS of
// those runs, and had status 'expected' (passed first time, no retry) in every browser
// in every one of them. Tests whose title already appears in the main repo are skipped.
const fs = require('fs');
const path = require('path');

const MIN_RUNS = Number(process.env.MIN_RUNS || 12); // 7 days x 2 runs, allowing 2 missed
const [runsDir, mainTestsDir, outFile] = process.argv.slice(2);

const stats = new Map(); // key "file › title" -> { runs: Set, bad: number }
const runs = fs.readdirSync(runsDir).filter(d => fs.existsSync(path.join(runsDir, d, 'results.json')));

for (const run of runs) {
  const report = JSON.parse(fs.readFileSync(path.join(runsDir, run, 'results.json'), 'utf8'));
  // depth 0 is the file itself (its title is the path, with OS-specific slashes); deeper = describe().
  const walk = (suite, trail, depth) => {
    const here = depth > 0 && suite.title ? [...trail, suite.title] : trail;
    for (const spec of suite.specs || []) {
      if (!spec.file.replace(/\\/g, '/').startsWith('agent/')) continue;
      const key = `tests/${spec.file.replace(/\\/g, '/')} › ${[...here, spec.title].join(' › ')}`;
      const s = stats.get(key) || { file: `tests/${spec.file.replace(/\\/g, '/')}`, title: spec.title, runs: new Set(), bad: 0 };
      s.runs.add(run);
      for (const t of spec.tests) if (t.status !== 'expected') s.bad++;
      stats.set(key, s);
    }
    for (const child of suite.suites || []) walk(child, here, depth + 1);
  };
  for (const s of report.suites || []) walk(s, [], 0);
}

// Plain-text search of the main repo's tests for an identical title (already promoted).
const mainText = [];
const collect = dir => {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) collect(p);
    else if (e.name.endsWith('.ts')) mainText.push(fs.readFileSync(p, 'utf8'));
  }
};
if (fs.existsSync(mainTestsDir)) collect(mainTestsDir);
const inMain = title => mainText.some(t => t.includes(title));

const stable = [];
for (const [key, s] of stats) {
  const ok = s.runs.size >= MIN_RUNS && s.bad === 0 && !inMain(s.title);
  console.log(`${ok ? 'PROMOTE' : 'skip   '} ${key} — ${s.runs.size}/${runs.length} runs, ${s.bad} non-clean results${inMain(s.title) ? ', already in main' : ''}`);
  if (ok) stable.push({ file: s.file, title: s.title, runs: s.runs.size });
}
fs.writeFileSync(outFile, JSON.stringify({ runsConsidered: runs.length, minRuns: MIN_RUNS, stable }, null, 2));
console.log(`\n${stable.length} test(s) ready for promotion out of ${runs.length} runs considered.`);
