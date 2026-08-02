import createDOMPurify from "dompurify";
import type { HtmlToPdfOptions, HtmlToPdfResult } from "@gopdfjs/engine";
import { getPdfEngine } from "@/lib/pdfEngine";

export type PageSize = HtmlToPdfOptions["pageSize"];
export type Orientation = HtmlToPdfOptions["orientation"];
export type MarginPreset = HtmlToPdfOptions["margin"];

export type { HtmlToPdfOptions, HtmlToPdfResult };

export const DEFAULT_OPTIONS: HtmlToPdfOptions = {
  pageSize: "a4",
  orientation: "portrait",
  margin: "normal",
  background: true,
};

export const MAX_PAGES = 50;

const SANITIZE_CONFIG = {
  FORBID_TAGS: ["script", "iframe", "object", "embed", "form", "base", "meta", "link"],
  FORBID_ATTR: ["srcset"],
  USE_PROFILES: { html: true, svg: true },
};

let purifyInstance: ReturnType<typeof createDOMPurify> | null = null;

function getPurify() {
  if (typeof window === "undefined") {
    throw new Error("sanitizeHtml requires a browser DOM");
  }
  purifyInstance ??= createDOMPurify(window);
  return purifyInstance;
}

export function sanitizeHtml(source: string): string {
  return getPurify().sanitize(source, SANITIZE_CONFIG);
}

export async function htmlToPdf(
  html: string,
  options: HtmlToPdfOptions = DEFAULT_OPTIONS,
  onProgress?: (percent: number, step: string) => void,
): Promise<HtmlToPdfResult> {
  const engine = await getPdfEngine();
  return engine.htmlToPdf(html, options, onProgress);
}
