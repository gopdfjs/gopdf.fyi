import { expect, test } from "@playwright/test";

test("invalid PDF shows an error without leaving Save enabled", async ({ page }) => {
  await page.goto("/en-US/tools/metadata");
  await page.locator("input[type=file]").setInputFiles({
    name: "broken.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from("not a PDF"),
  });

  await expect(page.getByRole("alert").first()).toContainText("could not be read as a PDF");
  await expect(page.getByRole("button", { name: "Save metadata" })).toHaveCount(0);
  await expect(page.locator("input[type=file]")).toBeAttached();
});
