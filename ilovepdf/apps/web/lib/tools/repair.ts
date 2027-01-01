import { fileToBytes } from "@/lib/fileBytes";
import { getPdfEngine } from "@/lib/pdfEngine";
import {
  buildRepairedZip,
  REPAIR_STRATEGY,
  type BatchRepairItemResult,
} from "./helpers/repairHelpers";

export type RepairPdfOptions = {
  password?: string;
};

export type ObjectScanResult = {
  objectsFound: number;
  objectsWithEndobj: number;
  orphanObjects: number;
  hasStartxref: boolean;
  fileSizeBytes: number;
};

export type RepairPdfResult = {
  bytes: Uint8Array;
  report: {
    strategy: string;
    scan: ObjectScanResult;
    inputPages: number | null;
    outputPages: number;
    warnings: string[];
    validated: boolean;
  };
};

export type { BatchRepairItemResult };
export { buildRepairedZip, REPAIR_STRATEGY };

export async function repairPdf(
  file: File,
  options?: RepairPdfOptions,
  onProgress?: (current: number, total: number) => void,
): Promise<RepairPdfResult> {
  const engine = await getPdfEngine();
  return engine.repairPdf(await fileToBytes(file), options, onProgress) as Promise<RepairPdfResult>;
}

export async function repairPdfBatch(
  files: File[],
  options?: RepairPdfOptions,
  onFileProgress?: (fileIndex: number, fileCount: number, fileName: string) => void,
  onPageProgress?: (current: number, total: number) => void,
) {
  const engine = await getPdfEngine();
  const inputs = await Promise.all(
    files.map(async (f) => ({ fileName: f.name, bytes: await fileToBytes(f) })),
  );
  return engine.repairPdfBatch(inputs, options, onFileProgress, onPageProgress);
}
