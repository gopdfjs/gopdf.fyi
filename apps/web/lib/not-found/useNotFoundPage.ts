"use client";

import { useTranslations } from "next-intl";
import { getToolCatalogKey } from "@/lib/toolSlugToMessageKey";
import { buildNotFoundSuggestedTools } from "./buildSuggestedTools";
import {
  NOT_FOUND_SUGGESTED_TOOL_SLUGS,
  type NotFoundSuggestedToolSlug,
} from "./constants";

/** Copy + quick links for the 404 experience. */
export function useNotFoundPage() {
  const t = useTranslations("NotFound");
  const tTools = useTranslations("ToolsCatalog");

  const getToolLabel = (slug: NotFoundSuggestedToolSlug) =>
    tTools(`${getToolCatalogKey(slug)}.title`);

  return {
    code: t("code"),
    title: t("title"),
    subtitle: t("subtitle"),
    homeCta: t("homeCta"),
    browseToolsCta: t("browseToolsCta"),
    suggestedToolsLabel: t("suggestedTools"),
    suggestedTools: buildNotFoundSuggestedTools(
      NOT_FOUND_SUGGESTED_TOOL_SLUGS,
      getToolLabel,
    ),
  };
}
