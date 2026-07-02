import { test, expect, type Page } from "@playwright/test";
import path from "path";

const PDF_FIXTURE = path.resolve(__dirname, "../fixtures/sample.pdf");

async function uploadTwoPdfs(page: Page) {
    const fileInput = page.locator('input[type="file"]').first();
    await fileInput.setInputFiles([PDF_FIXTURE, PDF_FIXTURE]);
}

test.describe("Compare PDF", () => {
    test.beforeEach(async ({ page }) => {
        await page.goto("/en-US/tools/compare");
    });

    test("shows drop zone initially", async ({ page }) => {
        await expect(page.getByText(/drop exactly 2 pdf/i)).toBeVisible();
    });

    test("uploading two PDFs shows dual-pane viewer", async ({ page }) => {
        await uploadTwoPdfs(page);
        await expect(page.getByText(/^A:/)).toBeVisible({ timeout: 15_000 });
        await expect(page.getByText(/^B:/)).toBeVisible({ timeout: 15_000 });
        await expect(page.getByRole("button", { name: /visual diff/i })).toBeVisible();
        await expect(page.getByRole("button", { name: /text diff/i })).toBeVisible();
    });

    test("can switch to text diff mode", async ({ page }) => {
        await uploadTwoPdfs(page);
        await expect(page.getByText(/^A:/)).toBeVisible({ timeout: 15_000 });
        await page.getByRole("button", { name: /text diff/i }).click();
        await expect(
            page.getByText(/no text differences found|scanned pdf/i),
        ).toBeVisible({ timeout: 15_000 });
    });
});
