import fs from "node:fs";
import { test, expect, type Page } from "@playwright/test";
import { PDFDocument } from "pdf-lib";

/** Replaces the camera with a canvas stream: a skewed white sheet on a dark desk. */
async function fakeCamera(page: Page) {
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      const canvas = document.createElement("canvas");
      canvas.width = 800;
      canvas.height = 600;
      const context = canvas.getContext("2d")!;
      const draw = () => {
        context.fillStyle = "#222";
        context.fillRect(0, 0, 800, 600);
        context.fillStyle = "#eee";
        context.beginPath();
        context.moveTo(200, 80);
        context.lineTo(600, 100);
        context.lineTo(650, 520);
        context.lineTo(150, 500);
        context.fill();
        context.fillStyle = "#111";
        context.font = "48px sans-serif";
        context.fillText("GoPDF", 320, 300);
      };
      draw();
      setInterval(draw, 50);
      return canvas.captureStream(30);
    };
  });
}

test.describe("Scan to PDF (RFC 0037)", () => {
  test("captures two pages, crops, filters and downloads an ordered PDF", async ({ page }) => {
    await fakeCamera(page);
    const uploads: string[] = [];
    // Site analytics pings are bodiless; any request body could carry a capture.
    page.on("request", (request) => {
      if (request.postDataBuffer()?.length) uploads.push(request.url());
    });
    await page.goto("/en-US/tools/scan-to-pdf");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(/scan to pdf/i);

    const video = page.locator("video");
    const capture = async () => {
      await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.videoWidth)).toBe(800);
      await page.getByRole("button", { name: "Capture page" }).click();
      await expect(page.getByRole("button", { name: "Add page" })).toBeVisible();
    };
    await page.getByRole("button", { name: "Start camera" }).click();
    await capture();
    await page.getByRole("button", { name: "Use detected edges" }).click();
    await page.getByRole("button", { name: "Black & White" }).click();
    await expect(page.getByRole("img", { name: "Page preview" })).toBeVisible();
    await page.getByRole("button", { name: "Add page" }).click();
    await capture();
    await page.getByRole("button", { name: "Move earlier" }).click();

    await page.getByRole("button", { name: "Create PDF" }).click();
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: "Download PDF" }).click(),
    ]);
    expect(download.suggestedFilename()).toBe("scanned-document.pdf");
    const pdf = await PDFDocument.load(fs.readFileSync((await download.path())!));
    const sizes = pdf.getPages().map((p) => [p.getWidth(), p.getHeight()]);
    expect(sizes).toHaveLength(2);
    // The uncropped second capture was moved first; the cropped one follows at the sheet's size.
    expect(sizes[0]).toEqual([800, 600]);
    expect(Math.abs(sizes[1][0] - 500)).toBeLessThan(15);
    expect(Math.abs(sizes[1][1] - 423)).toBeLessThan(15);
    expect(uploads).toEqual([]);
  });

  test("zh-CN locale renders translated shell", async ({ page }) => {
    await page.goto("/zh-CN/tools/scan-to-pdf");
    await expect(page.getByRole("button", { name: "开启摄像头" })).toBeVisible();
  });
});
