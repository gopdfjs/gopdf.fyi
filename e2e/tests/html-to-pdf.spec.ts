import path from "node:path";
import { test, expect } from "@playwright/test";
import {
  convertAndDownloadPdf,
  expectValidPdf,
  loadFixtureIntoEditor,
  previewPane,
} from "./helpers/author-pdf";

const FIXTURES = path.resolve(__dirname, "../fixtures");

test.describe("HTML to PDF (RFC 0023)", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/en-US/tools/html-to-pdf");
  });

  test("loads workbench with live preview from sample HTML", async ({ page }) => {
    await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
    await expect(previewPane(page).getByText("Hello, PDF")).toBeVisible({ timeout: 5_000 });
  });

  test("alert-bomb fixture sanitizes preview and converts without dialogs", async ({ page }) => {
    let dialogFired = false;
    page.on("dialog", () => {
      dialogFired = true;
    });
    await loadFixtureIntoEditor(page, path.join(FIXTURES, "alert-bomb.html"), "safe content");
    const preview = previewPane(page);
    await expect(preview.getByText("safe content", { exact: true })).toBeVisible();
    expect(await preview.locator("iframe").count()).toBe(0);
    expect(await preview.locator("script").count()).toBe(0);
    const bytes = await convertAndDownloadPdf(page);
    await expectValidPdf(bytes);
    expect(dialogFired).toBe(false);
  });

  test("styled HTML renders in preview", async ({ page }) => {
    await loadFixtureIntoEditor(page, path.join(FIXTURES, "styled-article.html"), "Styled Article");
    const preview = previewPane(page);
    await expect(preview.getByRole("heading", { name: "Styled Article" })).toBeVisible();
    await expect(preview.locator(".note")).toBeVisible();
  });

  test("convert produces valid PDF bytes", async ({ page }) => {
    await expect(previewPane(page).getByText("Hello, PDF")).toBeVisible({ timeout: 5_000 });
    const bytes = await convertAndDownloadPdf(page);
    await expectValidPdf(bytes);
  });

  test("broken remote image still converts to PDF", async ({ page }) => {
    await loadFixtureIntoEditor(page, path.join(FIXTURES, "broken-image.html"), "Broken image fixture");
    await expect(previewPane(page).getByRole("heading", { name: "Broken image fixture" })).toBeVisible();
    const bytes = await convertAndDownloadPdf(page);
    await expectValidPdf(bytes);
  });

  test("long article paginates to multiple PDF pages", async ({ page }) => {
    await loadFixtureIntoEditor(page, path.join(FIXTURES, "long-article.html"), "Paragraph 1:");
    await expect(previewPane(page).getByText("Paragraph 1:")).toBeVisible();
    const bytes = await convertAndDownloadPdf(page);
    await expectValidPdf(bytes, 2);
  });

  test("page options are available (size, orientation, margin)", async ({ page }) => {
    await expect(page.getByLabel("Page size")).toBeVisible();
    await expect(page.getByLabel("Orientation")).toBeVisible();
    await expect(page.getByLabel("Margin")).toBeVisible();
    await page.getByLabel("Page size").selectOption("letter");
    await page.getByLabel("Orientation").selectOption("landscape");
    await page.getByLabel("Margin").selectOption("wide");
    const bytes = await convertAndDownloadPdf(page);
    await expectValidPdf(bytes);
  });

  test("Print button enabled when preview has content", async ({ page }) => {
    await expect(page.getByRole("button", { name: /print/i })).toBeEnabled();
  });
});
