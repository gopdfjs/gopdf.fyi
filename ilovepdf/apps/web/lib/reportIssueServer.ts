import {
  APP_VERSION,
  GITHUB_REPO_NAME,
  GITHUB_REPO_OWNER,
  buildIssueBody,
  buildIssueTitle,
  REPORT_ISSUE_MAX_DESCRIPTION_LEN,
  REPORT_ISSUE_MAX_STEPS_LEN,
  REPORT_ISSUE_MIN_DESCRIPTION_LEN,
  type IssueReportContext,
  type IssueReportInput,
} from "./githubIssueReport";

export {
  REPORT_ISSUE_MAX_DESCRIPTION_LEN,
  REPORT_ISSUE_MAX_STEPS_LEN,
  REPORT_ISSUE_MIN_DESCRIPTION_LEN,
} from "./githubIssueReport";

export interface ReportIssueRequestBody {
  description: string;
  steps?: string;
  context: IssueReportContext;
  /** Honeypot — must stay empty for real submissions. */
  website?: string;
}

export interface CreatedGitHubIssue {
  number: number;
  htmlUrl: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readString(value: unknown, maxLen: number): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > maxLen) return null;
  return trimmed;
}

/** Validate JSON body from the report dialog before calling GitHub. */
export function parseReportIssueRequest(body: unknown): ReportIssueRequestBody | null {
  if (!isRecord(body)) return null;

  const description = readString(body.description, REPORT_ISSUE_MAX_DESCRIPTION_LEN);
  if (!description || description.length < REPORT_ISSUE_MIN_DESCRIPTION_LEN) return null;

  const stepsRaw = body.steps;
  const steps =
    typeof stepsRaw === "string" && stepsRaw.trim()
      ? readString(stepsRaw, REPORT_ISSUE_MAX_STEPS_LEN) ?? undefined
      : undefined;

  if (!isRecord(body.context)) return null;
  const contextRecord = body.context;
  const pageUrl = readString(contextRecord.pageUrl, 2000);
  const locale = readString(contextRecord.locale, 16);
  if (!pageUrl || !locale) return null;

  const context: IssueReportContext = {
    pageUrl,
    locale,
    toolSlug: readString(contextRecord.toolSlug, 120) ?? undefined,
    toolTitle: readString(contextRecord.toolTitle, 200) ?? undefined,
    errorMessage: readString(contextRecord.errorMessage, 500) ?? undefined,
    userAgent: readString(contextRecord.userAgent, 500) ?? undefined,
  };

  const website = typeof body.website === "string" ? body.website : undefined;

  return { description, steps, context, website };
}

export function isHoneypotTripped(body: ReportIssueRequestBody): boolean {
  return Boolean(body.website?.trim());
}

export function toIssueReportInput(body: ReportIssueRequestBody): IssueReportInput {
  return {
    description: body.description,
    steps: body.steps,
    context: body.context,
  };
}

function parseIssueLabels(): string[] | undefined {
  const raw = process.env.GITHUB_ISSUE_LABELS?.trim();
  if (!raw) return undefined;
  const labels = raw.split(",").map((label) => label.trim()).filter(Boolean);
  return labels.length > 0 ? labels : undefined;
}

/** Create a GitHub issue via REST API (server-only; requires PAT). */
export async function createGitHubIssueFromReport(
  input: IssueReportInput,
  token: string,
): Promise<CreatedGitHubIssue> {
  const owner = process.env.GITHUB_REPO_OWNER?.trim() || GITHUB_REPO_OWNER;
  const repo = process.env.GITHUB_REPO_NAME?.trim() || GITHUB_REPO_NAME;
  const labels = parseIssueLabels();

  const payload: Record<string, unknown> = {
    title: buildIssueTitle(input),
    body: `${buildIssueBody(input)}\n\n---\n_Submitted via GoPDF.fyi report form (v${APP_VERSION})._`,
  };
  if (labels) payload.labels = labels;

  const response = await fetch(`https://api.github.com/repos/${owner}/${repo}/issues`, {
    method: "POST",
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      "User-Agent": "gopdf-fyi-report-form",
      "X-GitHub-Api-Version": "2022-11-28",
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(`GitHub API ${response.status}: ${detail.slice(0, 300)}`);
  }

  const data = (await response.json()) as { number?: number; html_url?: string };
  if (!data.number || !data.html_url) {
    throw new Error("GitHub API returned an unexpected payload");
  }

  return { number: data.number, htmlUrl: data.html_url };
}
