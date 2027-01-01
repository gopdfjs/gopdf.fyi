import { test, expect } from "@playwright/test";

test.describe("Reverse PDF (RFC 0041)", () => {
  test("loads workbench with drop zone", async ({ page }) => {
    await page.goto("/en-US/tools/reverse");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByText(/click to select/i)).toBeVisible();
    await expect(page.getByRole("button", { name: /reverse pages/i })).toBeHidden();
  });

  test("upload shows preview region and reverse button", async ({ page }) => {
    await page.goto("/en-US/tools/reverse");
    await page.locator('input[type="file"]').first().setInputFiles({
      name: "pages.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("%PDF-1.4\n1 0 obj\n<<>>\nendobj\n", "utf8"),
    });
    await expect(page.getByText(/preview before reversing/i)).toBeVisible();
    await expect(page.getByRole("button", { name: /reverse pages/i })).toBeVisible();
  });

  test("zh-CN locale renders translated shell", async ({ page }) => {
    await page.goto("/zh-CN/tools/reverse");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("反转");
    await expect(page.getByText(/点击选择|click to select/i)).toBeVisible();
  });
});
