"use client";

import { useEffect, useRef } from "react";

type CanvasHostProps = {
    canvas: HTMLCanvasElement | null;
    label: string;
    overlayRects?: { x: number; y: number; width: number; height: number; tone: "delete" | "insert" }[];
};

/** Mount a rendered PDF canvas clone into the pane. */
export function CanvasHost({ canvas, label, overlayRects = [] }: CanvasHostProps) {
    const hostRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const host = hostRef.current;
        if (!host) return;
        host.replaceChildren();
        if (!canvas || canvas.width === 0 || canvas.height === 0) {
            host.classList.add("flex", "items-center", "justify-center", "text-gray-400", "text-sm");
            host.textContent = label;
            return;
        }
        host.classList.remove("flex", "items-center", "justify-center", "text-gray-400", "text-sm");
        const clone = document.createElement("canvas");
        clone.width = canvas.width;
        clone.height = canvas.height;
        clone.className = "block max-w-full h-auto";
        clone.dataset.testid = "compare-page-canvas";
        clone.getContext("2d")?.drawImage(canvas, 0, 0);
        host.appendChild(clone);
    }, [canvas, label]);

    return (
        <div className="relative inline-block max-w-full">
            <div ref={hostRef} className="min-h-[120px] bg-white" />
            {canvas && canvas.width > 0 && canvas.height > 0 && overlayRects.length > 0 && (
                <svg
                    className="absolute left-0 top-0 pointer-events-none"
                    width={canvas.width}
                    height={canvas.height}
                    viewBox={`0 0 ${canvas.width} ${canvas.height}`}
                    style={{ width: "100%", height: "100%" }}
                >
                    {overlayRects.map((r, i) => (
                        <rect
                            key={i}
                            x={r.x}
                            y={r.y}
                            width={r.width}
                            height={r.height}
                            fill={r.tone === "delete" ? "rgba(239,68,68,0.35)" : "rgba(34,197,94,0.35)"}
                            stroke={r.tone === "delete" ? "#ef4444" : "#22c55e"}
                            strokeWidth={1}
                        />
                    ))}
                </svg>
            )}
        </div>
    );
}
