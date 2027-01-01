import {
  createGitHubIssueFromReport,
  isHoneypotTripped,
  parseReportIssueRequest,
  toIssueReportInput,
} from "@/lib/reportIssueServer";

export const runtime = "nodejs";

/** Anonymous user report → GitHub issue via server PAT (Vercel env). */
export async function POST(request: Request) {
  const token = process.env.GITHUB_ISSUES_TOKEN?.trim();
  if (!token) {
    return Response.json(
      { error: "not_configured", message: "Issue reporting is not configured on this deployment." },
      { status: 503 },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "invalid_json" }, { status: 400 });
  }

  const parsed = parseReportIssueRequest(body);
  if (!parsed) {
    return Response.json({ error: "invalid_payload" }, { status: 400 });
  }

  if (isHoneypotTripped(parsed)) {
    return Response.json({ ok: true, skipped: true });
  }

  try {
    const issue = await createGitHubIssueFromReport(toIssueReportInput(parsed), token);
    return Response.json({ ok: true, issueNumber: issue.number, issueUrl: issue.htmlUrl });
  } catch (error) {
    const message = error instanceof Error ? error.message : "unknown_error";
    return Response.json({ error: "github_failed", message }, { status: 502 });
  }
}
