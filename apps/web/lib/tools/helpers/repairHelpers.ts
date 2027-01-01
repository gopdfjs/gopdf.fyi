import JSZip from "jszip";

export const REPAIR_STRATEGY = {
  PDF_LIB_REBUILD: "pdf-lib-rebuild",
  XREF_SURGERY_REBUILD: "xref-surgery-rebuild",
  PDFJS_RASTER_REBUILD: "pdfjs-raster-rebuild",
  FAILED: "failed",
} as const;

export type BatchRepairItemResult = {
  fileName: string;
  ok: boolean;
  result?: {
    bytes: Uint8Array;
    report: { strategy: string; inputPages: number | null; outputPages: number; warnings: string[]; validated: boolean };
  };
  errorMessage?: string;
};

/** Zip successful batch repair outputs; skips failed items. */
export async function buildRepairedZip(items: BatchRepairItemResult[]): Promise<Uint8Array> {
  const zip = new JSZip();
  for (const item of items) {
    if (!item.ok || !item.result) continue;
    const name = item.fileName.replace(/\.pdf$/i, "-repaired.pdf");
    zip.file(name, item.result.bytes);
  }
  return zip.generateAsync({ type: "uint8array" });
}
