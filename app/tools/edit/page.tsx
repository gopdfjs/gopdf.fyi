"use client";
import { useState, useRef, useEffect, useCallback } from "react";
import ToolShell from "@/app/components/ToolShell";
import DropZone from "@/app/components/DropZone";
import DownloadButton from "@/app/components/DownloadButton";
import { applyEdits, type Annotation } from "@/lib/tools/edit";

type PdfPageInfo = { width: number; height: number };

const SCALE = 1.5;

export default function EditPage() {
  const [file, setFile] = useState<File | null>(null);
  const [pdfBytes, setPdfBytes] = useState<Uint8Array | null>(null);
  const [numPages, setNumPages] = useState(0);
  const [pageInfos, setPageInfos] = useState<PdfPageInfo[]>([]);
  const [currentPage, setCurrentPage] = useState(0);
  const [annotations, setAnnotations] = useState<Annotation[]>([]);
  const [pendingPos, setPendingPos] = useState<{ canvasX: number; canvasY: number; pdfX: number; pdfY: number } | null>(null);
  const [inputText, setInputText] = useState("");
  const [fontSize, setFontSize] = useState(14);
  const [color, setColor] = useState("#000000");
  const [result, setResult] = useState<Uint8Array | null>(null);
  const [processing, setProcessing] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const renderTaskRef = useRef<{ cancel: () => void } | null>(null);

  const loadFile = async (f: File) => {
    setFile(f);
    setAnnotations([]);
    setResult(null);
    setPendingPos(null);
    const buf = await f.arrayBuffer();
    const bytes = new Uint8Array(buf);
    setPdfBytes(bytes);
    const { pdfjs } = await import("@/lib/pdfWorker");
    const pdf = await pdfjs.getDocument({ data: bytes }).promise;
    setNumPages(pdf.numPages);
    const infos: PdfPageInfo[] = [];
    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const vp = page.getViewport({ scale: 1 });
      infos.push({ width: vp.width, height: vp.height });
    }
    setPageInfos(infos);
    setCurrentPage(0);
  };

  const renderPage = useCallback(async () => {
    if (!pdfBytes || !canvasRef.current) return;
    // Cancel any in-progress render
    if (renderTaskRef.current) {
      renderTaskRef.current.cancel();
      renderTaskRef.current = null;
    }
    const { pdfjs } = await import("@/lib/pdfWorker");
    const pdf = await pdfjs.getDocument({ data: pdfBytes }).promise;
    const page = await pdf.getPage(currentPage + 1);
    const viewport = page.getViewport({ scale: SCALE });
    const canvas = canvasRef.current;
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    const ctx = canvas.getContext("2d")!;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const task = page.render({ canvasContext: ctx, viewport });
    renderTaskRef.current = task;
    try {
      await task.promise;
    } catch {
      // cancelled — ignore
      return;
    }
    renderTaskRef.current = null;

    // Draw existing annotations for this page
    const pageInfo = pageInfos[currentPage];
    if (!pageInfo) return;
    ctx.save();
    annotations
      .filter((a) => a.pageIndex === currentPage)
      .forEach((a) => {
        const canvasX = (a.x / pageInfo.width) * canvas.width;
        const canvasY = ((pageInfo.height - a.y) / pageInfo.height) * canvas.height;
        ctx.font = `${a.fontSize * SCALE}px Helvetica, Arial, sans-serif`;
        ctx.fillStyle = a.color;
        ctx.fillText(a.text, canvasX, canvasY);
      });
    ctx.restore();
  }, [pdfBytes, currentPage, pageInfos, annotations]);

  useEffect(() => { renderPage(); }, [renderPage]);

  const onCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas || !pageInfos[currentPage]) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const canvasX = (e.clientX - rect.left) * scaleX;
    const canvasY = (e.clientY - rect.top) * scaleY;
    const pageInfo = pageInfos[currentPage];
    const pdfX = (canvasX / canvas.width) * pageInfo.width;
    const pdfY = pageInfo.height - (canvasY / canvas.height) * pageInfo.height;
    setPendingPos({ canvasX, canvasY, pdfX, pdfY });
    setInputText("");
    setTimeout(() => inputRef.current?.focus(), 50);
  };

  const commitText = () => {
    if (!pendingPos || !inputText.trim()) { setPendingPos(null); return; }
    setAnnotations((prev) => [
      ...prev,
      { pageIndex: currentPage, x: pendingPos.pdfX, y: pendingPos.pdfY, text: inputText.trim(), fontSize, color },
    ]);
    setPendingPos(null);
    setInputText("");
    setResult(null);
  };

  const removeAnnotation = (idx: number) => {
    setAnnotations((prev) => prev.filter((_, i) => i !== idx));
    setResult(null);
  };

  const run = async () => {
    if (!file) return;
    setProcessing(true);
    try { setResult(await applyEdits(file, annotations)); }
    finally { setProcessing(false); }
  };

  const pageAnnotations = annotations.filter((a) => a.pageIndex === currentPage);

  return (
    <ToolShell title="Edit PDF" description="Click anywhere on a page to add text">
      {!file ? (
        <DropZone onFiles={([f]) => loadFile(f)} />
      ) : (
        <div className="space-y-4">
          {/* Toolbar */}
          <div className="flex flex-wrap items-center gap-3 bg-white border rounded-xl px-4 py-3">
            <div className="flex items-center gap-2">
              <label className="text-xs text-gray-500">Color</label>
              <input type="color" value={color} onChange={(e) => setColor(e.target.value)}
                className="w-8 h-8 rounded border cursor-pointer" />
            </div>
            <div className="flex items-center gap-2">
              <label className="text-xs text-gray-500">Size</label>
              <input type="number" min={6} max={120} value={fontSize}
                onChange={(e) => setFontSize(Number(e.target.value))}
                className="w-16 border rounded px-2 py-1 text-sm focus:outline-none focus:border-[#f97316]" />
            </div>
            {numPages > 1 && (
              <div className="flex items-center gap-2 ml-auto">
                <button onClick={() => setCurrentPage((p) => Math.max(0, p - 1))}
                  disabled={currentPage === 0}
                  className="px-2 py-1 border rounded text-sm disabled:opacity-40 hover:border-[#f97316]">←</button>
                <span className="text-sm text-gray-600">Page {currentPage + 1} / {numPages}</span>
                <button onClick={() => setCurrentPage((p) => Math.min(numPages - 1, p + 1))}
                  disabled={currentPage === numPages - 1}
                  className="px-2 py-1 border rounded text-sm disabled:opacity-40 hover:border-[#f97316]">→</button>
              </div>
            )}
            <button onClick={() => { setFile(null); setPdfBytes(null); setAnnotations([]); setResult(null); }}
              className="text-xs text-red-400 hover:text-red-600 ml-auto">Remove file</button>
          </div>

          <p className="text-xs text-gray-400 text-center">Click anywhere on the page to add text</p>

          {/* Canvas */}
          <div className="relative overflow-auto border rounded-xl shadow-sm bg-gray-100 flex justify-center">
            <div className="relative inline-block">
              <canvas ref={canvasRef} onClick={onCanvasClick} className="cursor-text block" />
              {/* Pending text input overlay */}
              {pendingPos && (
                <div className="absolute" style={{ left: pendingPos.canvasX / SCALE, top: pendingPos.canvasY / SCALE - 10, zIndex: 10 }}>
                  <div className="flex items-center gap-1 bg-white border border-[#f97316] rounded shadow-lg px-2 py-1">
                    <input ref={inputRef} value={inputText}
                      onChange={(e) => setInputText(e.target.value)}
                      onKeyDown={(e) => { if (e.key === "Enter") commitText(); if (e.key === "Escape") setPendingPos(null); }}
                      placeholder="Type text…"
                      style={{ fontSize: `${fontSize}px`, color, fontFamily: "Helvetica, Arial, sans-serif", minWidth: 120 }}
                      className="outline-none bg-transparent" />
                    <button onClick={commitText} className="text-[#f97316] font-bold text-sm px-1">✓</button>
                    <button onClick={() => setPendingPos(null)} className="text-gray-400 text-sm px-1">✕</button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Annotations list for current page */}
          {pageAnnotations.length > 0 && (
            <div className="space-y-1">
              <p className="text-xs font-medium text-gray-500">Text on this page ({pageAnnotations.length})</p>
              {annotations.map((a, globalIdx) => {
                if (a.pageIndex !== currentPage) return null;
                return (
                  <div key={globalIdx} className="flex items-center justify-between bg-white border rounded-lg px-3 py-1.5 text-sm">
                    <span style={{ color: a.color, fontFamily: "Helvetica, Arial, sans-serif" }} className="truncate flex-1">
                      "{a.text}" — {a.fontSize}px
                    </span>
                    <button onClick={() => removeAnnotation(globalIdx)} className="text-red-400 hover:text-red-600 ml-3">✕</button>
                  </div>
                );
              })}
            </div>
          )}

          {/* Save */}
          <button onClick={run} disabled={processing || annotations.length === 0}
            className="w-full bg-[#f97316] hover:bg-[#ea580c] disabled:bg-gray-300 disabled:cursor-not-allowed text-white font-semibold py-3 rounded-xl transition-colors">
            {processing ? "Saving…" : `Save PDF${annotations.length > 0 ? ` (${annotations.length} edit${annotations.length > 1 ? "s" : ""})` : ""}`}
          </button>
          {result && <DownloadButton data={result} filename="edited.pdf" label="Download edited PDF" />}
        </div>
      )}
    </ToolShell>
  );
}
