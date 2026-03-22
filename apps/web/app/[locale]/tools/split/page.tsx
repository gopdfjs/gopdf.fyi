"use client";
import { useState, useEffect } from "react";
import { useTranslations } from "next-intl";
import { useToolCatalog } from "@/lib/useToolCatalog";
import ToolShell from "@/app/components/ToolShell";
import DropZone from "@/app/components/DropZone";
import { splitPdf } from "@/lib/tools/split";
import { downloadBlob } from "@/lib/downloadBlob";
import { readFileAsArrayBuffer } from "@/lib/readFile";
import PageSelector from "@/app/components/PageSelector";

export default function SplitPage() {
  const t = useTranslations("ToolPages.split");
  const tc = useTranslations("ToolCommon");
  const { title, pageDesc, shortTitle } = useToolCatalog("split");
  const [file, setFile] = useState<File | null>(null);
  const [fileBytes, setFileBytes] = useState<Uint8Array | null>(null);
  const [mode, setMode] = useState<"all" | "ranges">("all");
  const [selectedPages, setSelectedPages] = useState<number[]>([]);
  const [processing, setProcessing] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (file) {
      readFileAsArrayBuffer(file).then(buf => {
        const bytes = new Uint8Array(buf);
        setFileBytes(bytes);
        // Default to all pages selected
        (async () => {
          const { pdfjs } = await import("@/lib/pdfWorker");
          const pdf = await pdfjs.getDocument({ data: bytes.slice() }).promise;
          setSelectedPages(Array.from({ length: pdf.numPages }, (_, i) => i));
        })();
      });
    } else {
      setFileBytes(null);
      setSelectedPages([]);
    }
  }, [file]);

  const togglePage = (idx: number) => {
    setSelectedPages(prev => 
      prev.includes(idx) ? prev.filter(i => i !== idx) : [...prev, idx].sort((a, b) => a - b)
    );
  };

  const run = async () => {
    if (!file || selectedPages.length === 0) return;
    setProcessing(true);
    setDone(false);
    try {
      const ranges = mode === "all"
        ? selectedPages.map(p => [p])
        : [selectedPages]; 
      
      const parts = await splitPdf(file, ranges);
      const { useHistoryStore } = await import("@/lib/store");
      parts.forEach((bytes, i) => {
        const name = mode === "all" 
          ? `page_${selectedPages[i] + 1}.pdf`
          : `extracted_pages.pdf`;
        downloadBlob(bytes, name);
        useHistoryStore.getState().addItem({
          name: name,
          tool: shortTitle,
          size: bytes.byteLength,
        });
      });
      setDone(true);
    } finally {
      setProcessing(false);
    }
  };

  return (
    <ToolShell title={title} description={pageDesc}>
      {!file
        ? <DropZone onFiles={([f]: File[]) => { setFile(f); setDone(false); }} />
        : (
          <div className="bg-white border rounded-xl p-4 flex items-center justify-between shadow-sm">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-brand-light rounded-lg flex items-center justify-center text-brand">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </div>
              <div>
                <p className="text-gray-900 font-medium text-sm truncate max-w-xs">{file.name}</p>
                <p className="text-gray-400 text-xs">{(file.size / 1024).toFixed(0)} KB</p>
              </div>
            </div>
            <button onClick={() => setFile(null)} className="text-gray-400 hover:text-red-500 transition-colors p-2">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            </button>
          </div>
        )}

      {file && fileBytes && (
        <div className="mt-8 space-y-6">
          <div className="flex bg-gray-100 p-1 rounded-xl">
            {(["all", "ranges"] as const).map((m) => (
              <button key={m} onClick={() => setMode(m)}
                className={`flex-1 py-2.5 rounded-lg text-sm font-semibold transition-all
                  ${mode === m ? "bg-white text-brand shadow-sm" : "text-gray-500 hover:text-gray-700"}`}>
                {m === "all" ? t("modeAll") : t("modeRanges")}
              </button>
            ))}
          </div>

          <PageSelector pdfBytes={fileBytes} selectedPages={selectedPages} onTogglePage={togglePage} />

          <div className="sticky bottom-4 left-0 right-0 pt-4 bg-linear-to-t from-gray-50 via-gray-50 to-transparent">
            <button onClick={run} disabled={processing || selectedPages.length === 0}
              className="w-full bg-brand hover:bg-brand-dark disabled:bg-gray-300 text-white font-bold py-4 rounded-2xl shadow-lg hover:shadow-xl transition-all flex items-center justify-center gap-3">
              {processing ? (
                <>
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  {tc("processing")}
                </>
              ) : (
                <>
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7v8a2 2 0 002 2h6M8 7V5a2 2 0 012-2h4.586a1 1 0 01.707.293l4.414 4.414a1 1 0 01.293.707V7M8 7h12m0 0v8a2 2 0 01-2 2h-2" />
                  </svg>
                  {mode === "all"
                    ? t("downloadSeparatePdfs", { count: selectedPages.length })
                    : t("extractPagesOnePdf", { count: selectedPages.length })}
                </>
              )}
            </button>
            {done && <p className="text-center text-green-600 font-medium text-sm mt-3 animate-bounce">{t("successReady")}</p>}
          </div>
        </div>
      )}
    </ToolShell>
  );
}
