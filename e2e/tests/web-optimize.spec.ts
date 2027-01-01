import fs from "node:fs";
import { test, expect, type Page } from "@playwright/test";
import { PDFDocument, StandardFonts, rgb } from "pdf-lib";

async function samplePdf(): Promise<Buffer> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  for (let i = 0; i < 6; i++) {
    const page = doc.addPage([300, 400]);
    page.drawText(`page ${i + 1}`, { x: 40, y: 340, font, size: 24 });
    page.drawRectangle({ x: 40, y: 40 + i * 20, width: 200, height: 60, color: rgb(i / 6, 0.4, 0.8) });
  }
  return Buffer.from(await doc.save());
}

async function upload(page: Page, buffer: Buffer) {
  await page.goto("/en-US/tools/web-optimize");
  await page.waitForLoadState("networkidle");
  await page.locator('input[type="file"]').first().setInputFiles({
    name: "report.pdf",
    mimeType: "application/pdf",
    buffer,
  });
}

/** Renders every page with pdf.js in the browser and returns one PNG data URL per page. */
async function renderPages(page: Page, pdf: Buffer): Promise<string[]> {
  const pdfjsPath = require.resolve("pdfjs-dist/build/pdf.min.mjs");
  const workerPath = require.resolve("pdfjs-dist/build/pdf.worker.min.mjs");
  await page.route("**/__e2e__/*.mjs", (route) =>
    route.fulfill({
      contentType: "text/javascript",
      body: fs.readFileSync(route.request().url().endsWith("worker.mjs") ? workerPath : pdfjsPath),
    }),
  );
  return page.evaluate(async (base64) => {
    const url = "/__e2e__/pdf.mjs";
    const pdfjs = await import(/* webpackIgnore: true */ url);
    pdfjs.GlobalWorkerOptions.workerSrc = "/__e2e__/worker.mjs";
    const data = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
    const doc = await pdfjs.getDocument({ data }).promise;
    const images: string[] = [];
    for (let n = 1; n <= doc.numPages; n++) {
      const pdfPage = await doc.getPage(n);
      const viewport = pdfPage.getViewport({ scale: 1 });
      const canvas = Object.assign(document.createElement("canvas"), {
        width: viewport.width,
        height: viewport.height,
      });
      await pdfPage.render({ canvas, canvasContext: canvas.getContext("2d")!, viewport }).promise;
      images.push(canvas.toDataURL());
    }
    return images;
  }, pdf.toString("base64"));
}

test.describe("Web optimize (RFC 0042)", () => {
  test("produces a linearized download that renders like the input, without leaving the origin", async ({
    page,
    baseURL,
  }) => {
    const input = await samplePdf();
    await upload(page, input);

    const external: string[] = [];
    page.context().on("request", (request) => {
      const url = request.url();
      if (/^(blob|data):/.test(url)) return;
      if (new URL(url).origin !== new URL(baseURL!).origin) external.push(url);
    });

    await page.getByRole("button", { name: /^optimize pdf$/i }).click();
    await expect(page.getByText("Fast Web View ready")).toBeVisible({ timeout: 30_000 });
    await expect(page.getByText(/page 1 needs the first/i)).toBeVisible();

    const [download] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: /download optimized pdf/i }).click(),
    ]);
    expect(download.suggestedFilename()).toBe("report-web.pdf");
    const output = fs.readFileSync((await download.path())!);
    expect(output.subarray(0, 1024).toString("latin1")).toContain("/Linearized");
    expect((await PDFDocument.load(output)).getPageCount()).toBe(6);
    expect(external).toEqual([]);

    const before = await renderPages(page, input);
    const after = await renderPages(page, output);
    expect(after).toHaveLength(6);
    expect(after).toEqual(before);
  });

  test("shows an error and no download for a broken file", async ({ page }) => {
    await upload(page, Buffer.from("not a pdf"));
    await page.getByRole("button", { name: /^optimize pdf$/i }).click();
    await expect(page.getByRole("alert").filter({ hasText: "Optimization failed" })).toBeVisible({
      timeout: 30_000,
    });
    await expect(page.getByRole("button", { name: /download optimized pdf/i })).toBeHidden();
  });

  test("zh-CN locale renders translated shell", async ({ page }) => {
    await page.goto("/zh-CN/tools/web-optimize");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("快速网页视图");
  });
});
