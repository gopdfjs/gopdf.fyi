import { fileToBytes } from "@/lib/fileBytes";
import { getPdfEngine } from "@/lib/pdfEngine";
import { buildNativeTextEdit, type NativeTextEdit } from "./helpers/nativeTextEditHelpers";

export { buildNativeTextEdit, type NativeTextEdit };

export async function applyNativeTextEdits(
  file: File,
  edits: NativeTextEdit[],
): Promise<Uint8Array> {
  const engine = await getPdfEngine();
  return engine.applyNativeTextEdits(await fileToBytes(file), edits);
}
