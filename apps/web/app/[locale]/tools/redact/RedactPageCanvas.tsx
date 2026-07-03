"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { PageViewport } from "pdfjs-dist";
import { pdfjs } from "@/lib/pdfWorker";
import { pdfRegionToCanvasRect, viewportRectToPdfRegion, type RedactRegion } from "@/lib/tools/redact";

const PREVIEW_FILL = "rgba(0, 0, 0, 0.55)";
const PREVIEW_STROKE = "rgba(220, 38, 38, 0.9)";
const RENDER_SCALE = 1.25;

type Props = {
  file: File;
  pageIndex: number;
  regions: RedactRegion[];
  onAddRegion: (region: RedactRegion) => void;
  previewMode: boolean;
};

type DragState = { startX: number; startY: number; currentX: number; currentY: number } | null;

/** PDF page canvas with drag-to-draw redaction overlays. */
export default function RedactPageCanvas({ file, pageIndex, regions, onAddRegion, previewMode }: Props) {
  const baseRef = useRef<HTMLCanvasElement>(null);
  const overlayRef = useRef<HTMLCanvasElement>(null);
  const [pageViewport, setPageViewport] = useState<PageViewport | null>(null);
  const [drag, setDrag] = useState<DragState>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const base = baseRef.current;
      const overlay = overlayRef.current;
      if (!base || !overlay) return;
      const pdf = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
      const page = await pdf.getPage(pageIndex + 1);
      const vp = page.getViewport({ scale: RENDER_SCALE });
      if (cancelled) return;
      setPageViewport(vp);
      base.width = vp.width;
      base.height = vp.height;
      overlay.width = vp.width;
      overlay.height = vp.height;
      const ctx = base.getContext("2d");
      if (!ctx) return;
      await page.render({ canvas: base, canvasContext: ctx, viewport: vp }).promise;
    })();
    return () => { cancelled = true; };
  }, [file, pageIndex]);

  const paintOverlay = useCallback(
    (activeDrag: DragState) => {
      const overlay = overlayRef.current;
      if (!overlay || !pageViewport) return;
      const ctx = overlay.getContext("2d");
      if (!ctx) return;
      ctx.clearRect(0, 0, overlay.width, overlay.height);

      for (const r of regions.filter((reg) => reg.pageIndex === pageIndex)) {
        const rect = pdfRegionToCanvasRect(r, pageViewport);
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
    [pageIndex, pageViewport, previewMode, regions],
  );

  useEffect(() => {
    paintOverlay(drag);
  }, [drag, paintOverlay]);

  const localPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  const finishDrag = (state: DragState) => {
    if (!state || !pageViewport) return;
    const left = Math.min(state.startX, state.currentX);
    const top = Math.min(state.startY, state.currentY);
    const width = Math.abs(state.currentX - state.startX);
    const height = Math.abs(state.currentY - state.startY);
    if (width < 4 || height < 4) return;
    onAddRegion(viewportRectToPdfRegion(pageIndex, { left, top, width, height }, pageViewport));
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
