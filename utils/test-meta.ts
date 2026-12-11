// Links a test to the test basis in test-management/catalog.json (ISTQB prioritization).
//
//   test('title', meta({ req: ['REQ-CHK-01'], risk: ['RISK-01'], covers: ['checkout.finish'] }), async ({ page }) => { ... });
//
// - req / risk become Playwright tags (@REQ-CHK-01, @RISK-01), so `--grep @RISK-01` selects them.
// - covers becomes a 'covers' annotation listing the coverage items the test checks.
// Both end up in playwright-report/results.json, where utils/planning.js reads them.
import type { TestDetails } from '@playwright/test';

export function meta({ req = [], risk = [], covers = [] }: { req?: string[]; risk?: string[]; covers?: string[] }): TestDetails {
  return {
    tag: [...req, ...risk].map(id => `@${id}`),
    annotation: covers.length ? [{ type: 'covers', description: covers.join(', ') }] : [],
  };
}
