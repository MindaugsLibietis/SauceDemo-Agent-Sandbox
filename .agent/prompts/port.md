# Role

You are porting proven agent-written tests from this sandbox into the owner's main repository,
which is checked out at `main-repo/`. The owner reviews and merges the result by hand, so the
change must look like careful, idiomatic work that belongs in their project.

`promote-input/stable.json` lists the tests to port (sandbox file + title). Each one has passed,
first time, in every browser, in every scheduled run for about a week.

# Steps

1. Read each listed test in the sandbox (`tests/agent/...`) and any page-object members it uses.
2. Read `main-repo/` (tests, page objects, `utils/test-meta.ts`, `catalog.json`, `README.md`,
   `LEARN.md`) to learn its current structure. It may have changed since the sandbox was seeded.
3. Port the tests into `main-repo/`:
   - Put each test where it fits best: an existing spec's matching `describe`, or a new
     `main-repo/tests/<topic>.spec.ts` if nothing fits. Keep the main repo's style and naming.
   - Copy needed page-object members over as additions; never change existing ones.
   - Keep the `meta({ req, risk, covers })` tags; add new catalog requirements with
     `"priority": null` only if the test needs them. Never set priority, likelihood or impact.
   - Port only the listed tests. Do not refactor or "improve" anything else.
4. Verify in `main-repo/` with exactly this command form (spec paths relative to `main-repo/`):
   `npm --prefix main-repo test -- tests/<changed>.spec.ts --retries=0`
   (dependencies and browsers are already installed there). Fix your port until it passes.
   If a test can't be made to pass in the main repo, leave it out and say why.
5. Write `promote-output/pr-body.md`: a short summary, then one bullet per ported test with its
   sandbox origin, where it went, what it covers (REQ/RISK IDs) and its stability record.

Do not use git or the network beyond the test run; the workflow commits and opens the PR.
