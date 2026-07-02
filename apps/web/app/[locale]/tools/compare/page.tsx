"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { ArrowLeftRight } from "lucide-react";
import { useToolCatalog } from "@/lib/useToolCatalog";
import ToolShell from "@/app/components/ToolShell";
import DropZone from "@/app/components/DropZone";
import { loadComparePdf, type ComparePdfDocument } from "@/lib/tools/compare";
import CompareViewer, { type CompareMode } from "./CompareViewer";

type LoadedDoc = { file: File; doc: ComparePdfDocument };

export default function ComparePage() {
    const t = useTranslations("ToolPages.compare");
    const { title, pageDesc } = useToolCatalog("compare");

    const [docA, setDocA] = useState<LoadedDoc | null>(null);
    const [docB, setDocB] = useState<LoadedDoc | null>(null);
    const [mode, setMode] = useState<CompareMode>("visual");
    const [error, setError] = useState<string | null>(null);

    const loadPair = async (files: File[]) => {
        const pdfs = files.filter((f) => f.type === "application/pdf").slice(0, 2);
        if (pdfs.length < 2) {
            setError(t("needTwoPdfs"));
            return;
        }
        setError(null);
        try {
            const [a, b] = pdfs;
            const [loadedA, loadedB] = await Promise.all([
                loadComparePdf(a).then((doc) => ({ file: a, doc })),
                loadComparePdf(b).then((doc) => ({ file: b, doc })),
            ]);
            setDocA(loadedA);
            setDocB(loadedB);
        } catch {
            setError(t("loadFailed"));
        }
    };

    const swapDocs = () => {
        if (!docA || !docB) return;
        const nextA = docB;
        const nextB = docA;
        setDocA(nextA);
        setDocB(nextB);
    };

    const modeBtn = (id: CompareMode, label: string) => (
        <button
            key={id}
            type="button"
            onClick={() => setMode(id)}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                mode === id ? "bg-white text-brand shadow" : "text-gray-500 hover:text-gray-700"
            }`}
        >
            {label}
        </button>
    );

    return (
        <ToolShell title={title} description={pageDesc}>
            {!docA || !docB ? (
                <>
                    <DropZone
                        multiple
                        onFiles={loadPair}
                        label={t("dropLabel")}
                    />
                    {error && (
                        <p className="mt-4 text-sm font-semibold text-red-600">{error}</p>
                    )}
                </>
            ) : (
                <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex bg-gray-100 p-1 rounded-xl gap-1">
                            {modeBtn("visual", t("modeVisual"))}
                            {modeBtn("text", t("modeText"))}
                        </div>
                        <button
                            type="button"
                            onClick={swapDocs}
                            className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-gray-500 hover:text-brand transition-colors"
                        >
                            <ArrowLeftRight className="w-4 h-4" />
                            {t("swap")}
                        </button>
                    </div>

                    <CompareViewer
                        docA={docA.doc}
                        docB={docB.doc}
                        fileNameA={docA.file.name}
                        fileNameB={docB.file.name}
                        mode={mode}
                    />

                    <button
                        type="button"
                        onClick={() => { setDocA(null); setDocB(null); }}
                        className="text-[10px] font-bold text-gray-300 hover:text-red-500 uppercase tracking-widest"
                    >
                        {t("discard")}
                    </button>
                </div>
            )}
        </ToolShell>
    );
}
