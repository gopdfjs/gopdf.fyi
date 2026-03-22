"use client";
import { useState } from "react";
import ToolShell from "@/app/components/ToolShell";
import DropZone from "@/app/components/DropZone";
import { ocrPdf } from "@/lib/tools/ocr";
import { Search, Loader2, Download, Copy, Check } from "lucide-react";

export default function OCRPage() {
  const [file, setFile] = useState<File | null>(null);
  const [text, setText] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [copied, setCopied] = useState(false);

  const run = async () => {
    if (!file) return;
    setProcessing(true);
    setProgress(0);
    try {
      const result = await ocrPdf(file, "eng", (p) => setProgress(Math.round(p * 100)));
      setText(result);
      const { useHistoryStore } = await import("@/lib/store");
      useHistoryStore.getState().addItem({
        name: "extracted_text.txt",
        tool: "OCR PDF",
        size: result.length,
      });
    } catch (err) {
      console.error(err);
      alert("OCR failed. Make sure the file is a valid PDF.");
    } finally {
      setProcessing(false);
    }
  };

  const handleCopy = () => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    if (!text) return;
    const blob = new Blob([text], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "extracted_text.txt";
    a.click();
  };

  return (
    <ToolShell title="OCR PDF" description="Convert scanned PDFs into searchable and selectable text">
      {!file
        ? <DropZone onFiles={([f]) => { setFile(f); setText(null); }} />
        : (
          <div className="bg-white border rounded-2xl p-4 flex items-center justify-between shadow-sm">
            <div className="flex items-center gap-3">
               <div className="w-10 h-10 bg-brand-light rounded-lg flex items-center justify-center text-brand">
                 <Search className="w-6 h-6" />
               </div>
               <div>
                  <p className="text-gray-900 font-bold text-sm truncate max-w-xs">{file.name}</p>
                  <p className="text-gray-400 text-xs font-semibold">{(file.size / 1024).toFixed(0)} KB</p>
               </div>
            </div>
            <button onClick={() => { setFile(null); setText(null); }} className="text-gray-400 hover:text-red-500 p-2 transition-colors">
               <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
               </svg>
            </button>
          </div>
        )}

      {file && !text && (
        <div className="mt-8 space-y-6">
          <div className="bg-blue-50 border border-blue-100 rounded-2xl p-6">
            <h3 className="text-sm font-bold text-blue-800 mb-2">How it works</h3>
            <p className="text-xs text-blue-600 leading-relaxed font-medium">
              We'll use Optical Character Recognition (OCR) to detect text in your scanned document. 
              The process runs entirely in your browser using <span className="font-bold">Tesseract.js</span>. 
              Nothing is uploaded to any server.
            </p>
          </div>

          <button onClick={run} disabled={processing}
            className="w-full bg-brand hover:bg-brand-dark disabled:bg-gray-300 text-white font-bold py-4 rounded-2xl shadow-lg hover:shadow-xl transition-all flex items-center justify-center gap-2">
            {processing ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Processing {progress}%
              </>
            ) : "Start OCR"}
          </button>
        </div>
      )}

      {text && (
        <div className="mt-8 space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-500 flex-1 flex flex-col">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-gray-900">Extracted Text</h3>
            <div className="flex gap-2">
              <button onClick={handleCopy} className="flex items-center gap-1.5 px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-600 rounded-lg text-[10px] font-bold transition-colors">
                {copied ? <Check className="w-3.5 h-3.5 text-green-500" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? "Copied" : "Copy"}
              </button>
              <button onClick={handleDownload} className="flex items-center gap-1.5 px-3 py-1.5 bg-brand-light hover:bg-brand/20 text-brand rounded-lg text-[10px] font-bold transition-colors">
                <Download className="w-3.5 h-3.5" />
                Download .txt
              </button>
            </div>
          </div>
          <textarea readOnly value={text} 
            className="flex-1 w-full bg-gray-50 border rounded-2xl p-6 text-sm font-mono text-gray-700 focus:outline-none resize-none min-h-[300px]" />
        </div>
      )}
    </ToolShell>
  );
}
