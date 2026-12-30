"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { useToolCatalog } from "@/lib/useToolCatalog";
import ToolShell from "@/app/components/ToolShell";
import DropZone from "@/app/components/DropZone";
import DownloadButton from "@/app/components/DownloadButton";
import { rotatePdf } from "@/lib/tools/rotate";

const ROTATIONS = [90, 180, 270] as const;

export default function RotatePage() {
  const t = useTranslations("ToolPages.rotate");
  const tc = useTranslations("ToolCommon");
  const { title, pageDesc } = useToolCatalog("rotate");
  const [file, setFile] = useState<File | null>(null);
  const [rotation, setRotation] = useState<90 | 180 | 270>(90);
  const [result, setResult] = useState<Uint8Array | null>(null);
  const [processing, setProcessing] = useState(false);

  const run = async () => {
    if (!file) return;
    setProcessing(true);
    try { setResult(await rotatePdf(file, rotation, "all")); }
    finally { setProcessing(false); }
  };

  return (
    <ToolShell title={title} description={pageDesc}>
      {!file
        ? <DropZone onFiles={([f]) => { setFile(f); setResult(null); }} />
        : (
          <div className="bg-white border rounded-xl p-4 flex items-center justify-between">
            <span className="text-gray-700 text-sm truncate">{file.name}</span>
            <button onClick={() => { setFile(null); setResult(null); }} className="text-red-400 hover:text-red-600 text-sm ml-4">{tc("remove")}</button>
          </div>
        )}
      {file && (
        <div className="mt-6 space-y-4">
          <div className="flex gap-3">
            {ROTATIONS.map((r) => (
              <button key={r} onClick={() => setRotation(r)}
                className={`flex-1 py-2 rounded-lg border text-sm font-medium transition-colors
                  ${rotation === r ? "border-[#f97316] bg-[#fff7ed] text-[#f97316]" : "border-gray-200 hover:border-gray-300"}`}>
                {r}°
              </button>
            ))}
          </div>
          <button onClick={run} disabled={processing}
            className="w-full bg-[#f97316] hover:bg-[#ea580c] disabled:bg-gray-300 text-white font-semibold py-3 rounded-xl transition-colors">
            {processing ? t("rotating") : t("rotateDegrees", { degrees: rotation })}
          </button>
          {result && <DownloadButton data={result} filename="rotated.pdf" label={t("downloadRotated")} />}
        </div>
      )}
    </ToolShell>
  );
}
