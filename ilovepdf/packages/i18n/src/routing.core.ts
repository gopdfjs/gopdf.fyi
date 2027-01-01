import { defineRouting } from "next-intl/routing";
import { locales } from "./locales";

export { locales, type AppLocale } from "./locales";

/** next-intl routing config only (no React / next/navigation). Safe to import in Vitest. */
export const routing = defineRouting({
  locales: [...locales],
  defaultLocale: "en-US",
});
