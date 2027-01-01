"use client";

import { useCallback, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { ArrowRight, FileSpreadsheet, Info, Loader2 } from "lucide-react";
import { useHistoryStore } from "@/lib/store";
import { useToolCatalog } from "@/lib/useToolCatalog";
import ToolShell from "@/app/components/ToolShell";
import DropZone from "@/app/components/DropZone";
import DownloadButton from "@/app/components/DownloadButton";
import {
  analyzePdfTables,
  detectTablesFromPages,
  exportTables,
  type DetectOptions,
  type ExportFormat,
  type PdfTableAnalysis,
  type SheetMode,
} from "@/lib/tools/pdfToExcel";
import TablePreview from "./TablePreview";

const ANCHOR_NUDGE_PT = 4;

export default function PdfToExcelPage() {
  const t = useTranslations("ToolPages.pdfToExcel");
  const { title, pageDesc, shortTitle } = useToolCatalog("pdf-to-excel");

  const [file, setFile] = useState<File | null>(null);
  const [analysis, setAnalysis] = useState<PdfTableAnalysis | null>(null);
  const [includedTableIds, setIncludedTableIds] = useState<Set<string>>(new Set());
  const [detectOptions, setDetectOptions] = useState<DetectOptions>({});
  const [format, setFormat] = useState<ExportFormat>("xlsx");
  const [sheetMode, setSheetMode] = useState<SheetMode>("single");
  const [activePage, setActivePage] = useState(0);
  const [scanning, setScanning] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [progress, setProgress] = useState<{ current: number; total: number } | null>(null);
  const [result, setResult] = useState<Blob | null>(null);
  const [error, setError] = useState("");

  const tables = analysis?.tables ?? [];

  const runAnalyze = useCallback(async (pdfFile: File, options: DetectOptions) => {
    setScanning(true);
    setError("");
    setResult(null);
    try {
      const next = await analyzePdfTables(pdfFile, (p) => setProgress(p), options);
      setAnalysis(next);
      setIncludedTableIds(new Set(next.tables.map((tbl) => tbl.id)));
      setActivePage(0);
    } catch {
      setError(t("errorAnalyze"));
    } finally {
      setScanning(false);
      setProgress(null);
    }
  }, [t]);

  const redetect = useCallback(
    (options: DetectOptions) => {
      if (!analysis) return;
      const nextTables = detectTablesFromPages(analysis.fragmentsByPage, options);
      setDetectOptions(options);
      setAnalysis({ ...analysis, tables: nextTables });
      setIncludedTableIds((prev) => {
        const next = new Set<string>();
        for (const tbl of nextTables) {
          if (prev.has(tbl.id)) next.add(tbl.id);
        }
        if (next.size === 0) return new Set(nextTables.map((tbl) => tbl.id));
        return next;
      });
    },
    [analysis],
  );

  const toggleTable = (id: string) => {
    setIncludedTableIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const nudgeAnchor = (tableId: string, anchorIndex: number, direction: -1 | 1) => {
    const offsets = { ...(detectOptions.columnAnchorOffsets ?? {}) };
    const current = [...(offsets[tableId] ?? [])];
    while (current.length <= anchorIndex) current.push(0);
    current[anchorIndex] = (current[anchorIndex] ?? 0) + direction * ANCHOR_NUDGE_PT;
    offsets[tableId] = current;
    redetect({ ...detectOptions, columnAnchorOffsets: offsets });
  };

  const exportFile = async () => {
    if (!analysis) return;
    setExporting(true);
    setError("");
    try {
      const blob = await exportTables(analysis.tables, {
        format,
        sheetMode,
        includedTableIds: [...includedTableIds],
      });
      setResult(blob);
      const ext = format === "xlsx" ? "xlsx" : "csv";
      useHistoryStore.getState().addItem({
        name: (file?.name ?? "export").replace(/\.pdf$/i, `.${ext}`),
        tool: shortTitle,
        size: blob.size,
      });
    } catch {
      setError(t("errorExport"));
    } finally {
      setExporting(false);
    }
  };

  const ext = format === "xlsx" ? "xlsx" : "csv";
  const downloadName = useMemo(
    () => (file?.name ?? "tables").replace(/\.pdf$/i, `.${ext}`),
    [file, ext],
  );

  return (
    <ToolShell title={title} description={pageDesc}>
      {!file ? (
        <DropZone
          accept="application/pdf"
          onFiles={([f]) => {
            setFile(f);
            void runAnalyze(f, detectOptions);
          }}
        />
      ) : (
        <div className="space-y-6">
          <div className="bg-white border rounded-2xl p-4 flex items-center justify-between shadow-sm">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-emerald-50 rounded-lg flex items-center justify-center text-emerald-600">
                <FileSpreadsheet className="w-6 h-6" />
              </div>
              <div>
                <p className="text-gray-900 font-bold text-sm truncate max-w-xs">{file.name}</p>
                <p className="text-gray-400 text-xs font-semibold">
                  {tables.length} {t("tablesDetected")}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setFile(null);
                setAnalysis(null);
                setResult(null);
                setError("");
              }}
              className="text-gray-400 hover:text-red-500 p-2"
            >
              ×
            </button>
          </div>

          {scanning && (
            <p className="text-sm font-semibold text-gray-500 flex items-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin" />
              {progress
                ? t("scanningPage", { current: progress.current, total: progress.total })
                : t("scanning")}
            </p>
          )}

          {analysis && !scanning && (
            <>
              <div className="grid lg:grid-cols-2 gap-6">
                <TablePreview
                  file={file}
                  analysis={analysis}
                  includedTableIds={includedTableIds}
                  activePage={activePage}
                  onPageChange={setActivePage}
                />

                <div className="space-y-4">
                  <div className="bg-blue-50/50 border border-blue-100 rounded-2xl p-4 flex gap-3">
                    <Info className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                    <p className="text-xs text-blue-800 font-medium leading-relaxed">{t("infoBody")}</p>
                  </div>

                  <div className="bg-white border rounded-2xl p-4 space-y-3">
                    <p className="text-xs font-black uppercase tracking-wider text-gray-500">{t("refineTitle")}</p>
                    <label className="block text-xs font-bold text-gray-600">
                      {t("columnTolerance")}
                      <input
                        type="range"
                        min={8}
                        max={24}
                        value={detectOptions.xTolerance ?? 14}
                        onChange={(e) =>
                          redetect({ ...detectOptions, xTolerance: Number(e.target.value) })
                        }
                        className="w-full mt-1"
                      />
                    </label>

                    {tables.length === 0 ? (
                      <p className="text-sm text-gray-500">{t("noTables")}</p>
                    ) : (
                      <ul className="space-y-2 max-h-48 overflow-y-auto">
                        {tables.map((tbl) => (
                          <li key={tbl.id} className="text-xs border rounded-xl p-2">
                            <label className="flex items-center gap-2 font-bold text-gray-800">
                              <input
                                type="checkbox"
                                checked={includedTableIds.has(tbl.id)}
                                onChange={() => toggleTable(tbl.id)}
                              />
                              {t("tableLabel", {
                                page: tbl.pageIndex + 1,
                                rows: tbl.rows.length,
                                cols: tbl.columnAnchors.length,
                              })}
                            </label>
                            <div className="mt-2 flex flex-wrap gap-1">
                              {tbl.columnAnchors.map((_, anchorIndex) => (
                                <span key={anchorIndex} className="inline-flex items-center gap-1 bg-gray-50 rounded-lg px-1">
                                  <button
                                    type="button"
                                    className="px-1 text-brand font-bold"
                                    onClick={() => nudgeAnchor(tbl.id, anchorIndex, -1)}
                                  >
                                    −
                                  </button>
                                  <span className="text-[10px] text-gray-500">C{anchorIndex + 1}</span>
                                  <button
                                    type="button"
                                    className="px-1 text-brand font-bold"
                                    onClick={() => nudgeAnchor(tbl.id, anchorIndex, 1)}
                                  >
                                    +
                                  </button>
                                </span>
                              ))}
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <label className="text-xs font-bold text-gray-600">
                      {t("formatLabel")}
                      <select
                        value={format}
                        onChange={(e) => setFormat(e.target.value as ExportFormat)}
                        className="mt-1 w-full border rounded-xl px-2 py-2 text-sm"
                      >
                        <option value="xlsx">XLSX</option>
                        <option value="csv">CSV</option>
                      </select>
                    </label>
                    <label className="text-xs font-bold text-gray-600">
                      {t("sheetModeLabel")}
                      <select
                        value={sheetMode}
                        onChange={(e) => setSheetMode(e.target.value as SheetMode)}
                        className="mt-1 w-full border rounded-xl px-2 py-2 text-sm"
                      >
                        <option value="single">{t("sheetSingle")}</option>
                        <option value="per-page">{t("sheetPerPage")}</option>
                      </select>
                    </label>
                  </div>
                </div>
              </div>

              {!result && (
                <button
                  type="button"
                  disabled={exporting || includedTableIds.size === 0}
                  onClick={() => void exportFile()}
                  className="w-full bg-brand hover:bg-brand-dark disabled:bg-gray-300 text-white font-bold py-4 rounded-2xl flex items-center justify-center gap-2"
                >
                  {exporting ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" /> {t("exporting")}
                    </>
                  ) : (
                    <>
                      {t("exportAction")} <ArrowRight className="w-5 h-5" />
                    </>
                  )}
                </button>
              )}
            </>
          )}

          {error && <p className="text-red-500 text-xs font-bold text-center">{error}</p>}

          {result && (
            <div className="space-y-4 animate-in fade-in">
              <p className="text-center font-black text-green-700">{t("completeTitle")}</p>
              <DownloadButton data={result} filename={downloadName} label={t("downloadExport")} />
            </div>
          )}
        </div>
      )}
    </ToolShell>
  );
}
