### 🎭 Playwright Test Run Summary

* **Run Status:** ❌ FAILED
* **Triggered by:** `MindaugsLibietis` on `main`
* 🔗 **[View Live HTML Report with Screenshots](https://MindaugsLibietis.github.io/SauceDemo-Agent-Sandbox/)**

| Total Tests | Passed ✅ | Failed ❌ | Flaky ⚠️ | Skipped ⏭️ | Duration |
| :---: | :---: | :---: | :---: | :---: | :---: |
| **87** | 85 | 1 | 1 | 0 | 96.52s |

#### 🍕 Test Results Breakdown
```mermaid
pie title Test Pass Rate
    "Passed ✅" : 85
    "Failed ❌" : 1
    "Flaky ⚠️" : 1
```

#### 📊 Trend vs Previous Run
| Metric | Previous | Current | Difference |
| :--- | :---: | :---: | :---: |
| **Total Tests** | 87 | 87 | 0 ➖ |
| **Passed** ✅ | 84 | 85 | +1 🟢 |
| **Failed** ❌ | 1 | 1 | 0 ➖ |
| **Duration** ⏱️ | 98.48s | 96.52s | -1.96s 🟢 |

#### 🧪 Test Actions Matrix (Ordered by Test Actions)

| Test Action / Scenario | Chromium | Firefox | WebKit |
| :--- | :---: | :---: | :---: |
| **login.spec.ts › SauceDemo - Login Tests**<br/>should login successfully as standard_user | ✅ | ✅ | ✅ |
| **login.spec.ts › SauceDemo - Login Tests**<br/>should not be able to login with locked_out_user | ✅ | ✅ | ✅ |
| **login.spec.ts › SauceDemo - Login Tests**<br/>should login successfully as problem_user | ✅ | ✅ | ✅ |
| **login.spec.ts › SauceDemo - Login Tests**<br/>should login successfully as performance_glitch_user | ⚠️ | ✅ | ✅ |
| **login.spec.ts › SauceDemo - Login Tests**<br/>should login successfully as error_user | ✅ | ✅ | ✅ |
| **login.spec.ts › SauceDemo - Login Tests**<br/>should login successfully as visual_user | ✅ | ✅ | ✅ |
| **saucedemo.spec.ts › Feature 1: Inventory & Product Sorting**<br/>View product list default state | ✅ | ✅ | ✅ |
| **saucedemo.spec.ts › Feature 1: Inventory & Product Sorting**<br/>Sort products by different criteria - Name (A to Z) | ✅ | ✅ | ✅ |
| **saucedemo.spec.ts › Feature 1: Inventory & Product Sorting**<br/>Sort products by different criteria - Name (Z to A) | ✅ | ✅ | ✅ |
| **saucedemo.spec.ts › Feature 1: Inventory & Product Sorting**<br/>Sort products by different criteria - Price (low to high) | ✅ | ✅ | ✅ |
| **saucedemo.spec.ts › Feature 1: Inventory & Product Sorting**<br/>Sort products by different criteria - Price (high to low) | ✅ | ✅ | ✅ |
| **saucedemo.spec.ts › Feature 1: Inventory & Product Sorting**<br/>Navigate to Product Details Page | ✅ | ✅ | ✅ |
| **saucedemo.spec.ts › Feature 2: Shopping Cart Management**<br/>Add items to cart from Inventory page | ✅ | ✅ | ✅ |
| **saucedemo.spec.ts › Feature 2: Shopping Cart Management**<br/>Remove item from cart on Inventory page | ✅ | ✅ | ✅ |
| **saucedemo.spec.ts › Feature 2: Shopping Cart Management**<br/>Add and remove items from Product Details page | ✅ | ✅ | ✅ |
| **saucedemo.spec.ts › Feature 2: Shopping Cart Management**<br/>Verify cart contents | ✅ | ✅ | ✅ |
| **saucedemo.spec.ts › Feature 3: Checkout Process**<br/>Complete full successful checkout (Happy Path) | ✅ | ✅ | ✅ |
| **saucedemo.spec.ts › Feature 3: Checkout Process**<br/>Attempt checkout with an empty cart | ✅ | ✅ | ✅ |
| **saucedemo.spec.ts › Feature 3: Checkout Process**<br/>Checkout form validation errors - Error: First Name is required | ✅ | ✅ | ✅ |
| **saucedemo.spec.ts › Feature 3: Checkout Process**<br/>Checkout form validation errors - Error: Last Name is required | ✅ | ✅ | ✅ |
| **saucedemo.spec.ts › Feature 3: Checkout Process**<br/>Checkout form validation errors - Error: Postal Code is required | ✅ | ✅ | ✅ |
| **saucedemo.spec.ts › Feature 3: Checkout Process**<br/>Cancel checkout at Information step | ✅ | ✅ | ✅ |
| **saucedemo.spec.ts › Feature 3: Checkout Process**<br/>Cancel checkout at Overview step | ✅ | ✅ | ✅ |
| **saucedemo.spec.ts › Feature 4: Application Menu & State**<br/>Reset App State clears the cart | ✅ | ✅ | ✅ |
| **saucedemo.spec.ts › Feature 4: Application Menu & State**<br/>Log out from side menu | ✅ | ✅ | ✅ |
| **saucedemo.spec.ts › Feature 5: Persona Specific Bugs & Edge Cases**<br/>Problem user image display issue | ❌ | ✅ | ✅ |
| **saucedemo.spec.ts › Feature 5: Persona Specific Bugs & Edge Cases**<br/>Error user cannot finish checkout | ✅ | ✅ | ✅ |
| **shopping.spec.ts › SauceDemo - Shopping & Checkout Flow Tests**<br/>should login as standard_user and add item to cart | ✅ | ✅ | ✅ |
| **shopping.spec.ts › SauceDemo - Shopping & Checkout Flow Tests**<br/>should complete standard user checkout flow from inventory | ✅ | ✅ | ✅ |

#### 🔍 Failed Tests Details

<details>
<summary><b>1. [chromium] login.spec.ts › SauceDemo - Login Tests > should login successfully as performance_glitch_user</b></summary>

```
Error: expect(locator).toHaveText(expected) failed

Locator: locator('.title')
Expected: "Products"
Timeout: 5000ms
Error: element(s) not found

Call log:
  - Expect "toHaveText" with timeout 5000ms
  - waiting for locator('.title')

```

</details>

<details>
<summary><b>2. [chromium] saucedemo.spec.ts › Feature 5: Persona Specific Bugs & Edge Cases > Problem user image display issue</b></summary>

```
Error: expect(received).toBeGreaterThan(expected)

Expected: > 0
Received:   0
Error: expect(received).toBeGreaterThan(expected)

Expected: > 0
Received:   0
Error: expect(received).toBeGreaterThan(expected)

Expected: > 0
Received:   0
```

</details>

