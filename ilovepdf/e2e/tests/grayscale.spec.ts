import { test, expect } from "@playwright/test";

test.describe("Grayscale PDF (RFC 0028)", () => {
  test("loads workbench with drop zone", async ({ page }) => {
    await page.goto("/en-US/tools/grayscale");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByText(/click to select/i)).toBeVisible();
    await expect(page.getByRole("button", { name: /convert to grayscale/i })).toBeHidden();
  });

  test("upload shows mode toggle and convert action", async ({ page }) => {
    await page.goto("/en-US/tools/grayscale");
    await page.locator('input[type="file"]').first().setInputFiles({
      name: "color.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("%PDF-1.4\n1 0 obj\n<<>>\nendobj\n", "utf8"),
    });
    await expect(page.getByText(/conversion mode/i)).toBeVisible();
    await expect(
      page.getByRole("radio", { name: /grayscale \(shades of gray\)/i }),
    ).toBeVisible();
    await expect(
      page.getByRole("radio", { name: /black & white \(high contrast\)/i }),
    ).toBeVisible();
    await expect(page.getByRole("button", { name: /convert to grayscale/i })).toBeVisible();
  });

  test("zh-CN locale renders translated shell", async ({ page }) => {
    await page.goto("/zh-CN/tools/grayscale");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("灰度");
    await expect(page.getByText(/点击选择|click to select/i)).toBeVisible();
  });
});
