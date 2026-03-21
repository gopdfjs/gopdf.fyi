"use client";
import { useEffect, useRef, useState } from "react";
import ToolShell from "@/app/components/ToolShell";
import DropZone from "@/app/components/DropZone";
import DownloadButton from "@/app/components/DownloadButton";
import { signPdf } from "@/lib/tools/sign";

const SCALE = 1.5;

export default function SignPage() {
  const [file, setFile] = useState<File | null>(null);
  const [pdfBytes, setPdfBytes] = useState<Uint8Array | null>(null);
  const [numPages, setNumPages] = useState(0);
  const [currentPage, setCurrentPage] = useState(0);
  const [pageSize, setPageSize] = useState({ width: 0, height: 0 });
  const [tab, setTab] = useState<"draw" | "type">("draw");
  const [typedSig, setTypedSig] = useState("");
  const [sigDataUrl, setSigDataUrl] = useState<string | null>(null);
  const [placement, setPlacement] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const [result, setResult] = useState<Uint8Array | null>(null);
  const [processing, setProcessing] = useState(false);
  const [step, setStep] = useState<"upload" | "sign" | "place">("upload");

  const sigCanvas = useRef<HTMLCanvasElement>(null);
  const pdfCanvas = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const dragging = useRef(false);
  const dragStart = useRef({ x: 0, y: 0 });
  const sigPos = useRef({ x: 60, y: 300 });
  const renderTask = useRef<{ cancel: () => void } | null>(null);

  const loadFile = async (f: File) => {
    setFile(f); setResult(null); setPlacement(null); setSigDataUrl(null);
    const buf = await f.arrayBuffer();
    const bytes = new Uint8Array(buf);
    setPdfBytes(bytes);
    const { pdfjs } = await import("@/lib/pdfWorker");
    const pdf = await pdfjs.getDocument({ data: bytes }).promise;
    setNumPages(pdf.numPages);
    const page = await pdf.getPage(1);
    const vp = page.getViewport({ scale: 1 });
    setPageSize({ width: vp.width, height: vp.height });
    setStep("sign");
  };

  // Draw signature canvas
  useEffect(() => {
    const canvas = sigCanvas.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }, [tab]);

  const startDraw = (e: React.MouseEvent) => {
    drawing.current = true;
    const canvas = sigCanvas.current!;
    const rect = canvas.getBoundingClientRect();
    const ctx = canvas.getContext("2d")!;
    ctx.beginPath();
    ctx.moveTo(e.clientX - rect.left, e.clientY - rect.top);
  };
  const draw = (e: React.MouseEvent) => {
    if (!drawing.current) return;
    const canvas = sigCanvas.current!;
    const rect = canvas.getBoundingClientRect();
    const ctx = canvas.getContext("2d")!;
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = "#1a1a1a";
    ctx.lineCap = "round";
    ctx.lineTo(e.clientX - rect.left, e.clientY - rect.top);
    ctx.stroke();
  };
  const endDraw = () => { drawing.current = false; };
  const clearSig = () => {
    const canvas = sigCanvas.current!;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    setSigDataUrl(null);
  };

  const renderTypedSig = () => {
    const canvas = sigCanvas.current!;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.font = `italic 36px "Brush Script MT", cursive`;
    ctx.fillStyle = "#1a1a1a";
    ctx.textBaseline = "middle";
    ctx.fillText(typedSig, 16, canvas.height / 2);
  };

  const confirmSig = () => {
    if (tab === "type") renderTypedSig();
    const url = sigCanvas.current!.toDataURL("image/png");
    setSigDataUrl(url);
    sigPos.current = { x: 60, y: pageSize.height - 100 };
    setStep("place");
    setTimeout(() => renderPdfWithSig(url, sigPos.current), 100);
  };

  const renderPdfWithSig = async (url: string, pos: { x: number; y: number }) => {
    if (!pdfBytes || !pdfCanvas.current) return;
    if (renderTask.current) { renderTask.current.cancel(); renderTask.current = null; }
    const { pdfjs } = await import("@/lib/pdfWorker");
    const pdf = await pdfjs.getDocument({ data: pdfBytes }).promise;
    const page = await pdf.getPage(currentPage + 1);
    const viewport = page.getViewport({ scale: SCALE });
    const canvas = pdfCanvas.current;
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    const ctx = canvas.getContext("2d")!;
    const task = page.render({ canvasContext: ctx, viewport });
    renderTask.current = task;
    try { await task.promise; } catch { return; }
    renderTask.current = null;

    // Draw sig overlay
    const sigW = 160, sigH = 60;
    const scaleX = canvas.width / pageSize.width;
    const scaleY = canvas.height / pageSize.height;
    const cx = pos.x * scaleX;
    const cy = (pageSize.height - pos.y - sigH) * scaleY;
    const img = new Image();
    img.onload = () => ctx.drawImage(img, cx, cy, sigW * scaleX, sigH * scaleY);
    img.src = url;
    setPlacement({ x: pos.x, y: pos.y, w: sigW, h: sigH });
  };

  // Drag signature on PDF canvas
  const onPdfMouseDown = (e: React.MouseEvent) => {
    dragging.current = true;
    const rect = pdfCanvas.current!.getBoundingClientRect();
    dragStart.current = { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };
  const onPdfMouseMove = (e: React.MouseEvent) => {
    if (!dragging.current || !sigDataUrl) return;
    const rect = pdfCanvas.current!.getBoundingClientRect();
    const dx = (e.clientX - rect.left - dragStart.current.x) / SCALE;
    const dy = (e.clientY - rect.top - dragStart.current.y) / SCALE;
    dragStart.current = { x: e.clientX - rect.left, y: e.clientY - rect.top };
    sigPos.current = { x: sigPos.current.x + dx, y: sigPos.current.y - dy };
    renderPdfWithSig(sigDataUrl, sigPos.current);
  };
  const onPdfMouseUp = () => { dragging.current = false; };

  const run = async () => {
    if (!file || !sigDataUrl || !placement) return;
    setProcessing(true);
    try {
      setResult(await signPdf(file, sigDataUrl, {
        pageIndex: currentPage,
        x: placement.x, y: placement.y,
        width: placement.w, height: placement.h,
      }));
    } finally { setProcessing(false); }
  };

  return (
    <ToolShell title="Sign PDF" description="Draw or type your signature and place it on the document">
      {step === "upload" && <DropZone onFiles={([f]) => loadFile(f)} />}

      {step === "sign" && (
        <div className="space-y-4">
          <div className="flex gap-2">
            {(["draw", "type"] as const).map((t) => (
              <button key={t} onClick={() => setTab(t)}
                className={`flex-1 py-2 rounded-lg border text-sm font-medium transition-colors
                  ${tab === t ? "border-[#f97316] bg-[#fff7ed] text-[#f97316]" : "border-gray-200"}`}>
                {t === "draw" ? "Draw signature" : "Type signature"}
              </button>
            ))}
          </div>
          {tab === "type" && (
            <input value={typedSig} onChange={(e) => setTypedSig(e.target.value)}
              placeholder="Type your name…"
              style={{ fontFamily: '"Brush Script MT", cursive', fontSize: 24, color: "#1a1a1a" }}
              className="w-full border rounded-lg px-4 py-3 focus:outline-none focus:border-[#f97316]" />
          )}
          <canvas ref={sigCanvas} width={500} height={140}
            onMouseDown={startDraw} onMouseMove={draw} onMouseUp={endDraw} onMouseLeave={endDraw}
            className={`w-full border-2 rounded-xl bg-white ${tab === "draw" ? "cursor-crosshair" : "pointer-events-none opacity-50"}`} />
          <div className="flex gap-3">
            <button onClick={clearSig}
              className="flex-1 border border-gray-200 rounded-xl py-2 text-sm text-gray-600 hover:border-gray-300">
              Clear
            </button>
            <button onClick={confirmSig} disabled={tab === "type" && !typedSig}
              className="flex-1 bg-[#f97316] hover:bg-[#ea580c] disabled:bg-gray-300 text-white font-semibold py-2 rounded-xl transition-colors">
              Use this signature →
            </button>
          </div>
        </div>
      )}

      {step === "place" && sigDataUrl && (
        <div className="space-y-4">
          <p className="text-sm text-gray-500 text-center">Drag the signature to position it</p>
          {numPages > 1 && (
            <div className="flex items-center justify-center gap-3">
              <button onClick={() => { setCurrentPage((p) => Math.max(0, p - 1)); renderPdfWithSig(sigDataUrl!, sigPos.current); }}
                disabled={currentPage === 0} className="px-3 py-1 border rounded text-sm disabled:opacity-40">←</button>
              <span className="text-sm text-gray-600">Page {currentPage + 1} / {numPages}</span>
              <button onClick={() => { setCurrentPage((p) => Math.min(numPages - 1, p + 1)); renderPdfWithSig(sigDataUrl!, sigPos.current); }}
                disabled={currentPage === numPages - 1} className="px-3 py-1 border rounded text-sm disabled:opacity-40">→</button>
            </div>
          )}
          <div className="border rounded-xl overflow-auto bg-gray-100 flex justify-center">
            <canvas ref={pdfCanvas}
              onMouseDown={onPdfMouseDown} onMouseMove={onPdfMouseMove} onMouseUp={onPdfMouseUp} onMouseLeave={onPdfMouseUp}
              className="cursor-move block" />
          </div>
          <div className="flex gap-3">
            <button onClick={() => setStep("sign")}
              className="flex-1 border border-gray-200 rounded-xl py-2 text-sm text-gray-600 hover:border-gray-300">
              ← Change signature
            </button>
            <button onClick={run} disabled={processing}
              className="flex-1 bg-[#f97316] hover:bg-[#ea580c] disabled:bg-gray-300 text-white font-semibold py-2 rounded-xl transition-colors">
              {processing ? "Saving…" : "Apply & Save"}
            </button>
          </div>
          {result && <DownloadButton data={result} filename="signed.pdf" label="Download signed PDF" />}
        </div>
      )}
    </ToolShell>
  );
}
