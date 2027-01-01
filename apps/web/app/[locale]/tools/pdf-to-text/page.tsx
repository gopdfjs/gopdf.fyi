"use client";

import { useHistoryStore } from "@/lib/store";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { useToolCatalog } from "@/lib/useToolCatalog";
import ToolShell from "@/app/components/ToolShell";
import DropZone from "@/app/components/DropZone";
import DownloadButton from "@/app/components/DownloadButton";
import {
  TEXT_EXPORT_FORMAT,
  extensionForFormat,
  pdfToText,
  type TextExportFormat,
} from "@/lib/tools/pdfToText";
import { FileText, ArrowRight, Loader2, Info } from "lucide-react";

const FORMAT_OPTIONS: TextExportFormat[] = [
  TEXT_EXPORT_FORMAT.TXT,
  TEXT_EXPORT_FORMAT.RTF,
  TEXT_EXPORT_FORMAT.HTML,
];

const FORMAT_LABEL_KEY = {
  [TEXT_EXPORT_FORMAT.TXT]: "format.txt",
  [TEXT_EXPORT_FORMAT.RTF]: "format.rtf",
  [TEXT_EXPORT_FORMAT.HTML]: "format.html",
} as const satisfies Record<TextExportFormat, "format.txt" | "format.rtf" | "format.html">;

export default function PdfToTextPage() {
  const t = useTranslations("ToolPages.pdfToText");
  const { title, pageDesc, shortTitle } = useToolCatalog("pdf-to-text");
  const [file, setFile] = useState<File | null>(null);
  const [format, setFormat] = useState<TextExportFormat>(TEXT_EXPORT_FORMAT.TXT);
  const [includeImages, setIncludeImages] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState<{ current: number; total: number } | null>(null);
  const [result, setResult] = useState<Blob | null>(null);
  const [previewText, setPreviewText] = useState("");
  const [error, setError] = useState("");

  const run = async () => {
    if (!file) return;
    setProcessing(true);
    setResult(null);
    setPreviewText("");
    setError("");
    setProgress(null);
    try {
      const output = await pdfToText(
        file,
        {
          format,
          includeImagesInHtml: format === TEXT_EXPORT_FORMAT.HTML && includeImages,
        },
        (current, total) => setProgress({ current, total }),
      );

      const extractedText = output.previewText.replace(/^--- Page \d+ ---\s*$/gm, "").trim();
      if (!extractedText) {
        setError(t("previewEmpty"));
        return;
      }

      setResult(output.blob);
      setPreviewText(output.previewText);

      useHistoryStore.getState().addItem({
        name: file.name.replace(/\.pdf$/i, extensionForFormat(format)),
        tool: shortTitle,
        size: output.blob.size,
      });
    } catch {
      setError(t("errorConvert"));
    } finally {
      setProcessing(false);
    }
  };

  const resetFile = () => {
    setFile(null);
    setResult(null);
    setPreviewText("");
    setError("");
  };

  return (
    <ToolShell title={title} description={pageDesc} reportErrorMessage={error || undefined}>
      {!file ? (
        <DropZone
          onFiles={([f]) => {
            setFile(f);
            setResult(null);
            setPreviewText("");
            setError("");
          }}
        />
      ) : (
        <div className="bg-white border rounded-2xl p-4 flex items-center justify-between shadow-sm">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-50 rounded-lg flex items-center justify-center text-blue-600">
              <FileText className="w-6 h-6" />
            </div>
            <div>
              <p className="text-gray-900 font-bold text-sm truncate max-w-xs">{file.name}</p>
              <p className="text-gray-400 text-xs font-semibold">{(file.size / 1024).toFixed(0)} KB</p>
            </div>
          </div>
          <button
            onClick={resetFile}
            className="text-gray-400 hover:text-red-500 p-2 transition-colors"
            type="button"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          </button>
        </div>
      )}

      {file && !result && (
        <div className="mt-8 space-y-6">
          <div className="bg-blue-50/50 border border-blue-100 rounded-2xl p-6 flex gap-4">
            <div className="bg-blue-100 p-2 rounded-xl h-fit">
              <Info className="w-4 h-4 text-blue-600" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-blue-900 mb-1">{t("infoTitle")}</h3>
              <p className="text-xs text-blue-700/80 leading-relaxed font-medium">{t("infoBody")}</p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="text-xs font-bold text-gray-500 uppercase tracking-wide">{t("formatLabel")}</span>
              <select
                value={format}
                onChange={(e) => setFormat(e.target.value as TextExportFormat)}
                className="mt-2 w-full border rounded-xl px-3 py-2 text-sm font-medium"
              >
                {FORMAT_OPTIONS.map((value) => (
                  <option key={value} value={value}>
                    {t(FORMAT_LABEL_KEY[value])}
                  </option>
                ))}
              </select>
            </label>

            {format === TEXT_EXPORT_FORMAT.HTML && (
              <label className="flex items-center gap-2 mt-6 sm:mt-8">
                <input
                  type="checkbox"
                  checked={includeImages}
                  onChange={(e) => setIncludeImages(e.target.checked)}
                  className="rounded border-gray-300"
                />
                <span className="text-sm font-medium text-gray-700">{t("includeImages")}</span>
              </label>
            )}
          </div>

          <button
            onClick={run}
            disabled={processing}
            type="button"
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
            <FileText className="w-6 h-6 text-green-600 mx-auto mb-3" />
            <p className="text-green-800 font-bold">{t("success")}</p>
          </div>

          <div className="border rounded-2xl overflow-hidden">
            <div className="bg-gray-50 border-b px-4 py-2">
              <p className="text-xs font-bold text-gray-500 uppercase tracking-wide">{t("previewLabel")}</p>
            </div>
            <pre
              data-testid="pdf-to-text-preview"
              className="max-h-80 overflow-auto p-4 text-sm text-gray-800 whitespace-pre-wrap font-mono bg-white"
            >
              {previewText}
            </pre>
          </div>

          <DownloadButton
            data={result}
            filename={file.name.replace(/\.pdf$/i, extensionForFormat(format))}
            label={t("downloadAction")}
          />
        </div>
      )}
    </ToolShell>
  );
}
