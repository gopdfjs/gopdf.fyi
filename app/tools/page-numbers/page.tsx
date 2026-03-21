"use client";
import { useState } from "react";
import ToolShell from "@/app/components/ToolShell";
import DropZone from "@/app/components/DropZone";
import DownloadButton from "@/app/components/DownloadButton";
import { addPageNumbers, type PageNumberPosition } from "@/lib/tools/pageNumbers";

const POSITIONS: { value: PageNumberPosition; label: string }[] = [
  { value: "bottom-center", label: "Bottom Center" },
  { value: "bottom-right", label: "Bottom Right" },
  { value: "top-center", label: "Top Center" },
  { value: "top-right", label: "Top Right" },
];

export default function PageNumbersPage() {
  const [file, setFile] = useState<File | null>(null);
  const [position, setPosition] = useState<PageNumberPosition>("bottom-center");
  const [startNumber, setStartNumber] = useState(1);
  const [fontSize, setFontSize] = useState(12);
  const [prefix, setPrefix] = useState("");
  const [suffix, setSuffix] = useState("");
  const [result, setResult] = useState<Uint8Array | null>(null);
  const [processing, setProcessing] = useState(false);

  const run = async () => {
    if (!file) return;
    setProcessing(true);
    try { setResult(await addPageNumbers(file, { position, startNumber, fontSize, prefix, suffix })); }
    finally { setProcessing(false); }
  };

  return (
    <ToolShell title="Page Numbers" description="Add page numbers to every page of your PDF">
      {!file ? <DropZone onFiles={([f]) => { setFile(f); setResult(null); }} />
        : <div className="bg-white border rounded-xl p-4 flex items-center justify-between">
            <span className="text-gray-700 text-sm truncate">{file.name}</span>
            <button onClick={() => { setFile(null); setResult(null); }} className="text-red-400 hover:text-red-600 text-sm ml-4">Remove</button>
          </div>}
      {file && (
        <div className="mt-6 space-y-4">
          <div>
            <label className="text-sm font-medium text-gray-700 block mb-2">Position</label>
            <div className="grid grid-cols-2 gap-2">
              {POSITIONS.map((p) => (
                <button key={p.value} onClick={() => setPosition(p.value)}
                  className={`py-2 rounded-lg border text-sm font-medium transition-colors
                    ${position === p.value ? "border-[#f97316] bg-[#fff7ed] text-[#f97316]" : "border-gray-200 hover:border-gray-300"}`}>
                  {p.label}
                </button>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="text-xs font-medium text-gray-700 block mb-1">Prefix</label>
              <input value={prefix} onChange={(e) => setPrefix(e.target.value)} placeholder="Page "
                className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#f97316]" />
            </div>
            <div>
              <label className="text-xs font-medium text-gray-700 block mb-1">Start #</label>
              <input type="number" min={1} value={startNumber} onChange={(e) => setStartNumber(Number(e.target.value))}
                className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#f97316]" />
            </div>
            <div>
              <label className="text-xs font-medium text-gray-700 block mb-1">Suffix</label>
              <input value={suffix} onChange={(e) => setSuffix(e.target.value)} placeholder=""
                className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#f97316]" />
            </div>
          </div>
          <div>
            <label className="text-sm font-medium text-gray-700 block mb-1">Font size: {fontSize}px</label>
            <input type="range" min={8} max={24} value={fontSize} onChange={(e) => setFontSize(Number(e.target.value))} className="w-full" />
          </div>
          <div className="bg-gray-50 rounded-lg px-4 py-2 text-sm text-gray-500 text-center">
            Preview: <span className="font-mono text-gray-800">{prefix}{startNumber}{suffix}</span>
          </div>
          <button onClick={run} disabled={processing}
            className="w-full bg-[#f97316] hover:bg-[#ea580c] disabled:bg-gray-300 text-white font-semibold py-3 rounded-xl transition-colors">
            {processing ? "Adding numbers…" : "Add page numbers"}
          </button>
          {result && <DownloadButton data={result} filename="numbered.pdf" label="Download PDF" />}
        </div>
      )}
    </ToolShell>
  );
}
