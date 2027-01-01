import fs from "node:fs";
import path from "node:path";
import { test, expect } from "@playwright/test";
import { PDFDocument } from "pdf-lib";

const PDF_FIXTURE = path.resolve(__dirname, "../fixtures/sample.pdf");

test.describe("Halve PDF (RFC 0029)", () => {
  test("loads workbench with drop zone", async ({ page }) => {
    await page.goto("/en-US/tools/halve");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(/halve pdf/i);
    await expect(page.getByText(/click to select/i)).toBeVisible();
  });

  test("uploads PDF, adjusts orientation and cut line, and downloads doubled pages", async ({
    page,
  }) => {
    const inputBytes = fs.readFileSync(PDF_FIXTURE);
    const inputDoc = await PDFDocument.load(inputBytes);
    const inputPageCount = inputDoc.getPageCount();

    await page.goto("/en-US/tools/halve");
    await page.locator('input[type="file"]').first().setInputFiles(PDF_FIXTURE);

    await page.getByRole("button", { name: /horizontal/i }).click();
    await page.getByRole("button", { name: /vertical/i }).click();

    const slider = page.locator('input[type="range"]');
    await slider.fill("40");
    await expect(page.getByText("40%")).toBeVisible();

    await page.getByRole("button", { name: /^halve pdf$/i }).click();

    const downloadButton = page.getByRole("button", { name: /download halved pdf/i });
    await expect(downloadButton).toBeVisible({ timeout: 30_000 });

    const [download] = await Promise.all([
      page.waitForEvent("download"),
      downloadButton.click(),
    ]);
    const downloadPath = await download.path();
    expect(downloadPath).toBeTruthy();

    const outputBytes = fs.readFileSync(downloadPath!);
    const outputDoc = await PDFDocument.load(outputBytes);
    expect(outputDoc.getPageCount()).toBe(inputPageCount * 2);
  });

  test("zh-CN locale renders translated shell", async ({ page }) => {
    await page.goto("/zh-CN/tools/halve");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("对半分割");
    await expect(page.getByText(/点击选择|click to select/i)).toBeVisible();
  });
});
