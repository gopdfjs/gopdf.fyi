"use client";
import { useState } from "react";
import { Zap } from "lucide-react";
import { useTranslations } from "next-intl";
import { useToolCatalog } from "@/lib/useToolCatalog";
import ToolShell from "@/app/components/ToolShell";
import DropZone from "@/app/components/DropZone";
import DownloadButton from "@/app/components/DownloadButton";
import { optimizeForWeb, QpdfError, type WebOptimizeResult } from "@/lib/tools/webOptimize";
import { useHistoryStore } from "@/lib/store";

const formatSize = (bytes: number) =>
  bytes < 1024 * 1024 ? `${(bytes / 1024).toFixed(1)} KB` : `${(bytes / 1024 / 1024).toFixed(2)} MB`;

export default function WebOptimizePage() {
  const t = useTranslations("ToolPages.webOptimize");
  const tc = useTranslations("ToolCommon");
  const { title, pageDesc, shortTitle } = useToolCatalog("web-optimize");
  const [file, setFile] = useState<File | null>(null);
  const [result, setResult] = useState<WebOptimizeResult | null>(null);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState("");

  const selectFile = (picked: File | null) => {
    setFile(picked);
    setResult(null);
    setError("");
  };

  const run = async () => {
    if (!file) return;
    setProcessing(true);
    setError("");
    setResult(null);
    try {
      const optimized = await optimizeForWeb(file);
      setResult(optimized);
      useHistoryStore.getState().addItem({
        name: file.name.replace(/\.pdf$/i, "-web.pdf"),
        tool: shortTitle,
        size: optimized.bytes.byteLength,
      });
    } catch (e) {
      setError(t(e instanceof QpdfError && e.kind === "password" ? "errorPassword" : "errorFailed"));
    } finally {
      setProcessing(false);
    }
  };

  return (
    <ToolShell title={title} description={pageDesc}>
      {!file ? (
        <DropZone onFiles={([picked]) => selectFile(picked)} />
      ) : (
        <div className="space-y-6">
          <div className="bg-white border rounded-xl p-4 flex items-center justify-between">
            <span className="text-gray-700 text-sm truncate">{file.name}</span>
            <button
              type="button"
              onClick={() => selectFile(null)}
              disabled={processing}
              className="text-red-400 hover:text-red-600 text-sm shrink-0 ml-2"
            >
              {tc("remove")}
            </button>
          </div>

          {error && <p role="alert" className="text-red-500 text-sm">{error}</p>}

          <button
            type="button"
            onClick={run}
            disabled={processing}
            className="w-full bg-[#f97316] hover:bg-[#ea580c] disabled:bg-gray-300 text-white font-semibold py-3 rounded-xl transition-colors flex items-center justify-center gap-2"
          >
            <Zap className="w-4 h-4" />
            {processing ? t("processing") : t("action")}
          </button>

          {result && (
            <>
              <div role="status" className="bg-green-50 border border-green-200 rounded-xl p-4">
                <p className="text-green-700 font-semibold">{t("ready")}</p>
                <p className="text-sm text-gray-600 mt-1">
                  {t("firstPage", {
                    first: formatSize(result.firstPageBytes),
                    total: formatSize(result.bytes.byteLength),
                  })}
                </p>
              </div>
              <DownloadButton
                data={result.bytes}
                filename={file.name.replace(/\.pdf$/i, "-web.pdf")}
                label={t("download")}
              />
            </>
          )}
        </div>
      )}
    </ToolShell>
  );
}
