import { createNavigation } from "next-intl/navigation";
import { routing } from "./routing.core";

export { locales, type AppLocale, routing } from "./routing.core";

export const { Link, redirect, usePathname, useRouter, getPathname } =
  createNavigation(routing);
