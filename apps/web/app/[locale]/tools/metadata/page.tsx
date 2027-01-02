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
  const [result, setResult] = useState<Uint8Array | null>(null);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState("");

  const loadFile = async (picked: File) => {
    setFile(picked);
    setResult(null);
    setError("");
    try {
      setMetadata(await readPdfMetadata(new Uint8Array(await picked.arrayBuffer())));
    } catch {
      setFile(null);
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
      setResult(await writePdfMetadata(bytes, metadata));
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
      {!file ? (
        <DropZone onFiles={([picked]) => void loadFile(picked)} />
      ) : (
        <div className="space-y-4">
          <div className="bg-white border rounded-xl p-4 flex items-center justify-between">
            <span className="text-gray-700 text-sm truncate">{file.name}</span>
            <button type="button" onClick={() => { setFile(null); setResult(null); setError(""); }} className="text-red-500 text-sm ml-4">{tc("remove")}</button>
          </div>
          {fields.map(([key, label]) => (
            <label key={key} className="block text-sm font-medium text-gray-700">
              {label}
              <input value={metadata[key]} onChange={(event) => update(key, event.target.value)} className="mt-1 w-full border rounded-lg px-3 py-2 font-normal" />
            </label>
          ))}
          <label className="block text-sm font-medium text-gray-700">
            {t("keywordsLabel")}
            <input value={metadata.keywords.join(", ")} onChange={(event) => setMetadata((current) => ({ ...current, keywords: event.target.value.split(",").map((word) => word.trim()).filter(Boolean) }))} placeholder={t("keywordsPlaceholder")} className="mt-1 w-full border rounded-lg px-3 py-2 font-normal" />
          </label>
          {error && <p role="alert" className="text-red-500 text-sm">{error}</p>}
          <button type="button" onClick={run} disabled={processing} className="w-full bg-[#f97316] hover:bg-[#ea580c] disabled:bg-gray-300 text-white font-semibold py-3 rounded-xl">
            {processing ? t("processing") : t("save")}
          </button>
          {result && <DownloadButton data={result} filename={file.name.replace(/\.pdf$/i, "") + "-metadata.pdf"} label={t("download")} />}
        </div>
      )}
    </ToolShell>
  );
}
