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
    MousePointer2,
    Save,
    Square,
    Circle,
    Minus,
    Undo2,
    Redo2,
} from "lucide-react";
import type { Canvas, FabricObject } from "fabric";

type PdfPageInfo = { width: number; height: number };
type Tool = "select" | "text" | "image" | "rect" | "ellipse" | "line";

// How many display pixels per PDF point
const DISPLAY_SCALE = 1.5;

function uid() {
    return Math.random().toString(36).slice(2, 10);
}

interface SerializedFabricObject {
    id: string;
    annotationType: Tool;
    type?: string;
    left?: number;
    top?: number;
    width?: number;
    height?: number;
    scaleX?: number;
    scaleY?: number;
    fontSize?: number;
    fill?: string;
    stroke?: string;
    strokeWidth?: number;
    text?: string;
    rx?: number;
    ry?: number;
    x1?: number;
    y1?: number;
    x2?: number;
    y2?: number;
}

export default function EditPage() {
    const t = useTranslations("ToolPages.edit");
    const { title, pageDesc, shortTitle } = useToolCatalog("edit");

    const [file, setFile] = useState<File | null>(null);
    const [numPages, setNumPages] = useState(0);
    const [pageInfos, setPageInfos] = useState<PdfPageInfo[]>([]);
    const [currentPage, setCurrentPage] = useState(0);
    const [tool, setTool] = useState<Tool>("select");
    const [color, setColor] = useState("#e11d48");
    const [fontSize, setFontSize] = useState(18);
    const [result, setResult] = useState<Uint8Array | null>(null);
    const [processing, setProcessing] = useState(false);
    const [hasObjects, setHasObjects] = useState(false);
    const [canUndo, setCanUndo] = useState(false);
    const [canRedo, setCanRedo] = useState(false);
    const [isReady, setIsReady] = useState(false);

    // Per-page Fabric canvas + history
    const pdfCanvasRef = useRef<HTMLCanvasElement>(null);
    const fabricCanvasRef = useRef<HTMLCanvasElement>(null);
    const fcRef = useRef<Canvas | null>(null); // fabric.Canvas instance
    const imageInputRef = useRef<HTMLInputElement>(null);
    const renderTaskRef = useRef<{ cancel: () => void } | null>(null);

    // Per-page object storage (serialized JSON per page index)
    const pageObjects = useRef<Record<number, SerializedFabricObject[]>>({});

    // History stacks
    const history = useRef<Record<number, string[]>>({});
    const historyIdx = useRef<Record<number, number>>({});

    const pageInfo = pageInfos[currentPage];

    // ───────────────────────────────────────────────
    // Load PDF file
    // ───────────────────────────────────────────────
    const loadFile = async (f: File) => {
        setFile(f);
        setResult(null);
        setHasObjects(false);
        pageObjects.current = {};
        history.current = {};
        historyIdx.current = {};
        const buf = await f.arrayBuffer();
        const { pdfjs } = await import("@/lib/pdfWorker");
        const pdf = await pdfjs.getDocument({ data: buf }).promise;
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

    // ───────────────────────────────────────────────
    // Render PDF page to background canvas
    // ───────────────────────────────────────────────
    const renderPdfPage = useCallback(async () => {
        if (!file || !pdfCanvasRef.current || !pageInfos[currentPage]) return;
        if (renderTaskRef.current) { renderTaskRef.current.cancel(); renderTaskRef.current = null; }
        const { pdfjs } = await import("@/lib/pdfWorker");
        const pdf = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
        const page = await pdf.getPage(currentPage + 1);
        const viewport = page.getViewport({ scale: DISPLAY_SCALE });
        const canvas = pdfCanvasRef.current;
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        const task = page.render({ canvasContext: canvas.getContext("2d")!, viewport, canvas: canvas as unknown as HTMLCanvasElement });
        renderTaskRef.current = task;
        try { await task.promise; } catch { return; }
        renderTaskRef.current = null;
    }, [file, currentPage, pageInfos]);

    // ───────────────────────────────────────────────
    // Init / re-init Fabric.js canvas on page change
    // ───────────────────────────────────────────────
    const initFabric = useCallback(async () => {
        if (!pageInfo || !fabricCanvasRef.current) return;

        const w = pageInfo.width * DISPLAY_SCALE;
        const h = pageInfo.height * DISPLAY_SCALE;

        // Save current page objects before switching
        if (fcRef.current) {
            pageObjects.current[currentPage] = fcRef.current.getObjects().map((o) => (o as unknown as { toObject: (fields: string[]) => SerializedFabricObject }).toObject(["id", "annotationType"]));
            fcRef.current.dispose();
        }

        const { Canvas } = await import("fabric");

        const fc = new Canvas(fabricCanvasRef.current, {
            width: w,
            height: h,
            selection: true,
            backgroundColor: "transparent",
        });
        fcRef.current = fc;

        // Restore saved objects for this page
        if (pageObjects.current[currentPage]?.length) {
            const { util } = await import("fabric");
            await Promise.all(
                pageObjects.current[currentPage].map(async (obj: SerializedFabricObject) => {
                    const fabricObj = await util.enlivenObjects([obj as unknown as object]);
                    if (fabricObj[0]) fc.add(fabricObj[0] as FabricObject);
                })
            );
        }

        // Push initial history snapshot
        pushHistory(fc);

        fc.on("object:modified", () => { pushHistory(fc); syncState(fc); });
        fc.on("object:added", () => syncState(fc));
        fc.on("object:removed", () => syncState(fc));

        syncState(fc);

        // Keyboard delete
        const onKey = (e: KeyboardEvent) => {
            if ((e.key === "Delete" || e.key === "Backspace") && document.activeElement?.tagName !== "INPUT") {
                const active = fc.getActiveObjects();
                if (active.length) {
                    fc.remove(...active);
                    fc.discardActiveObject();
                    fc.renderAll();
                    pushHistory(fc);
                }
            }
        };
        window.addEventListener("keydown", onKey);
        setIsReady(true);
        console.log("[EditPage] Editor ready");
        return () => {
            window.removeEventListener("keydown", onKey);
            fc.dispose();
        };
    }, [pageInfo, currentPage, syncState]); // eslint-disable-line react-hooks/exhaustive-deps

    useEffect(() => {
        let cleanup: (() => void) | undefined;
        setIsReady(false);
        renderPdfPage().then(() => initFabric().then((c) => { cleanup = c; }));
        return () => { cleanup?.(); };
    }, [renderPdfPage, initFabric]);

    // ───────────────────────────────────────────────
    // History helpers
    // ───────────────────────────────────────────────
    function pushHistory(fc: Canvas) {
        const snap = JSON.stringify(fc.toObject(["id", "annotationType"]));
        const pg = currentPage;
        if (!history.current[pg]) { history.current[pg] = []; historyIdx.current[pg] = -1; }
        const idx = historyIdx.current[pg];
        history.current[pg] = history.current[pg].slice(0, idx + 1);
        history.current[pg].push(snap);
        historyIdx.current[pg] = history.current[pg].length - 1;
        setCanUndo(historyIdx.current[pg] > 0);
        setCanRedo(false);
    }

    async function undo() {
        const fc = fcRef.current;
        const pg = currentPage;
        if (!fc || !history.current[pg] || historyIdx.current[pg] <= 0) return;
        historyIdx.current[pg]--;
        const snap = history.current[pg][historyIdx.current[pg]];
        await restoreSnapshot(fc, snap);
        setCanUndo(historyIdx.current[pg] > 0);
        setCanRedo(true);
    }

    async function redo() {
        const fc = fcRef.current;
        const pg = currentPage;
        if (!fc || !history.current[pg] || historyIdx.current[pg] >= history.current[pg].length - 1) return;
        historyIdx.current[pg]++;
        const snap = history.current[pg][historyIdx.current[pg]];
        await restoreSnapshot(fc, snap);
        setCanUndo(true);
        setCanRedo(historyIdx.current[pg] < history.current[pg].length - 1);
    }

    async function restoreSnapshot(fc: Canvas, snap: string) {
        const { util } = await import("fabric");
        const data = JSON.parse(snap);
        fc.clear();
        if (data.objects?.length) {
            const revived = await util.enlivenObjects(data.objects);
            (revived as FabricObject[]).forEach((o) => fc.add(o));
        }
        fc.renderAll();
        syncState(fc);
    }

    function syncState(fc: Canvas) {
        const count = fc.getObjects().length;
        console.log(`[EditPage] Syncing state: ${count} objects`);
        setHasObjects(count > 0);
        setResult(null);
    }

    // ───────────────────────────────────────────────
    // Tool actions — add objects to Fabric canvas
    // ───────────────────────────────────────────────
    async function addRect() {
        if (!fcRef.current) return;
        const { Rect } = await import("fabric");
        const obj = new Rect({ left: 80, top: 80, width: 200, height: 100, fill: color + "80", stroke: color, strokeWidth: 2, cornerColor: "#4F46E5" });
        (obj as unknown as { annotationType: Tool }).annotationType = "rect";
        fcRef.current.add(obj);
        fcRef.current.setActiveObject(obj);
        fcRef.current.renderAll();
        pushHistory(fcRef.current);
        syncState(fcRef.current);
    }

    async function addEllipse() {
        if (!fcRef.current) return;
        const { Ellipse } = await import("fabric");
        const obj = new Ellipse({ left: 80, top: 80, rx: 100, ry: 60, fill: color + "80", stroke: color, strokeWidth: 2, cornerColor: "#4F46E5" });
        (obj as unknown as { annotationType: Tool }).annotationType = "ellipse";
        fcRef.current.add(obj);
        fcRef.current.setActiveObject(obj);
        fcRef.current.renderAll();
        pushHistory(fcRef.current);
        syncState(fcRef.current);
    }

    async function addLine() {
        if (!fcRef.current) return;
        const { Line } = await import("fabric");
        const obj = new Line([50, 50, 300, 50], { stroke: color, strokeWidth: 3, cornerColor: "#4F46E5" });
        (obj as unknown as { annotationType: Tool }).annotationType = "line";
        fcRef.current.add(obj);
        fcRef.current.setActiveObject(obj);
        fcRef.current.renderAll();
        pushHistory(fcRef.current);
        syncState(fcRef.current);
    }

    async function addText() {
        if (!fcRef.current) return;
        const { IText } = await import("fabric");
        const obj = new IText("Double-click to edit", {
            left: 80, top: 80,
            fontSize: fontSize * DISPLAY_SCALE,
            fill: color,
            fontFamily: "Inter, system-ui, sans-serif",
            fontWeight: "bold",
            cornerColor: "#4F46E5",
        });
        (obj as unknown as { annotationType: Tool }).annotationType = "text";
        fcRef.current.add(obj);
        fcRef.current.setActiveObject(obj);
        fcRef.current.renderAll();
        pushHistory(fcRef.current);
        syncState(fcRef.current);
    }

    function addImage() {
        imageInputRef.current?.click();
    }

    async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
        const img = e.target.files?.[0];
        if (!img || !fcRef.current) return;
        const url = URL.createObjectURL(img);
        const { FabricImage } = await import("fabric");
        const fabricImg = await FabricImage.fromURL(url);
        fabricImg.set({ left: 80, top: 80, cornerColor: "#4F46E5" });
        fabricImg.scaleToWidth(200);
        (fabricImg as unknown as { annotationType: Tool }).annotationType = "image";
        fcRef.current.add(fabricImg);
        fcRef.current.setActiveObject(fabricImg);
        fcRef.current.renderAll();
        pushHistory(fcRef.current);
        e.target.value = "";
    }

    // Called when tool button is clicked — shapes are added immediately
    async function handleToolClick(t: Tool) {
        setTool(t);
        if (t === "rect") await addRect();
        else if (t === "ellipse") await addEllipse();
        else if (t === "line") await addLine();
        else if (t === "text") await addText();
        else if (t === "image") { addImage(); }
        // "select" just changes cursor
        if (fcRef.current && t === "select") {
            fcRef.current.isDrawingMode = false;
        }
    }

    // Update color on selected object
    function applyColor(c: string) {
        setColor(c);
        if (!fcRef.current) return;
        const active = fcRef.current.getActiveObjects();
        active.forEach((obj) => {
            const type = (obj as unknown as { type: string }).type;
            if (type === "i-text" || type === "text") {
                obj.set({ fill: c });
            } else {
                obj.set({ fill: c + "80", stroke: c });
            }
        });
        fcRef.current.renderAll();
        if (active.length) pushHistory(fcRef.current);
    }

    function deleteSelected() {
        if (!fcRef.current) return;
        const active = fcRef.current.getActiveObjects();
        if (active.length) {
            fcRef.current.remove(...active);
            fcRef.current.discardActiveObject();
            fcRef.current.renderAll();
            pushHistory(fcRef.current);
        }
    }

    // ───────────────────────────────────────────────
    // Save — map Fabric objects → Annotation[] → pdf-lib
    // ───────────────────────────────────────────────
    async function run() {
        if (!file || !pageInfo) return;
        setProcessing(true);

        try {
            // Save current page
            const currentObjects = fcRef.current?.getObjects() ?? [];
            pageObjects.current[currentPage] = currentObjects.map((o) => (o as unknown as { toObject: (fields: string[]) => SerializedFabricObject }).toObject(["annotationType"]));

            const allAnnotations: Annotation[] = [];
            const cw = pageInfo.width * DISPLAY_SCALE;
            const ch = pageInfo.height * DISPLAY_SCALE;

            // Convert all pages
            for (const [pageIdxStr, objects] of Object.entries(pageObjects.current)) {
                const pageIdx = Number(pageIdxStr);
                const pi = pageInfos[pageIdx];
                if (!pi) continue;

                for (const raw of objects) {
                    const o = raw;
                    const type = (o.annotationType || o.type || "") as string;
                    // Convert Fabric CSS coords → PDF points
                    // Fabric: left = left edge, top = top edge (top-left origin)
                    // PDF: x = left, y = bottom (bottom-left origin)
                    const left = o.left ?? 0;
                    const top = o.top ?? 0;
                    const w = (o.width ?? 0) * (o.scaleX ?? 1);
                    const h = (o.height ?? 0) * (o.scaleY ?? 1);
                    const pdfX = (left / cw) * pi.width;
                    const pdfY = pi.height - ((top + h) / ch) * pi.height;

                    if (type === "rect") {
                        allAnnotations.push({ id: uid(), type: "rect", pageIndex: pageIdx, x: pdfX, y: pdfY, width: (w / cw) * pi.width, height: (h / ch) * pi.height, color: (o.stroke ?? "#000000") });
                    } else if (type === "ellipse") {
                        const rx = (o.rx ?? 50) * (o.scaleX ?? 1);
                        const ry = (o.ry ?? 30) * (o.scaleY ?? 1);
                        allAnnotations.push({ id: uid(), type: "ellipse", pageIndex: pageIdx, x: pdfX, y: pdfY, width: (rx * 2 / cw) * pi.width, height: (ry * 2 / ch) * pi.height, color: (o.stroke ?? "#000000") });
                    } else if (type === "line") {
                        const x1 = (o.x1 ?? 0) + left;
                        const y1 = (o.y1 ?? 0) + top;
                        const x2 = (o.x2 ?? 0) + left;
                        const y2 = (o.y2 ?? 0) + top;
                        allAnnotations.push({ id: uid(), type: "line", pageIndex: pageIdx, x: (x1 / cw) * pi.width, y: pi.height - (y1 / ch) * pi.height, width: ((x2 - x1) / cw) * pi.width, height: -((y2 - y1) / ch) * pi.height, color: (o.stroke ?? "#000000"), strokeWidth: o.strokeWidth });
                    } else if (type === "text" || type === "i-text") {
                        const textPdfY = pi.height - (top / ch) * pi.height;
                        const size = (o.fontSize ?? 16) / DISPLAY_SCALE;
                        allAnnotations.push({ id: uid(), type: "text", pageIndex: pageIdx, x: pdfX, y: textPdfY, text: o.text ?? "", fontSize: size, color: o.fill ?? "#000000" });
                    } else if (type === "image") {
                        // images encoded as data URL in object serialization
                        // skip for now — image support requires re-fetching source
                    }
                }
            }

            const bytes = await applyEdits(file, allAnnotations);
            setResult(bytes);
            const { useHistoryStore } = await import("@/lib/store");
            useHistoryStore.getState().addItem({ name: "edited.pdf", tool: shortTitle, size: bytes.byteLength });
        } finally {
            setProcessing(false);
        }
    }

    const toolBtn = (id: Tool, icon: React.ReactNode, label: string) => (
        <button
            key={id}
            onClick={() => handleToolClick(id)}
            disabled={!isReady}
            title={label}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all duration-150
                ${tool === id ? "bg-white text-brand shadow" : "text-gray-500 hover:text-gray-700 hover:bg-white/60"}
                disabled:opacity-40 disabled:cursor-not-allowed`}
        >
            {icon}
            <span className="hidden sm:inline">{label}</span>
        </button>
    );

    return (
        <ToolShell title={title} description={pageDesc}>
            {!file ? (
                <DropZone onFiles={([f]) => loadFile(f)} />
            ) : (
                <div className="flex flex-col gap-4 h-full min-h-0">

                    {/* ── Toolbar ── */}
                    <div className="flex flex-wrap items-center gap-2 bg-white border border-gray-100 rounded-2xl px-4 py-3 shadow-sm">
                        {/* Tool buttons */}
                        <div className="flex bg-gray-100 p-1 rounded-xl gap-0.5 flex-wrap">
                            {toolBtn("select", <MousePointer2 className="w-4 h-4" />, "Select")}
                            {toolBtn("text", <Type className="w-4 h-4" />, "Text")}
                            {toolBtn("image", <ImageIcon className="w-4 h-4" />, "Image")}
                            {toolBtn("rect", <Square className="w-4 h-4" />, "Rect")}
                            {toolBtn("ellipse", <Circle className="w-4 h-4" />, "Ellipse")}
                            {toolBtn("line", <Minus className="w-4 h-4" />, "Line")}
                        </div>

                        <div className="h-6 w-px bg-gray-200 mx-1 hidden sm:block" />

                        {/* Color & size */}
                        <div className="flex items-center gap-3">
                            <input type="color" value={color} onChange={(e) => applyColor(e.target.value)}
                                className="w-8 h-8 rounded-lg border-2 border-gray-100 cursor-pointer p-0 overflow-hidden" />
                            {(tool === "text") && (
                                <input type="number" min={6} max={120} value={fontSize}
                                    onChange={(e) => setFontSize(Number(e.target.value))}
                                    className="w-14 border border-gray-200 rounded-lg px-2 py-1 text-xs font-bold focus:outline-none focus:border-brand"
                                />
                            )}
                        </div>

                        <div className="h-6 w-px bg-gray-200 mx-1 hidden sm:block" />

                        {/* Undo / Redo / Delete */}
                        <div className="flex items-center gap-1">
                            <button onClick={undo} disabled={!canUndo} title="Undo"
                                className="p-2 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 disabled:opacity-20 transition-all">
                                <Undo2 className="w-4 h-4" />
                            </button>
                            <button onClick={redo} disabled={!canRedo} title="Redo"
                                className="p-2 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 disabled:opacity-20 transition-all">
                                <Redo2 className="w-4 h-4" />
                            </button>
                            <button onClick={deleteSelected} title="Delete selected (or press Delete key)"
                                className="p-2 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 transition-all">
                                <Trash2 className="w-4 h-4" />
                            </button>
                        </div>

                        <div className="flex-1" />

                        {/* Page nav */}
                        <div className="flex items-center gap-2">
                            <button onClick={() => setCurrentPage((p) => Math.max(0, p - 1))} disabled={currentPage === 0}
                                className="p-2 border rounded-xl hover:bg-gray-50 disabled:opacity-20 transition-colors">
                                <ChevronLeft className="w-4 h-4" />
                            </button>
                            <span className="text-xs font-black text-gray-600 tracking-widest uppercase">
                                {t("pageOf", { current: currentPage + 1, total: numPages })}
                            </span>
                            <button onClick={() => setCurrentPage((p) => Math.min(numPages - 1, p + 1))} disabled={currentPage === numPages - 1}
                                className="p-2 border rounded-xl hover:bg-gray-50 disabled:opacity-20 transition-colors">
                                <ChevronRight className="w-4 h-4" />
                            </button>
                        </div>

                        <button onClick={() => { setFile(null); setResult(null); }}
                            className="text-[10px] font-bold text-gray-300 hover:text-red-500 transition-colors uppercase tracking-widest">
                            {t("discard")}
                        </button>
                    </div>

                    {/* ── Hint bar ── */}
                    <p className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] text-center">
                        {tool === "select"
                            ? "Click to select · Drag to move · Corner handles to resize · Double-click text to edit"
                            : `Click a tool to add it · then drag, resize & rotate freely`}
                    </p>

                    {/* ── Canvas stage ── */}
                    <div className="relative flex-1 min-h-0 overflow-auto border-2 border-gray-100 rounded-3xl shadow-inner bg-[#f3f4f6] p-8 flex justify-center items-start">
                        {/* Stacked canvases inside a single positioned wrapper */}
                        <div
                            className="relative shadow-2xl rounded-sm ring-1 ring-gray-200 bg-white"
                            style={{ width: pageInfo ? pageInfo.width * DISPLAY_SCALE : "auto" }}
                        >
                            {/* Layer 1 — PDF background (non-interactive) */}
                            <canvas ref={pdfCanvasRef} className="block" style={{ pointerEvents: "none" }} />

                            {/* Layer 2 — Fabric.js (interactive, stacked on top) */}
                            <div className="absolute inset-0">
                                <canvas ref={fabricCanvasRef} />
                            </div>
                        </div>
                    </div>

                    {/* ── Actions ── */}
                    <div className="flex gap-4 pt-2">
                        <button
                            onClick={run}
                            disabled={processing || !hasObjects}
                            className="flex-1 bg-brand hover:bg-brand-dark disabled:bg-gray-200 disabled:cursor-not-allowed text-white font-black py-4 rounded-2xl shadow-xl transition-all flex items-center justify-center gap-2 uppercase tracking-widest text-sm"
                        >
                            {processing
                                ? <><div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> {t("savingChanges")}</>
                                : <>{t("saveEdited")} <Save className="w-5 h-5" /></>}
                        </button>
                        {result && <DownloadButton data={result} filename="edited.pdf" label={t("downloadNow")} className="flex-1" />}
                    </div>
                </div>
            )}

            <input type="file" ref={imageInputRef} className="hidden" accept="image/*" onChange={handleImageUpload} />
        </ToolShell>
    );
}
