"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { fileToBytes } from "@/lib/fileBytes";
import { getPdfPageDimensions, renderPdfPageToCanvas } from "@/lib/pdfPageRender";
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
    void (async () => {
      const bytes = await fileToBytes(file);
      const dims = await getPdfPageDimensions(bytes);
      const dim = dims[activePage];
      if (!dim || cancelled) return;

      setPageHeight(dim.height);
      const targetWidth = canvasRef.current?.parentElement?.clientWidth ?? 640;
      const nextScale = targetWidth / dim.width;
      setScale(nextScale);

      const rendered = await renderPdfPageToCanvas(bytes, activePage, nextScale);
      const canvas = canvasRef.current;
      if (!canvas || cancelled) return;
      canvas.width = rendered.width;
      canvas.height = rendered.height;
      canvas.getContext("2d")?.drawImage(rendered, 0, 0);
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
