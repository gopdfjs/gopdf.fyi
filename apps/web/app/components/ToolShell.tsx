"use client";
import React from "react";
import { Link } from "@gopdf/i18n";
import { useTranslations } from "next-intl";
import ReportIssueButton from "@/app/components/ReportIssueButton";

interface Props {
  title: string;
  description: string;
  children: React.ReactNode;
  /** Shown in GitHub report when a tool error is visible. */
  reportErrorMessage?: string;
}

export default function ToolShell({ title, description, children, reportErrorMessage }: Props) {
  const t = useTranslations("ToolShell");
  const tReport = useTranslations("ReportIssue");

  return (
    <div className="min-h-[calc(100vh-3.5rem)] bg-gray-50 flex flex-col items-center">
      <div className="w-full bg-white border-b py-12 px-4 shadow-sm">
        <div className="max-w-3xl mx-auto text-center relative">
          <Link href="/" className="absolute -top-6 left-0 text-gray-400 hover:text-brand transition-colors flex items-center gap-1 text-sm font-medium">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            {t("backToTools")}
          </Link>
          <h1 className="text-3xl font-black text-gray-900 tracking-tight">{title}</h1>
          <p className="mt-2 text-gray-500 font-medium">{description}</p>
        </div>
      </div>

      <div className="w-full max-w-3xl mx-auto px-4 py-12 flex-1">
        <div className="bg-white rounded-3xl border border-gray-200 shadow-xl overflow-hidden min-h-[400px] flex flex-col">
          <div className="flex-1 p-8 md:p-12">{children}</div>

          <div className="border-t border-gray-100 bg-gray-50/90 px-8 md:px-12 py-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 rounded-2xl border border-gray-200 bg-white px-5 py-4 shadow-sm">
              <div className="min-w-0">
                <p className="text-sm font-bold text-gray-900">{tReport("bannerTitle")}</p>
                <p className="mt-1 text-xs text-gray-500 leading-relaxed">{tReport("bannerBody")}</p>
              </div>
              <ReportIssueButton
                variant="tool"
                toolTitle={title}
                errorMessage={reportErrorMessage}
              />
            </div>
          </div>
        </div>

        <p className="text-center text-gray-400 text-[10px] font-bold uppercase tracking-widest mt-8">
          {t("privacyFooter")}
        </p>
      </div>
    </div>
  );
}
