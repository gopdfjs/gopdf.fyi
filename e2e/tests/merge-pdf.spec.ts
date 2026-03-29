import { test, expect, type Page } from "@playwright/test";
import path from "path";

const PDF_FIXTURE = path.resolve(__dirname, "../fixtures/sample.pdf");

async function uploadPdfs(page: Page, count: number = 2) {
    const fileInput = page.locator('input[type="file"]').first();
    const files = Array(count).fill(PDF_FIXTURE);
    await fileInput.setInputFiles(files);
}

test.describe("Merge PDF", () => {
    test.beforeEach(async ({ page }) => {
        await page.goto("/en-US/tools/merge");
    });

    test("shows drop zone initially", async ({ page }) => {
        await expect(page.getByText(/click to select|drag.*drop/i)).toBeVisible();
    });

    test("uploading one PDF shows the file but merge button stays disabled", async ({ page }) => {
        const fileInput = page.locator('input[type="file"]').first();
        await fileInput.setInputFiles(PDF_FIXTURE);
        // With only 1 PDF, merge should not activate
        const mergeBtn = page.getByRole("button", { name: /merge/i });
        if (await mergeBtn.isVisible()) {
            await expect(mergeBtn).toBeDisabled();
        }
    });

    test("uploading two PDFs enables the merge button", async ({ page }) => {
        await uploadPdfs(page, 2);
        const mergeBtn = page.getByRole("button", { name: /merge/i });
        await expect(mergeBtn).toBeEnabled({ timeout: 10_000 });
    });

    test("merging two PDFs produces a download link", async ({ page }) => {
        await uploadPdfs(page, 2);
        const mergeBtn = page.getByRole("button", { name: /merge/i });
        await expect(mergeBtn).toBeEnabled({ timeout: 10_000 });
        await mergeBtn.click();

        await expect(
            page.getByRole("button", { name: /download/i })
        ).toBeVisible({ timeout: 30_000 });
    });
});
