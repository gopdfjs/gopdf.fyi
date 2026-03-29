import { test, expect, type Page } from "@playwright/test";
import path from "path";

const PDF_FIXTURE = path.resolve(__dirname, "../fixtures/sample.pdf");

async function uploadPdf(page: Page, filePath: string = PDF_FIXTURE) {
    const fileInput = page.locator('input[type="file"]').first();
    await fileInput.setInputFiles(filePath);
}

test.describe("Edit PDF — Fabric.js Editor", () => {
    test.beforeEach(async ({ page }) => {
        page.on("console", msg => console.log(`[BROWSER] ${msg.text()}`));
        await page.goto("/en-US/tools/edit");
    });

    test("shows drop zone initially", async ({ page }) => {
        // DropZone should be visible before any file is uploaded
        await expect(page.getByText(/click to select|drag.*drop/i)).toBeVisible();
    });

    test("page title and description are correct", async ({ page }) => {
        await expect(
            page.getByRole("heading", { name: /Edit PDF/i })
        ).toBeVisible();
        await expect(
            page.getByText(/annotate|shapes|images/i)
        ).toBeVisible();
    });

    test("uploading a PDF shows the editor toolbar and canvas", async ({ page }) => {
        await uploadPdf(page);

        // Toolbar should appear after file upload
        await expect(page.getByRole("button", { name: "Select", exact: true })).toBeVisible({ timeout: 15_000 });

        // All tool buttons should be in the toolbar
        await expect(page.getByRole("button", { name: /rect/i })).toBeVisible();
        await expect(page.getByRole("button", { name: /text/i })).toBeVisible();
        await expect(page.getByRole("button", { name: /ellipse/i })).toBeVisible();
        await expect(page.getByRole("button", { name: /line/i })).toBeVisible();

        // The Fabric canvas element should be present
        await expect(page.locator("canvas")).toHaveCount(2); // PDF canvas + Fabric canvas
    });

    test("Save button is disabled until objects are added", async ({ page }) => {
        await uploadPdf(page);
        await page.waitForSelector("canvas", { timeout: 10_000 });

        const saveBtn = page.getByRole("button", { name: /save edited pdf/i });
        await expect(saveBtn).toBeDisabled();
    });

    test("clicking Rect adds an object and enables Save", async ({ page }) => {
        await uploadPdf(page);
        await page.waitForSelector("canvas", { timeout: 10_000 });

        await page.getByRole("button", { name: /rect/i }).click();
        await page.waitForTimeout(500); // Wait for Fabric sync

        // Save button should now be enabled
        const saveBtn = page.getByRole("button", { name: /save edited pdf/i });
        await expect(saveBtn).toBeEnabled({ timeout: 10_000 });
    });

    test("clicking Text adds a text object and enables Save", async ({ page }) => {
        await uploadPdf(page);
        await page.waitForSelector("canvas", { timeout: 10_000 });

        await page.getByRole("button", { name: /text/i }).click();
        await page.waitForTimeout(500);

        const saveBtn = page.getByRole("button", { name: /save edited pdf/i });
        await expect(saveBtn).toBeEnabled({ timeout: 10_000 });
    });

    test("clicking Ellipse adds an object and enables Save", async ({ page }) => {
        await uploadPdf(page);
        await page.waitForSelector("canvas", { timeout: 10_000 });

        await page.getByRole("button", { name: /ellipse/i }).click();
        await page.waitForTimeout(500);
        const saveBtn = page.getByRole("button", { name: /save edited pdf/i });
        await expect(saveBtn).toBeEnabled({ timeout: 10_000 });
    });

    test("Undo button is disabled on load, enabled after adding object", async ({ page }) => {
        await uploadPdf(page);
        await page.waitForSelector("canvas", { timeout: 10_000 });

        const undoBtn = page.getByRole("button", { name: /undo/i });
        await expect(undoBtn).toBeDisabled();

        await page.getByRole("button", { name: /rect/i }).click();
        await expect(undoBtn).toBeEnabled({ timeout: 5_000 });
    });

    test("Discard button clears the file and returns to drop zone", async ({ page }) => {
        await uploadPdf(page);
        await page.waitForSelector("canvas", { timeout: 10_000 });

        await page.getByRole("button", { name: /discard/i }).click();
        await expect(page.getByText(/click to select|drag.*drop/i)).toBeVisible();
    });

    test("saving produces a Download button", async ({ page }) => {
        await uploadPdf(page);
        await page.waitForSelector("canvas", { timeout: 10_000 });

        await page.getByRole("button", { name: /rect/i }).click();
        await expect(page.getByRole("button", { name: /save edited pdf/i })).toBeEnabled({ timeout: 5_000 });
        await page.getByRole("button", { name: /save edited pdf/i }).click();

        // Download Now button should appear after processing
        await expect(
            page.getByRole("button", { name: /download now/i })
        ).toBeVisible({ timeout: 30_000 });
    });

    test("page navigation shows page X of Y counter", async ({ page }) => {
        await uploadPdf(page);
        await page.waitForSelector("canvas", { timeout: 10_000 });

        await expect(page.getByText(/page 1 of/i)).toBeVisible();
    });
});
