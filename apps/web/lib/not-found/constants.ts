/** Popular tools surfaced on the 404 page for quick recovery. */
export const NOT_FOUND_SUGGESTED_TOOL_SLUGS = [
  "merge",
  "compress",
  "edit",
  "split",
] as const;

export type NotFoundSuggestedToolSlug = (typeof NOT_FOUND_SUGGESTED_TOOL_SLUGS)[number];

export const NOT_FOUND_PRIMARY_CTA_CLASS =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-brand px-5 py-2.5 text-sm font-bold text-white shadow-lg shadow-brand/20 transition-transform hover:scale-[1.02] active:scale-[0.98]";

export const NOT_FOUND_SECONDARY_CTA_CLASS =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-5 py-2.5 text-sm font-bold text-gray-700 transition-colors hover:border-brand hover:text-brand";

export const NOT_FOUND_TOOL_CHIP_CLASS =
  "flex items-center justify-center rounded-xl border border-gray-100 bg-white px-4 py-3 text-sm font-semibold text-gray-700 shadow-sm transition-all hover:border-brand/40 hover:text-brand hover:shadow-md";
