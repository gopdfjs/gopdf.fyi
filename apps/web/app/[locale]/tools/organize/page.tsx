"use client";
import { getPdfPageCount } from "@/lib/pdfPageRender";
import { useHistoryStore } from "@/lib/store";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { useToolCatalog } from "@/lib/useToolCatalog";
import ToolShell from "@/app/components/ToolShell";
import DropZone from "@/app/components/DropZone";
import DownloadButton from "@/app/components/DownloadButton";
import PageThumbnail from "@/app/components/PageThumbnail";
import { organizePdf } from "@/lib/tools/organize";
import { reversePdf } from "@/lib/tools/reverse";
import { 
  ArrowRight, 
  ArrowDownUp,
  GripVertical, 
  LayoutGrid, 
  Loader2,
  X,
  Save
} from "lucide-react";

export default function OrganizePage() {
  const t = useTranslations("ToolPages.organize");
  const tc = useTranslations("ToolCommon");
  const { title, pageDesc, shortTitle } = useToolCatalog("organize");
  const [file, setFile] = useState<File | null>(null);
  const [pdfBytes, setPdfBytes] = useState<Uint8Array | null>(null);
  const [order, setOrder] = useState<number[]>([]);
  const [result, setResult] = useState<Uint8Array | null>(null);
  const [processing, setProcessing] = useState(false);
  const [reversing, setReversing] = useState(false);
  const [draggedIdx, setDraggedIdx] = useState<number | null>(null);
  const [dragOverIdx, setDragOverIdx] = useState<number | null>(null);

  const loadFile = async (f: File) => {
    setFile(f);
    setResult(null);
    const buf = await f.arrayBuffer();
    setPdfBytes(new Uint8Array(buf));

    const count = await getPdfPageCount(new Uint8Array(buf));
    setOrder(Array.from({ length: count }, (_, i) => i));
  };

  const onDragStart = (e: React.DragEvent, i: number) => {
    e.dataTransfer.setData("text/plain", i.toString());
    e.dataTransfer.effectAllowed = "move";
    setDraggedIdx(i); 
  };

  const onDragOver = (e: React.DragEvent, i: number) => {
    e.preventDefault();
    setDragOverIdx(i);
  };

  const onDrop = (e: React.DragEvent, i: number) => {
    e.preventDefault();
    const draggedSourceIdx = draggedIdx !== null ? draggedIdx : parseInt(e.dataTransfer.getData("text/plain"), 10);
    if (draggedSourceIdx === null || isNaN(draggedSourceIdx) || draggedSourceIdx === i) {
      setDraggedIdx(null);
      setDragOverIdx(null);
      return;
    }
    
    setOrder((prev) => {
      const next = [...prev];
      const [moved] = next.splice(draggedSourceIdx, 1);
      next.splice(i, 0, moved);
      return next;
    });
    setDraggedIdx(null);
    setDragOverIdx(null);
  };

  const removePage = (i: number) => {
    setOrder((prev) => prev.filter((_, idx) => idx !== i));
    setResult(null);
  };


  const runReverseAll = async () => {
    if (!file) return;
    setReversing(true);
    try {
      const bytes = await reversePdf(file);
      setResult(bytes);
      useHistoryStore.getState().addItem({
        name: "reversed.pdf",
        tool: shortTitle,
        size: bytes.byteLength,
      });
    } finally {
      setReversing(false);
    }
  };

  const run = async () => {
    if (!file || !order.length) return;
    setProcessing(true);
    try {
      const bytes = await organizePdf(file, order);
      setResult(bytes);
      
      useHistoryStore.getState().addItem({
        name: "organized.pdf",
        tool: shortTitle,
        size: bytes.byteLength,
      });
    } finally { setProcessing(false); }
  };

  return (
    <ToolShell title={title} description={pageDesc}>
      {!file ? (
        <DropZone onFiles={([f]) => loadFile(f)} />
      ) : (
        <div className="space-y-8 animate-in fade-in duration-500">
          {/* Controls Header */}
          <div className="flex items-center justify-between bg-white border border-gray-100 rounded-2xl p-4 shadow-sm">
            <div className="flex items-center gap-3">
               <div className="w-10 h-10 bg-brand-light rounded-lg flex items-center justify-center text-brand">
                 <LayoutGrid className="w-6 h-6" />
               </div>
               <div>
                  <p className="text-gray-900 font-bold text-sm truncate max-w-xs">{file?.name}</p>
                  <p className="text-gray-400 text-[10px] font-black uppercase tracking-widest">
                    {t("pagesRemaining", { count: order.length })}
                  </p>
               </div>
            </div>
            <div className="flex gap-2">
               <button
                 type="button"
                 onClick={runReverseAll}
                 disabled={reversing || processing}
                 className="px-4 py-2 text-[10px] font-bold text-brand hover:text-brand-dark uppercase tracking-widest transition-colors disabled:opacity-50 flex items-center gap-1"
               >
                 <ArrowDownUp className="w-3 h-3" />
                 {t("reverseAll")}
               </button>
               <button onClick={() => { setFile(null); setPdfBytes(null); setOrder([]); setResult(null); }}
                  className="px-4 py-2 text-[10px] font-bold text-gray-400 hover:text-red-500 uppercase tracking-widest transition-colors">
                  {tc("clear")}
               </button>
            </div>
          </div>

          <p className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] text-center flex items-center justify-center gap-2">
            <GripVertical className="w-3 h-3" />
            {t("dragReorder")}
          </p>

          {/* Grid View */}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-6 p-4">
            {order.map((pageIdx, i) => (
              <div 
                key={`${pageIdx}-${i}`}
                draggable
                onDragStart={(e) => onDragStart(e, i)}
                onDragOver={(e) => onDragOver(e, i)}
                onDrop={(e) => onDrop(e, i)}
                onDragEnd={() => { setDraggedIdx(null); setDragOverIdx(null); }}
                className={`relative group aspect-[1/1.414] bg-white rounded-2xl border-2 transition-all duration-300 shadow-sm
                  ${draggedIdx === i ? "opacity-30 scale-95 grayscale" : "opacity-100 scale-100"}
                  ${dragOverIdx === i ? "border-brand border-dashed scale-105 shadow-xl" : "border-gray-100 hover:border-brand/40"}
                  cursor-grab active:cursor-grabbing overflow-hidden`}
              >
                <div className="w-full h-full pointer-events-none flex items-center justify-center">
                  {pdfBytes && (
                    <PageThumbnail pdfBytes={pdfBytes} pageIndex={pageIdx} width={300} />
                  )}
                </div>
                
                {/* Overlay Info */}
                <div className="absolute inset-x-0 bottom-0 bg-linear-to-t from-black/60 to-transparent p-3 translate-y-2 group-hover:translate-y-0 transition-transform">
                   <p className="text-[10px] font-bold text-white uppercase tracking-widest">
                     {t("pageTile", { n: pageIdx + 1 })}
                   </p>
                </div>

                {/* Remove Button */}
                <button 
                  onClick={(e) => { e.stopPropagation(); removePage(i); }}
                  className="absolute top-2 right-2 w-8 h-8 bg-white/90 backdrop-blur shadow-sm rounded-full flex items-center justify-center text-gray-400 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-all scale-75 group-hover:scale-100"
                >
                  <X className="w-4 h-4" />
                </button>

                {/* Index Badge */}
                <div className="absolute top-2 left-2 w-6 h-6 bg-brand text-white rounded-lg flex items-center justify-center text-[10px] font-black shadow-lg">
                  {i + 1}
                </div>
              </div>
            ))}

            {/* Empty State / Add More (Placeholder) */}
            <div className="aspect-[1/1.414] rounded-2xl border-2 border-dashed border-gray-100 flex flex-col items-center justify-center gap-2 group hover:border-gray-200 transition-colors bg-white/50">
               <div className="w-10 h-10 rounded-full bg-gray-50 flex items-center justify-center text-gray-300 group-hover:text-gray-400 transition-colors">
                  <ArrowRight className="w-5 h-5" />
               </div>
               <p className="text-[10px] font-bold text-gray-300 uppercase tracking-widest">{t("endOfFile")}</p>
            </div>
          </div>

          {/* Action Bar */}
          <div className="pt-8 border-t flex flex-col gap-4">
            <button 
              onClick={run} 
              disabled={processing || !order.length}
              className="w-full bg-brand hover:bg-brand-dark disabled:bg-gray-200 text-white font-black py-4 rounded-3xl shadow-2xl transition-all flex items-center justify-center gap-2 uppercase tracking-widest text-sm"
            >
              {processing ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  {t("applyingChanges")}
                </>
              ) : (
                <>
                  {t("saveOrganized")} <Save className="w-5 h-5" />
                </>
              )}
            </button>
            
            {result && (
              <div className="animate-in zoom-in-95 duration-500">
                <DownloadButton data={result} filename="organized.pdf" label={t("downloadFinal")} className="w-full py-4 text-sm" />
              </div>
            )}
          </div>
        </div>
      )}
    </ToolShell>
  );
}
