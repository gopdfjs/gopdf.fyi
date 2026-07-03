import type { TextItem } from "pdfjs-dist/types/src/display/api";
import { pdfjs } from "@gopdf/page-render";
import { TEXT_RUN_LINE_Y_TOLERANCE_PT } from "../textRuns";
import {
  TEXT_EXPORT_FORMAT,
  extensionForFormat,
  mimeTypeForFormat,
  pagesToHtml,
  pagesToPlainText,
  pagesToRtf,
  type ExtractedPageText,
  type TextExportFormat,
} from "./formatters";

export {
  TEXT_EXPORT_FORMAT,
  extensionForFormat,
  mimeTypeForFormat,
  pagesToHtml,
  pagesToPlainText,
  pagesToRtf,
  type ExtractedPageText,
  type TextExportFormat,
} from "./formatters";

export interface PdfToTextOptions {
  format: TextExportFormat;
  /** When true, embed rendered page images in HTML output. */
  includeImagesInHtml?: boolean;
  renderScale?: number;
}

export interface PdfToTextResult {
  blob: Blob;
  /** Plain-text preview for UI (always page-separated TXT). */
  previewText: string;
  pages: ExtractedPageText[];
}

function groupItemsIntoLines(items: TextItem[]): string[] {
  const lines: Array<{ y: number; parts: Array<{ x: number; text: string }> }> = [];

  for (const item of items) {
    if (!item.str.trim()) continue;
    const y = item.transform[5];
    const x = item.transform[4];
    const existing = lines.find((line) => Math.abs(line.y - y) <= TEXT_RUN_LINE_Y_TOLERANCE_PT);
    if (existing) {
      existing.parts.push({ x, text: item.str });
    } else {
      lines.push({ y, parts: [{ x, text: item.str }] });
    }
  }

  lines.sort((a, b) => b.y - a.y);
  return lines.map((line) => {
    line.parts.sort((a, b) => a.x - b.x);
    return line.parts.map((part) => part.text).join(" ").trim();
  }).filter(Boolean);
}

async function renderPageDataUrl(page: Awaited<ReturnType<Awaited<ReturnType<typeof pdfjs.getDocument>>["getPage"]>>, scale: number): Promise<string> {
  const viewport = page.getViewport({ scale });
  const canvas = document.createElement("canvas");
  canvas.width = viewport.width;
  canvas.height = viewport.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";
  await page.render({ canvasContext: ctx, viewport, canvas }).promise;
  return canvas.toDataURL("image/jpeg", 0.85);
}

/** Extract line-ordered text from every page of a PDF. */
export async function extractPdfPagesText(
  file: File,
  onProgress?: (current: number, total: number) => void,
): Promise<ExtractedPageText[]> {
  const pdf = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
  const pages: ExtractedPageText[] = [];

  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
    onProgress?.(pageNum, pdf.numPages);
    const page = await pdf.getPage(pageNum);
    const content = await page.getTextContent({ includeMarkedContent: false });
    const items = content.items.filter(
      (item): item is TextItem => "str" in item && item.str.trim().length > 0,
    );
    pages.push({ pageNumber: pageNum, lines: groupItemsIntoLines(items) });
  }

  return pages;
}

/** Extract PDF text and export as TXT, RTF, or sanitized HTML. */
export async function pdfToText(
  file: File,
  options: PdfToTextOptions,
  onProgress?: (current: number, total: number) => void,
): Promise<PdfToTextResult> {
  const pdf = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
  const pages: ExtractedPageText[] = [];
  const pageImages: string[] = [];
  const scale = options.renderScale ?? 1.5;

  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
    onProgress?.(pageNum, pdf.numPages);
    const page = await pdf.getPage(pageNum);
    const content = await page.getTextContent({ includeMarkedContent: false });
    const items = content.items.filter(
      (item): item is TextItem => "str" in item && item.str.trim().length > 0,
    );
    pages.push({ pageNumber: pageNum, lines: groupItemsIntoLines(items) });

    if (options.format === TEXT_EXPORT_FORMAT.HTML && options.includeImagesInHtml) {
      pageImages.push(await renderPageDataUrl(page, scale));
    }
  }

  const previewText = pagesToPlainText(pages);

  let payload: string;
  if (options.format === TEXT_EXPORT_FORMAT.RTF) {
    payload = pagesToRtf(pages);
  } else if (options.format === TEXT_EXPORT_FORMAT.HTML) {
    payload = pagesToHtml(pages, {
      title: file.name.replace(/\.pdf$/i, ""),
      includeImages: options.includeImagesInHtml,
      pageImages,
    });
  } else {
    payload = previewText;
  }

  return {
    blob: new Blob([payload], { type: mimeTypeForFormat(options.format) }),
    previewText,
    pages,
  };
}
