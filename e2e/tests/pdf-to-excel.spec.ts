import path from "node:path";
import { test, expect } from "@playwright/test";

const PDF_FIXTURE = path.resolve(__dirname, "../fixtures/sample.pdf");

test.describe("PDF to Excel (RFC 0024)", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/en-US/tools/pdf-to-excel");
  });

  test("loads workbench with drop zone", async ({ page }) => {
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByText(/click to select/i)).toBeVisible();
  });

  test("upload scans PDF and shows refinement panel", async ({ page }) => {
    await page.locator('input[type="file"]').first().setInputFiles(PDF_FIXTURE);
    await expect(page.getByText(/table\(s\) detected|refinement/i)).toBeVisible({ timeout: 30_000 });
    await expect(page.getByLabel(/format/i)).toBeVisible();
    await expect(page.getByLabel(/sheets/i)).toBeVisible();
  });

  test("zh-CN locale renders translated shell", async ({ page }) => {
    await page.goto("/zh-CN/tools/pdf-to-excel");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Excel");
    await expect(page.getByText(/点击选择|click to select/i)).toBeVisible();
  });
});
