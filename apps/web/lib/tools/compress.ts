import type { CompressionLevel } from "@gopdfjs/engine";
import { fileToBytes } from "@/lib/fileBytes";
import { getPdfEngine } from "@/lib/pdfEngine";

export type CompressLevel = "low" | "med" | "high";

const LEVEL_MAP: Record<CompressLevel, CompressionLevel> = {
  low: "low",
  med: "recommended",
  high: "extreme",
};

export async function compressPdf(
  file: File,
  level: CompressLevel,
  onProgress?: (percent: number, step: string) => void,
): Promise<Uint8Array> {
  const engine = await getPdfEngine();
  return engine.compressPdf(await fileToBytes(file), LEVEL_MAP[level], (fraction) => {
    onProgress?.(fraction * 100, "Compressing...");
  });
}
