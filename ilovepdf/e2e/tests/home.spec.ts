import { test, expect } from "@playwright/test";

test.describe("Home page", () => {
    test("page title contains GoPDF", async ({ page }) => {
        await page.goto("/en-US");
        await expect(page).toHaveTitle(/GoPDF/);
    });

    test("shows the hero headline", async ({ page }) => {
        await page.goto("/en-US");
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    });

    test("renders all major tool cards", async ({ page }) => {
        await page.goto("/en-US");
        const toolLinks = [
            "Merge PDF",
            "Split PDF",
            "Compress PDF",
            "Edit PDF",
            "Sign PDF",
            "Watermark PDF",
            "OCR PDF",
            "N-up PDF",
            "Fill PDF Form",
            "PDF to Text",
            "PDF to EPUB",
            "Edit PDF Text",
        ];
        for (const tool of toolLinks) {
            await expect(
                page.getByRole("link", { name: new RegExp(tool, "i") }).first()
            ).toBeVisible();
        }
    });

    test("clicking Edit PDF card navigates to the editor", async ({ page }) => {
        await page.goto("/en-US");
        await page.getByRole("link", { name: /Edit PDF/i }).first().click();
        await expect(page).toHaveURL(/\/tools\/edit/);
        await expect(
            page.getByRole("heading", { name: /Edit PDF/i })
        ).toBeVisible();
    });
});
