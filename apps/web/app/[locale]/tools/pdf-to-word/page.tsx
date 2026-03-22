"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { useToolCatalog } from "@/lib/useToolCatalog";
import ToolShell from "@/app/components/ToolShell";
import DropZone from "@/app/components/DropZone";
import DownloadButton from "@/app/components/DownloadButton";
import { pdfToWord } from "@/lib/tools/pdfToWord";
import { FileText, ArrowRight, Loader2, Info } from "lucide-react";

export default function PdfToWordPage() {
  const t = useTranslations("ToolPages.pdfToWord");
  const { title, pageDesc, shortTitle } = useToolCatalog("pdf-to-word");
  const [file, setFile] = useState<File | null>(null);
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState<{ current: number; total: number } | null>(null);
  const [result, setResult] = useState<Blob | null>(null);
  const [error, setError] = useState("");

  const run = async () => {
    if (!file) return;
    setProcessing(true);
    setResult(null);
    setError("");
    setProgress(null);
    try {
      const blob = await pdfToWord(file, (current, total) => setProgress({ current, total }));
      setResult(blob);
      const { useHistoryStore } = await import("@/lib/store");
      useHistoryStore.getState().addItem({
        name: file.name.replace(/\.pdf$/i, ".docx"),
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
      {!file ? <DropZone onFiles={([f]) => { setFile(f); setResult(null); setError(""); }} />
        : (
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
            <button onClick={() => { setFile(null); setResult(null); }} className="text-gray-400 hover:text-red-500 p-2 transition-colors">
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

          <button onClick={run} disabled={processing}
            className="w-full bg-brand hover:bg-brand-dark disabled:bg-gray-300 text-white font-bold py-4 rounded-2xl shadow-lg hover:shadow-xl transition-all flex items-center justify-center gap-2">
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
          {error && <p className="text-red-500 text-xs font-bold text-center animate-in fade-in duration-300">{error}</p>}
        </div>
      )}

      {result && file && (
        <div className="mt-8 space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="bg-green-50 border border-green-200 rounded-2xl p-6 text-center">
            <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-3">
              <FileText className="w-6 h-6 text-green-600" />
            </div>
            <p className="font-black text-xl text-green-700">{t("completeTitle")}</p>
            <p className="text-green-600 font-bold mt-1 text-xs uppercase tracking-widest">{t("completeSubtitle")}</p>
          </div>
          <DownloadButton data={result} filename={file.name.replace(/\.pdf$/i, ".docx")} label={t("downloadWord")} />
        </div>
      )}
    </ToolShell>
  );
}
