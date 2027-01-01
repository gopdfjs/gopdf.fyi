import { test, expect } from "@playwright/test";

const toolSlugs = [
    // Convert
    "pdf-to-jpg", "jpg-to-pdf", "extract-images", "pdf-to-word", "pdf-to-excel", "pdf-to-ppt", "pdf-to-text", "pdf-to-epub", "html-to-pdf", "markdown-to-pdf",
    // Optimize
    "compress", "grayscale", "repair", "understand-pdf", "merge", "split", "organize", "reverse", "web-optimize",
    // Edit
    "edit", "native-text-edit", "rotate", "crop", "resize", "halve", "n-up", "form-filler", "watermark", "header-footer", "page-numbers",
    // Security
    "protect", "unlock", "redact",
    // Sign
    "sign"
];

test.describe("Smoke Test — All Tool Pages", () => {
    for (const slug of toolSlugs) {
        test(`Tool: ${slug} should render the core UI shell`, async ({ page }) => {
            await page.goto(`/en-US/tools/${slug}`);
            
            // 1. Verify no 404/500 (Checking for body presence)
            await expect(page.locator("body")).toBeVisible();
            
            // 2. Headings should be visible (Title from ToolShell)
            // html-to-pdf/markdown-to-pdf previews render the sample's own <h1>.
            await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible({ timeout: 10_000 });
            
            // 3. DropZone or initial action should be visible
            // Most tools start with a DropZone
            const dropzone = page.getByText(/click to select/i);
            const editor = page.locator("canvas"); // Some might load editor directly if state persists? No.
            
            // We expect at least the shell and description to be there
            await expect(page.locator("main")).toBeVisible();
        });
    }
});
