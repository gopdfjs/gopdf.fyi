import { describe, expect, it } from "vitest";
import { locales } from "./locales";

const DEFAULT_LOCALE = "en-US";

describe("@gopdf/i18n locales", () => {
  it("includes the default locale used by routing", () => {
    expect(locales).toContain(DEFAULT_LOCALE);
  });

  it("does not contain duplicates", () => {
    expect(new Set(locales).size).toBe(locales.length);
  });
});
