"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { useToolCatalog } from "@/lib/useToolCatalog";
import ToolShell from "@/app/components/ToolShell";
import DropZone from "@/app/components/DropZone";
import DownloadButton from "@/app/components/DownloadButton";
import {
  nUpPdf,
  NUP_LAYOUTS,
  type NUpLayoutId,
  type NUpSortOrder,
} from "@/lib/tools/nUp";

const LAYOUT_IDS = Object.keys(NUP_LAYOUTS) as NUpLayoutId[];
const SORT_ORDERS: NUpSortOrder[] = ["z-order", "n-order"];

export default function NUpPage() {
  const t = useTranslations("ToolPages.nUp");
  const tc = useTranslations("ToolCommon");
  const { title, pageDesc } = useToolCatalog("n-up");
  const [file, setFile] = useState<File | null>(null);
  const [layout, setLayout] = useState<NUpLayoutId>("2x2");
  const [sortOrder, setSortOrder] = useState<NUpSortOrder>("z-order");
  const [marginPt, setMarginPt] = useState(6);
  const [result, setResult] = useState<Uint8Array | null>(null);
  const [processing, setProcessing] = useState(false);

  const run = async () => {
    if (!file) return;
    setProcessing(true);
    try {
      setResult(
        await nUpPdf(file, {
          layout,
          sortOrder,
          margin: marginPt,
        }),
      );
    } finally {
      setProcessing(false);
    }
  };

  return (
    <ToolShell title={title} description={pageDesc}>
      {!file ? (
        <DropZone onFiles={([f]) => { setFile(f); setResult(null); }} />
      ) : (
        <div className="bg-white border rounded-xl p-4 flex items-center justify-between">
          <span className="text-gray-700 text-sm truncate">{file.name}</span>
          <button
            onClick={() => { setFile(null); setResult(null); }}
            className="text-red-400 hover:text-red-600 text-sm ml-4"
          >
            {tc("remove")}
          </button>
        </div>
      )}
      {file && (
        <div className="mt-6 space-y-6">
          <div>
            <p className="text-xs font-medium text-gray-600 mb-2">{t("layoutLabel")}</p>
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
              {LAYOUT_IDS.map((id) => (
                <button
                  key={id}
                  onClick={() => setLayout(id)}
                  className={`py-2 rounded-lg border text-sm font-medium transition-colors
                    ${layout === id ? "border-[#f97316] bg-[#fff7ed] text-[#f97316]" : "border-gray-200 hover:border-gray-300"}`}
                >
                  {t(`layout.${id}`)}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-xs font-medium text-gray-600 mb-2">{t("sortLabel")}</p>
            <div className="flex gap-3">
              {SORT_ORDERS.map((order) => (
                <button
                  key={order}
                  onClick={() => setSortOrder(order)}
                  className={`flex-1 py-2 rounded-lg border text-sm font-medium transition-colors
                    ${sortOrder === order ? "border-[#f97316] bg-[#fff7ed] text-[#f97316]" : "border-gray-200 hover:border-gray-300"}`}
                >
                  {order === "z-order" ? t("sortZ") : t("sortN")}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-xs font-medium text-gray-600">{t("marginLabel")}</label>
              <span className="text-xs text-gray-400">{marginPt} pt</span>
            </div>
            <input
              type="range"
              min={0}
              max={24}
              value={marginPt}
              onChange={(e) => setMarginPt(Number(e.target.value))}
              className="w-full accent-[#f97316]"
            />
            <p className="text-xs text-gray-400 mt-1">{t("marginHint")}</p>
          </div>

          <button
            onClick={run}
            disabled={processing}
            className="w-full bg-[#f97316] hover:bg-[#ea580c] disabled:bg-gray-300 text-white font-semibold py-3 rounded-xl transition-colors"
          >
            {processing ? t("processing") : t("action")}
          </button>
          {result && (
            <DownloadButton data={result} filename="n-up.pdf" label={t("download")} />
          )}
        </div>
      )}
    </ToolShell>
  );
}
