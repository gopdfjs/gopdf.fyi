import { PDFDocument } from "pdf-lib";
import { readFileAsArrayBuffer } from "../readFile";

/**
 * Loads encrypted PDFs with encryption ignored and re-saves (typically viewable without password).
 * pdf-lib `LoadOptions` has no `password` field; it cannot verify the user-supplied password.
 */
export async function unlockPdf(file: File, _password: string): Promise<Uint8Array> {
  const bytes = await readFileAsArrayBuffer(file);
  const doc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  return doc.save();
}
