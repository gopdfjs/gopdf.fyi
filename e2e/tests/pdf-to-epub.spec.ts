import path from "node:path";
import { test, expect } from "@playwright/test";

const PDF_FIXTURE = path.resolve(__dirname, "../fixtures/sample.pdf");

test.describe("PDF to EPUB (RFC 0034)", () => {
  test("loads metadata form", async ({ page }) => {
    await page.goto("/en-US/tools/pdf-to-epub");
    await expect(page.getByRole("heading", { level: 1, name: /pdf to epub/i })).toBeVisible();
    await expect(page.getByText(/click to select/i)).toBeVisible();
  });

  test("zh-CN locale renders translated shell", async ({ page }) => {
    await page.goto("/zh-CN/tools/pdf-to-epub");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("EPUB");
  });

  test("upload and convert produces epub download", async ({ page }) => {
    await page.goto("/en-US/tools/pdf-to-epub");
    await page.locator('input[type="file"]').first().setInputFiles(PDF_FIXTURE);

    await page.getByLabel(/book title/i).fill("E2E Book");
    await page.getByLabel(/author/i).fill("E2E Author");
    await page.getByRole("button", { name: /convert to epub/i }).click();

    await expect(page.getByText(/epub created successfully/i)).toBeVisible({ timeout: 30_000 });

    const downloadPromise = page.waitForEvent("download");
    await page.getByRole("button", { name: /download epub/i }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(/\.epub$/i);
  });
});
