# Learn from this Test Suite 🚀

This project automated standard user flows and verified buggy user behaviors on the SauceDemo site using **Playwright** and the **Page Object Model (POM)** pattern.

Here is how you can easily learn from these tests:

---

### 1. **How to Read the Tests (The Structure)**
Open `tests/saucedemo.spec.ts`. All tests follow the simple **AAA (Arrange, Act, Assert)** pattern:
* 🟢 **Arrange (Setup):** Getting the page ready (e.g., logging in via `loginAs('standard')`).
* 🔵 **Act (Action):** Performing user steps (e.g., clicking buttons, sorting dropdowns, filling forms).
* 🔴 **Assert (Verify):** Ensuring the webpage looks or behaves correctly using `expect()`.

---

### 2. **Page Object Model (POM) Design**
Look at the files inside the `page-objects/` folder like `LoginPage.ts`, `InventoryPage.ts`, `CartPage.ts`, and `CheckoutPage.ts`:
* Instead of typing selectors directly in the tests, we group selectors and actions inside **Page Classes**.
* **Why this is awesome:** If the "Add to Cart" button's selector changes in the future, you only update it **once** in the class file, and all your tests will automatically work!

---

### 3. **Smart Parameterization (Loops for Data)**
See the **Sort products** and **Checkout form validation** tests:
* Instead of copy-pasting code 3 times for different fields/criteria, we use a simple JavaScript loop (`for (const item of list)`) to run the same test template with different inputs.
* This keeps your code clean and incredibly easy to maintain.

---

### 4. **Handling Animations & Buggy Personas**
* **Avoiding animation flakiness:** In `page-objects/InventoryPage.ts`, we used `.dispatchEvent('click')` inside the burger menu. This bypasses animation timers and guarantees the click works in all browsers.
* **Asserting Bugs:** Look at `Feature 5` in `tests/saucedemo.spec.ts`. We logged in as buggy users (`problem_user`, `error_user`) and wrote assertions that specifically check for and document their issues (like broken images or blocked checkout steps).

---

### 5. **Automatic Last-Step Screenshots**
See `test.afterEach` in `tests/saucedemo.spec.ts`:
* It automatically captures a screenshot at the final moment of *every* test run and saves it to the `screenshots/` directory, naming it based on the test title and its status (`passed`/`failed`/`timedOut`).
* This helps you immediately see the visual state of the application where any test crashed or completed!

---

### 6. **Bug Registry & Conclusions**
An automated test is truly successful when it documents logical errors and user experience issues. Here are the actual bugs and behavioral quirks identified during the implementation of these suites:

#### 🐞 Bug A: Checkout Permitted with Empty Cart (Feature 3)
* **Description**: Users are able to click the "Checkout" button even if they have zero items in their cart, proceeding all the way to complete a $0.00 purchase.
* **Observation**: In a production store, this would be a severe business logic bug.

#### 🐞 Bug B: Reset App State UI Sync Failure (Feature 4)
* **Description**: When clicking "Reset App State" from the burger menu sidebar, the cart badge disappears, but product card buttons do not revert back from "Remove" to "Add to cart" until the page is refreshed.
* **How our tests solved it**: We trigger the reset and call `page.reload()` to force the UI and state to synchronize correctly.

#### 🐞 Bug C: `error_user` Checkout Blocker (Feature 5)
* **Description**: When logged in as `error_user`, the application blocks typing in the Last Name field. This causes a checkout form validation error on step-one, or makes the final "Finish" button inactive on step-two.
* **Observation**: This is an excellent showcase of how automated tests can dynamically handle, assert, and prove functional blockages on buggy user accounts.

---

### 7. Test Planning: Estimation & Prioritization (ISTQB)

The ISTQB Foundation syllabus (chapter 5, *Managing the Test Activities*) describes how to **estimate** test effort and how to **prioritize** test cases. This project computes them on every CI run and shows them in the **Test planning** section of the [live dashboard](https://mindaugslibietis.github.io/Saucedemo_playwright_autotests/#planning).

**Real data only.** Every number comes either from CI measurements or from the test code itself. Stakeholder decisions (risk scores, requirement priorities) are left empty until the project owner sets them. A ranking that needs them simply doesn't appear before then.

```mermaid
flowchart LR
  T["tests/*.spec.ts<br/>meta(): @REQ / @RISK tags + covers"] --> R[results.json]
  C[test-management/catalog.json] --> P[utils/planning.js]
  H["history.json (CI runs)"] --> P
  R --> P
  P --> S[Dashboard + npm run plan]
```

| File | What it holds |
| :--- | :--- |
| `test-management/catalog.json` | The **test basis**: requirements, product risks and coverage items. Priorities and risk scores are `null` until set. |
| `utils/test-meta.ts` | `meta()` helper that links a test to the catalog |
| `utils/planning.js` | All the maths below (pure functions) |
| `utils/plan.js` | Terminal version of the dashboard section, plus priority-slice runs |

#### 🔗 How a test is linked to the test basis

```ts
test('Complete full successful checkout (Happy Path)',
  meta({ req: ['REQ-CHK-01'], risk: ['RISK-01', 'RISK-02'], covers: ['checkout.totals', 'checkout.finish' /* … */] }),
  async ({ page }) => { /* … */ });
```

* `req` and `risk` become Playwright **tags** (`@REQ-CHK-01`, `@RISK-01`), so you can select tests with `--grep`.
* `covers` becomes a Playwright **annotation**.
* Both are written to `results.json`, where `planning.js` reads them. The test title stays the same, so screenshots and report links keep working.

---

#### 📏 Estimation: Extrapolation

> *ISTQB: estimates are based on measurements from the current project, extended into the future.*

**What we estimate:** how much CI time the suite costs, and how much each new test will add.

**Data:** the duration and number of test runs of earlier CI runs (`history.json`, up to 20 runs). A *test run* is one test in one browser, so 29 tests × 3 browsers = 87 test runs.

**Calculation**, using the 7 CI runs recorded on 2026-12-11 (the dashboard always shows the current values):

1. Time per test run, for every CI run: `duration ÷ test runs`. For example, 100.61 s ÷ 87 = **1.156 s**.
2. Average and spread over all runs: **mean = 1.257 s** and **sample standard deviation (sd) = 0.102 s**.
3. Model for today's suite: 1.257 s × 87 = **≈ 109 s**. The measured runs took 101–122 s.
4. **Extrapolated cost of one more test:** it runs once per browser, so 1.257 s × 3 = **≈ +3.8 s** of CI time (± 0.3 s).

**Ratio or regression.** While every run has the same number of tests, only a rate can be measured, so we use the **ratio** above. Once runs with different suite sizes exist, `planning.js` switches to **linear regression**: `duration ≈ fixed overhead + cost per test run × test runs`. This separates start-up time (browser launch, login) from the per-test cost.

**Caveats:**

* CI runs with 1 worker, so duration grows roughly linearly with test count. Local runs are parallel and much faster, so don't mix them into the same history.
* Retries of failing tests add time and are included in the measurement. That's realistic, but it's also noise.

---

#### 🎯 Prioritization technique 1: Risk-based

> *ISTQB: test execution order is based on the results of risk analysis. Tests covering the most important risks run first.*

* Every product risk in `catalog.json` gets a **likelihood** and an **impact** from 1 to 5, set by the stakeholders. **Risk score = likelihood × impact**, so it ranges from 1 to 25.
* Levels: score **≥ 12 high**, **6–11 medium**, **1–5 low** (`riskLevels` in the catalog).
* A test's priority is the **highest risk score it covers**. Ties are broken by the total of all its risks, then by order in the suite.
* Tests that cover no listed risk go last. Today that's the two "Cancel checkout" tests.

**Status:** no risk has been scored yet. The dashboard therefore shows the **risk register**: each risk, how many tests cover it, and how they did in the latest run. The 5 × 5 risk matrix and the execution order appear once every risk has both values.

---

#### 📋 Prioritization technique 2: Requirements-based

> *ISTQB: test execution order is based on the priorities of the requirements traced back to the corresponding test cases. Requirement priorities are defined by stakeholders.*

* Each requirement gets a **MoSCoW** priority with a weight: **Must = 4, Should = 3, Could = 2, Won't = 1**.
* A test inherits the weight of the **most important requirement it verifies**. All tests for *Must* requirements come before any *Should* test.
* The **traceability table** shows, per requirement, how many tests verify it and how they did in the latest run. A requirement with **0 tests** is flagged as a gap.

**Status:** no priority has been set yet, so the dashboard shows the traceability table only. The execution order appears once every requirement has a priority.

---

#### 🧭 Prioritization technique 3: Coverage-based

> *ISTQB: test execution order is based on coverage. The test with the highest coverage runs first. In "additional coverage" prioritization, each next test is the one that adds the most coverage not yet achieved.*

Code coverage isn't available (SauceDemo is someone else's website), so coverage is measured against **30 functional coverage items**: pages, buttons, form errors and user personas on the real site (`coverageItems` in the catalog). Tests declare what they check with `covers`.

**Algorithm (greedy, additional coverage):**

1. Pick the test that covers the most items not yet covered. Ties go to the test with more items overall.
2. Mark its items as covered, then repeat.
3. Tests that add nothing new go last, ordered by their total coverage.

**Result for this suite:**

* **#1 Happy-path checkout** adds 5 new items → 5 / 30 = **16.7%**.
* **#2 Add/remove on details page** adds 3 → **26.7%**.
* **#3 problem_user login** adds 2 → **33.3%**.
* …
* **80%** after 16 tests. The remaining 13 tests add no *new* item. They still check those items in other ways, which is why they exist.

Six items have no test yet: `login.invalid`, `details.back`, `cart.continue`, `menu.about`, `menu.all-items`, `footer.social`. Each one is a candidate for a new test.

---

#### ⌨️ Try it locally

```bash
npm run plan                                    # extrapolation and the priority orders in the terminal
npm run plan -- --history path/to/history.json  # use the CI history saved from the Pages site
npm run test:risk-high                          # only tests covering a HIGH risk (needs risk scores)
npm run test:must -- --project=chromium         # only tests for Must requirements (needs priorities)
node utils/plan.js --run risk=medium            # risk=high|medium|low, req=Must|Should|Could
```

**To set stakeholder decisions:** fill in `likelihood` / `impact` (1–5) per risk and `priority` (`Must`, `Should`, `Could`, `Won't`) per requirement in `test-management/catalog.json`.

**To add a new test to planning:** give it `meta({ req, risk, covers })` using IDs from `catalog.json`. Unknown IDs are reported as warnings by `npm run plan`.
