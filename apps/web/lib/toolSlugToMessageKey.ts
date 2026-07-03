import registry from "./toolSlugRegistry.json";

/** Maps URL segment under `/tools/[slug]` to `ToolsCatalog` message keys (camelCase). */
export const TOOL_SLUG_TO_MESSAGE_KEY: Record<string, string> = registry;

export function getToolCatalogKey(slug: string): string {
  const key = TOOL_SLUG_TO_MESSAGE_KEY[slug];
  if (!key) {
    throw new Error(`No ToolsCatalog mapping for tools slug: ${slug}`);
  }
  return key;
}
