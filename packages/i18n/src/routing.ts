import { defineRouting } from "next-intl/routing";
import { createNavigation } from "next-intl/navigation";
import { locales } from "./locales";

export { locales, type AppLocale } from "./locales";

export const routing = defineRouting({
  locales: [...locales],
  defaultLocale: "en-US",
});

export const { Link, redirect, usePathname, useRouter, getPathname } =
  createNavigation(routing);
