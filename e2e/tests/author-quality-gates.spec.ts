import { test, expect, type Page } from "@playwright/test";
import { PDFDocument, rgb } from "pdf-lib";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import { createCanvas, DOMMatrix, ImageData, Path2D } from "@napi-rs/canvas";
import {
  convertPdf,
  downloadPdf,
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
    // A single block paints the marker and its adjacent text in the same line box.
    return `<p style="width:200px;text-indent:212px;white-space:nowrap;line-height:24px;margin:0 0 6px;background:#${rowColor(id)}">Reference row ${id} stays on one line.</p>`;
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

async function renderedRowIds(bytes: Uint8Array): Promise<number[][]> {
  Object.assign(globalThis, { DOMMatrix, ImageData, Path2D });
  const document = await getDocument({ data: bytes, verbosity: 0 }).promise;
  try {
    const pages: number[][] = [];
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
      const rowIds: number[] = [];
      // JPEG and scaling can turn an edge scanline into another valid color.
      // Decode each uninterrupted marker band by its most frequent color.
      // Flush at page edges too, so a split marker counts on both pages.
      const band = new Map<number, number>();
      function finishBand() {
        if (!band.size) return;
        const [id] = [...band].sort((a, b) => b[1] - a[1])[0];
        rowIds.push(id);
        band.clear();
      }
      for (let y = 0; y < height; y += 1) {
        let runId = 0;
        let darkRun = 0;
        let runLength = 0;
        for (let x = 0; x < width; x += 1) {
          const offset = (y * width + x) * 4;
          // Count even a single blended scanline that no longer decodes to an ID.
          darkRun = data[offset] < 220 ? darkRun + 1 : 0;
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
          if (darkRun >= MIN_ROW_COLOR_RUN_PIXELS) break;
        }
        if (darkRun >= MIN_ROW_COLOR_RUN_PIXELS) {
          const id = runLength >= 50 ? runId : 0;
          band.set(id, (band.get(id) ?? 0) + 1);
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

async function readLongTaskReport(page: Page) {
  return page.evaluate(() => {
    const target = window as typeof window & {
      __authorPdfLongTasks?: Array<{ startTime: number; duration: number }>;
      __authorPdfObserver: PerformanceObserver;
    };
    const start = performance.getEntriesByName("author-pdf-conversion-start").at(-1)?.startTime ?? 0;
    const conversionMs = performance.now() - start;
    const tasks = [...(target.__authorPdfLongTasks ?? []), ...target.__authorPdfObserver.takeRecords()];
    target.__authorPdfObserver.disconnect();
    return { conversionMs, tasks: tasks.map(({ startTime, duration }) => ({ offset: startTime - start, duration })) };
  });
}

function assertRowsStayTogether(pages: number[][], expected = ROW_COUNT) {
  const ids = pages.flat();
  if (ids.length !== expected) throw new Error(`Expected ${expected} marker bands, found ${ids.length}`);
  expect(ids, "each marker must occur once in article order").toEqual(
    Array.from({ length: expected }, (_, i) => i + 1),
  );
}

test("rejects a split marker including a thin blended fragment", async ({ browserName }) => {
  test.skip(browserName !== "chromium");
  for (const height of [8, 0.5]) {
    const pdf = await PDFDocument.create();
    for (const [y, h] of [[0, 18 - height], [30 - height, height]]) {
      pdf.addPage([200, 30]).drawRectangle({ x: 0, y, width: 150, height: h, color: rgb(0, 0, 9 / 255) });
    }
    const pages = await renderedRowIds(await pdf.save());
    expect(pages[0]).toEqual([1]);
    expect(() => assertRowsStayTogether(pages, 1)).toThrow("Expected 1 marker bands, found 2");
  }
});

for (const tool of ["html-to-pdf", "markdown-to-pdf"] as const) {
  test(`${tool}: article rows stay together and conversion stays responsive`, async ({ page, browserName }) => {
    test.skip(browserName !== "chromium", "Requires the Long Task API.");
    test.setTimeout(300_000);
    page.on("pageerror", error => console.error(tool, error.message));
    const stages: Record<string, number> = {};
    async function stage<T>(name: string, timeout: number, action: () => Promise<T>) {
      const start = Date.now();
      try {
        return await test.step(name, action, { timeout });
      } finally {
        stages[name] = Date.now() - start;
        console.info(`[author-pdf-stage] ${tool} ${name} ${stages[name]}ms`);
      }
    }

    await stage("preview", 45_000, async () => {
      await page.goto(`/en-US/tools/${tool}`);
      const rows = articleRows();
      await replaceEditorSource(page, tool === "html-to-pdf" ? htmlArticle(rows) : markdownArticle(rows));
      await expect(page.getByTestId("html-pdf-preview")).toContainText(`Reference row ${ROW_COUNT} stays`, { timeout: 20_000 });
    });
    await observeLongTasks(page);
    let report;
    try {
      await stage("conversion", 130_000, () => convertPdf(page));
    } finally {
      report = await readLongTaskReport(page);
      console.info(`[author-pdf-timing] ${tool} ${JSON.stringify(report)}`);
    }
    const bytes = await stage("download", 30_000, () => downloadPdf(page));
    const pageCount = await pdfPageCount(bytes);
    const estimatedWindowMs = Array<number>(pageCount).fill(0);
    const longTasks = report.tasks.map(({ offset, duration }) => {
      const index = Math.min(pageCount - 1, Math.floor(offset * pageCount / report.conversionMs));
      estimatedWindowMs[index] = Math.max(estimatedWindowMs[index], duration);
      return duration;
    });
    expect(pageCount).toBeGreaterThanOrEqual(MIN_PERFORMANCE_PAGES);
    const pages = await stage("inspection", 80_000, () => renderedRowIds(bytes));
    expect(pages).toHaveLength(pageCount);
    assertRowsStayTogether(pages);
    console.info(`[author-pdf-quality] ${tool} ${JSON.stringify({
      pageCount, visualPageCount: pages.length, rowsOnExactlyOnePage: ROW_COUNT,
      conversionMs: report.conversionMs, longTasks, estimatedWindowMs, stages,
    })}`);
    expect(Math.max(0, ...longTasks)).toBeLessThanOrEqual(MAX_LONG_TASK_MS);
  });
}
