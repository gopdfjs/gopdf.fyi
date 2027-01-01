"use client";
import { useState } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { useToolCatalog } from "@/lib/useToolCatalog";
import ToolShell from "@/app/components/ToolShell";
import DropZone from "@/app/components/DropZone";
import DownloadButton from "@/app/components/DownloadButton";
import { jpgToPdf } from "@/lib/tools/jpgToPdf";

export default function JpgToPdfPage() {
  const t = useTranslations("ToolPages.jpgToPdf");
  const { title, pageDesc } = useToolCatalog("jpg-to-pdf");
  const [files, setFiles] = useState<File[]>([]);
  const [result, setResult] = useState<Uint8Array | null>(null);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const addFiles = (newFiles: File[]) => {
    setFiles((prev) => [...prev, ...newFiles.filter(f => f.type.startsWith("image/") || /\.(jpe?g|png|webp|heic|heif)$/i.test(f.name))]);
    setResult(null);
    setError(null);
  };

  const run = async () => {
    if (!files.length) return;
    setProcessing(true);
    try {
      setError(null);
      setResult(await jpgToPdf(files));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Image conversion failed. Please check the selected files and try again.");
    }
    finally { setProcessing(false); }
  };

  return (
    <ToolShell title={title} description={pageDesc}>
      <DropZone onFiles={addFiles} accept="image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif" multiple label={t("dropLabel")} />
      {files.length > 0 && (
        <>
          <div className="mt-4 grid grid-cols-4 gap-3">
            {files.map((f, i) => (
              <div key={i} className="relative group rounded-lg overflow-hidden border aspect-square">
                <Image
                  src={URL.createObjectURL(f)}
                  alt={f.name}
                  fill
                  className="object-cover"
                  sizes="(max-width: 768px) 25vw, 200px"
                  unoptimized
                />
                <button onClick={() => setFiles((prev) => prev.filter((_, j) => j !== i))}
                  className="absolute top-1 right-1 bg-red-500 text-white rounded-full w-5 h-5 text-xs flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                  ✕
                </button>
                <span className="absolute bottom-0 left-0 right-0 bg-black/40 text-white text-xs px-1 py-0.5 truncate">{f.name}</span>
              </div>
            ))}
          </div>
          <button onClick={run} disabled={processing}
            className="mt-4 w-full bg-gray-800 hover:bg-gray-900 disabled:bg-gray-300 text-white font-semibold py-3 rounded-xl transition-colors">
            {processing ? t("converting") : t("createPdfImages", { count: files.length })}
          </button>
        </>
      )}
      {error && <p role="alert" className="mt-3 text-sm text-red-600">{error}</p>}
      {result && (
        <div className="mt-4">
          <DownloadButton data={result} filename="images.pdf" label={t("downloadPdf")} />
        </div>
      )}
    </ToolShell>
  );
}
