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
const MIN_ROW_COLOR_RUN_PIXELS = 100;
// Keep red at zero so edges blended with white cannot mimic another row.
// 29 x 28 green/blue levels give 812 distinct markers with JPEG tolerance.
const BLUE_LEVELS = 28;
const COLOR_STEP = 9;

function articleRows(): string[] {
  return Array.from({ length: ROW_COUNT }, (_, index) => {
    const id = index + 1;
    return `<p style="height:28px;line-height:28px;margin:0 0 8px;background:#fff;break-inside:avoid;page-break-inside:avoid"><span style="display:inline-block;vertical-align:top;width:200px;height:28px;background:#${rowColor(id)}"></span> Reference row ${id} stays on one line.</p>`;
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
  const green = Math.floor(index / BLUE_LEVELS) * COLOR_STEP;
  const blue = (index % BLUE_LEVELS + 1) * COLOR_STEP;
  return [0, green, blue].map((value) => value.toString(16).padStart(2, "0")).join("");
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
      // JPEG and scaling can turn an edge scanline into another valid color.
      // Decode each uninterrupted marker band by its most frequent color.
      // Flush at page edges too, so a split marker counts on both pages.
      const band = new Map<number, number>();
      function finishBand() {
        if (!band.size) return;
        const [id] = [...band].sort((a, b) => b[1] - a[1])[0];
        rowIds.add(id);
        band.clear();
      }
      for (let y = 0; y < height; y += 1) {
        let runId = 0;
        let runLength = 0;
        for (let x = 0; x < width; x += 1) {
          const offset = (y * width + x) * 4;
          const green = Math.round(data[offset + 1] / COLOR_STEP);
          const blue = Math.round(data[offset + 2] / COLOR_STEP);
          const rowId = data[offset] <= 4 && blue > 0 && blue <= BLUE_LEVELS
            ? green * BLUE_LEVELS + blue : 0;
          if (rowId === runId && rowId > 0) {
            runLength += 1;
          } else {
            runId = rowId;
            runLength = rowId > 0 ? 1 : 0;
          }
          if (runLength >= MIN_ROW_COLOR_RUN_PIXELS) break;
        }
        if (runLength >= MIN_ROW_COLOR_RUN_PIXELS) {
          band.set(runId, (band.get(runId) ?? 0) + 1);
        } else {
          finishBand();
        }
      }
      finishBand();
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
    if (!PerformanceObserver.supportedEntryTypes.includes("longtask")) throw new Error("Long Task API unavailable");
    target.__authorPdfLongTasks = [];
    target.__authorPdfObserver = new PerformanceObserver((list) => {
      target.__authorPdfLongTasks?.push(
        ...list.getEntries().map(({ startTime, duration }) => ({ startTime, duration })),
      );
    });
    target.__authorPdfObserver.observe({ type: "longtask" });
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
    await expect(page.getByTestId("html-pdf-preview")).toContainText(`Reference row ${ROW_COUNT} stays`);
    await observeLongTasks(page);

    const bytes = await convertAndDownloadPdf(page);
    const pageCount = await pdfPageCount(bytes);
    expect(pageCount, "performance fixture should exercise at least 20 pages").toBeGreaterThanOrEqual(
      MIN_PERFORMANCE_PAGES,
    );

    const report = await readLongTaskReport(page, pageCount);
    const visualPageCount = await assertRowsStayTogether(bytes);
    expect(visualPageCount).toBe(pageCount);

    console.info(`[author-pdf-quality] ${tool} ${JSON.stringify({ pageCount, visualPageCount, rowsOnExactlyOnePage: ROW_COUNT, ...report })}`);
    expect(report.longTasks.filter((duration) => duration > MAX_LONG_TASK_MS)).toEqual([]);
    expect(report.perPageMs.every((duration) => duration <= MAX_LONG_TASK_MS)).toBe(true);
  });
}
