"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { useToolCatalog } from "@/lib/useToolCatalog";
import ToolShell from "@/app/components/ToolShell";
import DropZone from "@/app/components/DropZone";
import DownloadButton from "@/app/components/DownloadButton";
import { halvePdf, type HalveOrientation } from "@/lib/tools/halve";

const ORIENTATIONS: HalveOrientation[] = ["vertical", "horizontal"];

export default function HalvePage() {
  const t = useTranslations("ToolPages.halve");
  const tc = useTranslations("ToolCommon");
  const { title, pageDesc } = useToolCatalog("halve");
  const [file, setFile] = useState<File | null>(null);
  const [orientation, setOrientation] = useState<HalveOrientation>("vertical");
  const [splitPercent, setSplitPercent] = useState(50);
  const [result, setResult] = useState<Uint8Array | null>(null);
  const [processing, setProcessing] = useState(false);

  const run = async () => {
    if (!file) return;
    setProcessing(true);
    try {
      setResult(
        await halvePdf(file, {
          orientation,
          splitRatio: splitPercent / 100,
        }),
      );
    } finally {
      setProcessing(false);
    }
  };

  return (
    <ToolShell title={title} description={pageDesc}>
      {!file ? (
        <DropZone onFiles={([f]) => { setFile(f); setResult(null); }} />
      ) : (
        <div className="bg-white border rounded-xl p-4 flex items-center justify-between">
          <span className="text-gray-700 text-sm truncate">{file.name}</span>
          <button
            onClick={() => { setFile(null); setResult(null); }}
            className="text-red-400 hover:text-red-600 text-sm ml-4"
          >
            {tc("remove")}
          </button>
        </div>
      )}
      {file && (
        <div className="mt-6 space-y-6">
          <div>
            <p className="text-xs font-medium text-gray-600 mb-2">{t("orientationLabel")}</p>
            <div className="flex gap-3">
              {ORIENTATIONS.map((o) => (
                <button
                  key={o}
                  onClick={() => setOrientation(o)}
                  className={`flex-1 py-2 rounded-lg border text-sm font-medium transition-colors
                    ${orientation === o ? "border-[#f97316] bg-[#fff7ed] text-[#f97316]" : "border-gray-200 hover:border-gray-300"}`}
                >
                  {o === "vertical" ? t("vertical") : t("horizontal")}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-medium text-gray-600">{t("cutLineLabel")}</label>
              <span className="text-xs text-gray-400">{splitPercent}%</span>
            </div>
            <input
              type="range"
              min={5}
              max={95}
              value={splitPercent}
              onChange={(e) => setSplitPercent(Number(e.target.value))}
              className="w-full accent-[#f97316]"
            />
            <p className="text-xs text-gray-400 mt-1">{t("cutLineHint")}</p>
          </div>

          <div
            className="relative mx-auto border-2 border-[#f97316] rounded bg-[#fff7ed]"
            style={{
              width: orientation === "vertical" ? "12rem" : "8rem",
              height: orientation === "vertical" ? "8rem" : "12rem",
            }}
          >
            <div
              className="absolute bg-[#f97316]/30 pointer-events-none"
              style={
                orientation === "vertical"
                  ? { left: 0, top: 0, bottom: 0, width: `${splitPercent}%` }
                  : { left: 0, right: 0, bottom: 0, height: `${splitPercent}%` }
              }
            />
            <div
              className="absolute border-dashed border-[#f97316]"
              style={
                orientation === "vertical"
                  ? { top: 0, bottom: 0, left: `${splitPercent}%`, borderLeftWidth: 2 }
                  : { left: 0, right: 0, bottom: `${splitPercent}%`, borderTopWidth: 2 }
              }
            />
            <div className="absolute inset-0 flex items-center justify-center text-xs text-[#f97316] font-medium">
              {tc("pageDiagram")}
            </div>
          </div>

          <button
            onClick={run}
            disabled={processing}
            className="w-full bg-[#f97316] hover:bg-[#ea580c] disabled:bg-gray-300 text-white font-semibold py-3 rounded-xl transition-colors"
          >
            {processing ? t("halving") : t("halveAction")}
          </button>
          {result && (
            <DownloadButton data={result} filename="halved.pdf" label={t("downloadHalved")} />
          )}
        </div>
      )}
    </ToolShell>
  );
}
