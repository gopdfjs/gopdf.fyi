import { PDFDocument } from "pdf-lib";
import { readFileAsArrayBuffer } from "../readFile";

export async function compressPdf(file: File): Promise<Uint8Array> {
  const bytes = await readFileAsArrayBuffer(file);
  const doc = await PDFDocument.load(bytes, { updateMetadata: false });
  return doc.save({ useObjectStreams: true, addDefaultPage: false });
}
