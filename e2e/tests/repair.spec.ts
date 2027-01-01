import { test, expect } from "@playwright/test";

test.describe("Repair PDF (RFC 0027)", () => {
  test("loads workbench with drop zone", async ({ page }) => {
    await page.goto("/en-US/tools/repair");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByText(/click to select/i)).toBeVisible();
    await expect(page.getByRole("button", { name: /repair pdf/i })).toBeHidden();
  });

  test("upload shows repair action", async ({ page }) => {
    await page.goto("/en-US/tools/repair");
    await page.locator('input[type="file"]').first().setInputFiles({
      name: "broken.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("%PDF-1.4\n1 0 obj\n<<>>\nendobj\n", "utf8"),
    });
    await expect(page.getByRole("button", { name: /repair pdf/i })).toBeVisible();
  });

  test("zh-CN locale renders translated shell", async ({ page }) => {
    await page.goto("/zh-CN/tools/repair");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("修复");
    await expect(page.getByText(/点击选择|click to select/i)).toBeVisible();
  });
});
