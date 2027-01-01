import path from "node:path";
import { test, expect } from "@playwright/test";

const PDF_FIXTURE = path.resolve(__dirname, "../fixtures/sample.pdf");

test.describe("Redact PDF (RFC 0026)", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/en-US/tools/redact");
  });

  test("loads workbench with drop zone", async ({ page }) => {
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByText(/click to select/i)).toBeVisible();
  });

  test("upload shows canvas and pattern panel", async ({ page }) => {
    await page.locator('input[type="file"]').first().setInputFiles(PDF_FIXTURE);
    await expect(page.getByText(/auto-detect patterns/i)).toBeVisible({ timeout: 15_000 });
    await expect(page.locator("canvas").first()).toBeVisible();
  });

  test("zh-CN locale renders translated shell", async ({ page }) => {
    await page.goto("/zh-CN/tools/redact");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("涂黑");
    await expect(page.getByText(/点击选择|click to select/i)).toBeVisible();
  });
});
