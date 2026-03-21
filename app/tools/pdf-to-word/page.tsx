"use client";
import { useState } from "react";
import ToolShell from "@/app/components/ToolShell";
import DropZone from "@/app/components/DropZone";
import { pdfToWord } from "@/lib/tools/pdfToWord";
import { downloadImageBlob } from "@/lib/downloadBlob";

export default function PdfToWordPage() {
  const [file, setFile] = useState<File | null>(null);
  const [processing, setProcessing] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  const run = async () => {
    if (!file) return;
    setProcessing(true);
    setDone(false);
    setError("");
    try {
      const blob = await pdfToWord(file);
      downloadImageBlob(blob, file.name.replace(/\.pdf$/i, ".docx"));
      setDone(true);
    } catch (e) {
      setError("Failed to convert. The PDF may be encrypted or image-only.");
    } finally {
      setProcessing(false);
    }
  };

  return (
    <ToolShell title="PDF to Word" description="Extract text from a PDF and save as a .docx file">
      {!file ? <DropZone onFiles={([f]) => { setFile(f); setDone(false); setError(""); }} />
        : <div className="bg-white border rounded-xl p-4 flex items-center justify-between">
            <span className="text-gray-700 text-sm truncate">{file.name}</span>
            <button onClick={() => { setFile(null); setDone(false); }} className="text-red-400 hover:text-red-600 text-sm ml-4">Remove</button>
          </div>}
      {file && (
        <div className="mt-6 space-y-4">
          <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 text-xs text-amber-700">
            Text extraction only — formatting, images, and tables are not preserved.
          </div>
          {error && <p className="text-red-500 text-xs text-center">{error}</p>}
          <button onClick={run} disabled={processing}
            className="w-full bg-[#f97316] hover:bg-[#ea580c] disabled:bg-gray-300 text-white font-semibold py-3 rounded-xl transition-colors">
            {processing ? "Converting…" : "Convert to Word"}
          </button>
          {done && <p className="text-center text-green-600 text-sm font-medium">Downloaded!</p>}
        </div>
      )}
    </ToolShell>
  );
}
