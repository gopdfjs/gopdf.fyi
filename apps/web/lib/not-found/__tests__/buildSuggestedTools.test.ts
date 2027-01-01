import { describe, expect, it } from "vitest";
import { buildNotFoundSuggestedTools } from "../buildSuggestedTools";
import { NOT_FOUND_SUGGESTED_TOOL_SLUGS } from "../constants";

describe("buildNotFoundSuggestedTools", () => {
  it("maps slugs to localized labels and tool routes", () => {
    const tools = buildNotFoundSuggestedTools(
      NOT_FOUND_SUGGESTED_TOOL_SLUGS,
      (slug) => `label:${slug}`,
    );

    expect(tools).toEqual([
      { slug: "merge", label: "label:merge", href: "/tools/merge" },
      { slug: "compress", label: "label:compress", href: "/tools/compress" },
      { slug: "edit", label: "label:edit", href: "/tools/edit" },
      { slug: "split", label: "label:split", href: "/tools/split" },
    ]);
  });
});
