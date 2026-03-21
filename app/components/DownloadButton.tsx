"use client";
import { downloadBlob } from "@/lib/downloadBlob";

interface Props {
  data: Uint8Array | null;
  filename: string;
  label?: string;
  processing?: boolean;
}

export default function DownloadButton({ data, filename, label = "Download", processing }: Props) {
  return (
    <button
      disabled={!data || processing}
      onClick={() => data && downloadBlob(data, filename)}
      className="w-full bg-[#f97316] hover:bg-[#ea580c] disabled:bg-gray-300 disabled:cursor-not-allowed
        text-white font-semibold py-3 px-6 rounded-xl transition-colors flex items-center justify-center gap-2"
    >
      {processing ? (
        <>
          <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
          Processing…
        </>
      ) : (
        <>
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
          </svg>
          {label}
        </>
      )}
    </button>
  );
}
