import { PDFDocument } from "pdf-lib";
import { readFileAsArrayBuffer } from "../readFile";

/**
 * Re-saves the PDF. pdf-lib does not implement standard encryption/password
 * (`SaveOptions` has no password fields); a dedicated encrypting library would be needed for real protection.
 */
export async function protectPdf(file: File, _password: string): Promise<Uint8Array> {
  const bytes = await readFileAsArrayBuffer(file);
  const doc = await PDFDocument.load(bytes);
  return doc.save();
}
