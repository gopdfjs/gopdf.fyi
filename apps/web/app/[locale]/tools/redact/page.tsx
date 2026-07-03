"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Eraser, Loader2, Search, ChevronLeft, ChevronRight } from "lucide-react";
import { pdfjs } from "@/lib/pdfWorker";
import { useHistoryStore } from "@/lib/store";
import { useToolCatalog } from "@/lib/useToolCatalog";
import ToolShell from "@/app/components/ToolShell";
import DropZone from "@/app/components/DropZone";
import DownloadButton from "@/app/components/DownloadButton";
import RedactPageCanvas from "./RedactPageCanvas";
import {
  findPatternRegions,
  loadPdfFromFile,
  redactPdf,
  type RedactPatternKey,
  type RedactRegion,
} from "@/lib/tools/redact";

const PATTERN_KEYS: RedactPatternKey[] = ["ssn", "creditCard", "email"];

export default function RedactPage() {
  const t = useTranslations("ToolPages.redact");
  const { title, pageDesc, shortTitle } = useToolCatalog("redact");

  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [pageIndex, setPageIndex] = useState(0);
  const [regions, setRegions] = useState<RedactRegion[]>([]);
  const [patterns, setPatterns] = useState<Record<RedactPatternKey, boolean>>({
    ssn: true,
    creditCard: true,
    email: false,
  });
  const [scrubMetadata, setScrubMetadata] = useState(false);
  const [previewMode, setPreviewMode] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [progress, setProgress] = useState<{ current: number; total: number } | null>(null);
  const [result, setResult] = useState<Uint8Array | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!file) {
      setPageCount(0);
      setPageIndex(0);
      setRegions([]);
      return;
    }
    void (async () => {
      const pdf = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
      setPageCount(pdf.numPages);
      setPageIndex(0);
      setRegions([]);
    })();
  }, [file]);

  const addRegion = (region: RedactRegion) => {
    setRegions((prev) => [...prev, region]);
    setResult(null);
  };

  const removeRegion = (index: number) => {
    setRegions((prev) => prev.filter((_, i) => i !== index));
    setResult(null);
  };

  const runPatternScan = async () => {
    if (!file) return;
    setScanning(true);
    setError("");
    try {
      const doc = await loadPdfFromFile(file);
      const active = PATTERN_KEYS.filter((k) => patterns[k]);
      const found = await findPatternRegions(doc, active);
      setRegions((prev) => [...prev, ...found]);
    } catch {
      setError(t("errorScan"));
    } finally {
      setScanning(false);
    }
  };

  const run = async () => {
    if (!file || regions.length === 0) return;
    setProcessing(true);
    setResult(null);
    setError("");
    setProgress(null);
    try {
      const bytes = await redactPdf(
        file,
        regions,
        { scrubMetadata },
        (current, total) => setProgress({ current, total }),
      );
      setResult(bytes);
      useHistoryStore.getState().addItem({
        name: file.name.replace(/\.pdf$/i, "-redacted.pdf"),
        tool: shortTitle,
        size: bytes.byteLength,
      });
    } catch {
      setError(t("errorApply"));
    } finally {
      setProcessing(false);
    }
  };

  return (
    <ToolShell title={title} description={pageDesc}>
      {!file ? (
        <DropZone onFiles={([f]) => { setFile(f); setResult(null); setError(""); }} />
      ) : (
        <div className="space-y-6">
          <div className="bg-white border rounded-2xl p-4 flex items-center justify-between shadow-sm">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 bg-gray-900 rounded-lg flex items-center justify-center text-white shrink-0">
                <Eraser className="w-5 h-5" />
              </div>
              <span className="text-sm font-bold text-gray-900 truncate">{file.name}</span>
            </div>
            <button
              type="button"
              onClick={() => { setFile(null); setResult(null); setRegions([]); }}
              className="text-xs font-bold text-red-500 hover:text-red-700"
            >
              {t("removeFile")}
            </button>
          </div>

          <p className="text-xs text-gray-500 bg-gray-50 border rounded-xl px-4 py-3">{t("infoBody")}</p>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-gray-500 uppercase tracking-widest">
                  {t("pageLabel", { current: pageIndex + 1, total: pageCount })}
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={pageIndex <= 0}
                    onClick={() => setPageIndex((p) => p - 1)}
                    className="p-2 rounded-lg border disabled:opacity-40"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    disabled={pageIndex >= pageCount - 1}
                    onClick={() => setPageIndex((p) => p + 1)}
                    className="p-2 rounded-lg border disabled:opacity-40"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <RedactPageCanvas
                file={file}
                pageIndex={pageIndex}
                regions={regions}
                onAddRegion={addRegion}
                previewMode={previewMode}
              />
              <p className="text-xs text-gray-400">{t("drawHint")}</p>
            </div>

            <div className="space-y-4">
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={previewMode}
                  onChange={(e) => setPreviewMode(e.target.checked)}
                />
                {t("previewLabel")}
              </label>

              <div className="border rounded-xl p-4 space-y-2">
                <p className="text-xs font-bold text-gray-500 uppercase tracking-widest">{t("patternLabel")}</p>
                {PATTERN_KEYS.map((key) => (
                  <label key={key} className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={patterns[key]}
                      onChange={(e) => setPatterns((p) => ({ ...p, [key]: e.target.checked }))}
                    />
                    {t(`pattern_${key}`)}
                  </label>
                ))}
                <button
                  type="button"
                  onClick={() => void runPatternScan()}
                  disabled={scanning}
                  className="w-full mt-2 flex items-center justify-center gap-2 border rounded-lg py-2 text-sm font-semibold hover:bg-gray-50 disabled:opacity-50"
                >
                  {scanning ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                  {t("findPatternsAction")}
                </button>
              </div>

              <label className="flex items-start gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={scrubMetadata}
                  onChange={(e) => setScrubMetadata(e.target.checked)}
                  className="mt-1"
                />
                <span>
                  <span className="font-semibold block">{t("scrubMetadataLabel")}</span>
                  <span className="text-xs text-gray-500">{t("scrubMetadataHint")}</span>
                </span>
              </label>

              <p className="text-xs text-gray-500">{t("regionsCount", { count: regions.length })}</p>
              <ul className="max-h-40 overflow-y-auto text-xs space-y-1">
                {regions.map((r, i) => (
                  <li key={`${r.pageIndex}-${i}`} className="flex justify-between gap-2 border rounded px-2 py-1">
                    <span>{t("regionItem", { page: r.pageIndex + 1 })}</span>
                    <button type="button" className="text-red-500" onClick={() => removeRegion(i)}>
                      {t("removeRegion")}
                    </button>
                  </li>
                ))}
              </ul>

              <button
                type="button"
                onClick={() => void run()}
                disabled={processing || regions.length === 0}
                className="w-full bg-gray-900 hover:bg-black disabled:bg-gray-300 text-white font-semibold py-3 rounded-xl"
              >
                {processing
                  ? progress
                    ? t("applyingPage", { current: progress.current, total: progress.total })
                    : t("applying")
                  : t("applyAction")}
              </button>

              {error && <p className="text-sm text-red-600">{error}</p>}
              {result && (
                <div className="space-y-2">
                  <p className="text-sm font-semibold text-green-700">{t("completeTitle")}</p>
                  <DownloadButton data={result} filename="redacted.pdf" label={t("downloadRedacted")} />
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </ToolShell>
  );
}
