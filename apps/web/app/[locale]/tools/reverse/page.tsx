"use client";
import { useState } from "react";
import { pdfjs } from "@/lib/pdfWorker";
import { useTranslations } from "next-intl";
import { useToolCatalog } from "@/lib/useToolCatalog";
import ToolShell from "@/app/components/ToolShell";
import DropZone from "@/app/components/DropZone";
import DownloadButton from "@/app/components/DownloadButton";
import PageThumbnail from "@/app/components/PageThumbnail";
import { reversePdf } from "@/lib/tools/reverse";
import { useHistoryStore } from "@/lib/store";
import { ArrowDownUp } from "lucide-react";

export default function ReversePage() {
  const t = useTranslations("ToolPages.reverse");
  const tc = useTranslations("ToolCommon");
  const { title, pageDesc, shortTitle } = useToolCatalog("reverse");
  const [file, setFile] = useState<File | null>(null);
  const [pdfBytes, setPdfBytes] = useState<Uint8Array | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [result, setResult] = useState<Uint8Array | null>(null);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState("");

  const loadFile = async (f: File) => {
    setFile(f);
    setResult(null);
    setError("");
    const buf = await f.arrayBuffer();
    const bytes = new Uint8Array(buf);
    setPdfBytes(bytes);
    const pdf = await pdfjs.getDocument({ data: buf }).promise;
    setPageCount(pdf.numPages);
  };

  const run = async () => {
    if (!file) return;
    setProcessing(true);
    setError("");
    setResult(null);
    try {
      const bytes = await reversePdf(file);
      setResult(bytes);
      useHistoryStore.getState().addItem({
        name: file.name.replace(/\.pdf$/i, "-reversed.pdf"),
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
        <DropZone onFiles={([picked]) => void loadFile(picked)} />
      ) : (
        <div className="bg-white border rounded-xl p-4 flex items-center justify-between">
          <span className="text-gray-700 text-sm truncate">{file.name}</span>
          <button
            type="button"
            onClick={() => {
              setFile(null);
              setPdfBytes(null);
              setPageCount(0);
              setResult(null);
              setError("");
            }}
            className="text-red-400 hover:text-red-600 text-sm shrink-0 ml-2"
          >
            {tc("remove")}
          </button>
        </div>
      )}

      {file && pdfBytes && (
        <div className="mt-6 space-y-6">
          <div>
            <p className="text-sm font-medium text-gray-800 mb-2">{t("previewCaption")}</p>
            {pageCount === 1 ? (
              <div className="max-w-xs">
                <p className="text-xs text-gray-500 mb-1">{t("previewFirst")}</p>
                <PageThumbnail pdfBytes={pdfBytes} pageIndex={0} width={200} />
                <p className="text-xs text-gray-400 mt-2">{t("singlePageNote")}</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-4 max-w-lg">
                <div>
                  <p className="text-xs text-gray-500 mb-1">{t("previewFirst")}</p>
                  <PageThumbnail pdfBytes={pdfBytes} pageIndex={0} width={200} />
                </div>
                <div>
                  <p className="text-xs text-gray-500 mb-1">{t("previewLast")}</p>
                  <PageThumbnail pdfBytes={pdfBytes} pageIndex={pageCount - 1} width={200} />
                </div>
              </div>
            )}
          </div>

          {error && <p className="text-red-500 text-xs">{error}</p>}

          <button
            type="button"
            onClick={run}
            disabled={processing}
            className="w-full bg-[#f97316] hover:bg-[#ea580c] disabled:bg-gray-300 text-white font-semibold py-3 rounded-xl transition-colors flex items-center justify-center gap-2"
          >
            <ArrowDownUp className="w-4 h-4" />
            {processing ? t("processing") : t("action")}
          </button>

          {result && (
            <DownloadButton data={result} filename="reversed.pdf" label={t("download")} />
          )}
        </div>
      )}
    </ToolShell>
  );
}
