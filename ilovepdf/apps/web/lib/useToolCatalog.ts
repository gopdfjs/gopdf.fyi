"use client";

import { useTranslations } from "next-intl";
import { getToolCatalogKey } from "./toolSlugToMessageKey";

/** Localized title + page subtitle for a tool route slug. */
export function useToolCatalog(slug: string) {
  const t = useTranslations("ToolsCatalog");
  const key = getToolCatalogKey(slug);
  return {
    title: t(`${key}.title`),
    pageDesc: t(`${key}.pageDesc`),
    /** Short name for history chips (same as card title). */
    shortTitle: t(`${key}.title`),
  };
}
