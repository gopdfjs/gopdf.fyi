"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { useToolCatalog } from "@/lib/useToolCatalog";
import ToolShell from "@/app/components/ToolShell";
import DropZone from "@/app/components/DropZone";
import DownloadButton from "@/app/components/DownloadButton";
import {
  repairPdf,
  repairPdfBatch,
  buildRepairedZip,
  REPAIR_STRATEGY,
  type BatchRepairItemResult,
  type RepairPdfResult,
} from "@/lib/tools/repair";
import { useHistoryStore } from "@/lib/store";
import { Wrench, CheckCircle2, AlertTriangle } from "lucide-react";

function strategyLabel(
  t: ReturnType<typeof useTranslations<"ToolPages.repair">>,
  strategy: RepairPdfResult["report"]["strategy"],
): string {
  if (strategy === REPAIR_STRATEGY.PDF_LIB_REBUILD) return t("strategy_pdfLibRebuild");
  if (strategy === REPAIR_STRATEGY.XREF_SURGERY_REBUILD) return t("strategy_xrefSurgeryRebuild");
  if (strategy === REPAIR_STRATEGY.PDFJS_RASTER_REBUILD) return t("strategy_pdfjsRasterRebuild");
  return strategy;
}

export default function RepairPage() {
  const t = useTranslations("ToolPages.repair");
  const tc = useTranslations("ToolCommon");
  const { title, pageDesc, shortTitle } = useToolCatalog("repair");
  const [files, setFiles] = useState<File[]>([]);
  const [password, setPassword] = useState("");
  const [singleResult, setSingleResult] = useState<RepairPdfResult | null>(null);
  const [batchItems, setBatchItems] = useState<BatchRepairItemResult[]>([]);
  const [zipBytes, setZipBytes] = useState<Uint8Array | null>(null);
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState({ current: 0, total: 0, fileLabel: "" });
  const [error, setError] = useState("");

  const resetResults = () => {
    setSingleResult(null);
    setBatchItems([]);
    setZipBytes(null);
    setError("");
  };

  const run = async () => {
    if (files.length === 0) return;
    setProcessing(true);
    resetResults();
    const opts = password ? { password } : undefined;

    try {
      if (files.length === 1) {
        const file = files[0]!;
        const repaired = await repairPdf(file, opts, (current, total) => {
          setProgress({ current, total, fileLabel: file.name });
        });
        setSingleResult(repaired);
        useHistoryStore.getState().addItem({
          name: file.name.replace(/\.pdf$/i, "-repaired.pdf"),
          tool: shortTitle,
          size: repaired.bytes.byteLength,
        });
        return;
      }

      const batch = await repairPdfBatch(
        files,
        opts,
        (fileIndex, fileCount, fileName) => {
          setProgress({ current: fileIndex, total: fileCount, fileLabel: fileName });
        },
        (current, total) => {
          setProgress((prev) => ({ ...prev, current, total }));
        },
      );
      setBatchItems(batch.items);
      if (batch.successCount > 0) {
        setZipBytes(await buildRepairedZip(batch.items));
      }
      if (batch.successCount === 0) {
        setError(t("errorRepair"));
      }
    } catch {
      setError(t("errorRepair"));
    } finally {
      setProcessing(false);
    }
  };

  const report = singleResult?.report;
  const isBatch = files.length > 1;
  const batchDone = batchItems.length > 0;

  return (
    <ToolShell title={title} description={pageDesc}>
      <p className="text-sm text-gray-600 mb-4">{t("infoBody")}</p>

      {files.length === 0 ? (
        <DropZone
          multiple
          onFiles={(picked) => {
            setFiles(picked);
            resetResults();
          }}
        />
      ) : (
        <div className="space-y-2">
          {files.map((file) => (
            <div key={file.name + file.size} className="bg-white border rounded-xl p-4 flex items-center justify-between">
              <span className="text-gray-700 text-sm truncate">{file.name}</span>
            </div>
          ))}
          <button
            onClick={() => {
              setFiles([]);
              resetResults();
            }}
            className="text-red-400 hover:text-red-600 text-sm"
          >
            {t("clearFiles")}
          </button>
        </div>
      )}

      {files.length > 0 && (
        <div className="mt-6 space-y-4">
          {files.length > 1 && (
            <p className="text-xs text-gray-500">{t("batchHint", { count: files.length })}</p>
          )}

          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={t("passPlaceholder")}
            className="w-full border rounded-lg px-4 py-2 text-sm focus:outline-none focus:border-[#f97316]"
          />

          {error && <p className="text-red-500 text-xs">{error}</p>}

          {!singleResult && !batchDone && (
            <button
              onClick={run}
              disabled={processing}
              className="w-full bg-[#f97316] hover:bg-[#ea580c] disabled:bg-gray-300 text-white font-semibold py-3 rounded-xl transition-colors flex items-center justify-center gap-2"
            >
              <Wrench className="w-4 h-4" />
              {processing
                ? progress.total > 0 && isBatch
                  ? t("repairingFile", {
                      current: progress.current,
                      total: progress.total,
                      name: progress.fileLabel,
                    })
                  : progress.total > 0
                    ? t("repairingPage", { current: progress.current, total: progress.total })
                    : t("repairing")
                : isBatch
                  ? t("repairAllAction")
                  : t("repairAction")}
            </button>
          )}

          {report && (
            <div className="border rounded-xl p-4 bg-gray-50 space-y-3">
              <h2 className="font-semibold text-gray-900 flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-green-600" />
                {t("completeTitle")}
              </h2>
              <h3 className="text-sm font-medium text-gray-800">{t("reportTitle")}</h3>
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
                <div>
                  <dt className="text-gray-500">{t("strategyLabel")}</dt>
                  <dd className="font-medium">{strategyLabel(t, report.strategy)}</dd>
                </div>
                <div>
                  <dt className="text-gray-500">{t("objectsFound")}</dt>
                  <dd className="font-medium">{report.scan.objectsFound}</dd>
                </div>
                <div>
                  <dt className="text-gray-500">{t("objectsWithEndobj")}</dt>
                  <dd className="font-medium">{report.scan.objectsWithEndobj}</dd>
                </div>
                <div>
                  <dt className="text-gray-500">{t("orphanObjects")}</dt>
                  <dd className="font-medium">{report.scan.orphanObjects}</dd>
                </div>
                <div>
                  <dt className="text-gray-500">{t("inputPages")}</dt>
                  <dd className="font-medium">{report.inputPages ?? "—"}</dd>
                </div>
                <div>
                  <dt className="text-gray-500">{t("outputPages")}</dt>
                  <dd className="font-medium">{report.outputPages}</dd>
                </div>
              </dl>
              {report.validated && (
                <p className="text-green-700 text-sm flex items-center gap-1">
                  <CheckCircle2 className="w-4 h-4" />
                  {t("validatedYes")}
                </p>
              )}
              {report.warnings.length > 0 && (
                <div className="text-amber-700 text-sm">
                  <p className="font-medium flex items-center gap-1">
                    <AlertTriangle className="w-4 h-4" />
                    {t("warningsTitle")}
                  </p>
                  <ul className="list-disc list-inside mt-1">
                    {report.warnings.map((w) => (
                      <li key={w}>{w}</li>
                    ))}
                  </ul>
                </div>
              )}
              {singleResult && report.validated && (
                <DownloadButton
                  data={singleResult.bytes}
                  filename="repaired.pdf"
                  label={t("downloadRepaired")}
                />
              )}
            </div>
          )}

          {batchDone && (
            <div className="border rounded-xl p-4 bg-gray-50 space-y-3">
              <h2 className="font-semibold text-gray-900 flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-green-600" />
                {t("batchCompleteTitle", {
                  success: batchItems.filter((i) => i.ok).length,
                  total: batchItems.length,
                })}
              </h2>
              <ul className="space-y-2 text-sm">
                {batchItems.map((item) => (
                  <li key={item.fileName} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b pb-2">
                    <span className="truncate font-medium">{item.fileName}</span>
                    {item.ok && item.result ? (
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-gray-500 text-xs">
                          {strategyLabel(t, item.result.report.strategy)}
                        </span>
                        <DownloadButton
                          data={item.result.bytes}
                          filename={item.fileName.replace(/\.pdf$/i, "-repaired.pdf")}
                          label={tc("download")}
                        />
                      </div>
                    ) : (
                      <span className="text-red-500 text-xs">{t("fileFailed")}</span>
                    )}
                  </li>
                ))}
              </ul>
              {zipBytes && (
                <DownloadButton data={zipBytes} filename="repaired-pdfs.zip" label={t("downloadZip")} />
              )}
            </div>
          )}
        </div>
      )}
    </ToolShell>
  );
}
