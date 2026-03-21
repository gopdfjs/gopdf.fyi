"use client";
import { useState } from "react";
import ToolShell from "@/app/components/ToolShell";
import DropZone from "@/app/components/DropZone";
import DownloadButton from "@/app/components/DownloadButton";
import { addHeaderFooter } from "@/lib/tools/headerFooter";

export default function HeaderFooterPage() {
  const [file, setFile] = useState<File | null>(null);
  const [header, setHeader] = useState("");
  const [footer, setFooter] = useState("Page {page} of {total}");
  const [fontSize, setFontSize] = useState(11);
  const [color, setColor] = useState("#555555");
  const [margin, setMargin] = useState(20);
  const [result, setResult] = useState<Uint8Array | null>(null);
  const [processing, setProcessing] = useState(false);

  const run = async () => {
    if (!file) return;
    setProcessing(true);
    try { setResult(await addHeaderFooter(file, { header, footer, fontSize, color, margin })); }
    finally { setProcessing(false); }
  };

  return (
    <ToolShell title="Header & Footer" description="Add custom text to the top and bottom of every page">
      {!file ? <DropZone onFiles={([f]) => { setFile(f); setResult(null); }} />
        : <div className="bg-white border rounded-xl p-4 flex items-center justify-between">
            <span className="text-gray-700 text-sm truncate">{file.name}</span>
            <button onClick={() => { setFile(null); setResult(null); }} className="text-red-400 hover:text-red-600 text-sm ml-4">Remove</button>
          </div>}
      {file && (
        <div className="mt-6 space-y-4">
          <p className="text-xs text-gray-400">Use <code className="bg-gray-100 px-1 rounded">{"{page}"}</code> and <code className="bg-gray-100 px-1 rounded">{"{total}"}</code> as tokens</p>
          <div>
            <label className="text-sm font-medium text-gray-700 block mb-1">Header text</label>
            <input value={header} onChange={(e) => setHeader(e.target.value)} placeholder="e.g. My Document"
              className="w-full border rounded-lg px-4 py-2 text-sm focus:outline-none focus:border-[#f97316]" />
          </div>
          <div>
            <label className="text-sm font-medium text-gray-700 block mb-1">Footer text</label>
            <input value={footer} onChange={(e) => setFooter(e.target.value)} placeholder="e.g. Page {page} of {total}"
              className="w-full border rounded-lg px-4 py-2 text-sm focus:outline-none focus:border-[#f97316]" />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="text-xs font-medium text-gray-700 block mb-1">Font size</label>
              <input type="number" min={6} max={24} value={fontSize} onChange={(e) => setFontSize(Number(e.target.value))}
                className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#f97316]" />
            </div>
            <div>
              <label className="text-xs font-medium text-gray-700 block mb-1">Color</label>
              <input type="color" value={color} onChange={(e) => setColor(e.target.value)}
                className="w-full h-9 rounded-lg border cursor-pointer" />
            </div>
            <div>
              <label className="text-xs font-medium text-gray-700 block mb-1">Margin (pt)</label>
              <input type="number" min={5} max={80} value={margin} onChange={(e) => setMargin(Number(e.target.value))}
                className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#f97316]" />
            </div>
          </div>
          <button onClick={run} disabled={processing || (!header && !footer)}
            className="w-full bg-[#f97316] hover:bg-[#ea580c] disabled:bg-gray-300 text-white font-semibold py-3 rounded-xl transition-colors">
            {processing ? "Adding…" : "Apply header & footer"}
          </button>
          {result && <DownloadButton data={result} filename="header-footer.pdf" label="Download PDF" />}
        </div>
      )}
    </ToolShell>
  );
}
