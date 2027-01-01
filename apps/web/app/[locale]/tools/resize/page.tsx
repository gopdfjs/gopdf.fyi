"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { useToolCatalog } from "@/lib/useToolCatalog";
import ToolShell from "@/app/components/ToolShell";
import DropZone from "@/app/components/DropZone";
import DownloadButton from "@/app/components/DownloadButton";
import { renderResizePreviewPair } from "@/lib/resizePreview";
import {
  resizePdf,
  type PaperPresetId,
  type ResizeMode,
  type ResizeScope,
  type ResizeTarget,
} from "@/lib/tools/resize";
import { useHistoryStore } from "@/lib/store";
import { Maximize2 } from "lucide-react";

const PRESET_IDS = ["a4", "letter", "legal", "tabloid", "custom"] as const;
const MODES: ResizeMode[] = ["fit", "fill", "stretch"];
const SCOPES: ResizeScope[] = ["uniform", "perPage"];

const CUSTOM_MM_MIN = 10;
const CUSTOM_MM_MAX = 1000;

function isCustomSizeValid(widthMm: number, heightMm: number): boolean {
  return (
    widthMm >= CUSTOM_MM_MIN &&
    widthMm <= CUSTOM_MM_MAX &&
    heightMm >= CUSTOM_MM_MIN &&
    heightMm <= CUSTOM_MM_MAX
  );
}

export default function ResizePage() {
  const t = useTranslations("ToolPages.resize");
  const tc = useTranslations("ToolCommon");
  const { title, pageDesc, shortTitle } = useToolCatalog("resize");
  const [file, setFile] = useState<File | null>(null);
  const [preset, setPreset] = useState<PaperPresetId>("a4");
  const [customWidthMm, setCustomWidthMm] = useState(210);
  const [customHeightMm, setCustomHeightMm] = useState(297);
  const [mode, setMode] = useState<ResizeMode>("fit");
  const [scope, setScope] = useState<ResizeScope>("uniform");
  const [preview, setPreview] = useState<{ beforeDataUrl: string; afterDataUrl: string } | null>(
    null,
  );
  const [previewLoading, setPreviewLoading] = useState(false);
  const [result, setResult] = useState<Uint8Array | null>(null);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState("");

  const target: ResizeTarget = useMemo(
    () =>
      preset === "custom"
        ? { preset: "custom", widthMm: customWidthMm, heightMm: customHeightMm }
        : { preset },
    [preset, customWidthMm, customHeightMm],
  );

  const customValid = preset !== "custom" || isCustomSizeValid(customWidthMm, customHeightMm);

  const loadPreview = useCallback(
    async (pdf: File, resizeTarget: ResizeTarget, resizeMode: ResizeMode, resizeScope: ResizeScope) => {
      if (resizeTarget.preset === "custom" && !isCustomSizeValid(resizeTarget.widthMm, resizeTarget.heightMm)) {
        setPreview(null);
        return;
      }
      setPreviewLoading(true);
      setPreview(null);
      try {
        const pair = await renderResizePreviewPair(pdf, {
          target: resizeTarget,
          mode: resizeMode,
          scope: resizeScope,
        });
        setPreview(pair);
      } catch {
        setPreview(null);
      } finally {
        setPreviewLoading(false);
      }
    },
    [],
  );

  useEffect(() => {
    if (!file) {
      setPreview(null);
      return;
    }
    void loadPreview(file, target, mode, scope);
  }, [file, target, mode, scope, loadPreview]);

  const run = async () => {
    if (!file || !customValid) return;
    setProcessing(true);
    setError("");
    setResult(null);
    try {
      const bytes = await resizePdf(file, { target, mode, scope });
      setResult(bytes);
      useHistoryStore.getState().addItem({
        name: file.name.replace(/\.pdf$/i, "-resized.pdf"),
        tool: shortTitle,
        size: bytes.byteLength,
      });
    } catch {
      setError(t("errorApply"));
    } finally {
      setProcessing(false);
    }
  };

  return (
    <ToolShell title={title} description={pageDesc}>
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
            {tc("remove")}
          </button>
        </div>
      )}

      {file && (
        <div className="mt-6 space-y-6">
          <div>
            <p className="text-sm font-medium text-gray-800 mb-2">{t("presetLabel")}</p>
            <div className="flex flex-wrap gap-2">
              {PRESET_IDS.map((id) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setPreset(id)}
                  className={`px-3 py-2 rounded-lg border text-sm font-medium transition-colors
                    ${preset === id ? "border-[#f97316] bg-[#fff7ed] text-[#f97316]" : "border-gray-200 hover:border-gray-300"}`}
                >
                  {id === "custom" ? t("preset.custom") : t(`preset.${id}`)}
                </button>
              ))}
            </div>
          </div>

          {preset === "custom" && (
            <div className="flex gap-4">
              <div className="flex-1">
                <label className="text-xs font-medium text-gray-600">{t("customWidthLabel")}</label>
                <input
                  type="number"
                  min={CUSTOM_MM_MIN}
                  max={CUSTOM_MM_MAX}
                  value={customWidthMm}
                  onChange={(e) => setCustomWidthMm(Number(e.target.value))}
                  className="mt-1 w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#f97316]"
                />
              </div>
              <div className="flex-1">
                <label className="text-xs font-medium text-gray-600">{t("customHeightLabel")}</label>
                <input
                  type="number"
                  min={CUSTOM_MM_MIN}
                  max={CUSTOM_MM_MAX}
                  value={customHeightMm}
                  onChange={(e) => setCustomHeightMm(Number(e.target.value))}
                  className="mt-1 w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#f97316]"
                />
              </div>
            </div>
          )}

          {!customValid && (
            <p className="text-red-500 text-xs">{t("errorInvalidSize")}</p>
          )}

          <fieldset>
            <legend className="text-sm font-medium text-gray-800 mb-2">{t("scopeLabel")}</legend>
            <div className="space-y-2">
              {SCOPES.map((s) => (
                <label key={s} className="flex items-start gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="resize-scope"
                    checked={scope === s}
                    onChange={() => setScope(s)}
                    className="mt-1 accent-[#f97316]"
                  />
                  <span>
                    <span className="text-sm text-gray-800 block">{t(`scope.${s}`)}</span>
                    <span className="text-xs text-gray-500">{t(`scope.${s}Hint`)}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="text-sm font-medium text-gray-800 mb-2">{t("modeLabel")}</legend>
            <div className="space-y-2">
              {MODES.map((m) => (
                <label key={m} className="flex items-start gap-2 cursor-pointer">
                  <input
                    type="radio"
                    name="resize-mode"
                    checked={mode === m}
                    onChange={() => setMode(m)}
                    className="mt-1 accent-[#f97316]"
                  />
                  <span>
                    <span className="text-sm text-gray-800 block">{t(`mode.${m}`)}</span>
                    <span className="text-xs text-gray-500">{t(`mode.${m}Hint`)}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <p className="text-xs text-gray-500 bg-amber-50 border border-amber-200 rounded-lg px-4 py-2">
            {t("limitationsNote")}
          </p>

          <div>
            <p className="text-sm font-medium text-gray-800 mb-2">{t("previewLabel")}</p>
            {previewLoading && <p className="text-xs text-gray-500">{t("previewLoading")}</p>}
            {preview && (
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-gray-500 mb-1">{t("previewBefore")}</p>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={preview.beforeDataUrl}
                    alt={t("previewBefore")}
                    className="w-full border rounded-lg bg-white"
                  />
                </div>
                <div>
                  <p className="text-xs text-gray-500 mb-1">{t("previewAfter")}</p>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={preview.afterDataUrl}
                    alt={t("previewAfter")}
                    className="w-full border rounded-lg bg-white"
                  />
                </div>
              </div>
            )}
          </div>

          {error && <p className="text-red-500 text-xs">{error}</p>}

          <button
            type="button"
            onClick={run}
            disabled={processing || !customValid}
            className="w-full bg-[#f97316] hover:bg-[#ea580c] disabled:bg-gray-300 text-white font-semibold py-3 rounded-xl transition-colors flex items-center justify-center gap-2"
          >
            <Maximize2 className="w-4 h-4" />
            {processing ? t("processing") : t("action")}
          </button>

          {result && (
            <DownloadButton data={result} filename="resized.pdf" label={t("download")} />
          )}
        </div>
      )}
    </ToolShell>
  );
}
