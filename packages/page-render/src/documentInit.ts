import type { DocumentInitParameters } from "pdfjs-dist/types/src/display/api";

/** pdf.js 5+ needs standard font files for reliable getTextContent(). */
export function defaultPdfDocumentInit(): Partial<DocumentInitParameters> {
  if (typeof window === "undefined") {
    return {};
  }

  return {
    standardFontDataUrl: `${window.location.origin}/pdfjs/standard_fonts/`,
  };
}

export function mergePdfDocumentInit(
  src: string | URL | ArrayBuffer | Uint8Array | DocumentInitParameters,
): DocumentInitParameters {
  const defaults = defaultPdfDocumentInit();

  if (typeof src === "string") {
    return { ...defaults, url: src };
  }
  if (src instanceof URL) {
    return { ...defaults, url: src.href };
  }
  if (src instanceof ArrayBuffer || ArrayBuffer.isView(src)) {
    return { ...defaults, data: src };
  }
  return { ...defaults, ...src };
}
