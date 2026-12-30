"use client";

import { useEffect, useRef } from "react";
import {
  getPdfPageDimensions,
  renderPdfPageToCanvas,
  scaleForWidth,
} from "@/lib/pdfPageRender";

interface Props {
  pdfBytes: Uint8Array;
  pageIndex: number;
  width?: number;
}

export default function PageThumbnail({ pdfBytes, pageIndex, width = 150 }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const dims = await getPdfPageDimensions(pdfBytes);
      const pageDim = dims[pageIndex];
      if (!pageDim || cancelled) return;
      const scale = scaleForWidth(pageDim.width, width);
      const rendered = await renderPdfPageToCanvas(pdfBytes, pageIndex, scale);
      const canvas = canvasRef.current;
      if (!canvas || cancelled) return;
      canvas.width = rendered.width;
      canvas.height = rendered.height;
      canvas.getContext("2d")?.drawImage(rendered, 0, 0);
    })();
    return () => { cancelled = true; };
  }, [pdfBytes, pageIndex, width]);

  return (
    <canvas
      ref={canvasRef}
      style={{ width, maxWidth: "100%", height: "auto", display: "block" }}
    />
  );
}
