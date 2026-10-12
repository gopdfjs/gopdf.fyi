import { test, expect, type Page } from "@playwright/test";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import { createCanvas, DOMMatrix, ImageData, Path2D } from "@napi-rs/canvas";
import {
  convertAndDownloadPdf,
  pdfPageCount,
  replaceEditorSource,
} from "./helpers/author-pdf";

const ROW_COUNT = 800;
const MIN_PERFORMANCE_PAGES = 20;
const MAX_LONG_TASK_MS = 1_000;

function articleRows(): string[] {
  return Array.from({ length: ROW_COUNT }, (_, index) => {
    const id = index + 1;
    return `<p style="height:28px;line-height:28px;margin:0;background:#${rowColor(id)};break-inside:avoid;page-break-inside:avoid"><span style="display:inline-block;width:14px;height:12px;background:#${rowColor(id)}"></span> Reference row ${id} stays on one line.</p>`;
  });
}

function htmlArticle(rows: string[]): string {
  return `<article>${rows.join("\n")}</article>`;
}

function markdownArticle(rows: string[]): string {
  return rows.join("\n");
}

function rowColor(id: number): string {
  const index = id - 1;
  const red = 40 + Math.floor(index / 90) * 24;
  const green = 40 + Math.floor(index / 9) % 10 * 20;
  const blue = 40 + index % 9 * 24;
  return [red, green, blue].map((value) => value.toString(16).padStart(2, "0")).join("");
}

async function renderedRowIds(bytes: Uint8Array): Promise<Set<number>[]> {
  Object.assign(globalThis, { DOMMatrix, ImageData, Path2D });
  const document = await getDocument({ data: bytes, verbosity: 0 }).promise;
  try {
    const pages: Set<number>[] = [];
    for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
      const page = await document.getPage(pageNumber);
      const viewport = page.getViewport({ scale: 1 });
      const canvas = createCanvas(Math.ceil(viewport.width), Math.ceil(viewport.height));
      const context = canvas.getContext("2d");
      await page.render({
        canvasContext: context as unknown as CanvasRenderingContext2D,
        viewport,
        canvas: canvas as unknown as HTMLCanvasElement,
      }).promise;

      const { data, width, height } = context.getImageData(0, 0, canvas.width, canvas.height);
      const rowIds = new Set<number>();
      for (let pixel = 0; pixel < width * height; pixel += 1) {
        const offset = pixel * 4;
        const red = Math.round((data[offset] - 40) / 24);
        const green = Math.round((data[offset + 1] - 40) / 20);
        const blue = Math.round((data[offset + 2] - 40) / 24);
        if (red < 0 || red > 8 || green < 0 || green > 9 || blue < 0 || blue > 8) continue;
        if (
          Math.abs(data[offset] - (40 + red * 24)) > 7 ||
          Math.abs(data[offset + 1] - (40 + green * 20)) > 7 ||
          Math.abs(data[offset + 2] - (40 + blue * 24)) > 7
        ) continue;
        const rowId = red * 90 + green * 9 + blue + 1;
        if (rowId <= ROW_COUNT) rowIds.add(rowId);
      }
      pages.push(rowIds);
    }
    return pages;
  } finally {
    await document.destroy();
  }
}

async function observeLongTasks(page: Page) {
  await page.evaluate(() => {
    const target = window as typeof window & {
      __authorPdfLongTasks?: Array<{ startTime: number; duration: number }>;
      __authorPdfObserver?: PerformanceObserver;
    };
    target.__authorPdfLongTasks = [];
    target.__authorPdfObserver = new PerformanceObserver((list) => {
      target.__authorPdfLongTasks?.push(
        ...list.getEntries().map(({ startTime, duration }) => ({ startTime, duration })),
      );
    });
    target.__authorPdfObserver.observe({ type: "longtask", buffered: true });
    performance.mark("author-pdf-conversion-start");
  });
}

async function readLongTaskReport(page: Page, pageCount: number) {
  return page.evaluate((count) => {
    const target = window as typeof window & {
      __authorPdfLongTasks?: Array<{ startTime: number; duration: number }>;
    };
    const start = performance.getEntriesByName("author-pdf-conversion-start").at(-1)?.startTime ?? 0;
    const conversionMs = performance.now() - start;
    const tasks = target.__authorPdfLongTasks ?? [];
    const perPageMs = Array.from({ length: count }, () => 0);
    for (const task of tasks) {
      const pageIndex = Math.min(count - 1, Math.floor(((task.startTime - start) / conversionMs) * count));
      if (pageIndex >= 0) perPageMs[pageIndex] = Math.max(perPageMs[pageIndex], task.duration);
    }
    return { conversionMs, longTasks: tasks.map((task) => task.duration), perPageMs };
  }, pageCount);
}

async function assertRowsStayTogether(bytes: Uint8Array) {
  const pages = await renderedRowIds(bytes);
  const pageForRow = new Map<number, number[]>();
  for (let pageIndex = 0; pageIndex < pages.length; pageIndex += 1) {
    for (const rowId of pages[pageIndex]) {
      pageForRow.set(rowId, [...(pageForRow.get(rowId) ?? []), pageIndex]);
    }
  }

  for (let index = 1; index <= ROW_COUNT; index += 1) {
    const rowPages = pageForRow.get(index) ?? [];
    expect(rowPages, `visual row marker ${index} should appear on exactly one page`).toHaveLength(1);
  }
  return pages.length;
}

for (const tool of ["html-to-pdf", "markdown-to-pdf"] as const) {
  test(`${tool}: article rows stay together and conversion stays responsive`, async ({ page, browserName }) => {
    test.skip(browserName !== "chromium", "The browser Long Task API is currently supported in Chromium only.");
    await page.goto(`/en-US/tools/${tool}`);
    const rows = articleRows();
    await replaceEditorSource(page, tool === "html-to-pdf" ? htmlArticle(rows) : markdownArticle(rows));
    await observeLongTasks(page);

    const bytes = await convertAndDownloadPdf(page);
    const pageCount = await pdfPageCount(bytes);
    expect(pageCount, "performance fixture should exercise at least 20 pages").toBeGreaterThanOrEqual(
      MIN_PERFORMANCE_PAGES,
    );

    const visualPageCount = await assertRowsStayTogether(bytes);
    expect(visualPageCount).toBe(pageCount);

    const report = await readLongTaskReport(page, pageCount);
    console.info(`[author-pdf-quality] ${tool} ${JSON.stringify({ pageCount, ...report })}`);
    expect(report.longTasks.filter((duration) => duration > MAX_LONG_TASK_MS)).toEqual([]);
    expect(report.perPageMs.every((duration) => duration <= MAX_LONG_TASK_MS)).toBe(true);
  });
}
