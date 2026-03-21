"use client";
import { useState } from "react";
import ToolShell from "@/app/components/ToolShell";
import DropZone from "@/app/components/DropZone";
import DownloadButton from "@/app/components/DownloadButton";
import { watermarkPdf } from "@/lib/tools/watermark";

export default function WatermarkPage() {
  const [file, setFile] = useState<File | null>(null);
  const [text, setText] = useState("CONFIDENTIAL");
  const [fontSize, setFontSize] = useState(48);
  const [opacity, setOpacity] = useState(0.3);
  const [rotation, setRotation] = useState(45);
  const [color, setColor] = useState("#808080");
  const [tile, setTile] = useState(false);
  const [result, setResult] = useState<Uint8Array | null>(null);
  const [processing, setProcessing] = useState(false);

  const run = async () => {
    if (!file || !text) return;
    setProcessing(true);
    try { setResult(await watermarkPdf(file, text, { fontSize, opacity, rotation, color, tile })); }
    finally { setProcessing(false); }
  };

  return (
    <ToolShell title="Watermark PDF" description="Add text watermark to every page of your PDF">
      {!file
        ? <DropZone onFiles={([f]) => { setFile(f); setResult(null); }} />
        : (
          <div className="bg-white border rounded-xl p-4 flex items-center justify-between">
            <span className="text-gray-700 text-sm truncate">{file.name}</span>
            <button onClick={() => { setFile(null); setResult(null); }} className="text-red-400 hover:text-red-600 text-sm ml-4">Remove</button>
          </div>
        )}
      {file && (
        <div className="mt-6 space-y-4">
          <div>
            <label className="text-sm font-medium text-gray-700">Watermark text</label>
            <input value={text} onChange={(e) => setText(e.target.value)}
              className="mt-1 w-full border rounded-lg px-4 py-2 text-sm focus:outline-none focus:border-[#f97316]" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium text-gray-700">Font size: {fontSize}px</label>
              <input type="range" min={12} max={120} value={fontSize} onChange={(e) => setFontSize(Number(e.target.value))} className="w-full mt-1" />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700">Opacity: {Math.round(opacity * 100)}%</label>
              <input type="range" min={0.05} max={1} step={0.05} value={opacity} onChange={(e) => setOpacity(Number(e.target.value))} className="w-full mt-1" />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700">Rotation: {rotation}°</label>
              <input type="range" min={-90} max={90} value={rotation} onChange={(e) => setRotation(Number(e.target.value))} className="w-full mt-1" />
            </div>
            <div>
              <label className="text-sm font-medium text-gray-700">Color</label>
              <input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="mt-1 w-full h-9 rounded-lg border cursor-pointer" />
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
            <input type="checkbox" checked={tile} onChange={(e) => setTile(e.target.checked)} className="accent-[#f97316]" />
            Tile watermark across page
          </label>
          <button onClick={run} disabled={processing || !text}
            className="w-full bg-[#f97316] hover:bg-[#ea580c] disabled:bg-gray-300 text-white font-semibold py-3 rounded-xl transition-colors">
            {processing ? "Adding watermark…" : "Add watermark"}
          </button>
          {result && <DownloadButton data={result} filename="watermarked.pdf" label="Download watermarked PDF" />}
        </div>
      )}
    </ToolShell>
  );
}
