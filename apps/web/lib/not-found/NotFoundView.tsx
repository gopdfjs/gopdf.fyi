"use client";

import { Link } from "@gopdf/i18n";
import { ArrowLeft, FileX2, LayoutGrid } from "lucide-react";
import {
  NOT_FOUND_PRIMARY_CTA_CLASS,
  NOT_FOUND_SECONDARY_CTA_CLASS,
  NOT_FOUND_TOOL_CHIP_CLASS,
} from "./constants";
import { useNotFoundPage } from "./useNotFoundPage";

type NotFoundViewProps = {
  /** Root not-found has no locale layout — show a minimal branded header. */
  variant?: "embedded" | "standalone";
};

export function NotFoundView({ variant = "embedded" }: NotFoundViewProps) {
  const {
    code,
    title,
    subtitle,
    homeCta,
    browseToolsCta,
    suggestedToolsLabel,
    suggestedTools,
  } = useNotFoundPage();

  return (
    <div className="relative flex min-h-full flex-1 flex-col overflow-hidden bg-gray-50">
      {variant === "standalone" ? (
        <header className="relative z-10 border-b border-white/60 bg-white/80 px-4 py-4 backdrop-blur-md">
          <div className="mx-auto flex max-w-5xl items-center">
            <Link href="/" className="group flex items-center gap-2">
              <img
                src="/logo.png"
                alt="GoPDF"
                className="h-9 w-9 rounded-xl object-cover shadow-lg shadow-brand/20 transition-transform group-hover:scale-105"
              />
              <span className="text-lg font-black tracking-tighter text-gray-900">
                GoPDF<span className="text-brand">.fyi</span>
              </span>
            </Link>
          </div>
        </header>
      ) : null}

      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -left-16 top-10 h-72 w-72 rounded-full bg-brand opacity-20 blur-[120px]" />
        <div className="absolute bottom-0 right-0 h-96 w-96 rounded-full bg-brand-dark opacity-15 blur-[140px]" />
      </div>

      <div className="relative flex flex-1 flex-col items-center justify-center px-4 py-16">
        <div className="w-full max-w-xl rounded-3xl border border-white/70 bg-white/90 p-10 text-center shadow-xl shadow-brand/10 backdrop-blur-sm">
          <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-light text-brand shadow-inner">
            <FileX2 className="h-8 w-8" aria-hidden />
          </div>

          <p
            className="bg-linear-to-br from-brand to-brand-dark bg-clip-text text-7xl font-black tracking-tighter text-transparent"
            aria-hidden
          >
            {code}
          </p>

          <div className="mt-4 space-y-3">
            <h1 className="text-3xl font-bold text-gray-900">{title}</h1>
            <p className="mx-auto max-w-md leading-relaxed text-gray-600">{subtitle}</p>
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link href="/" className={NOT_FOUND_PRIMARY_CTA_CLASS}>
              <ArrowLeft className="h-4 w-4" aria-hidden />
              {homeCta}
            </Link>
            <Link href="/tools" className={NOT_FOUND_SECONDARY_CTA_CLASS}>
              <LayoutGrid className="h-4 w-4" aria-hidden />
              {browseToolsCta}
            </Link>
          </div>
        </div>

        <div className="mt-10 w-full max-w-xl">
          <p className="mb-3 text-center text-xs font-bold uppercase tracking-[0.2em] text-gray-400">
            {suggestedToolsLabel}
          </p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {suggestedTools.map((tool) => (
              <Link
                key={tool.slug}
                href={tool.href}
                className={NOT_FOUND_TOOL_CHIP_CLASS}
              >
                {tool.label}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
