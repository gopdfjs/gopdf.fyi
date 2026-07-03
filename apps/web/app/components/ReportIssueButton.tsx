"use client";

import { useMemo, useRef, useState } from "react";
import { Bug, Check, Copy, ExternalLink, Loader2 } from "lucide-react";
import { usePathname } from "@gopdf/i18n";
import { useLocale, useTranslations } from "next-intl";
import {
  REPORT_ISSUE_API_PATH,
  buildCanonicalPageUrl,
  buildGitHubIssueUrl,
  buildIssueBody,
  buildIssueTitle,
  parseLocaleFromPathname,
  parseToolSlugFromPathname,
  resolveToolCatalogKey,
  type IssueReportContext,
} from "@/lib/githubIssueReport";

type Props = {
  className?: string;
  variant?: "link" | "tool";
  toolTitle?: string;
  errorMessage?: string;
};

function getTriggerClass(variant: "link" | "tool"): string {
  if (variant === "tool") {
    return "inline-flex items-center gap-2 shrink-0 rounded-xl border border-brand/30 bg-brand/5 px-4 py-2.5 text-sm font-bold text-brand hover:bg-brand/10 transition-colors shadow-sm";
  }
  return "inline-flex items-center gap-1.5 text-sm font-semibold text-gray-600 hover:text-brand transition-colors";
}

type SubmitState =
  | { status: "idle" }
  | { status: "submitting" }
  | { status: "success"; issueUrl: string; issueNumber: number }
  | { status: "error"; message: string };

export default function ReportIssueButton({
  className = "",
  variant = "link",
  toolTitle,
  errorMessage,
}: Props) {
  const t = useTranslations("ReportIssue");
  const tTools = useTranslations("Tools");
  const locale = useLocale();
  const pathname = usePathname();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [description, setDescription] = useState("");
  const [steps, setSteps] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [copied, setCopied] = useState(false);
  const [submitState, setSubmitState] = useState<SubmitState>({ status: "idle" });

  const baseContext = useMemo((): Omit<IssueReportContext, "userAgent"> => {
    const toolSlug = parseToolSlugFromPathname(pathname);
    const catalogKey = resolveToolCatalogKey(toolSlug);
    let resolvedTitle = toolTitle;

    if (!resolvedTitle && catalogKey) {
      resolvedTitle = tTools(catalogKey as Parameters<typeof tTools>[0]);
    } else if (!resolvedTitle && toolSlug) {
      resolvedTitle = toolSlug;
    }

    return {
      pageUrl: buildCanonicalPageUrl(pathname),
      locale: locale || parseLocaleFromPathname(pathname),
      toolSlug,
      toolTitle: resolvedTitle,
      errorMessage,
    };
  }, [pathname, locale, toolTitle, errorMessage, tTools]);

  const resolveReportContext = (): IssueReportContext => ({
    ...baseContext,
    userAgent: navigator.userAgent,
  });

  const resetDialog = () => {
    setCopied(false);
    setSubmitState({ status: "idle" });
  };

  const openDialog = () => {
    resetDialog();
    dialogRef.current?.showModal();
  };

  const closeDialog = () => {
    dialogRef.current?.close();
    resetDialog();
  };

  const buildInput = () => ({
    description,
    steps,
    context: resolveReportContext(),
  });

  const submitReport = async () => {
    if (!description.trim() || submitState.status === "submitting") return;

    setSubmitState({ status: "submitting" });
    try {
      const response = await fetch(REPORT_ISSUE_API_PATH, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          description,
          steps,
          context: resolveReportContext(),
          website: honeypot,
        }),
      });

      const data = (await response.json()) as {
        ok?: boolean;
        issueUrl?: string;
        issueNumber?: number;
        error?: string;
        message?: string;
      };

      if (response.ok && data.ok && data.issueUrl && data.issueNumber) {
        setSubmitState({
          status: "success",
          issueUrl: data.issueUrl,
          issueNumber: data.issueNumber,
        });
        return;
      }

      if (data.error === "not_configured") {
        setSubmitState({ status: "error", message: t("submitNotConfigured") });
        return;
      }

      setSubmitState({
        status: "error",
        message: data.message ?? t("submitError"),
      });
    } catch {
      setSubmitState({ status: "error", message: t("submitError") });
    }
  };

  const openGitHub = () => {
    if (!description.trim()) return;
    window.open(buildGitHubIssueUrl(buildInput()), "_blank", "noopener,noreferrer");
    closeDialog();
  };

  const copyReport = async () => {
    if (!description.trim()) return;
    const input = buildInput();
    const markdown = `# ${buildIssueTitle(input)}\n\n${buildIssueBody(input)}\n\n${buildGitHubIssueUrl(input)}`;
    await navigator.clipboard.writeText(markdown);
    setCopied(true);
  };

  const isSubmitting = submitState.status === "submitting";
  const isSuccess = submitState.status === "success";

  return (
    <>
      <button
        type="button"
        onClick={openDialog}
        className={`${getTriggerClass(variant)} ${className}`.trim()}
      >
        <Bug className="w-3.5 h-3.5" />
        {t("trigger")}
      </button>

      <dialog
        ref={dialogRef}
        className="m-auto w-[min(100%,32rem)] max-h-[85vh] rounded-2xl border border-gray-200 bg-white p-0 shadow-2xl backdrop:bg-black/40 open:flex open:flex-col"
        onClose={resetDialog}
      >
        <form
          method="dialog"
          className="flex flex-col max-h-[85vh]"
          onSubmit={(event) => event.preventDefault()}
        >
          <div className="border-b px-5 py-4">
            <h2 className="text-lg font-black text-gray-900">{t("title")}</h2>
            <p className="mt-1 text-xs text-gray-500 leading-relaxed">{t("hint")}</p>
          </div>

          <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
            {isSuccess ? (
              <div className="rounded-2xl border border-green-200 bg-green-50 p-4 text-center space-y-3">
                <Check className="w-6 h-6 text-green-600 mx-auto" />
                <p className="text-sm font-bold text-green-800">
                  {t("submitSuccess", { number: submitState.issueNumber })}
                </p>
                <a
                  href={submitState.issueUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-sm font-bold text-brand hover:underline"
                >
                  {t("viewIssue")} <ExternalLink className="w-4 h-4" />
                </a>
              </div>
            ) : (
              <>
                <label className="block">
                  <span className="text-xs font-bold text-gray-500 uppercase tracking-wide">
                    {t("descriptionLabel")}
                  </span>
                  <textarea
                    value={description}
                    onChange={(event) => setDescription(event.target.value)}
                    rows={4}
                    required
                    placeholder={t("descriptionPlaceholder")}
                    className="mt-2 w-full border rounded-xl px-3 py-2 text-sm font-medium resize-y"
                  />
                </label>

                <label className="block">
                  <span className="text-xs font-bold text-gray-500 uppercase tracking-wide">
                    {t("stepsLabel")}
                  </span>
                  <textarea
                    value={steps}
                    onChange={(event) => setSteps(event.target.value)}
                    rows={3}
                    placeholder={t("stepsPlaceholder")}
                    className="mt-2 w-full border rounded-xl px-3 py-2 text-sm font-medium resize-y"
                  />
                </label>

                <input
                  type="text"
                  name="website"
                  value={honeypot}
                  onChange={(event) => setHoneypot(event.target.value)}
                  tabIndex={-1}
                  autoComplete="off"
                  aria-hidden="true"
                  className="hidden"
                />

                <div className="rounded-xl bg-gray-50 border px-3 py-2 text-[11px] text-gray-600 font-mono space-y-1">
                  <p className="font-bold text-gray-500 uppercase tracking-wide text-[10px]">
                    {t("contextLabel")}
                  </p>
                  <p>{baseContext.pageUrl}</p>
                  {baseContext.toolTitle && <p>{baseContext.toolTitle}</p>}
                  {baseContext.errorMessage && (
                    <p className="text-red-600">{baseContext.errorMessage}</p>
                  )}
                </div>

                {submitState.status === "error" && (
                  <p className="text-xs font-bold text-red-500">{submitState.message}</p>
                )}

                <p className="text-[11px] text-gray-400 leading-relaxed">{t("privacyNote")}</p>
              </>
            )}
          </div>

          <div className="border-t px-5 py-4 flex flex-wrap gap-2">
            {isSuccess ? (
              <button
                type="button"
                onClick={closeDialog}
                className="w-full bg-brand text-white font-bold py-2.5 px-4 rounded-xl text-sm"
              >
                {t("close")}
              </button>
            ) : (
              <>
                <button
                  type="button"
                  disabled={!description.trim() || isSubmitting}
                  onClick={() => void submitReport()}
                  className="flex-1 min-w-40 inline-flex items-center justify-center gap-2 bg-brand hover:bg-brand-dark disabled:bg-gray-300 text-white font-bold py-2.5 px-4 rounded-xl text-sm"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" /> {t("submitting")}
                    </>
                  ) : (
                    t("submitReport")
                  )}
                </button>
                <button
                  type="button"
                  disabled={!description.trim() || isSubmitting}
                  onClick={openGitHub}
                  className="inline-flex items-center justify-center gap-2 border font-bold py-2.5 px-4 rounded-xl text-sm text-gray-700"
                >
                  <ExternalLink className="w-4 h-4" />
                  {t("openGitHub")}
                </button>
                <button
                  type="button"
                  disabled={!description.trim() || isSubmitting}
                  onClick={() => void copyReport()}
                  className="inline-flex items-center justify-center gap-2 border font-bold py-2.5 px-4 rounded-xl text-sm text-gray-700"
                >
                  {copied ? <Check className="w-4 h-4 text-green-600" /> : <Copy className="w-4 h-4" />}
                  {copied ? t("copied") : t("copyReport")}
                </button>
                <button
                  type="button"
                  onClick={closeDialog}
                  className="w-full sm:w-auto border font-bold py-2.5 px-4 rounded-xl text-sm text-gray-500"
                >
                  {t("cancel")}
                </button>
              </>
            )}
          </div>
        </form>
      </dialog>
    </>
  );
}
