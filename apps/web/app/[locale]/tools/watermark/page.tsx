"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { useToolCatalog } from "@/lib/useToolCatalog";
import ToolShell from "@/app/components/ToolShell";
import DropZone from "@/app/components/DropZone";
import DownloadButton from "@/app/components/DownloadButton";
import { watermarkPdf, WatermarkPosition } from "@/lib/tools/watermark";
import { Type, ImageIcon, Grid3X3, ArrowRight } from "lucide-react";

const positions: WatermarkPosition[] = [
  "top-left", "top-center", "top-right",
  "center-left", "center", "center-right",
  "bottom-left", "bottom-center", "bottom-right"
];

export default function WatermarkPage() {
  const t = useTranslations("ToolPages.watermark");
  const tc = useTranslations("ToolCommon");
  const { title, pageDesc, shortTitle } = useToolCatalog("watermark");
  const [file, setFile] = useState<File | null>(null);
  const [type, setType] = useState<"text" | "image">("text");
  const [text, setText] = useState("CONFIDENTIAL");
  const [image, setImage] = useState<File | null>(null);
  const [fontSize, setFontSize] = useState(48);
  const [opacity, setOpacity] = useState(0.3);
  const [rotation, setRotation] = useState(45);
  const [color, setColor] = useState("#f97316");
  const [tile, setTile] = useState(false);
  const [position, setPosition] = useState<WatermarkPosition>("center");
  const [result, setResult] = useState<Uint8Array | null>(null);
  const [processing, setProcessing] = useState(false);

  const run = async () => {
    if (!file || (type === "text" && !text) || (type === "image" && !image)) return;
    setProcessing(true);
    try {
      const bytes = await watermarkPdf(file, { text: type === "text" ? text : undefined, image: type === "image" ? image || undefined : undefined }, 
        { fontSize, opacity, rotation, color, tile, position });
      setResult(bytes);
      const { useHistoryStore } = await import("@/lib/store");
      useHistoryStore.getState().addItem({
        name: "watermarked.pdf",
        tool: shortTitle,
        size: bytes.byteLength,
      });
    } finally { setProcessing(false); }
  };

  return (
    <ToolShell title={title} description={pageDesc}>
      {!file
        ? <DropZone onFiles={([f]) => { setFile(f); setResult(null); }} />
        : (
          <div className="bg-white border rounded-2xl p-4 flex items-center justify-between shadow-sm">
            <span className="text-gray-900 font-bold text-sm truncate max-w-xs">{file.name}</span>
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
            <div className="flex bg-gray-100 p-1 rounded-xl">
              <button onClick={() => setType("text")} className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2 ${type === "text" ? "bg-white text-brand shadow-sm" : "text-gray-500"}`}>
                <Type className="w-3.5 h-3.5" /> {t("tabText")}
              </button>
              <button onClick={() => setType("image")} className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2 ${type === "image" ? "bg-white text-brand shadow-sm" : "text-gray-500"}`}>
                <ImageIcon className="w-3.5 h-3.5" /> {t("tabImage")}
              </button>
            </div>

            {type === "text" ? (
              <div>
                <label className="text-xs font-bold text-gray-400 uppercase tracking-widest">{t("labelWatermarkText")}</label>
                <input value={text} onChange={(e) => setText(e.target.value)}
                  className="mt-2 w-full border-2 border-gray-100 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-brand transition-colors font-medium" />
              </div>
            ) : (
              <div>
                <label className="text-xs font-bold text-gray-400 uppercase tracking-widest">{t("labelWatermarkImage")}</label>
                <div className="mt-2 text-center">
                  {!image ? (
                    <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed border-gray-200 rounded-2xl cursor-pointer hover:bg-gray-50 transition-colors">
                      <ImageIcon className="w-8 h-8 text-gray-300" />
                      <span className="text-[10px] font-bold text-gray-400 mt-2">{t("uploadPngJpg")}</span>
                      <input type="file" accept="image/*" onChange={(e) => setImage(e.target.files?.[0] || null)} className="hidden" />
                    </label>
                  ) : (
                    <div className="flex items-center justify-between bg-gray-50 border rounded-xl p-3">
                      <span className="text-xs font-bold text-gray-700 truncate">{image.name}</span>
                      <button onClick={() => setImage(null)} className="text-red-500 text-[10px] font-bold">{tc("remove")}</button>
                    </div>
                  )}
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{t("fontSizeValue", { size: fontSize })}</label>
                <input type="range" min={12} max={120} value={fontSize} onChange={(e) => setFontSize(Number(e.target.value))} className="w-full accent-brand" />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                  {t("opacityValue", { percent: Math.round(opacity * 100) })}
                </label>
                <input type="range" min={0.05} max={1} step={0.05} value={opacity} onChange={(e) => setOpacity(Number(e.target.value))} className="w-full accent-brand" />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                  {t("rotationValue", { degrees: rotation })}
                </label>
                <input type="range" min={-90} max={90} value={rotation} onChange={(e) => setRotation(Number(e.target.value))} className="w-full accent-brand" />
              </div>
              {type === "text" && (
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">{t("color")}</label>
                  <input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="w-full h-8 rounded-lg border cursor-pointer" />
                </div>
              )}
            </div>
          </div>

          <div className="space-y-6">
            <div>
              <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest flex items-center gap-2 mb-3">
                <Grid3X3 className="w-3.5 h-3.5" /> {t("position")}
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
              <label className="flex items-center justify-center gap-2 text-xs font-bold text-gray-500 cursor-pointer mt-4">
                <input type="checkbox" checked={tile} onChange={(e) => setTile(e.target.checked)} className="accent-brand" />
                {t("tileAcross")}
              </label>
            </div>

            <button onClick={run} disabled={processing || (type === "text" && !text) || (type === "image" && !image)}
              className="w-full bg-brand hover:bg-brand-dark disabled:bg-gray-300 text-white font-bold py-4 rounded-2xl shadow-lg hover:shadow-xl transition-all flex items-center justify-center gap-2">
              {processing ? (
                <>
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  {t("adding")}
                </>
              ) : (
                <>
                  {t("addWatermark")} <ArrowRight className="w-5 h-5" />
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {result && (
        <div className="mt-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
          <DownloadButton data={result} filename="watermarked.pdf" label={t("downloadWatermarked")} />
        </div>
      )}
    </ToolShell>
  );
}
