"use client";
import { useState } from "react";
import ToolShell from "@/app/components/ToolShell";
import DropZone from "@/app/components/DropZone";
import { splitPdf, parseRanges } from "@/lib/tools/split";
import { downloadBlob } from "@/lib/downloadBlob";

export default function SplitPage() {
  const [file, setFile] = useState<File | null>(null);
  const [mode, setMode] = useState<"all" | "ranges">("all");
  const [ranges, setRanges] = useState("");
  const [processing, setProcessing] = useState(false);
  const [done, setDone] = useState(false);

  const run = async () => {
    if (!file) return;
    setProcessing(true);
    setDone(false);
    try {
      const { pdfjs } = await import("@/lib/pdfWorker");
      const buf = await file.arrayBuffer();
      const pdf = await pdfjs.getDocument({ data: new Uint8Array(buf) }).promise;
      const total = pdf.numPages;
      const parsed = mode === "all"
        ? Array.from({ length: total }, (_, i) => [i])
        : parseRanges(ranges, total);
      const parts = await splitPdf(file, parsed);
      parts.forEach((bytes, i) => downloadBlob(bytes, `split_${i + 1}.pdf`));
      setDone(true);
    } finally {
      setProcessing(false);
    }
  };

  return (
    <ToolShell title="Split PDF" description="Split a PDF into separate files by page or range">
      {!file
        ? <DropZone onFiles={([f]) => { setFile(f); setDone(false); }} />
        : (
          <div className="bg-white border rounded-xl p-4 flex items-center justify-between">
            <span className="text-gray-700 text-sm truncate">{file.name}</span>
            <button onClick={() => setFile(null)} className="text-red-400 hover:text-red-600 text-sm ml-4">Remove</button>
          </div>
        )}
      {file && (
        <div className="mt-6 space-y-4">
          <div className="flex gap-3">
            {(["all", "ranges"] as const).map((m) => (
              <button key={m} onClick={() => setMode(m)}
                className={`flex-1 py-2 rounded-lg border text-sm font-medium transition-colors
                  ${mode === m ? "border-[#f97316] bg-[#fff7ed] text-[#f97316]" : "border-gray-200 hover:border-gray-300"}`}>
                {m === "all" ? "Extract every page" : "Custom ranges"}
              </button>
            ))}
          </div>
          {mode === "ranges" && (
            <input value={ranges} onChange={(e) => setRanges(e.target.value)}
              placeholder="e.g. 1-3, 5, 7-9"
              className="w-full border rounded-lg px-4 py-2 text-sm focus:outline-none focus:border-[#f97316]" />
          )}
          <button onClick={run} disabled={processing}
            className="w-full bg-[#f97316] hover:bg-[#ea580c] disabled:bg-gray-300 text-white font-semibold py-3 rounded-xl transition-colors">
            {processing ? "Splitting…" : "Split PDF"}
          </button>
          {done && <p className="text-center text-green-600 text-sm">Files downloaded!</p>}
        </div>
      )}
    </ToolShell>
  );
}
