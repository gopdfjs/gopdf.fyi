const fs = require('fs');
const path = require('path');

const slug = process.argv[2];
if (!slug) {
  console.error('Usage: node scaffold_test.js <tool-slug>');
  process.exit(1);
}

const template = `import { test, expect } from "@playwright/test";
import path from "path";

test.describe("${slug} Tool Flow", () => {
    test.beforeEach(async ({ page }) => {
        // Use a default locale for testing
        await page.goto("/en-US/tools/${slug}");
    });

    test("should load and render correctly", async ({ page }) => {
        // 1. Verify Shell elements
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
        
        // 2. Wait for common components (e.g. DropZone)
        await expect(page.getByText(/click to select/i)).toBeVisible();
    });
});
`;

const projectRoot = path.resolve(__dirname, '../../../../');
const targetPath = path.join(projectRoot, 'e2e/tests', `${slug}.spec.ts`);

if (fs.existsSync(targetPath)) {
  console.error(`Error: Test file already exists at ${targetPath}`);
  process.exit(1);
}

fs.writeFileSync(targetPath, template);
console.log(`Successfully scaffolded: ${targetPath}`);
