import { TOOL_SLUG_TO_MESSAGE_KEY } from "./toolSlugToMessageKey";

export const REPORT_ISSUE_API_PATH = "/api/report-issue" as const;
export const REPORT_ISSUE_MIN_DESCRIPTION_LEN = 8;
export const REPORT_ISSUE_MAX_DESCRIPTION_LEN = 4000;
export const REPORT_ISSUE_MAX_STEPS_LEN = 1500;

export const GITHUB_REPO_OWNER = "systembugtj" as const;
export const GITHUB_REPO_NAME = "ilovepdf" as const;

const DEFAULT_GITHUB_ISSUES_NEW_URL = `https://github.com/${GITHUB_REPO_OWNER}/${GITHUB_REPO_NAME}/issues/new`;

/** Override for forks; defaults to systembugtj/ilovepdf. */
export const GITHUB_ISSUES_NEW_URL =
  typeof process !== "undefined" && process.env.NEXT_PUBLIC_GITHUB_ISSUES_NEW_URL
    ? process.env.NEXT_PUBLIC_GITHUB_ISSUES_NEW_URL
    : DEFAULT_GITHUB_ISSUES_NEW_URL;

export const APP_VERSION =
  typeof process !== "undefined" && process.env.NEXT_PUBLIC_APP_VERSION
    ? process.env.NEXT_PUBLIC_APP_VERSION
    : "0.2.1";

export const DEFAULT_SITE_URL = "https://gopdf.fyi" as const;

/** Public site origin for issue context (not the dev server URL). */
export const SITE_URL =
  typeof process !== "undefined" && process.env.NEXT_PUBLIC_SITE_URL
    ? process.env.NEXT_PUBLIC_SITE_URL.replace(/\/+$/, "")
    : DEFAULT_SITE_URL;

/** SSR-safe canonical page URL: SITE_URL + locale pathname. */
export function buildCanonicalPageUrl(pathname: string): string {
  const normalizedPath = pathname.startsWith("/") ? pathname : `/${pathname}`;
  return `${SITE_URL}${normalizedPath}`;
}

export interface IssueReportContext {
  pageUrl: string;
  locale: string;
  toolSlug?: string;
  toolTitle?: string;
  errorMessage?: string;
  userAgent?: string;
}

export interface IssueReportInput {
  description: string;
  steps?: string;
  context: IssueReportContext;
}

const TITLE_MAX_LEN = 80;
const DESCRIPTION_MAX_LEN = 4000;

function truncate(text: string, max: number): string {
  const trimmed = text.trim();
  if (trimmed.length <= max) return trimmed;
  return `${trimmed.slice(0, max - 1)}…`;
}

/** First line of description, prefixed for GitHub issue title. */
export function buildIssueTitle(input: IssueReportInput): string {
  const toolLabel = input.context.toolTitle ?? input.context.toolSlug ?? "GoPDF";
  const summary = truncate(input.description.split(/\r?\n/)[0] ?? "Problem report", 48);
  return truncate(`[Bug] ${toolLabel}: ${summary}`, TITLE_MAX_LEN);
}

/** Markdown body prefilled for GitHub (no file uploads — client-side app). */
export function buildIssueBody(input: IssueReportInput): string {
  const { description, steps, context } = input;
  const lines = [
    "## What happened",
    truncate(description, DESCRIPTION_MAX_LEN),
    "",
    "## Steps to reproduce",
    steps?.trim() ? truncate(steps, 1500) : "_Not provided_",
    "",
    "## Context",
    `- Page: ${context.pageUrl}`,
    `- Tool: ${context.toolTitle ?? context.toolSlug ?? "—"}`,
    `- Locale: ${context.locale}`,
    `- App version: ${APP_VERSION}`,
    `- Browser: ${context.userAgent ?? "—"}`,
  ];

  if (context.errorMessage?.trim()) {
    lines.push(`- Error shown in UI: ${truncate(context.errorMessage, 500)}`);
  }

  lines.push(
    "",
    "## Privacy",
    "PDFs are processed in your browser only. Do not attach sensitive files unless you intend to share them.",
  );

  return lines.join("\n");
}

export function buildGitHubIssueUrl(input: IssueReportInput): string {
  const params = new URLSearchParams({
    title: buildIssueTitle(input),
    body: buildIssueBody(input),
  });
  return `${GITHUB_ISSUES_NEW_URL}?${params.toString()}`;
}

/** Parse `/en-US/tools/pdf-to-text` → `pdf-to-text`. */
export function parseToolSlugFromPathname(pathname: string): string | undefined {
  const match = pathname.match(/\/tools\/([^/?#]+)/);
  return match?.[1];
}

export function resolveToolCatalogKey(slug: string | undefined): string | undefined {
  if (!slug) return undefined;
  return TOOL_SLUG_TO_MESSAGE_KEY[slug];
}

/** Locale segment from pathname, e.g. `en-US`. */
export function parseLocaleFromPathname(pathname: string): string {
  const segment = pathname.split("/").filter(Boolean)[0];
  return segment ?? "en-US";
}
