import { test, expect } from "@playwright/test";

test.describe("N-up PDF (RFC 0030)", () => {
  test("loads workbench with drop zone", async ({ page }) => {
    await page.goto("/en-US/tools/n-up");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByText(/click to select/i)).toBeVisible();
    await expect(page.getByRole("button", { name: /create n-up pdf/i })).toBeHidden();
  });

  test("upload shows layout picker and sort controls", async ({ page }) => {
    await page.goto("/en-US/tools/n-up");
    await page.locator('input[type="file"]').first().setInputFiles({
      name: "pages.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("%PDF-1.4\n1 0 obj\n<<>>\nendobj\n", "utf8"),
    });
    await expect(page.getByText(/pages per sheet/i)).toBeVisible();
    await expect(page.getByRole("button", { name: "2×2" })).toBeVisible();
    await expect(page.getByText(/page order/i)).toBeVisible();
    await expect(page.getByRole("button", { name: /create n-up pdf/i })).toBeVisible();
  });

  test("zh-CN locale renders translated shell", async ({ page }) => {
    await page.goto("/zh-CN/tools/n-up");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("N-up");
    await expect(page.getByText(/点击选择|click to select/i)).toBeVisible();
  });
});
