const fs = require('fs');
const path = require('path');
const { buildDashboardHtml, BROWSERS } = require('./dashboard-html');
const { buildPlanning } = require('./planning');

// How many past runs the dashboard trend keeps.
const HISTORY_LIMIT = 20;

const reportPath = path.join(__dirname, '../playwright-report/results.json');
const historyPath = path.join(__dirname, '../playwright-report/history.json');
const outputPath = path.join(__dirname, '../playwright-report/summary.md');
const dashboardPath = path.join(__dirname, '../playwright-report/dashboard.html');

try {
  if (!fs.existsSync(reportPath)) {
    console.error('Error: results.json not found at ' + reportPath);
    process.exit(1);
  }

  const rawData = fs.readFileSync(reportPath, 'utf8');
  const data = JSON.parse(rawData);

  const stats = data.stats || {};
  const durationSec = ((stats.duration || 0) / 1000).toFixed(2);
  const passed = stats.expected || 0;
  const failed = stats.unexpected || 0;
  const flaky = stats.flaky || 0;
  const skipped = stats.skipped || 0;
  const total = passed + failed + flaky + skipped;

  const statusEmoji = failed > 0 ? '❌ FAILED' : '✅ PASSED';

  const repo = process.env.GITHUB_REPOSITORY;
  let liveReportLink = '';
  if (repo) {
    const [owner, repoName] = repo.split('/');
    const pagesUrl = `https://${owner}.github.io/${repoName}/`;
    liveReportLink = `\n* 🔗 **[View Live HTML Report with Screenshots](${pagesUrl})**`;
  }

  // 1. Previous Run Comparison
  // history.json used to hold a single run object; it is now a list of runs (oldest first).
  let history = [];
  if (fs.existsSync(historyPath)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(historyPath, 'utf8'));
      history = (Array.isArray(parsed) ? parsed : [parsed]).filter(h => h && typeof h.total === 'number');
    } catch (e) {
      console.warn('Could not parse history.json', e);
    }
  }
  const historyData = history.length ? history[history.length - 1] : null;

  let trendTable = '';
  if (historyData) {
    const diffTotal = total - (historyData.total || 0);
    const diffPassed = passed - (historyData.passed || 0);
    const diffFailed = failed - (historyData.failed || 0);
    const diffDuration = (parseFloat(durationSec) - parseFloat(historyData.durationSec || 0)).toFixed(2);

    const formatDiff = (num, lowerIsBetter = false) => {
      if (num === 0) return '0 ➖';
      const sign = num > 0 ? `+${num}` : `${num}`;
      return (lowerIsBetter ? num < 0 : num > 0) ? `${sign} 🟢` : `${sign} 🔴`;
    };

    trendTable = `#### 📊 Trend vs Previous Run
| Metric | Previous | Current | Difference |
| :--- | :---: | :---: | :---: |
| **Total Tests** | ${historyData.total || 0} | ${total} | ${formatDiff(diffTotal)} |
| **Passed** ✅ | ${historyData.passed || 0} | ${passed} | ${formatDiff(diffPassed)} |
| **Failed** ❌ | ${historyData.failed || 0} | ${failed} | ${formatDiff(diffFailed, true)} |
| **Duration** ⏱️ | ${historyData.durationSec || 0}s | ${durationSec}s | ${diffDuration > 0 ? `+${diffDuration}s 🟡` : `${diffDuration}s 🟢`} |

`;
  }

  // Save current run stats for future comparison
  const serverUrl = process.env.GITHUB_SERVER_URL || 'https://github.com';
  const currentRunInfo = {
    timestamp: new Date().toISOString(),
    total,
    passed,
    failed,
    flaky,
    skipped,
    durationSec,
    branch: process.env.GITHUB_REF_NAME || null,
    sha: process.env.GITHUB_SHA || null,
    runUrl: repo && process.env.GITHUB_RUN_ID ? `${serverUrl}/${repo}/actions/runs/${process.env.GITHUB_RUN_ID}` : null
  };
  const newHistory = [...history, currentRunInfo].slice(-HISTORY_LIMIT);
  fs.writeFileSync(historyPath, JSON.stringify(newHistory, null, 2), 'utf8');

  // 2. Mermaid Pie Chart ("Pizza" Chart)
  let pieChart = `#### 🍕 Test Results Breakdown
\`\`\`mermaid
pie title Test Pass Rate
`;
  if (passed > 0) pieChart += `    "Passed ✅" : ${passed}\n`;
  if (failed > 0) pieChart += `    "Failed ❌" : ${failed}\n`;
  if (flaky > 0) pieChart += `    "Flaky ⚠️" : ${flaky}\n`;
  if (skipped > 0) pieChart += `    "Skipped ⏭️" : ${skipped}\n`;
  pieChart += `\`\`\`\n\n`;

  // 3. Collect Test Actions Matrix across Browsers
  const testMatrix = new Map();
  const failures = [];
  // Raw per-browser statuses for the dashboard (the Markdown table uses icons).
  const normalizeStatus = (status) => ({ expected: 'passed', unexpected: 'failed' }[status] || status);

  function getStatusIcon(status) {
    switch (status) {
      case 'expected':
      case 'passed':
        return '✅';
      case 'unexpected':
      case 'failed':
        return '❌';
      case 'flaky':
        return '⚠️';
      case 'skipped':
        return '⏭️';
      default:
        return '❓';
    }
  }

  function processSuite(suite, parentSuiteTitle = '') {
    const currentSuiteTitle = suite.title
      ? (parentSuiteTitle ? `${parentSuiteTitle} › ${suite.title}` : suite.title)
      : parentSuiteTitle;

    if (suite.specs) {
      for (const spec of suite.specs) {
        const specTitle = spec.title;
        const key = `${currentSuiteTitle} > ${specTitle}`;

        if (!testMatrix.has(key)) {
          testMatrix.set(key, {
            title: specTitle,
            suite: currentSuiteTitle,
            projects: {},
            results: {}
          });
        }

        const specEntry = testMatrix.get(key);

        for (const test of spec.tests) {
          const projName = (test.projectName || 'default').toLowerCase();
          const testStatus = test.status || (test.results && test.results[0] ? test.results[0].status : 'unknown');
          specEntry.projects[projName] = getStatusIcon(testStatus);
          specEntry.results[projName] = normalizeStatus(testStatus);

          if (test.status === 'unexpected' || (test.results && test.results.some(r => r.status === 'failed'))) {
            const errors = test.results
              ? test.results
                  .map(r => r.error?.message)
                  .filter(Boolean)
                  .join('\n')
              : '';
            failures.push({
              status: normalizeStatus(testStatus),
              title: `[${test.projectName}] ${currentSuiteTitle ? currentSuiteTitle + ' > ' : ''}${specTitle}`,
              error: errors || 'Unknown execution error'
            });
          }
        }
      }
    }

    if (suite.suites) {
      for (const subSuite of suite.suites) {
        processSuite(subSuite, currentSuiteTitle);
      }
    }
  }

  if (data.suites) {
    data.suites.forEach(s => processSuite(s));
  }

  // Build Matrix Table grouped by Suite
  let matrixTable = `#### 🧪 Test Actions Matrix (Ordered by Test Actions)

| Test Action / Scenario | Chromium | Firefox | WebKit |
| :--- | :---: | :---: | :---: |
`;

  testMatrix.forEach((entry) => {
    const chromeStatus = entry.projects['chromium'] || '➖';
    const firefoxStatus = entry.projects['firefox'] || '➖';
    const webkitStatus = entry.projects['webkit'] || '➖';
    const cleanSuite = entry.suite.replace(/^tests[/\\][^›]+\s*›\s*/, '');
    const displayTitle = cleanSuite ? `**${cleanSuite}**<br/>${entry.title}` : entry.title;
    matrixTable += `| ${displayTitle} | ${chromeStatus} | ${firefoxStatus} | ${webkitStatus} |\n`;
  });

  matrixTable += `\n`;

  // Build Final Markdown Output
  let markdown = `### 🎭 Playwright Test Run Summary

* **Run Status:** ${statusEmoji}
* **Triggered by:** \`${process.env.GITHUB_TRIGGERING_ACTOR || 'CI System'}\` on \`${process.env.GITHUB_REF_NAME || 'branch'}\`${liveReportLink}

| Total Tests | Passed ✅ | Failed ❌ | Flaky ⚠️ | Skipped ⏭️ | Duration |
| :---: | :---: | :---: | :---: | :---: | :---: |
| **${total}** | ${passed} | ${failed} | ${flaky} | ${skipped} | ${durationSec}s |

${pieChart}${trendTable}${matrixTable}`;

  if (failures.length > 0) {
    markdown += `#### 🔍 Failed Tests Details\n\n`;
    failures.forEach((failure, index) => {
      const cleanError = failure.error.replace(/[\u001b\u009b][[()#;?]*(?:[0-9]{1,4}(?:;[0-9]{0,4})*)?[0-9A-ORZcf-nqry=><]/g, '');
      markdown += `<details>
<summary><b>${index + 1}. ${failure.title}</b></summary>

\`\`\`
${cleanError}
\`\`\`

</details>\n\n`;
    });
  } else {
    markdown += `🎉 **All tests passed successfully!**\n`;
  }

  fs.writeFileSync(outputPath, markdown, 'utf8');
  console.log('Markdown summary successfully created at ' + outputPath);

  // Dashboard page for GitHub Pages. The workflow serves it at the site root
  // and moves the Playwright HTML report to ./report/.
  const stripAnsi = (text) => text.replace(/[\u001b\u009b][[()#;?]*(?:[0-9]{1,4}(?:;[0-9]{0,4})*)?[0-9A-ORZcf-nqry=><]/g, '');
  const dashboardTests = [...testMatrix.values()].map(entry => {
    // Suite path looks like "login.spec.ts › SauceDemo - Login Tests".
    const [file, ...rest] = entry.suite.split(' › ');
    return { file, group: rest.join(' › '), title: entry.title, results: entry.results };
  });
  const dashboardFailures = failures.map(f => ({
    title: (f.status === 'flaky' ? '(flaky) ' : '') + f.title,
    error: stripAnsi(f.error)
  }));
  const html = buildDashboardHtml({
    run: currentRunInfo,
    history: newHistory,
    tests: dashboardTests,
    failures: dashboardFailures,
    reportHref: process.env.DASHBOARD_REPORT_HREF || 'report/index.html',
    // Per-repo identity; unset values fall back to the curated suite's defaults.
    site: {
      url: process.env.DASHBOARD_SITE_URL,
      heading: process.env.DASHBOARD_HEADING,
      title: process.env.DASHBOARD_TITLE,
      ogTitle: process.env.DASHBOARD_OG_TITLE,
      description: process.env.DASHBOARD_DESCRIPTION,
      companion: process.env.DASHBOARD_COMPANION_URL
        ? { href: process.env.DASHBOARD_COMPANION_URL, label: process.env.DASHBOARD_COMPANION_LABEL }
        : null
    },
    // ISTQB estimation & prioritization; null (section hidden) if it cannot be computed.
    planning: buildPlanning({ report: data, history: newHistory, browsers: BROWSERS.length })
  });
  fs.writeFileSync(dashboardPath, html, 'utf8');
  console.log('Dashboard successfully created at ' + dashboardPath);
} catch (error) {
  console.error('Failed to generate markdown summary:', error);
  process.exit(1);
}
