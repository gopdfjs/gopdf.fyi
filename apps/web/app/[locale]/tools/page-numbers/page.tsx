"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { useToolCatalog } from "@/lib/useToolCatalog";
import ToolShell from "@/app/components/ToolShell";
import DropZone from "@/app/components/DropZone";
import DownloadButton from "@/app/components/DownloadButton";
import { addPageNumbers, PageNumberPosition } from "@/lib/tools/pageNumbers";
import { Hash, Grid3X3, ArrowRight, Settings2 } from "lucide-react";

const positions: PageNumberPosition[] = [
  "top-left", "top-center", "top-right",
  "bottom-left", "bottom-center", "bottom-right"
];

export default function PageNumbersPage() {
  const t = useTranslations("ToolPages.pageNumbers");
  const { title, pageDesc, shortTitle } = useToolCatalog("page-numbers");
  const [file, setFile] = useState<File | null>(null);
  const [position, setPosition] = useState<PageNumberPosition>("bottom-center");
  const [startNumber, setStartNumber] = useState(1);
  const [fontSize, setFontSize] = useState(12);
  const [prefix, setPrefix] = useState("");
  const [suffix, setSuffix] = useState("");
  const [color, setColor] = useState("#000000");
  const [result, setResult] = useState<Uint8Array | null>(null);
  const [processing, setProcessing] = useState(false);

  const run = async () => {
    if (!file) return;
    setProcessing(true);
    try {
      const bytes = await addPageNumbers(file, { position, startNumber, fontSize, prefix, suffix, color });
      setResult(bytes);
      const { useHistoryStore } = await import("@/lib/store");
      useHistoryStore.getState().addItem({
        name: "numbered.pdf",
        tool: shortTitle,
        size: bytes.byteLength,
      });
    } finally { setProcessing(false); }
  };

  return (
    <ToolShell title={title} description={pageDesc}>
      {!file ? <DropZone onFiles={([f]) => { setFile(f); setResult(null); }} />
        : (
          <div className="bg-white border rounded-2xl p-4 flex items-center justify-between shadow-sm">
            <div className="flex items-center gap-3">
               <div className="w-10 h-10 bg-brand-light rounded-lg flex items-center justify-center text-brand">
                 <Hash className="w-6 h-6" />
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
        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="space-y-6">
            <div className="flex items-center gap-2 mb-2">
              <Settings2 className="w-4 h-4 text-brand" />
              <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wider">{t("appearance")}</h3>
            </div>
            
            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-1">
                <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block mb-1.5">{t("prefix")}</label>
                <input value={prefix} onChange={(e) => setPrefix(e.target.value)} placeholder={t("prefixPlaceholder")}
                  className="w-full border-2 border-gray-100 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-brand font-medium" />
              </div>
              <div className="col-span-1">
                <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block mb-1.5">{t("startNumber")}</label>
                <input type="number" min={1} value={startNumber} onChange={(e) => setStartNumber(Number(e.target.value))}
                  className="w-full border-2 border-gray-100 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-brand font-medium" />
              </div>
              <div className="col-span-1">
                <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block mb-1.5">{t("suffix")}</label>
                <input value={suffix} onChange={(e) => setSuffix(e.target.value)} placeholder=""
                  className="w-full border-2 border-gray-100 rounded-xl px-3 py-2 text-sm focus:outline-none focus:border-brand font-medium" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block">{t("fontSizeValue", { size: fontSize })}</label>
                <input type="range" min={8} max={32} value={fontSize} onChange={(e) => setFontSize(Number(e.target.value))} className="w-full accent-brand" />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block">{t("color")}</label>
                <input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="w-full h-8 rounded-lg border cursor-pointer" />
              </div>
            </div>

            <div className="bg-gray-50 border border-dashed rounded-2xl p-4 text-center">
              <p className="text-[10px] text-gray-400 font-bold uppercase tracking-widest mb-1">{t("livePreview")}</p>
              <span className="text-xl font-black text-gray-800 tracking-tight" style={{ color: color, fontSize: `${Math.max(16, fontSize)}px` }}>
                {prefix}{startNumber}{suffix}
              </span>
            </div>
          </div>

          <div className="space-y-6">
            <div>
              <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest flex items-center gap-2 mb-3">
                <Grid3X3 className="w-3.5 h-3.5" /> {t("placement")}
              </label>
              <div className="grid grid-cols-3 gap-2 w-48 mx-auto">
                {positions.map((pos) => (
                  <button key={pos} onClick={() => setPosition(pos)}
                    className={`aspect-square border-2 rounded-lg transition-all flex items-center justify-center
                      ${position === pos ? "border-brand bg-brand-light scale-105" : "border-gray-100 hover:border-gray-200 bg-white"}`}>
                    <div className={`w-2 h-2 rounded-full ${position === pos ? "bg-brand" : "bg-gray-200"}`} />
                  </button>
                ))}
              </div>
            </div>

            <button onClick={run} disabled={processing}
              className="w-full bg-brand hover:bg-brand-dark disabled:bg-gray-300 text-white font-bold py-4 rounded-2xl shadow-lg hover:shadow-xl transition-all flex items-center justify-center gap-2">
              {processing ? (
                <>
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  {t("addingNumbers")}
                </>
              ) : (
                <>
                  {t("addNumbers")} <ArrowRight className="w-5 h-5" />
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {result && (
        <div className="mt-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
          <DownloadButton data={result} filename="numbered.pdf" label={t("downloadNumbered")} />
        </div>
      )}
    </ToolShell>
  );
}
