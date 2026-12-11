#!/usr/bin/env node
// Deterministic merge gate for agent-written tests. No LLM judgement here: the same
// inputs always give the same verdict. The workflow copies this file out of the repo
// before applying the agent's patch, so the agent can't change its own judge.
//
//   node gate.js paths   <baseRef>                  -> checks which files the agent touched
//   node gate.js results <baseline.json> <head.json> <repeat.json> <out.md>
//
// Exit code 0 = pass, 1 = fail. A human-readable report goes to stdout / out.md.
const { execSync } = require('child_process');
const fs = require('fs');

const fail = [];
const notes = [];

function sh(cmd, quiet = false) {
  return execSync(cmd, { encoding: 'utf8', stdio: ['ignore', 'pipe', quiet ? 'ignore' : 'inherit'] }).trim();
}

// ---------- paths: what is the agent allowed to change? ----------
function checkPaths(baseRef) {
  const rows = sh(`git diff --numstat --no-renames ${baseRef}...HEAD`).split('\n').filter(Boolean);
  const existed = f => {
    try { sh(`git cat-file -e ${baseRef}:"${f}"`, true); return true; } catch { return false; }
  };
  for (const row of rows) {
    const [add, del, file] = row.split('\t');
    const isNew = !existed(file);
    if (file.startsWith('tests/agent/') && file.endsWith('.spec.ts')) {
      if (!isNew && del !== '0') fail.push(`\`${file}\`: earlier agent tests may only be added to, not changed (${del} lines removed).`);
    } else if (file.startsWith('page-objects/') && file.endsWith('.ts')) {
      if (!isNew && del !== '0') fail.push(`\`${file}\`: page objects may only gain new members, not change existing ones (${del} lines removed).`);
    } else if (file === 'test-management/catalog.json') {
      checkCatalog(baseRef);
    } else {
      fail.push(`\`${file}\`: outside the agent's allowed paths (tests/agent/, page-objects/, test-management/catalog.json).`);
    }
    notes.push(`${isNew ? 'new' : 'changed'} \`${file}\` (+${add} / -${del})`);
  }
  if (rows.length === 0) fail.push('The agent made no changes.');
}

// The catalog may gain entries, but existing entries must stay byte-identical and new ones
// must leave stakeholder decisions (priority, likelihood, impact) empty: those are the owner's call.
function checkCatalog(baseRef) {
  const before = JSON.parse(sh(`git show ${baseRef}:test-management/catalog.json`));
  const after = JSON.parse(fs.readFileSync('test-management/catalog.json', 'utf8'));
  for (const key of Object.keys(before)) {
    const b = before[key], a = after[key];
    if (Array.isArray(b)) {
      const byId = new Map((a || []).map(x => [x.id, x]));
      for (const item of b) {
        if (JSON.stringify(byId.get(item.id)) !== JSON.stringify(item)) fail.push(`catalog: existing ${key} entry \`${item.id}\` was changed or removed.`);
      }
      const old = new Set(b.map(x => x.id));
      for (const item of a || []) {
        if (old.has(item.id)) continue;
        for (const k of ['priority', 'likelihood', 'impact']) {
          if (k in item && item[k] !== null) fail.push(`catalog: new entry \`${item.id}\` sets \`${k}\`; stakeholder values must stay null.`);
        }
      }
    } else if (JSON.stringify(a) !== JSON.stringify(b)) {
      fail.push(`catalog: top-level \`${key}\` was changed.`);
    }
  }
}

// ---------- results: does the suite still behave, and are the new tests solid? ----------
// Flattens a Playwright JSON report into { id -> { statuses[], tags[], covers[] } }.
// id = project | file | describe › title. Repeats (--repeat-each) share an id.
function flatten(report) {
  const out = new Map();
  // depth 0 is the file itself (its title is the path, with OS-specific slashes); deeper = describe().
  const walk = (suite, path, depth) => {
    const here = depth > 0 && suite.title ? [...path, suite.title] : path;
    for (const spec of suite.specs || []) {
      for (const t of spec.tests) {
        const id = [t.projectName, spec.file, [...here, spec.title].join(' › ')].join(' | ');
        const entry = out.get(id) || { statuses: [], tags: (spec.tags || []).map(x => x.replace(/^@/, '')), covers: [] };
        entry.statuses.push(t.status); // expected | unexpected | flaky | skipped
        for (const a of t.annotations || []) if (a.type === 'covers') entry.covers.push(a.description);
        out.set(id, entry);
      }
    }
    for (const s of suite.suites || []) walk(s, here, depth + 1);
  };
  for (const s of report.suites || []) walk(s, [], 0);
  return out;
}

function checkResults(baselinePath, headPath, repeatPath) {
  const read = p => JSON.parse(fs.readFileSync(p, 'utf8'));
  const base = flatten(read(baselinePath));
  const head = flatten(read(headPath));
  const repeat = flatten(read(repeatPath));
  const failing = m => new Set([...m].filter(([, v]) => v.statuses.includes('unexpected')).map(([k]) => k));

  // 1. Nothing that passed on main may fail now (the known persona-bug failures are tolerated).
  const baseFail = failing(base);
  for (const id of failing(head)) {
    if (base.has(id) && !baseFail.has(id)) fail.push(`Regression: \`${id}\` passes on main but fails with the agent's change.`);
  }
  // 2. No existing test may disappear.
  for (const id of base.keys()) if (!head.has(id)) fail.push(`Existing test disappeared: \`${id}\`.`);

  // 3. Every new test: tagged, passes in every browser, 3 out of 3 runs, no retries.
  const newIds = [...head.keys()].filter(id => !base.has(id));
  if (newIds.length === 0) fail.push('No new tests were found in the run.');
  if (newIds.length > 9) fail.push(`Too many new tests (${newIds.length / 3} across 3 browsers); the limit is 3 per run.`);
  for (const id of newIds) {
    const h = head.get(id);
    if (!h.tags.some(t => t.startsWith('REQ-'))) fail.push(`\`${id}\` has no @REQ-* tag (use meta() from utils/test-meta).`);
    if (h.covers.length === 0) fail.push(`\`${id}\` has no 'covers' annotation.`);
    const r = repeat.get(id);
    const passes = r ? r.statuses.filter(s => s === 'expected').length : 0;
    if (!r || passes < 3 || r.statuses.some(s => s !== 'expected')) {
      fail.push(`Not stable: \`${id}\` passed ${passes}/${r ? r.statuses.length : 0} repeat runs (needs 3/3, no retries).`);
    } else {
      notes.push(`stable 3/3: \`${id}\``);
    }
  }
}

const [mode, ...args] = process.argv.slice(2);
if (mode === 'paths') checkPaths(args[0]);
else if (mode === 'results') checkResults(args[0], args[1], args[2]);
else { console.error('usage: gate.js paths <baseRef> | results <baseline> <head> <repeat> [out.md]'); process.exit(2); }

const report = [
  `### Gate: ${mode} — ${fail.length ? '❌ FAIL' : '✅ PASS'}`,
  ...fail.map(f => `- ❌ ${f}`),
  ...notes.map(n => `- ${n}`),
  '',
].join('\n');
console.log(report);
const out = mode === 'results' ? args[3] : args[1];
if (out) fs.appendFileSync(out, report + '\n');
process.exit(fail.length ? 1 : 0);
