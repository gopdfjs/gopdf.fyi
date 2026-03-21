import { PDFDocument } from "pdf-lib";
import { readFileAsArrayBuffer } from "../readFile";

export async function unlockPdf(file: File, password: string): Promise<Uint8Array> {
  const bytes = await readFileAsArrayBuffer(file);
  const doc = await PDFDocument.load(bytes, { password });
  return doc.save();
}
