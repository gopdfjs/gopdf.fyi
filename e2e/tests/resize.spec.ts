import { test, expect } from "@playwright/test";

test.describe("Resize PDF (RFC 0040)", () => {
  test("loads workbench with drop zone", async ({ page }) => {
    await page.goto("/en-US/tools/resize");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByText(/click to select/i)).toBeVisible();
    await expect(page.getByRole("button", { name: /resize pdf/i })).toBeHidden();
  });

  test("upload shows preset, scope, mode controls and preview region", async ({ page }) => {
    await page.goto("/en-US/tools/resize");
    await page.locator('input[type="file"]').first().setInputFiles({
      name: "pages.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("%PDF-1.4\n1 0 obj\n<<>>\nendobj\n", "utf8"),
    });
    await expect(page.getByText("Target paper size", { exact: true })).toBeVisible();
    await expect(page.getByText(/page scope/i)).toBeVisible();
    await expect(page.getByText(/scaling mode/i)).toBeVisible();
    await expect(page.getByText(/preview \(page 1\)/i)).toBeVisible();
    await expect(page.getByRole("button", { name: /resize pdf/i })).toBeVisible();
  });

  test("zh-CN locale renders translated shell", async ({ page }) => {
    await page.goto("/zh-CN/tools/resize");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("调整");
    await expect(page.getByText(/点击选择|click to select/i)).toBeVisible();
  });
});
