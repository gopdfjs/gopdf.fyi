"use client";
import { useState } from "react";
import ToolShell from "@/app/components/ToolShell";
import DropZone from "@/app/components/DropZone";
import DownloadButton from "@/app/components/DownloadButton";
import { jpgToPdf } from "@/lib/tools/jpgToPdf";

export default function JpgToPdfPage() {
  const [files, setFiles] = useState<File[]>([]);
  const [result, setResult] = useState<Uint8Array | null>(null);
  const [processing, setProcessing] = useState(false);

  const addFiles = (newFiles: File[]) => {
    setFiles((prev) => [...prev, ...newFiles.filter(f => f.type.startsWith("image/"))]);
    setResult(null);
  };

  const run = async () => {
    if (!files.length) return;
    setProcessing(true);
    try { setResult(await jpgToPdf(files)); }
    finally { setProcessing(false); }
  };

  return (
    <ToolShell title="JPG to PDF" description="Convert images (JPG, PNG) into a single PDF file">
      <DropZone onFiles={addFiles} accept="image/jpeg,image/png,image/jpg" multiple label="JPG or PNG images" />
      {files.length > 0 && (
        <>
          <div className="mt-4 grid grid-cols-4 gap-3">
            {files.map((f, i) => (
              <div key={i} className="relative group rounded-lg overflow-hidden border">
                <img src={URL.createObjectURL(f)} alt={f.name} className="w-full aspect-square object-cover" />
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
            {processing ? "Converting…" : `Create PDF from ${files.length} image${files.length > 1 ? "s" : ""}`}
          </button>
        </>
      )}
      {result && (
        <div className="mt-4">
          <DownloadButton data={result} filename="images.pdf" label="Download PDF" />
        </div>
      )}
    </ToolShell>
  );
}
