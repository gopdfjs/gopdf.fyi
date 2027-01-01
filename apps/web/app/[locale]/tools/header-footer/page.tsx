"use client";
import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { useToolCatalog } from "@/lib/useToolCatalog";
import ToolShell from "@/app/components/ToolShell";
import DropZone from "@/app/components/DropZone";
import DownloadButton from "@/app/components/DownloadButton";
import { addHeaderFooter } from "@/lib/tools/headerFooter";

/** Literal tokens consumed by `addHeaderFooter` / PDF text replacement (not ICU). */
const PDF_PAGE_TOKEN = "{page}" as const;
const PDF_TOTAL_TOKEN = "{total}" as const;

export default function HeaderFooterPage() {
  const t = useTranslations("ToolPages.headerFooter");
  const tc = useTranslations("ToolCommon");
  const locale = useLocale();
  const { title, pageDesc } = useToolCatalog("header-footer");
  const [file, setFile] = useState<File | null>(null);
  const [header, setHeader] = useState("");
  const [footer, setFooter] = useState(() =>
    t("defaultFooterForPdf", { pageToken: PDF_PAGE_TOKEN, totalToken: PDF_TOTAL_TOKEN }),
  );
  const [fontSize, setFontSize] = useState(11);
  const [color, setColor] = useState("#555555");
  const [margin, setMargin] = useState(20);
  const [result, setResult] = useState<Uint8Array | null>(null);
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    setFooter(
      t("defaultFooterForPdf", { pageToken: PDF_PAGE_TOKEN, totalToken: PDF_TOTAL_TOKEN }),
    );
  }, [locale, t]);

  const run = async () => {
    if (!file) return;
    setProcessing(true);
    try { setResult(await addHeaderFooter(file, { header, footer, fontSize, color, margin })); }
    finally { setProcessing(false); }
  };

  return (
    <ToolShell title={title} description={pageDesc}>
      {!file ? <DropZone onFiles={([f]) => { setFile(f); setResult(null); }} />
        : <div className="bg-white border rounded-xl p-4 flex items-center justify-between">
            <span className="text-gray-700 text-sm truncate">{file.name}</span>
            <button onClick={() => { setFile(null); setResult(null); }} className="text-red-400 hover:text-red-600 text-sm ml-4">{tc("remove")}</button>
          </div>}
      {file && (
        <div className="mt-6 space-y-4">
          <p className="text-xs text-gray-400">
            {t("tokensLine", { pageToken: PDF_PAGE_TOKEN, totalToken: PDF_TOTAL_TOKEN })}
          </p>
          <div>
            <label className="text-sm font-medium text-gray-700 block mb-1">{t("headerLabel")}</label>
            <input value={header} onChange={(e) => setHeader(e.target.value)} placeholder={t("headerPlaceholder")}
              className="w-full border rounded-lg px-4 py-2 text-sm focus:outline-none focus:border-[#f97316]" />
          </div>
          <div>
            <label className="text-sm font-medium text-gray-700 block mb-1">{t("footerLabel")}</label>
            <input
              value={footer}
              onChange={(e) => setFooter(e.target.value)}
              placeholder={t("footerPlaceholder", { pageToken: PDF_PAGE_TOKEN, totalToken: PDF_TOTAL_TOKEN })}
              className="w-full border rounded-lg px-4 py-2 text-sm focus:outline-none focus:border-[#f97316]"
            />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="text-xs font-medium text-gray-700 block mb-1">{t("fontSize")}</label>
              <input type="number" min={6} max={24} value={fontSize} onChange={(e) => setFontSize(Number(e.target.value))}
                className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#f97316]" />
            </div>
            <div>
              <label className="text-xs font-medium text-gray-700 block mb-1">{t("color")}</label>
              <input type="color" value={color} onChange={(e) => setColor(e.target.value)}
                className="w-full h-9 rounded-lg border cursor-pointer" />
            </div>
            <div>
              <label className="text-xs font-medium text-gray-700 block mb-1">{t("marginPt")}</label>
              <input type="number" min={5} max={80} value={margin} onChange={(e) => setMargin(Number(e.target.value))}
                className="w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[#f97316]" />
            </div>
          </div>
          <button onClick={run} disabled={processing || (!header && !footer)}
            className="w-full bg-[#f97316] hover:bg-[#ea580c] disabled:bg-gray-300 text-white font-semibold py-3 rounded-xl transition-colors">
            {processing ? t("adding") : t("applyAction")}
          </button>
          {result && <DownloadButton data={result} filename="header-footer.pdf" label={t("downloadPdf")} />}
        </div>
      )}
    </ToolShell>
  );
}
