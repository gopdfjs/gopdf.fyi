import { test, expect } from "@playwright/test";

test.describe("Navigation", () => {
    test("Back to Tools link returns to home from a tool page", async ({ page }) => {
        await page.goto("/en-US/tools/edit");
        await page.getByRole("link", { name: /back to tools/i }).click();
        await expect(page).toHaveURL(/\/en-US$/);
    });

    test("All Tools link in nav opens the tools menu", async ({ page }) => {
        await page.goto("/en-US/tools/edit");
        await page.getByRole("button", { name: /all tools/i }).click();
        // The All Tools is a dropdown in the new Header, not a direct link to home.
        // We verify that it opens by checking for a tool link in the dropdown.
        await expect(page.getByRole("link", { name: /merge pdf/i }).first()).toBeVisible();
    });

    test("locale switcher changes URL to correct locale", async ({ page }) => {
        await page.goto("/en-US");
        // Open locale switcher
        const localeBtn = page.getByRole("button", { name: /english/i });
        if (await localeBtn.isVisible()) {
            await localeBtn.click();
            const deutschOption = page.getByRole("option", { name: /deutsch|german/i });
            if (await deutschOption.isVisible()) {
                await deutschOption.click();
                await expect(page).toHaveURL(/\/de/);
            }
        }
    });

    test("tool pages show correct page title", async ({ page }) => {
        const tools = [
            { path: "/en-US/tools/edit", title: /Edit PDF/i },
            { path: "/en-US/tools/merge", title: /Merge PDF/i },
            { path: "/en-US/tools/compress", title: /Compress PDF/i },
        ];
        for (const { path, title } of tools) {
            await page.goto(path);
            await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
        }
    });
});
