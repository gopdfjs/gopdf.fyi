"use client";
import { useState } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { useToolCatalog } from "@/lib/useToolCatalog";
import ToolShell from "@/app/components/ToolShell";
import DropZone from "@/app/components/DropZone";
import { pdfToImages } from "@/lib/tools/pdfToJpg";
import { downloadImageBlob } from "@/lib/downloadBlob";

export default function PdfToJpgPage() {
  const t = useTranslations("ToolPages.pdfToJpg");
  const tc = useTranslations("ToolCommon");
  const { title, pageDesc } = useToolCatalog("pdf-to-jpg");
  const [file, setFile] = useState<File | null>(null);
  const [images, setImages] = useState<{ blob: Blob; page: number }[]>([]);
  const [processing, setProcessing] = useState(false);
  const [quality, setQuality] = useState(92);

  const run = async () => {
    if (!file) return;
    setProcessing(true);
    setImages([]);
    try { setImages(await pdfToImages(file, quality / 100)); }
    finally { setProcessing(false); }
  };

  const downloadAll = () => {
    images.forEach(({ blob, page }) =>
      downloadImageBlob(blob, `page_${page}.jpg`)
    );
  };

  return (
    <ToolShell title={title} description={pageDesc}>
      {!file
        ? <DropZone onFiles={([f]) => { setFile(f); setImages([]); }} />
        : (
          <div className="bg-white border rounded-xl p-4 flex items-center justify-between">
            <span className="text-gray-700 text-sm truncate">{file.name}</span>
            <button onClick={() => { setFile(null); setImages([]); }} className="text-red-400 hover:text-red-600 text-sm ml-4">{tc("remove")}</button>
          </div>
        )}
      {file && (
        <div className="mt-6 space-y-4">
          <div className="flex items-center gap-3">
            <span className="text-sm text-gray-500 whitespace-nowrap">{tc("quality")}</span>
            <input type="range" min={50} max={100} step={5} value={quality}
              onChange={(e) => setQuality(Number(e.target.value))} className="flex-1" />
            <span className="text-sm text-gray-500 w-10">{quality}%</span>
          </div>
          <button onClick={run} disabled={processing}
            className="w-full bg-[#f97316] hover:bg-[#ea580c] disabled:bg-gray-300 text-white font-semibold py-3 rounded-xl transition-colors">
            {processing ? t("converting") : t("convertJpg")}
          </button>
        </div>
      )}
      {images.length > 0 && (
        <div className="mt-6 space-y-4">
          <button onClick={downloadAll}
            className="w-full bg-[#f97316] hover:bg-[#ea580c] text-white font-semibold py-3 rounded-xl transition-colors">
            {t("downloadAllImages", { count: images.length })}
          </button>
          <div className="grid grid-cols-3 gap-3">
            {images.map(({ blob, page }) => (
              <div key={page} className="relative group cursor-pointer rounded-lg overflow-hidden shadow aspect-[3/4] bg-gray-100"
                onClick={() => downloadImageBlob(blob, `page_${page}.jpg`)}>
                <Image
                  src={URL.createObjectURL(blob)}
                  alt={t("pageAlt", { page })}
                  fill
                  className="object-contain"
                  sizes="(max-width: 768px) 33vw, 200px"
                  unoptimized
                />
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                  <span className="text-white text-xs font-medium">{tc("download")}</span>
                </div>
                <span className="absolute bottom-1 left-2 text-white text-xs drop-shadow">p.{page}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </ToolShell>
  );
}
