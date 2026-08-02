import { fileToBytes } from "@/lib/fileBytes";
import { getPdfEngine } from "@/lib/pdfEngine";
import {
  extensionForFormat,
  mimeTypeForFormat,
  pagesToHtml,
  pagesToPlainText,
  pagesToRtf,
  TEXT_EXPORT_FORMAT,
  type ExtractedPageText,
  type TextExportFormat,
} from "./helpers/pdfToTextFormatters";

export {
  TEXT_EXPORT_FORMAT,
  extensionForFormat,
  mimeTypeForFormat,
  pagesToHtml,
  pagesToPlainText,
  pagesToRtf,
  type ExtractedPageText,
  type TextExportFormat,
};

export interface PdfToTextOptions {
  format: TextExportFormat;
  includeImagesInHtml?: boolean;
  renderScale?: number;
}

export interface PdfToTextResult {
  blob: Blob;
  previewText: string;
  pages: ExtractedPageText[];
}

export async function pdfToText(
  file: File,
  options: PdfToTextOptions,
  onProgress?: (current: number, total: number) => void,
): Promise<PdfToTextResult> {
  const engine = await getPdfEngine();
  const bytes = await fileToBytes(file);

  const previewText = await engine.pdfToText(bytes, { format: "txt" }, onProgress);
  const payload = await engine.pdfToText(
    bytes,
    {
      format: options.format,
      includeImagesInHtml: options.includeImagesInHtml,
      renderScale: options.renderScale,
    },
    onProgress,
  );

  return {
    blob: new Blob([payload], { type: mimeTypeForFormat(options.format) }),
    previewText,
    pages: [],
  };
}
