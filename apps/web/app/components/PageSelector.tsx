"use client";
import { useEffect, useState } from "react";
import { readFileAsArrayBuffer } from "@gopdf/browser-files";
import { pdfjs } from "@/lib/pdfWorker";
import PageThumbnail from "./PageThumbnail";
import { THUMB_CARD_ASPECT } from "./thumbnailLayout";

interface Props {
  file: File;
  selectedPages: number[];
  onTogglePage: (index: number) => void;
}

export default function PageSelector({ file, selectedPages, onTogglePage }: Props) {
  const [pdfBytes, setPdfBytes] = useState<Uint8Array | null>(null);
  const [numPages, setNumPages] = useState(0);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const buf = await readFileAsArrayBuffer(file);
      const bytes = new Uint8Array(buf);
      if (cancelled) return;
      setPdfBytes(bytes);
      const pdf = await pdfjs.getDocument({ data: bytes }).promise;
      if (!cancelled) setNumPages(pdf.numPages);
    })();
    return () => { cancelled = true; };
  }, [file]);

  if (!pdfBytes) {
    return (
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4 mt-6">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} style={THUMB_CARD_ASPECT} className="rounded-lg bg-gray-100 animate-pulse" />
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4 mt-6">
      {Array.from({ length: numPages }).map((_, i) => {
        const isSelected = selectedPages.includes(i);
        return (
          <button
            key={i}
            type="button"
            onClick={() => onTogglePage(i)}
            style={THUMB_CARD_ASPECT}
            className={`relative group bg-white border rounded-lg overflow-hidden transition-all text-left flex flex-col w-full
              ${isSelected ? "ring-2 ring-brand border-brand" : "hover:border-gray-400"}`}
          >
            <div className="flex-1 min-h-0 bg-gray-50 flex items-center justify-center overflow-hidden">
              <PageThumbnail pdfBytes={pdfBytes} pageIndex={i} width={120} />
            </div>
            <div className={`p-1.5 text-center text-[10px] font-bold shrink-0 ${isSelected ? "bg-brand text-white" : "bg-white text-gray-500"}`}>
              Page {i + 1}
            </div>
            {isSelected && (
              <div className="absolute top-1 right-1 w-5 h-5 bg-brand text-white rounded-full flex items-center justify-center shadow-sm">
                <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" />
                </svg>
              </div>
            )}
          </button>
        );
      })}
    </div>
  );
}
