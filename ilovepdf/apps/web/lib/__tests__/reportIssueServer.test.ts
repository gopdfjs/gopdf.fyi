import { describe, expect, it, vi } from "vitest";
import {
  createGitHubIssueFromReport,
  isHoneypotTripped,
  parseReportIssueRequest,
  toIssueReportInput,
} from "../reportIssueServer";

describe("parseReportIssueRequest", () => {
  const valid = {
    description: "Preview is empty after upload",
    steps: "1. Upload PDF\n2. Click extract",
    context: {
      pageUrl: "https://gopdf.fyi/en-US/tools/pdf-to-text",
      locale: "en-US",
      toolSlug: "pdf-to-text",
      toolTitle: "PDF to Text",
      userAgent: "TestAgent/1.0",
    },
    website: "",
  };

  it("accepts a valid payload", () => {
    expect(parseReportIssueRequest(valid)).toEqual(valid);
  });

  it("rejects short descriptions", () => {
    expect(parseReportIssueRequest({ ...valid, description: "short" })).toBeNull();
  });

  it("detects honeypot submissions", () => {
    const tripped = parseReportIssueRequest({ ...valid, website: "https://spam.test" });
    expect(tripped && isHoneypotTripped(tripped)).toBe(true);
  });
});

describe("createGitHubIssueFromReport", () => {
  it("posts to GitHub REST API and returns issue url", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ number: 42, html_url: "https://github.com/systembugtj/ilovepdf/issues/42" }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const issue = await createGitHubIssueFromReport(
      toIssueReportInput({
        description: "Something broke on pdf-to-text",
        context: {
          pageUrl: "https://gopdf.fyi/en-US/tools/pdf-to-text",
          locale: "en-US",
        },
      }),
      "test-token",
    );

    expect(issue.number).toBe(42);
    expect(issue.htmlUrl).toContain("/issues/42");
    expect(fetchMock).toHaveBeenCalledWith(
      "https://api.github.com/repos/systembugtj/ilovepdf/issues",
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({
          Authorization: "Bearer test-token",
        }),
      }),
    );

    vi.unstubAllGlobals();
  });
});
