"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { validateCropQuad, type CropQuad, type Point } from "@/lib/tools/scanToPdf";

const CORNERS = ["topLeft", "topRight", "bottomRight", "bottomLeft"] as const;
const ARROWS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

interface Props {
  url: string;
  width: number;
  height: number;
  crop: CropQuad | null;
  /** Detected but unconfirmed edges, drawn dashed. */
  candidate: CropQuad | null;
  onChange: (crop: CropQuad) => void;
}

const points = (crop: CropQuad) => crop.corners.map(({ x, y }) => `${x},${y}`).join(" ");

export default function CropEditor({ url, width, height, crop, candidate, onChange }: Props) {
  const t = useTranslations("ToolPages.scanToPdf");
  const [announcement, setAnnouncement] = useState("");
  const right = width - 1, bottom = height - 1;
  const quad: CropQuad = crop ?? {
    corners: [{ x: 0, y: 0 }, { x: right, y: 0 }, { x: right, y: bottom }, { x: 0, y: bottom }],
  };

  const move = (index: number, to: Point) => {
    const point = { x: Math.round(Math.min(right, Math.max(0, to.x))), y: Math.round(Math.min(bottom, Math.max(0, to.y))) };
    const next: CropQuad = { corners: [...quad.corners] };
    next.corners[index] = point;
    if (!validateCropQuad(next, width, height)) return;
    onChange(next);
    setAnnouncement(t("cornerPosition", { corner: t(CORNERS[index]), ...point }));
  };

  return (
    <div className="px-3 py-3">
      <div className="relative mx-auto w-fit">
        {/* eslint-disable-next-line @next/next/no-img-element -- local object URL */}
        <img src={url} alt={t("captureAlt")} className="block max-h-[60vh] max-w-full" draggable={false} />
        <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none" aria-hidden className="absolute inset-0 w-full h-full pointer-events-none">
          <polygon points={points(quad)} fill="none" stroke="#f97316" strokeWidth={2} vectorEffect="non-scaling-stroke" />
          {!crop && candidate && (
            <polygon points={points(candidate)} fill="#f9731622" stroke="#f97316" strokeWidth={2} strokeDasharray="6 4" vectorEffect="non-scaling-stroke" />
          )}
        </svg>
        {quad.corners.map(({ x, y }, i) => (
          <button
            key={CORNERS[i]}
            type="button"
            aria-label={t(CORNERS[i])}
            className="absolute w-6 h-6 -ml-3 -mt-3 rounded-full border-2 border-white bg-[#f97316] shadow touch-none cursor-grab focus-visible:ring-4 focus-visible:ring-orange-300"
            style={{ left: `${(x / right) * 100}%`, top: `${(y / bottom) * 100}%` }}
            onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
            onPointerMove={(e) => {
              if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
              const box = e.currentTarget.parentElement!.getBoundingClientRect();
              move(i, { x: ((e.clientX - box.left) / box.width) * right, y: ((e.clientY - box.top) / box.height) * bottom });
            }}
            onKeyDown={(e) => {
              const arrow = ARROWS[e.key];
              if (!arrow) return;
              e.preventDefault();
              const step = e.shiftKey ? 1 : Math.max(1, Math.round(Math.max(width, height) / 100));
              move(i, { x: x + arrow[0] * step, y: y + arrow[1] * step });
            }}
          />
        ))}
      </div>
      <p className="sr-only" aria-live="polite">{announcement}</p>
    </div>
  );
}
