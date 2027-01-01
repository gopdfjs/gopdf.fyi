import { test, expect } from "@playwright/test";

test.describe("Form Filler (RFC 0031)", () => {
  test("loads workbench with drop zone", async ({ page }) => {
    await page.goto("/en-US/tools/form-filler");
    await expect(page.getByRole("heading", { level: 1, name: /fill pdf form/i })).toBeVisible();
    await expect(page.getByText(/click to select/i)).toBeVisible();
    await expect(page.getByRole("button", { name: /apply & download/i })).toBeHidden();
  });

  test("pdf without fields shows error", async ({ page }) => {
    await page.goto("/en-US/tools/form-filler");
    await page.locator('input[type="file"]').first().setInputFiles({
      name: "empty.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("%PDF-1.4\n1 0 obj\n<<>>\nendobj\n", "utf8"),
    });
    await expect(page.getByText(/no interactive form fields/i)).toBeVisible({ timeout: 15_000 });
  });

  test("zh-CN locale renders translated shell", async ({ page }) => {
    await page.goto("/zh-CN/tools/form-filler");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("表单");
    await expect(page.getByText(/点击选择|click to select/i)).toBeVisible();
  });
});
