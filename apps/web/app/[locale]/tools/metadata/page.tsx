"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useToolCatalog } from "@/lib/useToolCatalog";
import ToolShell from "@/app/components/ToolShell";
import DropZone from "@/app/components/DropZone";
import DownloadButton from "@/app/components/DownloadButton";
import { readPdfMetadata, writePdfMetadata, type PdfMetadata } from "@/lib/tools/metadata";

const emptyMetadata: PdfMetadata = { title: "", author: "", subject: "", keywords: [] };

export default function MetadataPage() {
  const t = useTranslations("ToolPages.metadata");
  const tc = useTranslations("ToolCommon");
  const { title, pageDesc } = useToolCatalog("metadata");
  const [file, setFile] = useState<File | null>(null);
  const [metadata, setMetadata] = useState<PdfMetadata>(emptyMetadata);
  const [keywordsText, setKeywordsText] = useState("");
  const [result, setResult] = useState<Uint8Array | null>(null);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState("");

  const loadFile = async (picked: File) => {
    setFile(picked);
    setResult(null);
    setError("");
    try {
      const loaded = await readPdfMetadata(new Uint8Array(await picked.arrayBuffer()));
      setMetadata(loaded);
      setKeywordsText(loaded.keywords.join(", "));
    } catch {
      setFile(null);
      setMetadata(emptyMetadata);
      setKeywordsText("");
      setResult(null);
      setError(t("invalidPdf"));
    }
  };

  const update = (key: "title" | "author" | "subject", value: string) =>
    setMetadata((current) => ({ ...current, [key]: value }));

  const run = async () => {
    if (!file) return;
    setProcessing(true);
    setError("");
    setResult(null);
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const output = await writePdfMetadata(bytes, { ...metadata, keywords: keywordsText.split(",").map((word) => word.trim()).filter(Boolean) });
      setResult(output);
    } catch {
      setError(t("processError"));
    } finally {
      setProcessing(false);
    }
  };

  const fields = [
    ["title", t("titleLabel")],
    ["author", t("authorLabel")],
    ["subject", t("subjectLabel")],
  ] as const;

  return (
    <ToolShell title={title} description={pageDesc}>
      {error && <p role="alert" className="mb-4 text-red-500 text-sm">{error}</p>}
      {!file ? (
        <DropZone onFiles={([picked]) => void loadFile(picked)} />
      ) : (
        <div className="space-y-4">
          <div className="bg-white border rounded-xl p-4 flex items-center justify-between">
            <span className="text-gray-700 text-sm truncate">{file.name}</span>
            <button type="button" onClick={() => { setFile(null); setResult(null); setError(""); setMetadata(emptyMetadata); setKeywordsText(""); }} className="text-red-500 text-sm ml-4">{tc("remove")}</button>
          </div>
          <p className="text-sm text-gray-500">{t("rewriteNotice")}</p>
          {fields.map(([key, label]) => (
            <label key={key} className="block text-sm font-medium text-gray-700">
              {label}
              <input value={metadata[key]} onChange={(event) => update(key, event.target.value)} className="mt-1 w-full border rounded-lg px-3 py-2 font-normal" />
            </label>
          ))}
          <label className="block text-sm font-medium text-gray-700">
            {t("keywordsLabel")}
            <input value={keywordsText} onChange={(event) => { const value = event.target.value; setKeywordsText(value); setMetadata((current) => ({ ...current, keywords: value.split(",").map((word) => word.trim()).filter(Boolean) })); }} placeholder={t("keywordsPlaceholder")} className="mt-1 w-full border rounded-lg px-3 py-2 font-normal" />
          </label>
          <button type="button" onClick={run} disabled={processing} className="w-full bg-[#f97316] hover:bg-[#ea580c] disabled:bg-gray-300 text-white font-semibold py-3 rounded-xl">
            {processing ? t("processing") : t("save")}
          </button>
          {result && <p role="status" aria-live="polite" className="text-green-700">{t("success")}</p>}
          {result && <DownloadButton data={result} filename={file.name.replace(/\.pdf$/i, "") + "-metadata.pdf"} label={t("download")} />}
        </div>
      )}
    </ToolShell>
  );
}
