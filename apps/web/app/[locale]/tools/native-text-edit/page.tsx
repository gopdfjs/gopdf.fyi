"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import {
  ChevronLeft,
  ChevronRight,
  Loader2,
  Type,
  Bold,
  Download,
} from "lucide-react";
import { pdfjs } from "@/lib/pdfWorker";
import { useHistoryStore } from "@/lib/store";
import { useToolCatalog } from "@/lib/useToolCatalog";
import ToolShell from "@/app/components/ToolShell";
import DropZone from "@/app/components/DropZone";
import DownloadButton from "@/app/components/DownloadButton";
import { extractPdfTextRuns, type PdfTextRun } from "@/lib/tools/textRuns";
import { applyNativeTextEdits, buildNativeTextEdit } from "@/lib/tools/nativeTextEdit";

const RENDER_SCALE = 1.25;

interface RunEditStyle {
  fontSize: number;
  color: string;
  bold: boolean;
}

interface PendingEdit {
  runId: string;
  text: string;
  style: RunEditStyle;
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const normalized = hex.replace("#", "");
  const value = normalized.length === 3
    ? normalized.split("").map((c) => c + c).join("")
    : normalized;
  const num = Number.parseInt(value, 16);
  return {
    r: ((num >> 16) & 255) / 255,
    g: ((num >> 8) & 255) / 255,
    b: (num & 255) / 255,
  };
}

function runToOverlayStyle(run: PdfTextRun, pageHeight: number, scale: number) {
  return {
    left: run.x * scale,
    top: (pageHeight - run.y - run.height) * scale,
    width: Math.max(run.width * scale, 24),
    height: Math.max(run.height * scale, 16),
  };
}

export default function NativeTextEditPage() {
  const t = useTranslations("ToolPages.nativeTextEdit");
  const { title, pageDesc, shortTitle } = useToolCatalog("native-text-edit");

  const [file, setFile] = useState<File | null>(null);
  const [runs, setRuns] = useState<PdfTextRun[]>([]);
  const [edits, setEdits] = useState<Record<string, PendingEdit>>({});
  const [pageCount, setPageCount] = useState(0);
  const [pageIndex, setPageIndex] = useState(0);
  const [pageSize, setPageSize] = useState({ width: 0, height: 0 });
  const [activeRunId, setActiveRunId] = useState<string | null>(null);
  const [draftText, setDraftText] = useState("");
  const [draftStyle, setDraftStyle] = useState<RunEditStyle>({
    fontSize: 12,
    color: "#000000",
    bold: false,
  });
  const [loading, setLoading] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [result, setResult] = useState<Uint8Array | null>(null);
  const [error, setError] = useState("");

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const renderTask = useRef<{ cancel: () => void } | null>(null);

  const pageRuns = useMemo(
    () => runs.filter((run) => run.pageIndex === pageIndex),
    [runs, pageIndex],
  );

  const editedCount = Object.keys(edits).length;

  const loadPdf = async (f: File) => {
    setLoading(true);
    setError("");
    setResult(null);
    setEdits({});
    setActiveRunId(null);
    try {
      const buf = await f.arrayBuffer();
      const extracted = await extractPdfTextRuns(f);
      if (extracted.length === 0) {
        setError(t("noText"));
        setFile(null);
        return;
      }

      const pdf = await pdfjs.getDocument({ data: buf.slice(0) }).promise;
      const page = await pdf.getPage(1);
      const vp = page.getViewport({ scale: 1 });

      setFile(f);
      setRuns(extracted);
      setPageCount(pdf.numPages);
      setPageIndex(0);
      setPageSize({ width: vp.width, height: vp.height });
    } catch {
      setError(t("loadError"));
      setFile(null);
    } finally {
      setLoading(false);
    }
  };

  const renderPage = useCallback(async () => {
    if (!file || !canvasRef.current) return;
    if (renderTask.current) {
      renderTask.current.cancel();
      renderTask.current = null;
    }

    const pdf = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
    const page = await pdf.getPage(pageIndex + 1);
    const viewport = page.getViewport({ scale: RENDER_SCALE });
    const canvas = canvasRef.current;
    canvas.width = viewport.width;
    canvas.height = viewport.height;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const task = page.render({
      canvasContext: ctx,
      viewport,
      canvas: canvas as unknown as HTMLCanvasElement,
    });
    renderTask.current = task;
    try {
      await task.promise;
    } catch {
      return;
    }
    renderTask.current = null;
  }, [file, pageIndex]);

  useEffect(() => {
    if (file) void renderPage();
  }, [file, pageIndex, renderPage]);

  const openEditor = (run: PdfTextRun) => {
    const pending = edits[run.id];
    setActiveRunId(run.id);
    setDraftText(pending?.text ?? run.text);
    setDraftStyle(
      pending?.style ?? {
        fontSize: run.fontSize,
        color: "#000000",
        bold: /bold|heavy|black/i.test(run.fontName),
      },
    );
  };

  const saveDraft = () => {
    if (!activeRunId) return;
    setEdits((prev) => ({
      ...prev,
      [activeRunId]: {
        runId: activeRunId,
        text: draftText,
        style: draftStyle,
      },
    }));
    setActiveRunId(null);
    setResult(null);
  };

  const runDownload = async () => {
    if (!file || editedCount === 0) return;
    setProcessing(true);
    setError("");
    setResult(null);
    try {
      const payloads = Object.values(edits).map((edit) => {
        const run = runs.find((item) => item.id === edit.runId);
        if (!run) throw new Error("missing run");
        return buildNativeTextEdit(run, edit.text, {
          fontSize: edit.style.fontSize,
          color: hexToRgb(edit.style.color),
          bold: edit.style.bold,
        });
      });
      const bytes = await applyNativeTextEdits(file, payloads);
      setResult(bytes);
      useHistoryStore.getState().addItem({
        name: file.name.replace(/\.pdf$/i, "-edited.pdf"),
        tool: shortTitle,
        size: bytes.byteLength,
      });
    } catch {
      setError(t("applyError"));
    } finally {
      setProcessing(false);
    }
  };

  const activeRun = activeRunId ? runs.find((run) => run.id === activeRunId) ?? null : null;

  return (
    <ToolShell title={title} description={pageDesc}>
      {!file ? (
        <DropZone onFiles={([f]) => void loadPdf(f)} />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-bold text-gray-700 truncate">{file.name}</p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={pageIndex <= 0}
                  onClick={() => setPageIndex((value) => Math.max(0, value - 1))}
                  className="p-2 rounded-lg border disabled:opacity-40"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="text-xs font-bold text-gray-500">
                  {t("pageIndicator", { current: pageIndex + 1, total: pageCount })}
                </span>
                <button
                  type="button"
                  disabled={pageIndex >= pageCount - 1}
                  onClick={() => setPageIndex((value) => Math.min(pageCount - 1, value + 1))}
                  className="p-2 rounded-lg border disabled:opacity-40"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="relative inline-block max-w-full overflow-auto border rounded-2xl bg-gray-50">
              <canvas ref={canvasRef} className="block max-w-full h-auto" />
              {pageRuns.map((run) => {
                const style = runToOverlayStyle(run, pageSize.height, RENDER_SCALE);
                const isEdited = Boolean(edits[run.id]);
                const isActive = activeRunId === run.id;
                return (
                  <button
                    key={run.id}
                    type="button"
                    onClick={() => openEditor(run)}
                    className={`absolute text-left border rounded px-1 text-[10px] leading-tight overflow-hidden ${
                      isActive
                        ? "border-brand bg-brand/10 ring-2 ring-brand/30"
                        : isEdited
                          ? "border-green-500 bg-green-50/80"
                          : "border-transparent hover:border-brand/40 hover:bg-white/70"
                    }`}
                    style={style}
                    title={edits[run.id]?.text ?? run.text}
                  >
                    {edits[run.id]?.text ?? run.text}
                  </button>
                );
              })}
            </div>

            {activeRun && (
              <div className="border rounded-2xl p-4 space-y-3 bg-white shadow-sm">
                <p className="text-xs font-bold text-gray-500 uppercase">{t("editorTitle")}</p>
                <textarea
                  value={draftText}
                  onChange={(e) => setDraftText(e.target.value)}
                  rows={3}
                  className="w-full border rounded-xl px-3 py-2 text-sm font-medium resize-y"
                />
                <div className="flex flex-wrap items-center gap-3">
                  <label className="flex items-center gap-2 text-sm font-medium">
                    <Type className="w-4 h-4 text-gray-500" />
                    <input
                      type="number"
                      min={6}
                      max={72}
                      value={draftStyle.fontSize}
                      onChange={(e) =>
                        setDraftStyle((prev) => ({
                          ...prev,
                          fontSize: Number(e.target.value) || prev.fontSize,
                        }))
                      }
                      className="w-16 border rounded-lg px-2 py-1"
                    />
                  </label>
                  <label className="flex items-center gap-2 text-sm font-medium">
                    <input
                      type="color"
                      value={draftStyle.color}
                      onChange={(e) =>
                        setDraftStyle((prev) => ({ ...prev, color: e.target.value }))
                      }
                    />
                    {t("colorLabel")}
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setDraftStyle((prev) => ({ ...prev, bold: !prev.bold }))
                    }
                    className={`p-2 rounded-lg border ${draftStyle.bold ? "bg-gray-900 text-white" : ""}`}
                  >
                    <Bold className="w-4 h-4" />
                  </button>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={saveDraft}
                    className="flex-1 bg-brand text-white font-bold py-2 rounded-xl"
                  >
                    {t("saveEdit")}
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveRunId(null)}
                    className="px-4 py-2 rounded-xl border font-bold text-gray-600"
                  >
                    {t("cancelEdit")}
                  </button>
                </div>
              </div>
            )}
          </div>

          <aside className="space-y-4">
            <div className="border rounded-2xl p-4 bg-white shadow-sm space-y-3">
              <p className="text-sm font-bold text-gray-800">{t("sidebarTitle")}</p>
              <p className="text-xs text-gray-500 leading-relaxed">{t("sidebarHint")}</p>
              <p className="text-xs font-bold text-gray-600">
                {t("editedCount", { count: editedCount })}
              </p>
              <button
                type="button"
                onClick={() => void runDownload()}
                disabled={processing || editedCount === 0}
                className="w-full bg-brand hover:bg-brand-dark disabled:bg-gray-300 text-white font-bold py-3 rounded-xl flex items-center justify-center gap-2"
              >
                {processing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" /> {t("applying")}
                  </>
                ) : (
                  <>
                    <Download className="w-4 h-4" /> {t("downloadAction")}
                  </>
                )}
              </button>
              {error && <p className="text-red-500 text-xs font-bold">{error}</p>}
            </div>

            {result && (
              <DownloadButton
                data={new Blob([result], { type: "application/pdf" })}
                filename={file.name.replace(/\.pdf$/i, "-edited.pdf")}
                label={t("downloadEdited")}
              />
            )}

            <button
              type="button"
              onClick={() => {
                setFile(null);
                setRuns([]);
                setEdits({});
                setResult(null);
                setError("");
              }}
              className="w-full border font-bold py-2 rounded-xl text-gray-600"
            >
              {t("reset")}
            </button>
          </aside>
        </div>
      )}

      {loading && (
        <p className="mt-4 text-sm font-bold text-gray-500 flex items-center gap-2">
          <Loader2 className="w-4 h-4 animate-spin" /> {t("scanning")}
        </p>
      )}
      {!file && error && <p className="mt-4 text-red-500 text-sm font-bold">{error}</p>}
    </ToolShell>
  );
}
