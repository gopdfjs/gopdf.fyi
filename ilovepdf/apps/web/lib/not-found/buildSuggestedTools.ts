import type { NotFoundSuggestedToolSlug } from "./constants";

export type NotFoundSuggestedTool = {
  slug: NotFoundSuggestedToolSlug;
  label: string;
  href: `/tools/${NotFoundSuggestedToolSlug}`;
};

/** Pure builder — easy to unit test without React/intl mocks. */
export function buildNotFoundSuggestedTools(
  slugs: readonly NotFoundSuggestedToolSlug[],
  getLabel: (slug: NotFoundSuggestedToolSlug) => string,
): NotFoundSuggestedTool[] {
  return slugs.map((slug) => ({
    slug,
    label: getLabel(slug),
    href: `/tools/${slug}`,
  }));
}
