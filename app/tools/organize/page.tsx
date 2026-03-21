"use client";
import { useState, useRef } from "react";
import ToolShell from "@/app/components/ToolShell";
import DropZone from "@/app/components/DropZone";
import DownloadButton from "@/app/components/DownloadButton";
import PageThumbnail from "@/app/components/PageThumbnail";
import { organizePdf } from "@/lib/tools/organize";

export default function OrganizePage() {
  const [file, setFile] = useState<File | null>(null);
  const [pdfBytes, setPdfBytes] = useState<Uint8Array | null>(null);
  const [order, setOrder] = useState<number[]>([]);
  const [result, setResult] = useState<Uint8Array | null>(null);
  const [processing, setProcessing] = useState(false);
  const dragIdx = useRef<number | null>(null);

  const loadFile = async (f: File) => {
    setFile(f);
    setResult(null);
    const buf = await f.arrayBuffer();
    const bytes = new Uint8Array(buf);
    const { pdfjs } = await import("@/lib/pdfWorker");
    const pdf = await pdfjs.getDocument({ data: bytes }).promise;
    setOrder(Array.from({ length: pdf.numPages }, (_, i) => i));
    setPdfBytes(bytes);
  };

  const onDragStart = (i: number) => { dragIdx.current = i; };
  const onDragOver = (e: React.DragEvent, i: number) => {
    e.preventDefault();
    if (dragIdx.current === null || dragIdx.current === i) return;
    setOrder((prev) => {
      const next = [...prev];
      const [moved] = next.splice(dragIdx.current!, 1);
      next.splice(i, 0, moved);
      dragIdx.current = i;
      return next;
    });
  };

  const remove = (i: number) => setOrder((prev) => prev.filter((_, idx) => idx !== i));

  const run = async () => {
    if (!file || !order.length) return;
    setProcessing(true);
    try { setResult(await organizePdf(file, order)); }
    finally { setProcessing(false); }
  };

  return (
    <ToolShell title="Organize Pages" description="Reorder or delete pages in your PDF by dragging">
      {!pdfBytes
        ? <DropZone onFiles={([f]) => loadFile(f)} />
        : (
          <>
            <p className="text-sm text-gray-500 mb-4">Drag to reorder · click ✕ to remove</p>
            <div className="grid grid-cols-4 gap-3">
              {order.map((pageIdx, i) => (
                <div key={`${pageIdx}-${i}`}
                  draggable
                  onDragStart={() => onDragStart(i)}
                  onDragOver={(e) => onDragOver(e, i)}
                  className="relative group cursor-grab active:cursor-grabbing rounded-lg overflow-hidden border-2 border-transparent hover:border-[#f97316] bg-white shadow-sm transition-all">
                  <PageThumbnail pdfBytes={pdfBytes} pageIndex={pageIdx} width={150} />
                  <div className="absolute bottom-0 left-0 right-0 bg-black/50 text-white text-xs text-center py-1">
                    Page {pageIdx + 1}
                  </div>
                  <button onClick={() => remove(i)}
                    className="absolute top-1 right-1 bg-red-500 text-white rounded-full w-5 h-5 text-xs items-center justify-center hidden group-hover:flex">
                    ✕
                  </button>
                </div>
              ))}
            </div>
            <div className="mt-6 space-y-3">
              <button onClick={run} disabled={processing || !order.length}
                className="w-full bg-[#f97316] hover:bg-[#ea580c] disabled:bg-gray-300 text-white font-semibold py-3 rounded-xl transition-colors">
                {processing ? "Applying…" : "Apply changes"}
              </button>
              {result && <DownloadButton data={result} filename="organized.pdf" label="Download organized PDF" />}
            </div>
          </>
        )}
    </ToolShell>
  );
}
