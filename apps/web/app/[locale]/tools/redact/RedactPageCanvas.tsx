"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { fileToBytes } from "@/lib/fileBytes";
import { getPdfEngine } from "@/lib/pdfEngine";
import {
  pdfRegionToCanvasRect,
  REDACT_RENDER_SCALE,
  viewportRectToPdfRegion,
  type RedactRegion,
} from "@/lib/tools/redact";

const PREVIEW_FILL = "rgba(0, 0, 0, 0.55)";
const PREVIEW_STROKE = "rgba(220, 38, 38, 0.9)";

type Props = {
  file: File;
  pageIndex: number;
  regions: RedactRegion[];
  onAddRegion: (region: RedactRegion) => void;
  previewMode: boolean;
};

type DragState = { startX: number; startY: number; currentX: number; currentY: number } | null;

type PageInfo = { width: number; height: number };

/** PDF page canvas with drag-to-draw redaction overlays. */
export default function RedactPageCanvas({ file, pageIndex, regions, onAddRegion, previewMode }: Props) {
  const baseRef = useRef<HTMLCanvasElement>(null);
  const overlayRef = useRef<HTMLCanvasElement>(null);
  const [pageInfo, setPageInfo] = useState<PageInfo | null>(null);

  const [drag, setDrag] = useState<DragState>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const base = baseRef.current;
      const overlay = overlayRef.current;
      if (!base || !overlay) return;

      const engine = await getPdfEngine();
      const bytes = await fileToBytes(file);
      const analysis = await engine.analyzePdf(bytes);
      const dim = analysis.pageDetails[pageIndex];
      if (!dim || cancelled) return;

      const pages = await engine.pdfToJpeg(bytes, { scale: REDACT_RENDER_SCALE });
      const target = pages.find((p) => p.page === pageIndex + 1);
      if (!target || cancelled) return;

      const url = URL.createObjectURL(new Blob([new Uint8Array(target.bytes)], { type: "image/jpeg" }));
      try {
        const img = await new Promise<HTMLImageElement>((resolve, reject) => {
          const el = new Image();
          el.onload = () => resolve(el);
          el.onerror = reject;
          el.src = url;
        });
        if (cancelled) return;

        base.width = img.naturalWidth;
        base.height = img.naturalHeight;
        overlay.width = img.naturalWidth;
        overlay.height = img.naturalHeight;
        base.getContext("2d")?.drawImage(img, 0, 0);
        setPageInfo({ width: dim.width, height: dim.height });
      } finally {
        URL.revokeObjectURL(url);
      }
    })();
    return () => { cancelled = true; };
  }, [file, pageIndex]);

  const paintOverlay = useCallback(
    (activeDrag: DragState) => {
      const overlay = overlayRef.current;
      if (!overlay || !pageInfo) return;
      const ctx = overlay.getContext("2d");
      if (!ctx) return;
      ctx.clearRect(0, 0, overlay.width, overlay.height);

      for (const r of regions.filter((reg) => reg.pageIndex === pageIndex)) {
        const rect = pdfRegionToCanvasRect(r, pageInfo, REDACT_RENDER_SCALE);
        ctx.fillStyle = previewMode ? PREVIEW_FILL : "#000000";
        ctx.fillRect(rect.left, rect.top, rect.width, rect.height);
        if (previewMode) {
          ctx.strokeStyle = PREVIEW_STROKE;
          ctx.lineWidth = 1;
          ctx.strokeRect(rect.left, rect.top, rect.width, rect.height);
        }
      }

      if (activeDrag && previewMode) {
        const left = Math.min(activeDrag.startX, activeDrag.currentX);
        const top = Math.min(activeDrag.startY, activeDrag.currentY);
        const width = Math.abs(activeDrag.currentX - activeDrag.startX);
        const height = Math.abs(activeDrag.currentY - activeDrag.startY);
        ctx.fillStyle = "rgba(0,0,0,0.35)";
        ctx.fillRect(left, top, width, height);
        ctx.strokeStyle = PREVIEW_STROKE;
        ctx.strokeRect(left, top, width, height);
      }
    },
    [pageIndex, pageInfo, previewMode, regions],
  );

  useEffect(() => {
    paintOverlay(drag);
  }, [drag, paintOverlay]);

  const localPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const finishDrag = (state: DragState) => {
    if (!state || !pageInfo) return;
    const left = Math.min(state.startX, state.currentX);
    const top = Math.min(state.startY, state.currentY);
    const width = Math.abs(state.currentX - state.startX);
    const height = Math.abs(state.currentY - state.startY);
    if (width < 4 || height < 4) return;
    onAddRegion(
      viewportRectToPdfRegion(pageIndex, { left, top, width, height }, pageInfo, REDACT_RENDER_SCALE),
    );
  };

  return (
    <div className="relative inline-block max-w-full">
      <canvas ref={baseRef} className="max-w-full rounded-lg border border-gray-200" />
      <canvas
        ref={overlayRef}
        className="absolute inset-0 max-w-full cursor-crosshair touch-none rounded-lg"
        onPointerDown={(e) => {
          const { x, y } = localPoint(e);
          setDrag({ startX: x, startY: y, currentX: x, currentY: y });
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (!drag) return;
          const { x, y } = localPoint(e);
          setDrag({ ...drag, currentX: x, currentY: y });
        }}
        onPointerUp={(e) => {
          if (!drag) return;
          const { x, y } = localPoint(e);
          const next = { ...drag, currentX: x, currentY: y };
          finishDrag(next);
          setDrag(null);
          e.currentTarget.releasePointerCapture(e.pointerId);
        }}
      />
    </div>
  );
}
