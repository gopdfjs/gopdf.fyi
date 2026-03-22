"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { useToolCatalog } from "@/lib/useToolCatalog";
import ToolShell from "@/app/components/ToolShell";
import DropZone from "@/app/components/DropZone";
import DownloadButton from "@/app/components/DownloadButton";
import { cropPdf, mmToPt } from "@/lib/tools/crop";

export default function CropPage() {
  const t = useTranslations("ToolPages.crop");
  const tc = useTranslations("ToolCommon");
  const { title, pageDesc } = useToolCatalog("crop");
  const [file, setFile] = useState<File | null>(null);
  const [top, setTop] = useState(0);
  const [bottom, setBottom] = useState(0);
  const [left, setLeft] = useState(0);
  const [right, setRight] = useState(0);
  const [result, setResult] = useState<Uint8Array | null>(null);
  const [processing, setProcessing] = useState(false);

  const run = async () => {
    if (!file) return;
    setProcessing(true);
    try {
      setResult(await cropPdf(file, {
        top: mmToPt(top), bottom: mmToPt(bottom),
        left: mmToPt(left), right: mmToPt(right),
      }));
    } finally { setProcessing(false); }
  };

  const Field = ({ label, value, set }: { label: string; value: number; set: (v: number) => void }) => (
    <div className="flex flex-col items-center gap-1">
      <label className="text-xs font-medium text-gray-600">{label}</label>
      <div className="flex items-center gap-1">
        <input type="number" min={0} max={200} value={value} onChange={(e) => set(Number(e.target.value))}
          className="w-20 border rounded-lg px-2 py-1.5 text-sm text-center focus:outline-none focus:border-[#f97316]" />
        <span className="text-xs text-gray-400">{tc("mm")}</span>
      </div>
    </div>
  );

  return (
    <ToolShell title={title} description={pageDesc}>
      {!file ? <DropZone onFiles={([f]) => { setFile(f); setResult(null); }} />
        : <div className="bg-white border rounded-xl p-4 flex items-center justify-between">
            <span className="text-gray-700 text-sm truncate">{file.name}</span>
            <button onClick={() => { setFile(null); setResult(null); }} className="text-red-400 hover:text-red-600 text-sm ml-4">{tc("remove")}</button>
          </div>}
      {file && (
        <div className="mt-6 space-y-6">
          <p className="text-xs text-gray-400 text-center">{t("marginHint")}</p>
          {/* Crop diagram */}
          <div className="flex flex-col items-center gap-3">
            <Field label={t("top")} value={top} set={setTop} />
            <div className="flex items-center gap-4">
              <Field label={t("left")} value={left} set={setLeft} />
              <div className="w-32 h-20 border-2 border-[#f97316] rounded relative bg-[#fff7ed]">
                <div className="absolute inset-0 flex items-center justify-center text-xs text-[#f97316] font-medium">{tc("pageDiagram")}</div>
              </div>
              <Field label={t("right")} value={right} set={setRight} />
            </div>
            <Field label={t("bottom")} value={bottom} set={setBottom} />
          </div>
          <p className="text-xs text-gray-400 text-center bg-amber-50 border border-amber-200 rounded-lg px-4 py-2">
            {t("cropBoxNote")}
          </p>
          <button onClick={run} disabled={processing}
            className="w-full bg-[#f97316] hover:bg-[#ea580c] disabled:bg-gray-300 text-white font-semibold py-3 rounded-xl transition-colors">
            {processing ? t("cropping") : t("cropAction")}
          </button>
          {result && <DownloadButton data={result} filename="cropped.pdf" label={t("downloadCropped")} />}
        </div>
      )}
    </ToolShell>
  );
}
