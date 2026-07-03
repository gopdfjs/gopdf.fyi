import { test, expect, type Page } from "@playwright/test";
import path from "path";

const PDF_FIXTURE = path.resolve(__dirname, "../fixtures/sample.pdf");

async function uploadTwoPdfs(page: Page) {
    const fileInput = page.locator('input[type="file"]').first();
    await fileInput.setInputFiles([PDF_FIXTURE, PDF_FIXTURE]);
}

async function waitForRenderedCanvases(page: Page) {
    await expect(page.getByTestId("compare-page-canvas").first()).toBeVisible({ timeout: 20_000 });
    const size = await page.evaluate(() => {
        const canvas = document.querySelector<HTMLCanvasElement>('[data-testid="compare-page-canvas"]');
        return canvas ? { width: canvas.width, height: canvas.height } : null;
    });
    expect(size).not.toBeNull();
    expect(size!.width).toBeGreaterThan(0);
    expect(size!.height).toBeGreaterThan(0);
}

test.describe("Compare PDF", () => {
    test.beforeEach(async ({ page }) => {
        await page.goto("/en-US/tools/compare");
    });

    test("shows drop zone initially", async ({ page }) => {
        await expect(page.getByText(/drop exactly 2 pdf/i)).toBeVisible();
    });

    test("uploading two PDFs shows dual-pane viewer with rendered pages", async ({ page }) => {
        await uploadTwoPdfs(page);
        await expect(page.getByText(/^A:/)).toBeVisible({ timeout: 15_000 });
        await expect(page.getByText(/^B:/)).toBeVisible({ timeout: 15_000 });
        await expect(page.getByRole("button", { name: /visual diff/i })).toBeVisible();
        await expect(page.getByRole("button", { name: /text diff/i })).toBeVisible();
        await waitForRenderedCanvases(page);
        const canvasCount = await page.getByTestId("compare-page-canvas").count();
        expect(canvasCount).toBeGreaterThanOrEqual(2);
    });

    test("can switch to text diff mode", async ({ page }) => {
        await uploadTwoPdfs(page);
        await expect(page.getByText(/^A:/)).toBeVisible({ timeout: 15_000 });
        await waitForRenderedCanvases(page);
        await page.getByRole("button", { name: /text diff/i }).click();
        await expect(
            page.getByText(/no text differences found|scanned pdf/i),
        ).toBeVisible({ timeout: 15_000 });
    });

    test("identical PDFs report no text differences", async ({ page }) => {
        await uploadTwoPdfs(page);
        await waitForRenderedCanvases(page);
        await page.getByRole("button", { name: /text diff/i }).click();
        await expect(page.getByText(/no text differences found/i)).toBeVisible({ timeout: 15_000 });
    });
});
