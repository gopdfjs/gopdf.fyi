import path from "node:path";
import { test, expect } from "@playwright/test";
import {
  convertAndDownloadPdf,
  expectValidPdf,
  loadFixtureIntoEditor,
  previewPane,
  replaceEditorSource,
} from "./helpers/author-pdf";

const FIXTURES = path.resolve(__dirname, "../fixtures");

test.describe("Markdown to PDF (RFC 0038)", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/en-US/tools/markdown-to-pdf");
  });

  test("loads workbench with GFM preview from sample", async ({ page }) => {
    await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
    const preview = previewPane(page);
    await expect(preview.getByRole("heading", { name: "Hello, PDF" })).toBeVisible({ timeout: 5_000 });
    await expect(preview.getByRole("table")).toBeVisible();
  });

  test("live preview updates after edit without blocking", async ({ page }) => {
    await replaceEditorSource(page, "# Live\n\n**bold**");
    const preview = previewPane(page);
    await expect(preview.getByRole("heading", { name: "Live" })).toBeVisible({ timeout: 5_000 });
    await expect(preview.locator("strong")).toHaveText("bold");
  });

  test("GFM fixture renders table, task list, code, strikethrough", async ({ page }) => {
    await loadFixtureIntoEditor(page, path.join(FIXTURES, "gfm-sample.md"), "GFM Coverage");
    const preview = previewPane(page);
    await expect(preview.getByRole("table")).toBeVisible();
    await expect(preview.locator('input[type="checkbox"]').first()).toBeVisible();
    await expect(preview.locator("code").first()).toBeVisible();
    await expect(preview.locator("del").first()).toBeVisible();
  });

  test("script in raw HTML block does not execute", async ({ page }) => {
    let dialogFired = false;
    page.on("dialog", () => {
      dialogFired = true;
    });
    await loadFixtureIntoEditor(page, path.join(FIXTURES, "gfm-sample.md"), "GFM Coverage");
    const preview = previewPane(page);
    await expect(preview.getByRole("heading", { name: "GFM Coverage" })).toBeVisible();
    await page.waitForTimeout(500);
    expect(dialogFired).toBe(false);
    expect(await preview.locator("script").count()).toBe(0);
  });

  test("convert produces valid PDF via shared htmlToPdf pipeline", async ({ page }) => {
    await expect(previewPane(page).getByRole("heading", { name: "Hello, PDF" })).toBeVisible({ timeout: 5_000 });
    const bytes = await convertAndDownloadPdf(page);
    await expectValidPdf(bytes);
  });

  test("GFM content converts to PDF", async ({ page }) => {
    await loadFixtureIntoEditor(page, path.join(FIXTURES, "gfm-sample.md"), "GFM Coverage");
    await expect(previewPane(page).getByRole("table")).toBeVisible();
    const bytes = await convertAndDownloadPdf(page);
    await expectValidPdf(bytes);
  });

  test("long markdown article paginates like HTML tool", async ({ page }) => {
    const md = `# Long MD\n\n${Array.from({ length: 55 }, (_, i) => `Paragraph ${i + 1}: Lorem ipsum dolor sit amet.`).join("\n\n")}`;
    await replaceEditorSource(page, md);
    await expect(previewPane(page).getByText("Paragraph 1:")).toBeVisible({ timeout: 10_000 });
    const bytes = await convertAndDownloadPdf(page);
    await expectValidPdf(bytes, 2);
  });
});
