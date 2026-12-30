"use client";

import { useHistoryStore } from "@/lib/store";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { useToolCatalog } from "@/lib/useToolCatalog";
import ToolShell from "@/app/components/ToolShell";
import DropZone from "@/app/components/DropZone";
import DownloadButton from "@/app/components/DownloadButton";
import { EPUB_DEVICE_PRESET, pdfToEpub, type EpubDevicePreset } from "@/lib/tools/pdfToEpub";
import { BookOpen, ArrowRight, Loader2 } from "lucide-react";

const PRESET_OPTIONS: EpubDevicePreset[] = [
  EPUB_DEVICE_PRESET.GENERIC,
  EPUB_DEVICE_PRESET.KINDLE,
  EPUB_DEVICE_PRESET.KOBO,
  EPUB_DEVICE_PRESET.IPAD,
];

export default function PdfToEpubPage() {
  const t = useTranslations("ToolPages.pdfToEpub");
  const { title, pageDesc, shortTitle } = useToolCatalog("pdf-to-epub");
  const [file, setFile] = useState<File | null>(null);
  const [bookTitle, setBookTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [preset, setPreset] = useState<EpubDevicePreset>(EPUB_DEVICE_PRESET.GENERIC);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState<{ current: number; total: number } | null>(null);
  const [result, setResult] = useState<Blob | null>(null);
  const [error, setError] = useState("");

  const onSelectPdf = ([f]: File[]) => {
    setFile(f);
    setResult(null);
    setError("");
    setBookTitle(f.name.replace(/\.pdf$/i, ""));
  };

  const run = async () => {
    if (!file || !bookTitle.trim() || !author.trim()) return;
    setProcessing(true);
    setResult(null);
    setError("");
    setProgress(null);
    try {
      const coverImage = coverFile ? new Uint8Array(await coverFile.arrayBuffer()) : undefined;
      const blob = await pdfToEpub(
        file,
        {
          metadata: { title: bookTitle.trim(), author: author.trim() },
          devicePreset: preset,
          coverImage,
        },
        (current, total) => setProgress({ current, total }),
      );
      setResult(blob);
      useHistoryStore.getState().addItem({
        name: `${bookTitle.trim() || "book"}.epub`,
        tool: shortTitle,
        size: blob.size,
      });
    } catch {
      setError(t("errorConvert"));
    } finally {
      setProcessing(false);
    }
  };

  return (
    <ToolShell title={title} description={pageDesc}>
      {!file ? (
        <DropZone onFiles={onSelectPdf} />
      ) : (
        <div className="bg-white border rounded-2xl p-4 flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-violet-50 rounded-lg flex items-center justify-center text-violet-600">
              <BookOpen className="w-6 h-6" />
            </div>
            <div>
              <p className="text-gray-900 font-bold text-sm truncate max-w-xs">{file.name}</p>
              <p className="text-gray-400 text-xs font-semibold">{(file.size / 1024).toFixed(0)} KB</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setFile(null);
              setResult(null);
              setCoverFile(null);
            }}
            className="text-gray-400 hover:text-red-500 p-2 transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          </button>
        </div>
      )}

      {file && !result && (
        <div className="mt-8 space-y-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="text-xs font-bold text-gray-500 uppercase tracking-wide">{t("titleLabel")}</span>
              <input
                value={bookTitle}
                onChange={(e) => setBookTitle(e.target.value)}
                className="mt-2 w-full border rounded-xl px-3 py-2 text-sm font-medium"
              />
            </label>
            <label className="block">
              <span className="text-xs font-bold text-gray-500 uppercase tracking-wide">{t("authorLabel")}</span>
              <input
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                className="mt-2 w-full border rounded-xl px-3 py-2 text-sm font-medium"
              />
            </label>
            <label className="block">
              <span className="text-xs font-bold text-gray-500 uppercase tracking-wide">{t("presetLabel")}</span>
              <select
                value={preset}
                onChange={(e) => setPreset(e.target.value as EpubDevicePreset)}
                className="mt-2 w-full border rounded-xl px-3 py-2 text-sm font-medium"
              >
                {PRESET_OPTIONS.map((value) => (
                  <option key={value} value={value}>
                    {t(`preset.${value}`)}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="text-xs font-bold text-gray-500 uppercase tracking-wide">{t("coverLabel")}</span>
              <input
                type="file"
                accept="image/jpeg,image/png"
                onChange={(e) => setCoverFile(e.target.files?.[0] ?? null)}
                className="mt-2 w-full text-sm"
              />
            </label>
          </div>

          <button
            type="button"
            onClick={run}
            disabled={processing || !bookTitle.trim() || !author.trim()}
            className="w-full bg-brand hover:bg-brand-dark disabled:bg-gray-300 text-white font-bold py-4 rounded-2xl shadow-lg hover:shadow-xl transition-all flex items-center justify-center gap-2"
          >
            {processing ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                {progress
                  ? t("convertingPage", { current: progress.current, total: progress.total })
                  : t("converting")}
              </>
            ) : (
              <>
                {t("convertAction")} <ArrowRight className="w-5 h-5" />
              </>
            )}
          </button>
          {error && <p className="text-red-500 text-xs font-bold text-center">{error}</p>}
        </div>
      )}

      {result && file && (
        <div className="mt-8 space-y-4">
          <div className="bg-green-50 border border-green-200 rounded-2xl p-6 text-center">
            <BookOpen className="w-6 h-6 text-violet-600 mx-auto mb-3" />
            <p className="text-green-800 font-bold">{t("success")}</p>
          </div>
          <DownloadButton
            data={result}
            filename={`${bookTitle.trim() || "book"}.epub`}
            label={t("downloadAction")}
          />
        </div>
      )}
    </ToolShell>
  );
}
