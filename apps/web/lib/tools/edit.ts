import type { Annotation } from "@gopdfjs/engine";
import { fileToBytes } from "@/lib/fileBytes";
import { getPdfEngine } from "@/lib/pdfEngine";

export type { Annotation };

export async function applyEdits(file: File, annotations: Annotation[]): Promise<Uint8Array> {
  const engine = await getPdfEngine();
  return engine.applyEdits(await fileToBytes(file), annotations);
}
