"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { FileUp, Printer, FileDown } from "lucide-react";
import SourceEditor from "./SourceEditor";
import DownloadButton from "./DownloadButton";
import {
  DEFAULT_OPTIONS,
  htmlToPdf,
  MAX_PAGES,
  type HtmlToPdfOptions,
  type MarginPreset,
  type Orientation,
  type PageSize,
} from "@/lib/tools/htmlToPdf";
import { useHistoryStore } from "@/lib/store";

type WorkbenchProps = {
  messageKey: string;
  language: "html" | "markdown";
  compile: (source: string) => Promise<string>;
  accept: string;
  initialSource: string;
  downloadName: string;
  historyTool: string;
};

export default function HtmlPdfWorkbench({
  messageKey,
  language,
  compile,
  accept,
  initialSource,
  downloadName,
  historyTool,
}: WorkbenchProps) {
  const t = useTranslations(`ToolPages.${messageKey}`);
  const [source, setSource] = useState(initialSource);
  const [preview, setPreview] = useState("");
  const [options, setOptions] = useState<HtmlToPdfOptions>(DEFAULT_OPTIONS);
  const [result, setResult] = useState<Uint8Array | null>(null);
  const [truncated, setTruncated] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setResult(null);
    const id = setTimeout(() => {
      compile(source).then(setPreview).catch(() => setPreview(""));
    }, 300);
    return () => clearTimeout(id);
  }, [source, compile]);

  async function convert() {
    setProcessing(true);
    setResult(null);
    try {
      const sanitized = await compile(source);
      const { bytes, truncated: cut } = await htmlToPdf(sanitized, options, (p) => setProgress(p));
      setTruncated(cut);
      setResult(bytes);
      useHistoryStore.getState().addItem({ name: downloadName, tool: historyTool, size: bytes.byteLength });
    } finally {
      setProcessing(false);
    }
  }

  function openPrintView() {
    const w = window.open("about:blank", "_blank");
    if (!w) return;
    w.document.write(`<!doctype html><html><head><title>${downloadName}</title></head><body>${preview}</body></html>`);
    w.document.close();
  }

  async function handleUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (f) setSource(await f.text());
    e.target.value = "";
  }

  const set = <K extends keyof HtmlToPdfOptions>(k: K, v: HtmlToPdfOptions[K]) =>
    setOptions((o) => ({ ...o, [k]: v }));

  const selectCls =
    "border border-gray-200 rounded-lg px-2 py-1.5 text-xs font-bold bg-white focus:outline-none focus:border-brand";

  return (
    <div className="flex flex-col gap-4 h-full min-h-0">
      <div className="flex flex-wrap items-center gap-3 bg-white border border-gray-100 rounded-2xl px-4 py-3 shadow-sm">
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-gray-500 hover:text-gray-700 hover:bg-gray-100 transition-all"
        >
          <FileUp className="w-4 h-4" /> {t("loadFile")}
        </button>
        <div className="h-6 w-px bg-gray-200 hidden sm:block" />
        <select aria-label={t("pageSize")} className={selectCls} value={options.pageSize}
          onChange={(e) => set("pageSize", e.target.value as PageSize)}>
          <option value="a4">A4</option>
          <option value="letter">Letter</option>
        </select>
        <select aria-label={t("orientation")} className={selectCls} value={options.orientation}
          onChange={(e) => set("orientation", e.target.value as Orientation)}>
          <option value="portrait">{t("portrait")}</option>
          <option value="landscape">{t("landscape")}</option>
        </select>
        <select aria-label={t("margin")} className={selectCls} value={options.margin}
          onChange={(e) => set("margin", e.target.value as MarginPreset)}>
          <option value="none">{t("marginNone")}</option>
          <option value="normal">{t("marginNormal")}</option>
          <option value="wide">{t("marginWide")}</option>
        </select>
        <div className="flex-1" />
        <button
          type="button"
          onClick={openPrintView}
          disabled={!preview}
          title={t("printHint")}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-gray-500 hover:text-gray-700 hover:bg-gray-100 disabled:opacity-40 transition-all"
        >
          <Printer className="w-4 h-4" /> {t("print")}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 flex-1 min-h-0">
        <div className="min-h-[300px] max-h-[65vh] overflow-hidden">
          <SourceEditor value={source} onChange={setSource} language={language} placeholder={t("placeholder")} />
        </div>
        <div
          data-testid="html-pdf-preview"
          className="min-h-[300px] max-h-[65vh] overflow-y-auto rounded-xl border border-gray-200 bg-white p-6"
        >
          {preview ? (
            <div dangerouslySetInnerHTML={{ __html: preview }} />
          ) : (
            <p className="text-sm text-gray-400">{t("emptyPreview")}</p>
          )}
        </div>
      </div>

      {truncated && (
        <p className="text-sm text-amber-700 bg-amber-50 border border-amber-100 rounded-xl px-4 py-3">
          {t("truncated", { max: MAX_PAGES })}
        </p>
      )}

      <div className="flex gap-4 pt-2">
        <button
          type="button"
          onClick={convert}
          disabled={processing || !source.trim()}
          className="flex-1 bg-brand hover:bg-brand-dark disabled:bg-gray-200 disabled:cursor-not-allowed text-white font-black py-4 rounded-2xl shadow-xl transition-all flex items-center justify-center gap-2 uppercase tracking-widest text-sm"
        >
          {processing ? (
            <>
              <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              {t("converting", { percent: progress })}
            </>
          ) : (
            <>
              {t("convert")} <FileDown className="w-5 h-5" />
            </>
          )}
        </button>
        {result && <DownloadButton data={result} filename={downloadName} label={t("download")} className="flex-1" />}
      </div>

      <input type="file" ref={fileInputRef} className="hidden" accept={accept} onChange={handleUpload} />
    </div>
  );
}
