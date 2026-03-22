"use client";
import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { useToolCatalog } from "@/lib/useToolCatalog";
import ToolShell from "@/app/components/ToolShell";
import DropZone from "@/app/components/DropZone";
import DownloadButton from "@/app/components/DownloadButton";
import { compressPdf, CompressLevel } from "@/lib/tools/compress";
import { Zap, ShieldCheck, Gauge } from "lucide-react";

export default function CompressPage() {
  const t = useTranslations("ToolPages.compress");
  const levels = useMemo(
    () =>
      [
        { id: "high" as const, title: t("levelHighTitle"), desc: t("levelHighDesc"), icon: <Zap className="w-5 h-5 text-red-500" /> },
        { id: "med" as const, title: t("levelMedTitle"), desc: t("levelMedDesc"), icon: <ShieldCheck className="w-5 h-5 text-brand" /> },
        { id: "low" as const, title: t("levelLowTitle"), desc: t("levelLowDesc"), icon: <Gauge className="w-5 h-5 text-blue-500" /> },
      ],
    [t],
  );
  const { title, pageDesc, shortTitle } = useToolCatalog("compress");
  const [file, setFile] = useState<File | null>(null);
  const [selectedLevel, setSelectedLevel] = useState("med");
  const [result, setResult] = useState<Uint8Array | null>(null);
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [progressStep, setProgressStep] = useState("");

  const run = async () => {
    if (!file) return;
    setProcessing(true);
    setProgress(0);
    setProgressStep("Initializing...");
    try {
      const bytes = await compressPdf(file, selectedLevel as CompressLevel, (p, s) => {
        setProgress(Math.round(p));
        setProgressStep(s);
      });
      setResult(bytes);
      const { useHistoryStore } = await import("@/lib/store");
      useHistoryStore.getState().addItem({
        name: "compressed.pdf",
        tool: shortTitle,
        size: bytes.byteLength,
      });
    } finally { setProcessing(false); }
  };

  const savings = result && file ? Math.round((1 - result.byteLength / file.size) * 100) : null;

  return (
    <ToolShell title={title} description={pageDesc}>
      {!file
        ? <DropZone onFiles={([f]) => { setFile(f); setResult(null); }} />
        : (
          <div className="bg-white border rounded-2xl p-4 flex items-center justify-between shadow-sm">
            <div className="flex items-center gap-3">
               <div className="w-10 h-10 bg-brand-light rounded-lg flex items-center justify-center text-brand">
                 <ShieldCheck className="w-6 h-6" />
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
          <div className="grid grid-cols-1 gap-3">
            {levels.map((l) => (
              <button key={l.id} onClick={() => setSelectedLevel(l.id)}
                className={`flex items-center gap-4 p-4 rounded-2xl border-2 text-left transition-all
                  ${selectedLevel === l.id ? "border-brand bg-brand-light" : "border-gray-100 hover:border-gray-200 bg-white"}`}>
                <div className={`p-2 rounded-xl ${selectedLevel === l.id ? "bg-white" : "bg-gray-50"}`}>
                  {l.icon}
                </div>
                <div className="flex-1">
                  <p className={`font-bold text-sm ${selectedLevel === l.id ? "text-brand" : "text-gray-900"}`}>{l.title}</p>
                  <p className="text-xs text-gray-500 font-medium">{l.desc}</p>
                </div>
                {selectedLevel === l.id && <div className="w-4 h-4 rounded-full bg-brand flex items-center justify-center">
                  <div className="w-1.5 h-1.5 rounded-full bg-white" />
                </div>}
              </button>
            ))}
          </div>

          <button onClick={run} disabled={processing}
            className="w-full bg-brand hover:bg-brand-dark disabled:bg-gray-300 text-white font-bold py-4 rounded-2xl shadow-lg hover:shadow-xl transition-all flex items-center justify-center gap-2 overflow-hidden relative">
            {processing && (
              <div 
                className="absolute left-0 top-0 bottom-0 bg-white/20 transition-all duration-300 pointer-events-none" 
                style={{ width: `${progress}%` }} 
              />
            )}
            <div className="relative z-10 flex items-center gap-2">
               {processing ? (
                 <>
                   <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                   {progressStep} ({progress}%)
                 </>
               ) : (
                 t("compressAction")
               )}
            </div>
          </button>
        </div>
      )}

      {result && (
        <div className="mt-8 space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="bg-green-50 border border-green-200 rounded-2xl p-6 text-center">
            <p className="font-black text-2xl text-green-700">
              {savings && savings > 0 ? t("reducedBy", { percent: savings }) : t("optimized")}
            </p>
            <p className="text-green-600 font-bold mt-1">
              {(file!.size / 1024).toFixed(0)} KB → {(result.byteLength / 1024).toFixed(0)} KB
            </p>
          </div>
          <DownloadButton data={result} filename="compressed.pdf" label={t("downloadCompressed")} />
        </div>
      )}
    </ToolShell>
  );
}
