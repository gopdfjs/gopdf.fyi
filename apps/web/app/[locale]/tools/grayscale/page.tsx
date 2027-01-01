"use client";
import { useCallback, useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { useToolCatalog } from "@/lib/useToolCatalog";
import ToolShell from "@/app/components/ToolShell";
import DropZone from "@/app/components/DropZone";
import DownloadButton from "@/app/components/DownloadButton";
import {
  grayscalePdf,
  renderPreviewPair,
  GRAYSCALE_MODE,
  type GrayscaleMode,
  type GrayscalePdfResult,
  type PreviewPair,
} from "@/lib/tools/grayscale";
import { useHistoryStore } from "@/lib/store";
import { Palette, CheckCircle2 } from "lucide-react";

function formatKb(bytes: number): string {
  return (bytes / 1024).toFixed(0);
}

function sizePercentChange(before: number, after: number): number {
  if (before === 0) return 0;
  return Math.round(((after - before) / before) * 100);
}

export default function GrayscalePage() {
  const t = useTranslations("ToolPages.grayscale");
  const { title, pageDesc, shortTitle } = useToolCatalog("grayscale");
  const [file, setFile] = useState<File | null>(null);
  const [mode, setMode] = useState<GrayscaleMode>(GRAYSCALE_MODE.GRAYSCALE);
  const [preview, setPreview] = useState<PreviewPair | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [result, setResult] = useState<GrayscalePdfResult | null>(null);
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState({ current: 0, total: 0 });
  const [error, setError] = useState("");

  const loadPreview = useCallback(async (pdf: File, selectedMode: GrayscaleMode) => {
    setPreviewLoading(true);
    setPreview(null);
    try {
      const pair = await renderPreviewPair(pdf, { mode: selectedMode });
      setPreview(pair);
    } catch {
      setPreview(null);
    } finally {
      setPreviewLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!file) {
      setPreview(null);
      return;
    }
    void loadPreview(file, mode);
  }, [file, mode, loadPreview]);

  const run = async () => {
    if (!file) return;
    setProcessing(true);
    setError("");
    setResult(null);
    setProgress({ current: 0, total: 0 });

    try {
      const converted = await grayscalePdf(file, { mode }, (current, total) => {
        setProgress({ current, total });
      });
      setResult(converted);
      useHistoryStore.getState().addItem({
        name: file.name.replace(/\.pdf$/i, "-grayscale.pdf"),
        tool: shortTitle,
        size: converted.outputBytes,
      });
    } catch {
      setError(t("errorConvert"));
    } finally {
      setProcessing(false);
    }
  };

  const percent = result ? sizePercentChange(result.inputBytes, result.outputBytes) : null;

  return (
    <ToolShell title={title} description={pageDesc}>
      <p className="text-sm text-gray-600 mb-4">{t("infoBody")}</p>

      {!file ? (
        <DropZone
          onFiles={([picked]) => {
            setFile(picked);
            setResult(null);
            setError("");
          }}
        />
      ) : (
        <div className="bg-white border rounded-xl p-4 flex items-center justify-between">
          <span className="text-gray-700 text-sm truncate">{file.name}</span>
          <button
            type="button"
            onClick={() => {
              setFile(null);
              setResult(null);
              setPreview(null);
              setError("");
            }}
            className="text-red-400 hover:text-red-600 text-sm shrink-0 ml-2"
          >
            ×
          </button>
        </div>
      )}

      {file && (
        <div className="mt-6 space-y-6">
          <fieldset>
            <legend className="text-sm font-medium text-gray-800 mb-2">{t("modeLabel")}</legend>
            <div className="flex flex-col sm:flex-row gap-3">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="grayscale-mode"
                  checked={mode === GRAYSCALE_MODE.GRAYSCALE}
                  onChange={() => setMode(GRAYSCALE_MODE.GRAYSCALE)}
                  className="accent-[#f97316]"
                />
                <span className="text-sm text-gray-700">{t("modeGrayscale")}</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  name="grayscale-mode"
                  checked={mode === GRAYSCALE_MODE.BW}
                  onChange={() => setMode(GRAYSCALE_MODE.BW)}
                  className="accent-[#f97316]"
                />
                <span className="text-sm text-gray-700">{t("modeBw")}</span>
              </label>
            </div>
          </fieldset>

          <div>
            <p className="text-sm font-medium text-gray-800 mb-2">{t("previewLabel")}</p>
            {previewLoading && <p className="text-xs text-gray-500">{t("converting")}</p>}
            {preview && (
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-gray-500 mb-1">{t("previewColor")}</p>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={preview.colorDataUrl}
                    alt={t("previewColor")}
                    className="w-full border rounded-lg bg-white"
                  />
                </div>
                <div>
                  <p className="text-xs text-gray-500 mb-1">{t("previewGray")}</p>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={preview.grayDataUrl}
                    alt={t("previewGray")}
                    className="w-full border rounded-lg bg-white"
                  />
                </div>
              </div>
            )}
          </div>

          {error && <p className="text-red-500 text-xs">{error}</p>}

          {!result && (
            <button
              type="button"
              onClick={run}
              disabled={processing}
              className="w-full bg-[#f97316] hover:bg-[#ea580c] disabled:bg-gray-300 text-white font-semibold py-3 rounded-xl transition-colors flex items-center justify-center gap-2"
            >
              <Palette className="w-4 h-4" />
              {processing && progress.total > 0
                ? t("convertingPage", { current: progress.current, total: progress.total })
                : processing
                  ? t("converting")
                  : t("convertAction")}
            </button>
          )}

          {result && (
            <div className="border rounded-xl p-4 bg-gray-50 space-y-3">
              <h2 className="font-semibold text-gray-900 flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-green-600" />
                {t("completeTitle")}
              </h2>
              {percent !== null && (
                <p className="text-sm text-gray-600">
                  {t("savingsLabel", {
                    before: formatKb(result.inputBytes),
                    after: formatKb(result.outputBytes),
                    percent,
                  })}
                </p>
              )}
              <DownloadButton
                data={result.bytes}
                filename="grayscale.pdf"
                label={t("downloadGrayscale")}
              />
            </div>
          )}
        </div>
      )}
    </ToolShell>
  );
}
