import type { CompareSession, TextChangeItem, TextDiffResult } from "@gopdfjs/engine";
import { fileToBytes } from "@/lib/fileBytes";
import { getPdfEngine } from "@/lib/pdfEngine";
import { cloneCanvas } from "../helpers/cloneCanvas";

export type { CompareSession, TextChangeItem, TextDiffResult };
export { cloneCanvas };

export async function openCompareSession(fileA: File, fileB: File): Promise<CompareSession> {
  const engine = await getPdfEngine();
  const [bytesA, bytesB] = await Promise.all([fileToBytes(fileA), fileToBytes(fileB)]);
  return engine.createCompareSession(bytesA, bytesB);
}
