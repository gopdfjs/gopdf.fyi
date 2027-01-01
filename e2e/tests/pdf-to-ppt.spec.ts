import path from "node:path";
import { test, expect } from "@playwright/test";

const PDF_FIXTURE = path.resolve(__dirname, "../fixtures/sample.pdf");

test.describe("PDF to PPT (RFC 0025)", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/en-US/tools/pdf-to-ppt");
  });

  test("loads workbench with drop zone", async ({ page }) => {
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByText(/click to select/i)).toBeVisible();
  });

  test("upload shows page selector and options", async ({ page }) => {
    await page.locator('input[type="file"]').first().setInputFiles(PDF_FIXTURE);
    await expect(page.getByText(/page\(s\) selected/i)).toBeVisible({ timeout: 15_000 });
    await expect(page.getByLabel(/slide size/i)).toBeVisible();
    await expect(page.getByLabel(/layout template/i)).toBeVisible();
  });

  test("zh-CN locale renders translated shell", async ({ page }) => {
    await page.goto("/zh-CN/tools/pdf-to-ppt");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("PowerPoint");
    await expect(page.getByText(/点击选择|click to select/i)).toBeVisible();
  });
});
