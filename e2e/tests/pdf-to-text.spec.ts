import path from "node:path";
import { test, expect } from "@playwright/test";

const PDF_FIXTURE = path.resolve(__dirname, "../fixtures/sample.pdf");
const IMAGE_ONLY_PDF = path.resolve(__dirname, "../fixtures/image-only.pdf");

test.describe("PDF to Text (RFC 0033)", () => {
  test("loads convert UI", async ({ page }) => {
    await page.goto("/en-US/tools/pdf-to-text");
    await expect(page.getByRole("heading", { level: 1, name: /pdf to text \/ rtf \/ html/i })).toBeVisible();
    await expect(page.getByText(/click to select/i)).toBeVisible();
  });

  test("upload shows format options without undefined labels", async ({ page }) => {
    await page.goto("/en-US/tools/pdf-to-text");
    await page.locator('input[type="file"]').first().setInputFiles(PDF_FIXTURE);

    const options = await page.locator("select option").allTextContents();
    expect(options.length).toBe(3);
    for (const label of options) {
      expect(label.toLowerCase()).not.toContain("undefined");
    }
  });

  test("converts sample PDF, shows preview text, and downloads", async ({ page }) => {
    await page.goto("/en-US/tools/pdf-to-text");
    await page.locator('input[type="file"]').first().setInputFiles(PDF_FIXTURE);
    await page.getByRole("button", { name: /extract & download/i }).click();
    await expect(page.getByText(/text exported successfully/i)).toBeVisible({ timeout: 30_000 });

    const preview = page.getByTestId("pdf-to-text-preview");
    await expect(preview).toBeVisible();
    const previewText = await preview.innerText();
    expect(previewText.toLowerCase()).not.toContain("undefined");
    expect(previewText.trim().length).toBeGreaterThan(0);

    const downloadPromise = page.waitForEvent("download");
    await page.getByRole("button", { name: /download file/i }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(/\.txt$/i);
  });

  test("zh-CN locale renders translated shell", async ({ page }) => {
    await page.goto("/zh-CN/tools/pdf-to-text");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("文本");
  });

  test("exports RTF and HTML with matching download extensions", async ({ page }) => {
    for (const [format, extension] of [
      ["rtf", ".rtf"],
      ["html", ".html"],
    ] as const) {
      await page.goto("/en-US/tools/pdf-to-text");
      await page.locator('input[type="file"]').first().setInputFiles(PDF_FIXTURE);
      await page.locator("select").selectOption(format);
      await page.getByRole("button", { name: /extract & download/i }).click();
      await expect(page.getByText(/text exported successfully/i)).toBeVisible({ timeout: 30_000 });

      const downloadPromise = page.waitForEvent("download");
      await page.getByRole("button", { name: /download file/i }).click();
      const download = await downloadPromise;
      expect(download.suggestedFilename()).toMatch(new RegExp(`\\${extension}$`, "i"));
    }
  });

  test("shows error for image-only PDF without entering success state", async ({ page }) => {
    await page.goto("/en-US/tools/pdf-to-text");
    await page.locator('input[type="file"]').first().setInputFiles(IMAGE_ONLY_PDF);
    await page.getByRole("button", { name: /extract & download/i }).click();

    await expect(page.getByText("No text was found in this PDF.", { exact: true }).first()).toBeVisible({
      timeout: 30_000,
    });
    await expect(page.getByText(/text exported successfully/i)).not.toBeVisible();
    await expect(page.getByTestId("pdf-to-text-preview")).not.toBeVisible();
  });
});
