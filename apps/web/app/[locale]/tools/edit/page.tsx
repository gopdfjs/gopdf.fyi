"use client";
import { useState, useRef, useEffect, useCallback } from "react";
import { useTranslations } from "next-intl";
import { useToolCatalog } from "@/lib/useToolCatalog";
import ToolShell from "@/app/components/ToolShell";
import DropZone from "@/app/components/DropZone";
import DownloadButton from "@/app/components/DownloadButton";
import { applyEdits, type Annotation } from "@/lib/tools/edit";
import {
    Type,
    ImageIcon,
    ChevronLeft,
    ChevronRight,
    Trash2,
    Plus,
    MousePointer2,
    Settings2,
    Save,
} from "lucide-react";

type PdfPageInfo = { width: number; height: number };
const SCALE = 1.5;

export default function EditPage() {
    const t = useTranslations("ToolPages.edit");
    const { title, pageDesc, shortTitle } = useToolCatalog("edit");
    const [file, setFile] = useState<File | null>(null);
    const [pdfBytes, setPdfBytes] = useState<Uint8Array | null>(null);
    const [numPages, setNumPages] = useState(0);
    const [pageInfos, setPageInfos] = useState<PdfPageInfo[]>([]);
    const [currentPage, setCurrentPage] = useState(0);
    const [annotations, setAnnotations] = useState<Annotation[]>([]);
    const [tool, setTool] = useState<"text" | "image">("text");
    const [pendingPos, setPendingPos] = useState<{
        canvasX: number;
        canvasY: number;
        pdfX: number;
        pdfY: number;
    } | null>(null);
    const [inputText, setInputText] = useState("");
    const [fontSize, setFontSize] = useState(16);
    const [color, setColor] = useState("#000000");
    const [result, setResult] = useState<Uint8Array | null>(null);
    const [processing, setProcessing] = useState(false);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);
    const imageInputRef = useRef<HTMLInputElement>(null);
    const renderTaskRef = useRef<{ cancel: () => void } | null>(null);

    const loadFile = async (f: File) => {
        setFile(f);
        setAnnotations([]);
        setResult(null);
        setPendingPos(null);
        const buf = await f.arrayBuffer();
        const bytes = new Uint8Array(buf);
        setPdfBytes(bytes);
        const { pdfjs } = await import("@/lib/pdfWorker");
        const pdf = await pdfjs.getDocument({ data: bytes.slice() }).promise;
        setNumPages(pdf.numPages);
        const infos: PdfPageInfo[] = [];
        for (let i = 1; i <= pdf.numPages; i++) {
            const page = await pdf.getPage(i);
            const vp = page.getViewport({ scale: 1 });
            infos.push({ width: vp.width, height: vp.height });
        }
        setPageInfos(infos);
        setCurrentPage(0);
    };

    const renderPage = useCallback(async () => {
        if (!pdfBytes || !canvasRef.current) return;
        if (renderTaskRef.current) {
            renderTaskRef.current.cancel();
            renderTaskRef.current = null;
        }
        const { pdfjs } = await import("@/lib/pdfWorker");
        const pdf = await pdfjs.getDocument({ data: pdfBytes.slice() }).promise;
        const page = await pdf.getPage(currentPage + 1);
        const viewport = page.getViewport({ scale: SCALE });
        const canvas = canvasRef.current;
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        const ctx = canvas.getContext("2d")!;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        const task = page.render({
            canvasContext: ctx,
            viewport,
            canvas: canvas as unknown as HTMLCanvasElement,
        });
        renderTaskRef.current = task;
        try {
            await task.promise;
        } catch {
            return;
        }
        renderTaskRef.current = null;

        const pageInfo = pageInfos[currentPage];
        if (!pageInfo) return;
        ctx.save();
        annotations
            .filter((a) => a.pageIndex === currentPage)
            .forEach((a) => {
                const canvasX = (a.x / pageInfo.width) * canvas.width;
                const canvasY =
                    ((pageInfo.height - a.y) / pageInfo.height) * canvas.height;
                if (a.text) {
                    ctx.font = `bold ${a.fontSize * SCALE}px Inter, system-ui, sans-serif`;
                    ctx.fillStyle = a.color;
                    ctx.fillText(a.text, canvasX, canvasY);
                }
                // Image preview on canvas is more complex but could be added here
            });
        ctx.restore();
    }, [pdfBytes, currentPage, pageInfos, annotations]);

    useEffect(() => {
        renderPage();
    }, [renderPage]);

    const onCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
        const canvas = canvasRef.current;
        if (!canvas || !pageInfos[currentPage]) return;
        const rect = canvas.getBoundingClientRect();
        const scaleX = canvas.width / rect.width;
        const scaleY = canvas.height / rect.height;
        const canvasX = (e.clientX - rect.left) * scaleX;
        const canvasY = (e.clientY - rect.top) * scaleY;
        const pageInfo = pageInfos[currentPage];
        const pdfX = (canvasX / canvas.width) * pageInfo.width;
        const pdfY =
            pageInfo.height - (canvasY / canvas.height) * pageInfo.height;

        if (tool === "text") {
            setPendingPos({ canvasX, canvasY, pdfX, pdfY });
            setInputText("");
            setTimeout(() => inputRef.current?.focus(), 50);
        } else {
            setPendingPos({ canvasX, canvasY, pdfX, pdfY });
            imageInputRef.current?.click();
        }
    };

    const commitText = () => {
        if (!pendingPos || !inputText.trim()) {
            setPendingPos(null);
            return;
        }
        setAnnotations((prev) => [
            ...prev,
            {
                pageIndex: currentPage,
                x: pendingPos.pdfX,
                y: pendingPos.pdfY,
                text: inputText.trim(),
                fontSize,
                color,
            },
        ]);
        setPendingPos(null);
        setInputText("");
        setResult(null);
    };

    const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file || !pendingPos) return;
        setAnnotations((prev) => [
            ...prev,
            {
                pageIndex: currentPage,
                x: pendingPos.pdfX,
                y: pendingPos.pdfY,
                image: file,
                fontSize: 50,
                color: "",
            },
        ]);
        setPendingPos(null);
        setResult(null);
    };

    const removeAnnotation = (idx: number) => {
        setAnnotations((prev) => prev.filter((_, i) => i !== idx));
        setResult(null);
    };

    const run = async () => {
        if (!file) return;
        setProcessing(true);
        try {
            const bytes = await applyEdits(file, annotations);
            setResult(bytes);
            const { useHistoryStore } = await import("@/lib/store");
            useHistoryStore.getState().addItem({
                name: "edited.pdf",
                tool: shortTitle,
                size: bytes.byteLength,
            });
        } finally {
            setProcessing(false);
        }
    };

    const pageAnnotations = annotations.filter(
        (a) => a.pageIndex === currentPage,
    );

    return (
        <ToolShell title={title} description={pageDesc}>
            {!file ? (
                <DropZone onFiles={([f]) => loadFile(f)} />
            ) : (
                <div className="space-y-6 flex flex-col h-full">
                    {/* Editor Toolbar */}
                    <div className="flex flex-wrap items-center gap-4 bg-white border border-gray-100 rounded-2xl p-4 shadow-sm">
                        <div className="flex bg-gray-100 p-1 rounded-xl">
                            <button
                                onClick={() => setTool("text")}
                                className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-2 ${tool === "text" ? "bg-white text-brand shadow-sm" : "text-gray-500 hover:text-gray-700"}`}
                            >
                                <Type className="w-3.5 h-3.5" /> {t("tabText")}
                            </button>
                            <button
                                onClick={() => setTool("image")}
                                className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-2 ${tool === "image" ? "bg-white text-brand shadow-sm" : "text-gray-500 hover:text-gray-700"}`}
                            >
                                <ImageIcon className="w-3.5 h-3.5" /> {t("tabImage")}
                            </button>
                        </div>

                        <div className="h-6 w-px bg-gray-100 mx-2" />

                        <div className="flex items-center gap-4">
                            <div className="flex items-center gap-2">
                                <Settings2 className="w-3.5 h-3.5 text-gray-400" />
                                <input
                                    type="color"
                                    value={color}
                                    onChange={(e) => setColor(e.target.value)}
                                    className="w-8 h-8 rounded-lg border-2 border-gray-50 cursor-pointer overflow-hidden p-0"
                                />
                            </div>
                            <div className="flex items-center gap-2">
                                <span className="text-[10px] font-bold text-gray-400 tracking-widest uppercase">
                                    {t("sizeLabel")}
                                </span>
                                <input
                                    type="number"
                                    min={6}
                                    max={120}
                                    value={fontSize}
                                    onChange={(e) =>
                                        setFontSize(Number(e.target.value))
                                    }
                                    className="w-14 border border-gray-200 rounded-lg px-2 py-1.5 text-xs font-bold focus:outline-none focus:border-brand"
                                />
                            </div>
                        </div>

                        <div className="flex-1 flex justify-center items-center gap-4">
                            <button
                                onClick={() =>
                                    setCurrentPage((p) => Math.max(0, p - 1))
                                }
                                disabled={currentPage === 0}
                                className="p-2 border rounded-xl hover:bg-gray-50 disabled:opacity-20 transition-colors"
                            >
                                <ChevronLeft className="w-4 h-4" />
                            </button>
                            <span className="text-xs font-black text-gray-600 tracking-widest uppercase">
                                {t("pageOf", { current: currentPage + 1, total: numPages })}
                            </span>
                            <button
                                onClick={() =>
                                    setCurrentPage((p) =>
                                        Math.min(numPages - 1, p + 1),
                                    )
                                }
                                disabled={currentPage === numPages - 1}
                                className="p-2 border rounded-xl hover:bg-gray-50 disabled:opacity-20 transition-colors"
                            >
                                <ChevronRight className="w-4 h-4" />
                            </button>
                        </div>

                        <button
                            onClick={() => {
                                setFile(null);
                                setPdfBytes(null);
                                setAnnotations([]);
                                setResult(null);
                            }}
                            className="text-[10px] font-bold text-gray-300 hover:text-red-500 transition-colors uppercase tracking-widest"
                        >
                            {t("discard")}
                        </button>
                    </div>

                    <p className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] text-center flex items-center justify-center gap-2">
                        <MousePointer2 className="w-3 h-3" />
                        {tool === "text" ? t("clickInsertText") : t("clickAttachImage")}
                    </p>

                    <input
                        type="file"
                        ref={imageInputRef}
                        className="hidden"
                        accept="image/*"
                        onChange={handleImageUpload}
                    />

                    {/* Editor Canvas Container */}
                    <div className="relative flex-1 overflow-auto border-2 border-gray-100 rounded-3xl shadow-inner bg-gray-50 p-8 flex justify-center items-start">
                        <div className="relative inline-block shadow-2xl rounded-sm overflow-hidden bg-white ring-1 ring-gray-200">
                            <canvas
                                ref={canvasRef}
                                onClick={onCanvasClick}
                                className="cursor-crosshair block"
                            />

                            {/* Floating Input Overlays */}
                            {pendingPos && tool === "text" && (
                                <div
                                    className="absolute animate-in zoom-in-95 duration-200"
                                    style={{
                                        left: pendingPos.canvasX / SCALE,
                                        top: pendingPos.canvasY / SCALE - 12,
                                        zIndex: 50,
                                    }}
                                >
                                    <div className="flex items-center gap-1 bg-white border-2 border-brand rounded-xl shadow-2xl px-3 py-2">
                                        <input
                                            ref={inputRef}
                                            value={inputText}
                                            onChange={(e) =>
                                                setInputText(e.target.value)
                                            }
                                            onKeyDown={(e) => {
                                                if (e.key === "Enter")
                                                    commitText();
                                                if (e.key === "Escape")
                                                    setPendingPos(null);
                                            }}
                                            placeholder={t("typeTextPlaceholder")}
                                            style={{
                                                fontSize: `${fontSize}px`,
                                                color,
                                                fontFamily:
                                                    "Inter, system-ui, sans-serif",
                                                fontWeight: 700,
                                                minWidth: 160,
                                            }}
                                            className="outline-none bg-transparent"
                                        />
                                        <button
                                            onClick={commitText}
                                            className="bg-brand text-white p-1 rounded-lg"
                                        >
                                            <Plus className="w-4 h-4" />
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Annotations List */}
                    {pageAnnotations.length > 0 && (
                        <div className="space-y-2">
                            <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">
                                {t("elementsOnPage")}
                            </p>
                            <div className="flex flex-wrap gap-2">
                                {annotations.map((a, globalIdx) => {
                                    if (a.pageIndex !== currentPage)
                                        return null;
                                    return (
                                        <div
                                            key={globalIdx}
                                            className="flex items-center bg-white border border-gray-200 rounded-xl px-3 py-1.5 shadow-sm group hover:border-brand transition-colors"
                                        >
                                            <span
                                                style={{ color: a.color }}
                                                className="text-[11px] font-bold truncate max-w-[120px] mr-2"
                                            >
                                                {a.text
                                                    ? `"${a.text}"`
                                                    : a.image
                                                      ? t("imageEntry", { name: a.image.name })
                                                      : ""}
                                            </span>
                                            <button
                                                onClick={() =>
                                                    removeAnnotation(globalIdx)
                                                }
                                                className="text-gray-300 hover:text-red-500 transition-colors"
                                            >
                                                <Trash2 className="w-3 h-3" />
                                            </button>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    )}

                    {/* Action Buttons */}
                    <div className="pt-4 flex gap-4">
                        <button
                            onClick={run}
                            disabled={processing || annotations.length === 0}
                            className="flex-1 bg-brand hover:bg-brand-dark disabled:bg-gray-200 text-white font-black py-4 rounded-2xl shadow-xl transition-all flex items-center justify-center gap-2 uppercase tracking-widest text-sm"
                        >
                            {processing ? (
                                <>
                                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                    {t("savingChanges")}
                                </>
                            ) : (
                                <>
                                    {t("saveEdited")} <Save className="w-5 h-5" />
                                </>
                            )}
                        </button>
                        {result && (
                            <DownloadButton
                                data={result}
                                filename="edited.pdf"
                                label={t("downloadNow")}
                                className="flex-1"
                            />
                        )}
                    </div>
                </div>
            )}
        </ToolShell>
    );
}
