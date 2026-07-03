"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { pdfjs } from "@/lib/pdfWorker";
import type { DetectedTable, PdfTableAnalysis } from "@/lib/tools/pdfToExcel";

type TablePreviewProps = {
  file: File;
  analysis: PdfTableAnalysis;
  includedTableIds: Set<string>;
  activePage: number;
  onPageChange: (page: number) => void;
};

function pdfRectToDom(
  bounds: DetectedTable["bounds"],
  pageHeight: number,
  scale: number,
) {
  return {
    left: bounds.x * scale,
    top: (pageHeight - bounds.y - bounds.height) * scale,
    width: bounds.width * scale,
    height: bounds.height * scale,
  };
}

export default function TablePreview({
  file,
  analysis,
  includedTableIds,
  activePage,
  onPageChange,
}: TablePreviewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [pageHeight, setPageHeight] = useState(792);
  const [scale, setScale] = useState(1);

  const pageTables = useMemo(
    () => analysis.tables.filter((t) => t.pageIndex === activePage && includedTableIds.has(t.id)),
    [analysis.tables, activePage, includedTableIds],
  );

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const data = await file.arrayBuffer();
      const pdf = await pdfjs.getDocument({ data }).promise;
      const page = await pdf.getPage(activePage + 1);
      const baseViewport = page.getViewport({ scale: 1 });
      setPageHeight(baseViewport.height);
      const targetWidth = canvasRef.current?.parentElement?.clientWidth ?? 640;
      const nextScale = targetWidth / baseViewport.width;
      setScale(nextScale);
      const viewport = page.getViewport({ scale: nextScale });
      const canvas = canvasRef.current;
      if (!canvas || cancelled) return;
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      await page.render({ canvasContext: ctx, viewport, canvas }).promise;
    })();
    return () => {
      cancelled = true;
    };
  }, [file, activePage]);

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={activePage <= 0}
          onClick={() => onPageChange(activePage - 1)}
          className="px-3 py-1 rounded-lg text-xs font-bold bg-gray-100 disabled:opacity-40"
        >
          ←
        </button>
        <span className="text-xs font-bold text-gray-600">
          Page {activePage + 1} / {analysis.pageCount}
        </span>
        <button
          type="button"
          disabled={activePage >= analysis.pageCount - 1}
          onClick={() => onPageChange(activePage + 1)}
          className="px-3 py-1 rounded-lg text-xs font-bold bg-gray-100 disabled:opacity-40"
        >
          →
        </button>
      </div>

      <div className="relative border rounded-2xl overflow-hidden bg-gray-50">
        <canvas ref={canvasRef} className="block w-full h-auto" />
        {pageTables.map((table) => {
          const rect = pdfRectToDom(table.bounds, pageHeight, scale);
          return (
            <div
              key={table.id}
              className="absolute border-2 border-brand/80 bg-brand/10 pointer-events-none"
              style={rect}
              data-testid={`table-highlight-${table.id}`}
            />
          );
        })}
      </div>
    </div>
  );
}
