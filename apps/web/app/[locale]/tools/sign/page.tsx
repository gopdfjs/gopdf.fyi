"use client";
import { useEffect, useRef, useState, useCallback } from "react";
import { useTranslations } from "next-intl";
import { useToolCatalog } from "@/lib/useToolCatalog";
import ToolShell from "@/app/components/ToolShell";
import DropZone from "@/app/components/DropZone";
import DownloadButton from "@/app/components/DownloadButton";
import { signPdf } from "@/lib/tools/sign";
import SignatureCanvas from "react-signature-canvas";
import { 
  PenTool, 
  Type, 
  ChevronLeft, 
  ChevronRight, 
  MousePointer2, 
  Check, 
  Eraser,
  Save
} from "lucide-react";

const SCALE = 1.5;

export default function SignPage() {
  const t = useTranslations("ToolPages.sign");
  const { title, pageDesc, shortTitle } = useToolCatalog("sign");
  const [file, setFile] = useState<File | null>(null);
  const [pdfBytes, setPdfBytes] = useState<Uint8Array | null>(null);
  const [numPages, setNumPages] = useState(0);
  const [currentPage, setCurrentPage] = useState(0);
  const [pageSize, setPageSize] = useState({ width: 0, height: 0 });
  const [mode, setMode] = useState<"draw" | "type">("draw");
  const [typedSig, setTypedSig] = useState("");
  const [sigDataUrl, setSigDataUrl] = useState<string | null>(null);
  const [placement, setPlacement] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const [result, setResult] = useState<Uint8Array | null>(null);
  const [processing, setProcessing] = useState(false);
  const [step, setStep] = useState<"upload" | "sign" | "place">("upload");

  const sigCanvasRef = useRef<SignatureCanvas>(null);
  const pdfCanvasRef = useRef<HTMLCanvasElement>(null);
  const dragging = useRef(false);
  const dragStart = useRef({ x: 0, y: 0 });
  const sigPos = useRef({ x: 60, y: 100 });
  const renderTask = useRef<{ cancel: () => void } | null>(null);

  const loadFile = async (f: File) => {
    setFile(f); setResult(null); setPlacement(null); setSigDataUrl(null);
    const buf = await f.arrayBuffer();
    const bytes = new Uint8Array(buf);
    setPdfBytes(bytes);
    const { pdfjs } = await import("@/lib/pdfWorker");
    const pdf = await pdfjs.getDocument({ data: bytes.slice() }).promise;
    setNumPages(pdf.numPages);
    const page = await pdf.getPage(1);
    const vp = page.getViewport({ scale: 1 });
    setPageSize({ width: vp.width, height: vp.height });
    setStep("sign");
  };

  const confirmSig = () => {
    if (mode === "draw") {
      if (sigCanvasRef.current?.isEmpty()) return;
      setSigDataUrl(sigCanvasRef.current?.getTrimmedCanvas().toDataURL("image/png") || null);
    } else {
      if (!typedSig.trim()) return;
      // For typed signature, we'd ideally render it to a canvas first
      const canvas = document.createElement("canvas");
      canvas.width = 400;
      canvas.height = 100;
      const ctx = canvas.getContext("2d")!;
      ctx.font = 'italic 48px "Brush Script MT", cursive';
      ctx.fillStyle = "#000";
      ctx.fillText(typedSig, 20, 60);
      setSigDataUrl(canvas.toDataURL("image/png"));
    }
    setStep("place");
  };

  const renderPdfWithSig = useCallback(async (url: string, pos: { x: number; y: number }) => {
    if (!pdfBytes || !pdfCanvasRef.current) return;
    if (renderTask.current) { renderTask.current.cancel(); renderTask.current = null; }
    const { pdfjs } = await import("@/lib/pdfWorker");
    const pdf = await pdfjs.getDocument({ data: pdfBytes.slice() }).promise;
    const page = await pdf.getPage(currentPage + 1);
    const viewport = page.getViewport({ scale: SCALE });
    const canvas = pdfCanvasRef.current;
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    const ctx = canvas.getContext("2d")!;
    const task = page.render({
      canvasContext: ctx,
      viewport,
      canvas: canvas as unknown as HTMLCanvasElement,
    });
    renderTask.current = task;
    try { await task.promise; } catch { return; }
    renderTask.current = null;

    if (url) {
      const sigW = 150, sigH = 50;
      const scaleX = canvas.width / pageSize.width;
      const scaleY = canvas.height / pageSize.height;
      const cx = pos.x * scaleX;
      // pdf-lib uses Y from bottom, canvas uses Y from top
      const cy = (pageSize.height - pos.y - sigH) * scaleY;
      const img = new Image();
      img.onload = () => ctx.drawImage(img, cx, cy, sigW * scaleX, sigH * scaleY);
      img.src = url;
      setPlacement({ x: pos.x, y: pos.y, w: sigW, h: sigH });
    }
  }, [pdfBytes, currentPage, pageSize]);

  useEffect(() => {
    if (step === "place" && sigDataUrl) {
      renderPdfWithSig(sigDataUrl, sigPos.current);
    }
  }, [step, sigDataUrl, renderPdfWithSig]);

  const onPdfMouseDown = (e: React.MouseEvent) => {
    dragging.current = true;
    const rect = pdfCanvasRef.current!.getBoundingClientRect();
    dragStart.current = { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const onPdfMouseMove = (e: React.MouseEvent) => {
    if (!dragging.current || !sigDataUrl) return;
    const rect = pdfCanvasRef.current!.getBoundingClientRect();
    const currentX = e.clientX - rect.left;
    const currentY = e.clientY - rect.top;
    const dx = (currentX - dragStart.current.x) / SCALE;
    const dy = (currentY - dragStart.current.y) / SCALE;
    dragStart.current = { x: currentX, y: currentY };
    sigPos.current = { x: sigPos.current.x + dx, y: sigPos.current.y - dy };
    renderPdfWithSig(sigDataUrl, sigPos.current);
  };

  const run = async () => {
    if (!file || !sigDataUrl || !placement) return;
    setProcessing(true);
    try {
      const bytes = await signPdf(file, sigDataUrl, {
        pageIndex: currentPage,
        x: placement.x, y: placement.y,
        width: placement.w, height: placement.h,
      });
      setResult(bytes);
      const { useHistoryStore } = await import("@/lib/store");
      useHistoryStore.getState().addItem({
        name: "signed.pdf",
        tool: shortTitle,
        size: bytes.byteLength,
      });
    } finally { setProcessing(false); }
  };

  return (
    <ToolShell title={title} description={pageDesc}>
      {step === "upload" && <DropZone onFiles={([f]) => loadFile(f)} />}

      {step === "sign" && (
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="flex bg-gray-100 p-1 rounded-2xl w-full">
            <button onClick={() => setMode("draw")} className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${mode === "draw" ? "bg-white text-brand shadow-sm" : "text-gray-500 hover:text-gray-700"}`}>
              <PenTool className="w-4 h-4" /> {t("drawSig")}
            </button>
            <button onClick={() => setMode("type")} className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 ${mode === "type" ? "bg-white text-brand shadow-sm" : "text-gray-500 hover:text-gray-700"}`}>
              <Type className="w-4 h-4" /> {t("typeSig")}
            </button>
          </div>

          <div className="relative group">
            {mode === "draw" ? (
              <div className="border-2 border-gray-100 rounded-3xl bg-white overflow-hidden focus-within:border-brand transition-colors">
                <SignatureCanvas
                  ref={sigCanvasRef}
                  penColor="black"
                  canvasProps={{ className: "w-full h-48 cursor-crosshair" }}
                />
                <div className="absolute top-4 right-4 flex gap-2">
                   <button onClick={() => sigCanvasRef.current?.clear()} className="p-2 bg-gray-50 hover:bg-red-50 text-gray-400 hover:text-red-500 rounded-xl transition-all shadow-sm">
                     <Eraser className="w-4 h-4" />
                   </button>
                </div>
              </div>
            ) : (
              <div className="border-2 border-gray-100 rounded-3xl bg-white p-8 focus-within:border-brand transition-colors">
                <input 
                  value={typedSig} 
                  onChange={(e) => setTypedSig(e.target.value)}
                  placeholder={t("namePlaceholder")}
                  style={{ fontFamily: '"Brush Script MT", cursive', fontSize: 48 }}
                  className="w-full text-center outline-none bg-transparent placeholder:opacity-20"
                />
              </div>
            )}
            <p className="text-center text-[10px] font-bold text-gray-300 uppercase tracking-widest mt-4">
              {mode === "draw" ? t("hintDraw") : t("hintType")}
            </p>
          </div>

          <div className="flex gap-4">
            <button onClick={() => { setFile(null); setStep("upload"); }} className="flex-1 py-4 border-2 border-gray-100 rounded-2xl text-xs font-bold text-gray-400 hover:bg-gray-50 transition-all uppercase tracking-widest">
              {t("back")}
            </button>
            <button onClick={confirmSig} disabled={(mode === "type" && !typedSig.trim())}
              className="flex-2 bg-brand hover:bg-brand-dark disabled:bg-gray-200 text-white font-black py-4 rounded-2xl shadow-xl transition-all flex items-center justify-center gap-2 uppercase tracking-widest text-sm">
              {t("confirmSig")} <Check className="w-5 h-5" />
            </button>
          </div>
        </div>
      )}

      {step === "place" && sigDataUrl && (
        <div className="space-y-6 flex flex-col h-full animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="flex items-center justify-between bg-white border border-gray-100 rounded-2xl p-4 shadow-sm">
            <div className="flex items-center gap-4">
               <button onClick={() => setCurrentPage((p) => Math.max(0, p - 1))}
                  disabled={currentPage === 0}
                  className="p-2 border rounded-xl hover:bg-gray-50 disabled:opacity-20 transition-colors">
                  <ChevronLeft className="w-4 h-4" />
               </button>
               <span className="text-xs font-black text-gray-600 tracking-widest">
                 {t("pageOf", { current: currentPage + 1, total: numPages })}
               </span>
               <button onClick={() => setCurrentPage((p) => Math.min(numPages - 1, p + 1))}
                  disabled={currentPage === numPages - 1}
                  className="p-2 border rounded-xl hover:bg-gray-50 disabled:opacity-20 transition-colors">
                  <ChevronRight className="w-4 h-4" />
               </button>
            </div>
            <button onClick={() => setStep("sign")} className="text-[10px] font-bold text-brand uppercase tracking-widest hover:underline">
              {t("redraw")}
            </button>
          </div>

          <p className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] text-center flex items-center justify-center gap-2">
            <MousePointer2 className="w-3 h-3" />
            {t("dragPosition")}
          </p>

          <div className="relative flex-1 overflow-auto border-2 border-gray-100 rounded-3xl shadow-inner bg-gray-50 p-8 flex justify-center items-start">
            <div className="relative inline-block shadow-2xl rounded-sm overflow-hidden bg-white ring-1 ring-gray-200">
               <canvas ref={pdfCanvasRef}
                 onMouseDown={onPdfMouseDown} onMouseMove={onPdfMouseMove} onMouseUp={() => dragging.current = false} onMouseLeave={() => dragging.current = false}
                 className="cursor-move block" />
            </div>
          </div>

          <div className="flex gap-4">
            <button onClick={run} disabled={processing}
              className="flex-1 bg-brand hover:bg-brand-dark disabled:bg-gray-200 text-white font-black py-4 rounded-2xl shadow-xl transition-all flex items-center justify-center gap-2 uppercase tracking-widest text-sm">
              {processing ? (
                <>
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  {t("applyingSig")}
                </>
              ) : (
                <>
                  {t("finalizeSave")} <Save className="w-5 h-5" />
                </>
              )}
            </button>
            {result && <DownloadButton data={result} filename="signed.pdf" label={t("downloadNow")} className="flex-1" />}
          </div>
        </div>
      )}
    </ToolShell>
  );
}
