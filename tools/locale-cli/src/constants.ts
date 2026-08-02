/** All locale codes used by check (read-only scan). */
export const LOCALES = [
  "de",
  "en-CA",
  "en-GB",
  "en-US",
  "es",
  "fr",
  "ja",
  "ko",
  "ru",
  "zh-CN",
  "zh-TW",
] as const;

/** All locale codes written by translate. */
export const ALL_LOCALES = [...LOCALES] as const;

/** Workbench keys required for html/markdown-to-pdf tool pages. */
export const WORKBENCH_KEYS = [
  "loadFile",
  "pageSize",
  "orientation",
  "portrait",
  "landscape",
  "margin",
  "marginNone",
  "marginNormal",
  "marginWide",
  "printHint",
  "print",
  "placeholder",
  "emptyPreview",
  "truncated",
  "converting",
  "convert",
  "download",
] as const;

export const TOOL_PAGE_FIELDS = ["title", "homeDesc", "pageDesc"] as const;

export const AUTHOR_TOOL_PAGES = ["htmlToPdf", "markdownToPdf"] as const;

export const EN_US_LOCALE = "en-US";

export const MESSAGES_DIR_FLAG = "--messages-dir=";

export const SPECS_DIR = ".claude/skills/i18n-sync/specs";

export const MESSAGES_REL = "apps/web/messages";

export const REGISTRY_REL = "apps/web/lib/toolSlugRegistry.json";
