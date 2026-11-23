---
name: Playwright E2E Suite Management
description: Standard workflow for adding and maintaining end-to-end tests for the PDF platform.
---

# Overview

End-to-end tests for the GoPDF monorepo are located in the `e2e/` package. They use **Playwright** to verify critical user journeys across all supported locales.

# Directory Structure

| Path | Purpose |
|---|---|
| `e2e/tests/` | Playwright test files (`*.spec.ts`) |
| `e2e/fixtures/` | Reusable test files (e.g., `sample.pdf`) |
| `e2e/playwright.config.ts` | Global configuration and webServer setup |

# Workflow: Adding a New Test

## 1. Create the spec file
Follow the naming convention: `e2e/tests/<tool-slug>.spec.ts`.

## 2. Use the standard boilerplate
Ensure the test handles the **locale prefix** and waits for the **editor ready state**.

```typescript
import { test, expect } from "@playwright/test";
import path from "path";

test.describe("My Tool Flow", () => {
    test.beforeEach(async ({ page }) => {
        // Use a default locale for testing basic functionality
        await page.goto("/en-US/tools/my-tool-slug");
    });

    test("should load and render correctly", async ({ page }) => {
        // 1. Verify Shell elements
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
        
        // 2. Wait for common components (e.g. DropZone)
        await expect(page.getByText(/click to select/i)).toBeVisible();
    });
});
```

## 3. Handling Fabric.js (PDF Editor)
When testing tools that use the Fabric.js canvas (like `edit`, `rotate`, `crop`), you **MUST** wait for the editor to be ready. Tool buttons are disabled until `isReady` is true in the UI.

```typescript
// Playwright automatically waits for click() to be enabled, but explicit checks help stability
const toolBtn = page.getByRole("button", { name: /rect/i });
await expect(toolBtn).toBeEnabled({ timeout: 15_000 });
await toolBtn.click();
```

## 4. Using the PDF Fixture
The `e2e/fixtures/sample.pdf` is available for any upload tests.

```typescript
async function uploadPdf(page: Page) {
    const fileChooserPromise = page.waitForEvent("filechooser");
    await page.getByText(/click to select/i).click();
    const fileChooser = await fileChooserPromise;
    await fileChooser.setFiles(path.join(__dirname, "../fixtures/sample.pdf"));
}
```

# Best Practices

> [!IMPORTANT]
> **Avoid Strict Mode Violations**: Some tool labels (like "Select") might be used by multiple buttons (e.g., "Delete selected" contains "Select"). Use `exact: true` or unique role names.
> `await page.getByRole("button", { name: "Select", exact: true })`

> [!TIP]
> **Locale Testing**: Core flows should be verified in English (`en-US`), but the `smoke.spec.ts` ensures other tool routes are reachable. Avoid hardcoding English-specific text roles if testing multiple locales; use `data-testid` where possible.

# Running Tests

```bash
# // turbo
pnpm turbo run test:e2e
```

To run a specific file with UI mode:
```bash
cd e2e && npx playwright test tests/my-tool.spec.ts --ui
```
