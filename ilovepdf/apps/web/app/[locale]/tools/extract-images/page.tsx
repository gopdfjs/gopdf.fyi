"use client";
import React, { useState } from "react";
import NextImage from "next/image";
import { useTranslations } from "next-intl";
import { useToolCatalog } from "@/lib/useToolCatalog";
import ToolShell from "@/app/components/ToolShell";
import DropZone from "@/app/components/DropZone";
import { extractImages } from "@/lib/tools/extractImages";
import { downloadImageBlob } from "@/lib/downloadBlob";
import { Image as ImageIcon, Download, Loader2, Info, FileStack } from "lucide-react";

export default function ExtractImagesPage() {
  const t = useTranslations("ToolPages.extractImages");
  const tc = useTranslations("ToolCommon");
  const { title, pageDesc } = useToolCatalog("extract-images");
  
  const [file, setFile] = useState<File | null>(null);
  const [results, setResults] = useState<{ blob: Blob; name: string; page: number }[]>([]);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState("");

  const handleRun = async () => {
    if (!file) return;
    setProcessing(true);
    setResults([]);
    setError("");
    try {
      const images = await extractImages(file);
      if (images.length === 0) {
        setError(t("noImages"));
      } else {
        setResults(images);
      }
    } catch (err) {
      console.error(err);
      setError("An unexpected error occurred.");
    } finally {
      setProcessing(false);
    }
  };

  const handleDownloadAll = () => {
    results.forEach((img, idx) => {
      downloadImageBlob(img.blob, `extracted_${img.page}_${idx}.png`);
    });
  };

  return (
    <ToolShell title={title} description={pageDesc}>
      <div className="max-w-4xl mx-auto space-y-8 mt-2">
        {!file ? (
          <DropZone 
            onFiles={([f]) => {
              setFile(f);
              setResults([]);
              setError("");
            }} 
          />
        ) : (
          <div className="bg-white border-2 border-brand/10 rounded-3xl p-6 flex items-center justify-between shadow-sm">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-brand/10 rounded-2xl flex items-center justify-center text-brand">
                <FileStack className="w-6 h-6" />
              </div>
              <div className="min-w-0">
                <p className="text-gray-900 font-black text-sm truncate max-w-[200px] sm:max-w-sm">
                  {file.name}
                </p>
                <p className="text-gray-400 text-[10px] font-black uppercase tracking-widest">
                  {(file.size / 1024).toFixed(0)} KB
                </p>
              </div>
            </div>
            <button 
              onClick={() => { setFile(null); setResults([]); setError(""); }}
              className="text-gray-400 hover:text-red-500 p-2 transition-colors"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            </button>
          </div>
        )}

        {file && results.length === 0 && !processing && (
          <button
            onClick={handleRun}
            className="w-full bg-brand hover:bg-brand-dark text-white font-black py-5 rounded-3xl shadow-xl shadow-brand/20 transition-all hover:scale-[1.02] active:scale-95 flex items-center justify-center gap-3 text-lg"
          >
            <ImageIcon className="w-6 h-6" />
            {t("extractAction")}
          </button>
        )}

        {processing && (
          <div className="text-center py-12 space-y-4">
            <Loader2 className="w-12 h-12 text-brand animate-spin mx-auto" />
            <p className="text-gray-500 font-bold animate-pulse tracking-tight text-lg">
              {t("extracting")}
            </p>
          </div>
        )}

        {error && (
          <div className="bg-red-50 border border-red-100 rounded-2xl p-6 flex gap-4 animate-in fade-in duration-300">
            <div className="bg-red-100 p-2 rounded-xl h-fit">
              <Info className="w-4 h-4 text-red-600" />
            </div>
            <p className="text-sm font-bold text-red-900">{error}</p>
          </div>
        )}

        {results.length > 0 && (
          <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="flex items-center justify-between bg-white border border-gray-100 rounded-3xl p-6 shadow-sm">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-green-50 rounded-2xl flex items-center justify-center text-green-600">
                  <ImageIcon className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-gray-900 font-black text-xl">
                    {results.length} Images
                  </p>
                  <p className="text-gray-400 text-[10px] font-black uppercase tracking-widest leading-none mt-1">
                    Ready for download
                  </p>
                </div>
              </div>
              <button
                onClick={handleDownloadAll}
                className="bg-brand hover:bg-brand-dark text-white font-black px-6 py-3 rounded-2xl shadow-lg shadow-brand/20 transition-all hover:scale-105 active:scale-95 flex items-center gap-2"
              >
                <Download className="w-5 h-5" />
                {t("downloadAll", { count: results.length })}
              </button>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {results.map((img, idx) => (
                <div 
                  key={idx} 
                  className="group relative bg-white border border-gray-100 rounded-2xl overflow-hidden shadow-sm hover:shadow-xl transition-all cursor-pointer"
                  onClick={() => downloadImageBlob(img.blob, `extracted_${img.page}_${idx}.png`)}
                >
                  <div className="aspect-square bg-gray-50 relative overflow-hidden">
                    <NextImage
                      src={URL.createObjectURL(img.blob)}
                      alt={t("imageAlt", { index: idx + 1, page: img.page })}
                      fill
                      className="object-contain group-hover:scale-110 transition-transform duration-500"
                      sizes="(max-width: 768px) 50vw, 200px"
                      unoptimized
                    />
                  </div>
                  <div className="absolute inset-0 bg-brand/80 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center text-white gap-2">
                    <Download className="w-8 h-8" />
                    <span className="font-black text-[10px] uppercase tracking-widest">{tc("download")}</span>
                  </div>
                  <div className="absolute bottom-2 left-2 px-2 py-1 bg-black/60 backdrop-blur-sm rounded-lg text-[8px] font-black text-white uppercase tracking-tighter">
                    Page {img.page}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </ToolShell>
  );
}
