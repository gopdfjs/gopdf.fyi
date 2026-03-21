"use client";
import { useState } from "react";
import ToolShell from "@/app/components/ToolShell";
import DropZone from "@/app/components/DropZone";
import DownloadButton from "@/app/components/DownloadButton";
import { compressPdf } from "@/lib/tools/compress";

export default function CompressPage() {
  const [file, setFile] = useState<File | null>(null);
  const [result, setResult] = useState<Uint8Array | null>(null);
  const [processing, setProcessing] = useState(false);

  const run = async () => {
    if (!file) return;
    setProcessing(true);
    try { setResult(await compressPdf(file)); }
    finally { setProcessing(false); }
  };

  const savings = result && file ? Math.round((1 - result.byteLength / file.size) * 100) : null;

  return (
    <ToolShell title="Compress PDF" description="Reduce PDF file size while preserving quality">
      {!file
        ? <DropZone onFiles={([f]) => { setFile(f); setResult(null); }} />
        : (
          <div className="bg-white border rounded-xl p-4 flex items-center justify-between">
            <span className="text-gray-700 text-sm truncate">{file.name}</span>
            <button onClick={() => { setFile(null); setResult(null); }} className="text-red-400 hover:text-red-600 text-sm ml-4">Remove</button>
          </div>
        )}
      {file && !result && (
        <button onClick={run} disabled={processing}
          className="mt-4 w-full bg-[#f97316] hover:bg-[#ea580c] disabled:bg-gray-300 text-white font-semibold py-3 rounded-xl transition-colors">
          {processing ? "Compressing…" : "Compress PDF"}
        </button>
      )}
      {result && (
        <div className="mt-4 space-y-3">
          <div className="bg-green-50 border border-green-200 rounded-xl p-4 text-sm text-center">
            <p className="font-semibold text-green-700">
              {savings && savings > 0 ? `Reduced by ${savings}%` : "Optimized structure"}
            </p>
            <p className="text-green-600">
              {(file!.size / 1024).toFixed(0)} KB → {(result.byteLength / 1024).toFixed(0)} KB
            </p>
          </div>
          <DownloadButton data={result} filename="compressed.pdf" label="Download compressed PDF" />
        </div>
      )}
    </ToolShell>
  );
}
