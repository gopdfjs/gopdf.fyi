/**
 * RFC 0038 §4: pagination / margin / page-size parity with RFC 0023.
 * Both tools share HtmlPdfWorkbench → htmlToPdf(); this spec proves equal page counts
 * for semantically equivalent long content through both compile paths.
 */
import { test, expect } from "@playwright/test";
import {
  convertAndDownloadPdf,
  pdfPageCount,
  replaceEditorSource,
  setPageOptions,
} from "./helpers/author-pdf";

const PARAGRAPHS = Array.from(
  { length: 55 },
  (_, i) => `Paragraph ${i + 1}: Lorem ipsum dolor sit amet, consectetur adipiscing elit.`,
);

function htmlLongArticle(): string {
  return [
    "<h1>Long Article</h1>",
    ...PARAGRAPHS.map((p) => `<p>${p}</p>`),
  ].join("\n");
}

function markdownLongArticle(): string {
  return ["# Long Article", ...PARAGRAPHS].join("\n\n");
}

async function convertOnTool(
  page: import("@playwright/test").Page,
  tool: "html-to-pdf" | "markdown-to-pdf",
  source: string,
  options?: Parameters<typeof setPageOptions>[1],
): Promise<number> {
  await page.goto(`/en-US/tools/${tool}`);
  await replaceEditorSource(page, source);
  if (options) await setPageOptions(page, options);
  const bytes = await convertAndDownloadPdf(page);
  return pdfPageCount(bytes);
}

test.describe("Author pagination parity (RFC 0023 ↔ 0038)", () => {
  test("same default options → identical page count for equivalent long content", async ({ browser }) => {
    const context = await browser.newContext();
    const htmlPage = await context.newPage();
    const mdPage = await context.newPage();

    const htmlPages = await convertOnTool(htmlPage, "html-to-pdf", htmlLongArticle());
    const mdPages = await convertOnTool(mdPage, "markdown-to-pdf", markdownLongArticle());

    expect(htmlPages).toBeGreaterThanOrEqual(2);
    expect(mdPages).toBe(htmlPages);
    await context.close();
  });

  test("same letter / landscape / wide options → identical page count", async ({ browser }) => {
    const options = { pageSize: "letter" as const, orientation: "landscape" as const, margin: "wide" as const };
    const context = await browser.newContext();
    const htmlPage = await context.newPage();
    const mdPage = await context.newPage();

    const htmlPages = await convertOnTool(htmlPage, "html-to-pdf", htmlLongArticle(), options);
    const mdPages = await convertOnTool(mdPage, "markdown-to-pdf", markdownLongArticle(), options);

    expect(mdPages).toBe(htmlPages);
    await context.close();
  });
});
