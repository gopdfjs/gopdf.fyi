import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";
import path from "node:path";
import * as pdfjsDist from "pdfjs-dist/legacy/build/pdf.mjs";

const require = createRequire(import.meta.url);

pdfjsDist.GlobalWorkerOptions.workerSrc = pathToFileURL(
  require.resolve("pdfjs-dist/legacy/build/pdf.worker.mjs"),
).href;

const fontDir = path.dirname(require.resolve("pdfjs-dist/standard_fonts/LiberationSans-Regular.ttf"));
const standardFontDataUrl = pathToFileURL(`${fontDir}/`).href;

const vitestDocumentInit = {
  standardFontDataUrl,
  // happy-dom cannot fetch file:// font assets; text extraction still works without faces.
  disableFontFace: true,
} as const;

function withStandardFonts(
  src: Parameters<typeof pdfjsDist.getDocument>[0],
): Parameters<typeof pdfjsDist.getDocument>[0] {
  if (typeof src === "object" && src !== null && !ArrayBuffer.isView(src) && !(src instanceof ArrayBuffer)) {
    return { ...vitestDocumentInit, ...src };
  }
  return { ...vitestDocumentInit, data: src as ArrayBuffer | Uint8Array };
}

/** Vitest-only pdf.js facade with legacy build + file:// assets for Node/happy-dom. */
export const pdfjs = {
  getDocument(src: Parameters<typeof pdfjsDist.getDocument>[0]) {
    return pdfjsDist.getDocument(withStandardFonts(src));
  },
  get OPS() {
    return pdfjsDist.OPS;
  },
} as typeof pdfjsDist;
