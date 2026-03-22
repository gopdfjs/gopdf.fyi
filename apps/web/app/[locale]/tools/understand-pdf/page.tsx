"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import ToolShell from "@/app/components/ToolShell";
import DropZone from "@/app/components/DropZone";
import { analyzePdf, PdfAnalysisResult } from "@/lib/tools/understand";
import { Activity, ShieldAlert, FileText, Component, Box } from "lucide-react";

export default function UnderstandPdfPage() {
  const t = useTranslations("ToolPages.understand");
  const [file, setFile] = useState<File | null>(null);
  const [result, setResult] = useState<PdfAnalysisResult | null>(null);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runAnalysis = async () => {
    if (!file) return;
    setProcessing(true);
    setError(null);
    setResult(null);
    try {
      const res = await analyzePdf(file);
      setResult(res);
      const { useHistoryStore } = await import("@/lib/store");
      useHistoryStore.getState().addItem({
        tool: "understand-pdf",
        name: file.name,
        size: file.size,
      });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to analyze document.");
    } finally {
      setProcessing(false);
    }
  };

  return (
    <ToolShell title={t("title")} description={t("description")}>
      {!result ? (
        <div className="max-w-2xl mx-auto space-y-6">
          <DropZone onFiles={(files) => setFile(files[0])} accept=".pdf" />
          {file && (
            <button onClick={runAnalysis} disabled={processing}
              className="w-full bg-brand hover:bg-brand-dark disabled:bg-gray-300 text-white font-bold py-4 rounded-2xl shadow-lg hover:shadow-xl transition-all flex items-center justify-center gap-2">
              {processing ? (
                <>
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  {t("analyzing")}
                </>
              ) : (
                t("action")
              )}
            </button>
          )}
          {error && <p className="text-red-500 text-center font-medium">{error}</p>}
        </div>
      ) : (
        <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold font-heading text-gray-900 flex items-center gap-2">
              <Activity className="w-6 h-6 text-brand" /> Analysis Report
            </h2>
            <button onClick={() => { setFile(null); setResult(null); }} className="text-sm font-medium text-brand hover:underline">
              Analyze Another Document
            </button>
          </div>

          {result.isEncrypted && (
             <div className="bg-orange-50 border-l-4 border-orange-500 p-4 rounded-r-xl flex gap-3 text-orange-800">
                <ShieldAlert className="w-6 h-6 flex-shrink-0" />
                <div>
                   <p className="font-bold">Document is Encrypted</p>
                   <p className="text-sm">We detected an encrypted document. Structural analysis is disabled since contents cannot be read.</p>
                </div>
             </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 flex flex-col gap-4">
              <div className="flex items-center gap-2 text-brand font-bold border-b pb-2">
                <FileText className="w-5 h-5" /> Basic Information
              </div>
              <ul className="space-y-3 text-sm">
                <li><span className="font-semibold block text-gray-500">File Name</span> {result.fileName}</li>
                <li><span className="font-semibold block text-gray-500">File Size</span> {result.fileSizeStr}</li>
                <li><span className="font-semibold block text-gray-500">Pages</span> {result.pages}</li>
                <li><span className="font-semibold block text-gray-500">Page 1 Dimensions</span> {result.page1Size}</li>
              </ul>
            </div>

            <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 flex flex-col gap-4">
              <div className="flex items-center gap-2 text-brand font-bold border-b pb-2">
                <Box className="w-5 h-5" /> Metadata
              </div>
              <ul className="space-y-3 text-sm break-words">
                <li><span className="font-semibold block text-gray-500">Title</span> {result.title}</li>
                <li><span className="font-semibold block text-gray-500">Author</span> {result.author}</li>
                <li><span className="font-semibold block text-gray-500">Creator</span> {result.creator}</li>
                <li><span className="font-semibold block text-gray-500">Producer</span> {result.producer}</li>
                <li><span className="font-semibold block text-gray-500">Created At</span> {result.creationDate}</li>
              </ul>
            </div>
            
            {!result.isEncrypted && (
                <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 flex flex-col gap-4 md:col-span-2">
                  <div className="flex items-center gap-2 text-brand font-bold border-b pb-2">
                    <Component className="w-5 h-5" /> Internal Structure Metrics
                  </div>
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                     <div className="bg-gray-50 rounded-xl p-4 text-center">
                        <div className="text-3xl font-black text-gray-900">{result.imageCount}</div>
                        <div className="text-xs text-gray-500 font-semibold uppercase tracking-wider mt-1">Image Streams</div>
                     </div>
                     <div className="bg-gray-50 rounded-xl p-4 text-center">
                        <div className="text-3xl font-black text-gray-900">{result.imageRawSizeMb} <span className="text-lg">MB</span></div>
                        <div className="text-xs text-gray-500 font-semibold uppercase tracking-wider mt-1">Raw Image Size</div>
                     </div>
                     <div className="bg-gray-50 rounded-xl p-4 text-center">
                        <div className="text-3xl font-black text-gray-900">{result.formCount}</div>
                        <div className="text-xs text-gray-500 font-semibold uppercase tracking-wider mt-1">Form XObjects</div>
                     </div>
                     <div className="bg-gray-50 rounded-xl p-4 text-center">
                        <div className="text-3xl font-black text-gray-900">{result.fontCount}</div>
                        <div className="text-xs text-gray-500 font-semibold uppercase tracking-wider mt-1">Font Declarations</div>
                     </div>
                  </div>
                </div>
            )}
          </div>
        </div>
      )}
    </ToolShell>
  );
}
