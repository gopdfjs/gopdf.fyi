"use client";
import { useState } from "react";
import ToolShell from "@/app/components/ToolShell";
import DropZone from "@/app/components/DropZone";
import DownloadButton from "@/app/components/DownloadButton";
import { mergePdfs } from "@/lib/tools/merge";

export default function MergePage() {
  const [files, setFiles] = useState<File[]>([]);
  const [result, setResult] = useState<Uint8Array | null>(null);
  const [processing, setProcessing] = useState(false);

  const addFiles = (newFiles: File[]) => {
    setFiles((prev) => [...prev, ...newFiles.filter(f => f.type === "application/pdf")]);
    setResult(null);
  };

  const remove = (i: number) => setFiles((prev) => prev.filter((_, idx) => idx !== i));
  const moveUp = (i: number) => {
    if (i === 0) return;
    setFiles((prev) => { const a = [...prev]; [a[i-1], a[i]] = [a[i], a[i-1]]; return a; });
  };
  const moveDown = (i: number) => {
    setFiles((prev) => { if (i >= prev.length - 1) return prev; const a = [...prev]; [a[i], a[i+1]] = [a[i+1], a[i]]; return a; });
  };

  const run = async () => {
    if (files.length < 2) return;
    setProcessing(true);
    try {
      setResult(await mergePdfs(files));
    } finally {
      setProcessing(false);
    }
  };

  return (
    <ToolShell title="Merge PDF" description="Combine multiple PDF files into one document">
      <DropZone onFiles={addFiles} multiple label="Drop multiple PDF files" />
      {files.length > 0 && (
        <ul className="mt-4 space-y-2">
          {files.map((f, i) => (
            <li key={i} className="flex items-center justify-between bg-white border rounded-lg px-4 py-2 text-sm">
              <span className="text-gray-700 truncate flex-1">{f.name}</span>
              <span className="text-gray-400 ml-2 mr-4">{(f.size / 1024).toFixed(0)} KB</span>
              <div className="flex gap-1">
                <button onClick={() => moveUp(i)} className="text-gray-400 hover:text-gray-700 px-1">↑</button>
                <button onClick={() => moveDown(i)} className="text-gray-400 hover:text-gray-700 px-1">↓</button>
                <button onClick={() => remove(i)} className="text-red-400 hover:text-red-600 px-1">✕</button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {files.length >= 2 && (
        <button onClick={run} disabled={processing}
          className="mt-4 w-full bg-gray-800 hover:bg-gray-900 disabled:bg-gray-300 text-white font-semibold py-3 rounded-xl transition-colors">
          {processing ? "Merging…" : `Merge ${files.length} PDFs`}
        </button>
      )}
      {result && (
        <div className="mt-4">
          <DownloadButton data={result} filename="merged.pdf" label="Download merged PDF" />
        </div>
      )}
    </ToolShell>
  );
}
