"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { ArrowRight, Info, Loader2, Presentation } from "lucide-react";
import { getPdfPageCount } from "@/lib/pdfPageRender";
import { useHistoryStore } from "@/lib/store";
import { useToolCatalog } from "@/lib/useToolCatalog";
import ToolShell from "@/app/components/ToolShell";
import DropZone from "@/app/components/DropZone";
import DownloadButton from "@/app/components/DownloadButton";
import PageSelector from "@/app/components/PageSelector";
import { pdfToPpt, type PptTemplate, type SlideLayout } from "@/lib/tools/pdfToPpt";

export default function PdfToPptPage() {
  const t = useTranslations("ToolPages.pdfToPpt");
  const { title, pageDesc, shortTitle } = useToolCatalog("pdf-to-ppt");

  const [file, setFile] = useState<File | null>(null);
  const [selectedPages, setSelectedPages] = useState<number[]>([]);
  const [slideLayout, setSlideLayout] = useState<SlideLayout>("16x9");
  const [template, setTemplate] = useState<PptTemplate>("background-image");
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState<{ current: number; total: number } | null>(null);
  const [result, setResult] = useState<Blob | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!file) {
      setSelectedPages([]);
      return;
    }
    void (async () => {
      const count = await getPdfPageCount(new Uint8Array(await file.arrayBuffer()));
      setSelectedPages(Array.from({ length: count }, (_, i) => i));
    })();
  }, [file]);

  const togglePage = (idx: number) => {
    setSelectedPages((prev) =>
      prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx].sort((a, b) => a - b),
    );
  };

  const run = async () => {
    if (!file || selectedPages.length === 0) return;
    setProcessing(true);
    setResult(null);
    setError("");
    setProgress(null);
    try {
      const blob = await pdfToPpt(
        file,
        { pageIndices: selectedPages, slideLayout, template },
        (p) => setProgress(p),
      );
      setResult(blob);
      useHistoryStore.getState().addItem({
        name: file.name.replace(/\.pdf$/i, ".pptx"),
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
        <DropZone onFiles={([f]) => { setFile(f); setResult(null); setError(""); }} />
      ) : (
        <div className="space-y-6">
          <div className="bg-white border rounded-2xl p-4 flex items-center justify-between shadow-sm">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-orange-50 rounded-lg flex items-center justify-center text-orange-600">
                <Presentation className="w-6 h-6" />
              </div>
              <div>
                <p className="text-gray-900 font-bold text-sm truncate max-w-xs">{file.name}</p>
                <p className="text-gray-400 text-xs font-semibold">
                  {selectedPages.length} {t("pagesSelected")}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => { setFile(null); setResult(null); setError(""); }}
              className="text-gray-400 hover:text-red-500 p-2"
            >
              ×
            </button>
          </div>

          <div className="bg-blue-50/50 border border-blue-100 rounded-2xl p-4 flex gap-3">
            <Info className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
            <p className="text-xs text-blue-800 font-medium leading-relaxed">{t("infoBody")}</p>
          </div>

          <PageSelector file={file} selectedPages={selectedPages} onTogglePage={togglePage} />

          <div className="grid sm:grid-cols-2 gap-3">
            <label className="text-xs font-bold text-gray-600">
              {t("layoutLabel")}
              <select
                value={slideLayout}
                onChange={(e) => setSlideLayout(e.target.value as SlideLayout)}
                className="mt-1 w-full border rounded-xl px-2 py-2 text-sm"
              >
                <option value="16x9">{t("layout169")}</option>
                <option value="4x3">{t("layout43")}</option>
              </select>
            </label>
            <label className="text-xs font-bold text-gray-600">
              {t("templateLabel")}
              <select
                value={template}
                onChange={(e) => setTemplate(e.target.value as PptTemplate)}
                className="mt-1 w-full border rounded-xl px-2 py-2 text-sm"
              >
                <option value="background-image">{t("templateBackground")}</option>
                <option value="editable-only">{t("templateEditable")}</option>
              </select>
            </label>
          </div>

          {!result && (
            <button
              type="button"
              disabled={processing || selectedPages.length === 0}
              onClick={() => void run()}
              className="w-full bg-brand hover:bg-brand-dark disabled:bg-gray-300 text-white font-bold py-4 rounded-2xl flex items-center justify-center gap-2"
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
          )}

          {error && <p className="text-red-500 text-xs font-bold text-center">{error}</p>}

          {result && file && (
            <div className="space-y-4 animate-in fade-in">
              <p className="text-center font-black text-green-700">{t("completeTitle")}</p>
              <DownloadButton
                data={result}
                filename={file.name.replace(/\.pdf$/i, ".pptx")}
                label={t("downloadPpt")}
              />
            </div>
          )}
        </div>
      )}
    </ToolShell>
  );
}
