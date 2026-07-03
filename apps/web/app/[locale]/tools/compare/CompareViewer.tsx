"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import {
    ComparePageCache,
    cloneCanvas,
    diffPdfText,
    type ComparePdfDocument,
    type TextChangeItem,
    type TextDiffResult,
} from "@/lib/tools/compare";
import { CanvasHost } from "./CanvasHost";

export type CompareMode = "visual" | "text";

type CompareViewerProps = {
    docA: ComparePdfDocument;
    docB: ComparePdfDocument;
    fileNameA: string;
    fileNameB: string;
    mode: CompareMode;
    onPageStats?: (stats: Record<number, { visual?: number; text?: number }>) => void;
};

export default function CompareViewer({
    docA,
    docB,
    fileNameA,
    fileNameB,
    mode,
    onPageStats,
}: CompareViewerProps) {
    const t = useTranslations("ToolPages.compare");
    const pageCount = Math.max(docA.numPages, docB.numPages);
    const cacheRef = useRef<ComparePageCache | null>(null);
    const scrollARef = useRef<HTMLDivElement>(null);
    const scrollBRef = useRef<HTMLDivElement>(null);
    const syncingRef = useRef(false);

    const [textDiff, setTextDiff] = useState<TextDiffResult | null>(null);
    const [loading, setLoading] = useState(true);
    const [pageRenders, setPageRenders] = useState<
        Record<number, { canvasA: HTMLCanvasElement | null; canvasB: HTMLCanvasElement | null; diff?: HTMLCanvasElement | null }>
    >({});

    useEffect(() => {
        cacheRef.current?.clear();
        cacheRef.current = new ComparePageCache(docA, docB);
        setTextDiff(null);
        return () => cacheRef.current?.clear();
    }, [docA, docB]);

    const loadPages = useCallback(async () => {
        const cache = cacheRef.current;
        if (!cache) return;

        setLoading(true);
        setPageRenders({});

        try {
            const pair0 = await cache.getPagePair(0);
            const textResult = await diffPdfText(docA, docB, pair0.scale);
            setTextDiff(textResult);

            const next: typeof pageRenders = {};
            const stats: Record<number, { visual?: number; text?: number }> = {};
            const limit = Math.min(pageCount, 30);

            for (let i = 0; i < limit; i++) {
                const pair = await cache.getPagePair(i);
                let diffCanvas: HTMLCanvasElement | null = null;
                if (mode === "visual") {
                    const visual = await cache.getVisualDiff(i);
                    diffCanvas = visual?.diffCanvas ?? null;
                    stats[i] = { visual: visual?.changedPixels ?? 0 };
                }
                next[i] = {
                    canvasA: cloneCanvas(pair.canvasA),
                    canvasB: cloneCanvas(pair.canvasB),
                    diff: diffCanvas ? cloneCanvas(diffCanvas) : null,
                };
            }

            for (const change of textResult.changes) {
                stats[change.pageIndex] = {
                    ...stats[change.pageIndex],
                    text: (stats[change.pageIndex]?.text ?? 0) + 1,
                };
            }

            setPageRenders(next);
            onPageStats?.(stats);
        } finally {
            setLoading(false);
        }
    }, [docA, docB, pageCount, mode, onPageStats]);

    useEffect(() => {
        loadPages();
    }, [loadPages]);

    const rectsByPage = useMemo(() => {
        const mapA: Record<number, { x: number; y: number; width: number; height: number; tone: "delete" | "insert" }[]> = {};
        const mapB: Record<number, { x: number; y: number; width: number; height: number; tone: "delete" | "insert" }[]> = {};
        if (!textDiff) return { mapA, mapB };

        for (const r of textDiff.rectsA) {
            (mapA[r.pageIndex] ??= []).push({ ...r, tone: "delete" });
        }
        for (const r of textDiff.rectsB) {
            (mapB[r.pageIndex] ??= []).push({ ...r, tone: "insert" });
        }
        return { mapA, mapB };
    }, [textDiff]);

    const syncScroll = (source: "a" | "b") => {
        const a = scrollARef.current;
        const b = scrollBRef.current;
        if (!a || !b || syncingRef.current) return;
        syncingRef.current = true;
        const ratio = b.scrollHeight / (a.scrollHeight || 1);
        if (source === "a") {
            b.scrollTop = a.scrollTop * ratio;
        } else {
            a.scrollTop = b.scrollTop / ratio;
        }
        requestAnimationFrame(() => { syncingRef.current = false; });
    };

    const scrollToPage = (pageIndex: number) => {
        const a = scrollARef.current;
        if (!a) return;
        const el = a.querySelector(`[data-page-index="${pageIndex}"]`);
        el?.scrollIntoView({ behavior: "smooth", block: "start" });
    };

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-gray-100 bg-white px-4 py-3 text-xs font-bold text-gray-600">
                <span className="truncate max-w-[40%]">A: {fileNameA} ({docA.numPages}p)</span>
                <span className="truncate max-w-[40%] text-right">B: {fileNameB} ({docB.numPages}p)</span>
            </div>

            {loading && (
                <p className="text-center text-sm font-semibold text-gray-500">{t("loading")}</p>
            )}

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <div
                    ref={scrollARef}
                    onScroll={() => syncScroll("a")}
                    className="max-h-[70vh] overflow-y-auto rounded-2xl border border-gray-100 bg-[#f3f4f6] p-4 space-y-6"
                >
                    {Array.from({ length: pageCount }, (_, i) => (
                        <div key={`a-${i}`} data-page-index={i} className="flex justify-center">
                            <CanvasHost
                                canvas={pageRenders[i]?.canvasA ?? null}
                                label={t("noPage")}
                                overlayRects={mode === "text" ? rectsByPage.mapA[i] : undefined}
                            />
                        </div>
                    ))}
                </div>

                <div
                    ref={scrollBRef}
                    onScroll={() => syncScroll("b")}
                    className="max-h-[70vh] overflow-y-auto rounded-2xl border border-gray-100 bg-[#f3f4f6] p-4 space-y-6"
                >
                    {Array.from({ length: pageCount }, (_, i) => (
                        <div key={`b-${i}`} data-page-index={i} className="flex flex-col items-center gap-2">
                            <CanvasHost
                                canvas={
                                    mode === "visual"
                                        ? pageRenders[i]?.diff ?? pageRenders[i]?.canvasB ?? null
                                        : pageRenders[i]?.canvasB ?? null
                                }
                                label={t("noPage")}
                                overlayRects={mode === "text" ? rectsByPage.mapB[i] : undefined}
                            />
                        </div>
                    ))}
                </div>
            </div>

            {mode === "text" && textDiff && (
                <TextChangeList changes={textDiff.changes} onJump={scrollToPage} emptyLabel={t("noTextDiff")} />
            )}

            {mode === "text" && textDiff && !textDiff.hasTextLayer && (
                <p className="text-sm text-amber-700 bg-amber-50 border border-amber-100 rounded-xl px-4 py-3">
                    {t("scannedPdfHint")}
                </p>
            )}
        </div>
    );
}

function TextChangeList({
    changes,
    onJump,
    emptyLabel,
}: {
    changes: TextChangeItem[];
    onJump: (page: number) => void;
    emptyLabel: string;
}) {
    if (changes.length === 0) {
        return (
            <p className="text-center text-sm font-semibold text-emerald-600">
                {emptyLabel}
            </p>
        );
    }

    return (
        <div className="rounded-2xl border border-gray-100 bg-white p-4 max-h-48 overflow-y-auto">
            <ul className="space-y-2 text-sm">
                {changes.filter((c) => c.text).map((c, i) => (
                    <li key={i}>
                        <button
                            type="button"
                            onClick={() => onJump(c.pageIndex)}
                            className="text-left w-full hover:text-brand transition-colors"
                        >
                            <span className="font-bold">p{c.pageIndex + 1}:</span>{" "}
                            <span className={c.kind === "delete" ? "text-red-600" : "text-green-600"}>
                                {c.kind === "delete" ? "−" : "+"}{c.text.slice(0, 80)}
                            </span>
                        </button>
                    </li>
                ))}
            </ul>
        </div>
    );
}
