/** Maps URL segment under `/tools/[slug]` to `ToolsCatalog` message keys (camelCase). */
export const TOOL_SLUG_TO_MESSAGE_KEY: Record<string, string> = {
  ocr: "ocr",
  edit: "edit",
  merge: "merge",
  split: "split",
  compress: "compress",
  rotate: "rotate",
  "pdf-to-jpg": "pdfToJpg",
  "jpg-to-pdf": "jpgToPdf",
  watermark: "watermark",
  protect: "protect",
  unlock: "unlock",
  organize: "organize",
  sign: "sign",
  "page-numbers": "pageNumbers",
  "pdf-to-word": "pdfToWord",
  "pdf-to-excel": "pdfToExcel",
  "pdf-to-ppt": "pdfToPpt",
  crop: "crop",
  "header-footer": "headerFooter",
  "extract-images": "extractImages",
  "understand-pdf": "understandPdf",
  compare: "compare",
  "html-to-pdf": "htmlToPdf",
  "markdown-to-pdf": "markdownToPdf",
};

export function getToolCatalogKey(slug: string): string {
  const key = TOOL_SLUG_TO_MESSAGE_KEY[slug];
  if (!key) {
    throw new Error(`No ToolsCatalog mapping for tools slug: ${slug}`);
  }
  return key;
}
