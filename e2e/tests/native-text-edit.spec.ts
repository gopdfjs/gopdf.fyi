import path from "node:path";
import { test, expect } from "@playwright/test";

const PDF_FIXTURE = path.resolve(__dirname, "../fixtures/sample.pdf");

test.describe("Native Text Edit (RFC 0032)", () => {
  test("loads editor shell", async ({ page }) => {
    await page.goto("/en-US/tools/native-text-edit");
    await expect(page.getByRole("heading", { level: 1, name: /edit pdf text/i })).toBeVisible();
    await expect(page.getByText(/click to select/i)).toBeVisible();
  });

  test("upload scans text runs and shows overlays", async ({ page }) => {
    await page.goto("/en-US/tools/native-text-edit");
    await page.locator('input[type="file"]').first().setInputFiles(PDF_FIXTURE);
    await expect(page.getByText(/page 1 of/i)).toBeVisible({ timeout: 30_000 });
    await expect(page.locator("canvas")).toBeVisible();
    await expect(page.locator("button.absolute").first()).toBeVisible();
  });

  test("zh-CN locale renders translated shell", async ({ page }) => {
    await page.goto("/zh-CN/tools/native-text-edit");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("文本");
  });

  test("edit text run and download edited PDF", async ({ page }) => {
    await page.goto("/en-US/tools/native-text-edit");
    await page.locator('input[type="file"]').first().setInputFiles(PDF_FIXTURE);
    await expect(page.getByText(/page 1 of/i)).toBeVisible({ timeout: 30_000 });

    const overlay = page.locator("button.absolute").first();
    await expect(overlay).toBeVisible();
    await overlay.click();

    const editor = page.getByRole("textbox", { name: /edit selected text/i });
    await expect(editor).toBeVisible();
    await editor.fill("E2E edited line");

    await page.getByRole("button", { name: /save change/i }).click();
    await expect(page.getByText(/1 edit\(s\) ready/i)).toBeVisible();

    await page.getByRole("button", { name: /apply edits & download/i }).click();
    await expect(page.getByRole("button", { name: /download edited pdf/i })).toBeVisible({
      timeout: 30_000,
    });

    const downloadPromise = page.waitForEvent("download");
    await page.getByRole("button", { name: /download edited pdf/i }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(/-edited\.pdf$/i);
  });
});
