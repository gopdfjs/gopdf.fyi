import { fileToBytes } from "@/lib/fileBytes";
import { getPdfEngine } from "@/lib/pdfEngine";
import { EPUB_DEVICE_PRESET, type EpubDevicePreset } from "./helpers/epubConstants";

export { EPUB_DEVICE_PRESET, type EpubDevicePreset };

export interface PdfToEpubOptions {
  metadata: { title: string; author: string };
  devicePreset?: EpubDevicePreset;
  coverImage?: Uint8Array;
}

export async function pdfToEpub(
  file: File,
  options: PdfToEpubOptions,
  onProgress?: (current: number, total: number) => void,
): Promise<Blob> {
  const engine = await getPdfEngine();
  return engine.pdfToEpub(await fileToBytes(file), options, onProgress);
}
