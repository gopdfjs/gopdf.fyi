import fs from "node:fs";
import { expect, type Page, type Locator } from "@playwright/test";
import { PDFDocument } from "pdf-lib";

/** Right-hand preview column in HtmlPdfWorkbench (editor is first child). */
export function previewPane(page: Page): Locator {
  return page.locator("main .grid > div").nth(1);
}

export async function replaceEditorSource(page: Page, source: string) {
  const editor = page.locator(".cm-content").first();
  await editor.click();
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.press("Backspace");
  await page.keyboard.insertText(source);
  await expect(previewPane(page)).not.toHaveText(/Preview will appear here/, { timeout: 5_000 });
}

export async function loadFixtureIntoEditor(
  page: Page,
  fixturePath: string,
  waitFor: string | RegExp,
) {
  const [fileChooser] = await Promise.all([
    page.waitForEvent("filechooser"),
    page.getByRole("button", { name: /load file/i }).click(),
  ]);
  await fileChooser.setFiles(fixturePath);
  await expect(previewPane(page)).toContainText(waitFor, { timeout: 10_000 });
}

export async function convertPdf(page: Page) {
  await page.getByRole("button", { name: /convert to pdf/i }).click();
  await expect(page.getByRole("button", { name: /download pdf/i })).toBeVisible({
    timeout: 120_000,
  });
}

export async function convertAndDownloadPdf(page: Page): Promise<Uint8Array> {
  await convertPdf(page);
  return downloadPdf(page);
}

export async function downloadPdf(page: Page): Promise<Uint8Array> {
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: /download pdf/i }).click(),
  ]);
  const filePath = await download.path();
  expect(filePath).toBeTruthy();
  return new Uint8Array(fs.readFileSync(filePath!));
}

export async function expectValidPdf(bytes: Uint8Array, minPages = 1) {
  expect(Buffer.from(bytes.slice(0, 5)).toString()).toBe("%PDF-");
  const doc = await PDFDocument.load(bytes);
  expect(doc.getPageCount()).toBeGreaterThanOrEqual(minPages);
}

export async function pdfPageCount(bytes: Uint8Array): Promise<number> {
  return (await PDFDocument.load(bytes)).getPageCount();
}

export async function setPageOptions(
  page: Page,
  opts: { pageSize?: "a4" | "letter"; orientation?: "portrait" | "landscape"; margin?: "none" | "normal" | "wide" },
) {
  if (opts.pageSize) await page.getByLabel("Page size").selectOption(opts.pageSize);
  if (opts.orientation) await page.getByLabel("Orientation").selectOption(opts.orientation);
  if (opts.margin) await page.getByLabel("Margin").selectOption(opts.margin);
}
