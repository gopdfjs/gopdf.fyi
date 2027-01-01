import { describe, expect, it } from "vitest";
import {
  buildCanonicalPageUrl,
  buildGitHubIssueUrl,
  buildIssueBody,
  buildIssueTitle,
  parseLocaleFromPathname,
  parseToolSlugFromPathname,
  resolveToolCatalogKey,
} from "../githubIssueReport";

describe("githubIssueReport", () => {
  const baseContext = {
    pageUrl: "https://gopdf.fyi/en-US/tools/pdf-to-text",
    locale: "en-US",
    toolSlug: "pdf-to-text",
    toolTitle: "PDF to Text",
    userAgent: "TestAgent/1.0",
  };

  it("builds a GitHub new-issue URL with encoded title and body", () => {
    const url = buildGitHubIssueUrl({
      description: "Preview shows empty text",
      steps: "Upload sample.pdf and click extract",
      context: baseContext,
    });

    expect(url).toContain("github.com/systembugtj/ilovepdf/issues/new?");
    expect(url).toContain("title=");
    expect(url).toContain("body=");
    const parsed = new URL(url);
    expect(parsed.searchParams.get("body")).toContain("Preview shows empty text");
    expect(parsed.searchParams.get("body")).toContain("pdf-to-text");
  });

  it("includes optional UI error in the body", () => {
    const body = buildIssueBody({
      description: "Failed",
      context: { ...baseContext, errorMessage: "No text was found" },
    });
    expect(body).toContain("Error shown in UI: No text was found");
  });

  it("truncates long titles", () => {
    const title = buildIssueTitle({
      description: "x".repeat(200),
      context: baseContext,
    });
    expect(title.length).toBeLessThanOrEqual(80);
    expect(title.startsWith("[Bug]")).toBe(true);
  });

  it("builds canonical page URL from pathname", () => {
    expect(buildCanonicalPageUrl("/zh-CN/tools/sign")).toBe("https://gopdf.fyi/zh-CN/tools/sign");
    expect(buildCanonicalPageUrl("en-US/tools/merge")).toBe("https://gopdf.fyi/en-US/tools/merge");
  });

  it("parses tool slug and locale from pathname", () => {
    expect(parseToolSlugFromPathname("/zh-CN/tools/native-text-edit")).toBe("native-text-edit");
    expect(parseLocaleFromPathname("/zh-CN/tools/native-text-edit")).toBe("zh-CN");
    expect(parseToolSlugFromPathname("/en-US")).toBeUndefined();
  });

  it("resolves catalog keys for known slugs", () => {
    expect(resolveToolCatalogKey("pdf-to-epub")).toBe("pdfToEpub");
    expect(resolveToolCatalogKey("unknown-tool")).toBeUndefined();
  });
});
