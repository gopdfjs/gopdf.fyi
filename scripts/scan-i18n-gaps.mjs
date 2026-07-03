#!/usr/bin/env node
/** Scan locale JSON for missing keys referenced by tool slugs + HtmlPdfWorkbench. */
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const MESSAGES_DIR = path.join(ROOT, "apps/web/messages");
const LOCALES = [
  "de", "en-CA", "en-GB", "en-US", "es", "fr", "ja", "ko", "ru", "zh-CN", "zh-TW",
];

const TOOL_SLUG_TO_KEY = {
  ocr: "ocr", edit: "edit", merge: "merge", split: "split", compress: "compress",
  rotate: "rotate", "pdf-to-jpg": "pdfToJpg", "jpg-to-pdf": "jpgToPdf",
  watermark: "watermark", protect: "protect", unlock: "unlock", organize: "organize",
  sign: "sign", "page-numbers": "pageNumbers", "pdf-to-word": "pdfToWord",
  crop: "crop", "header-footer": "headerFooter", "extract-images": "extractImages",
  "understand-pdf": "understandPdf", compare: "compare",
  "html-to-pdf": "htmlToPdf", "markdown-to-pdf": "markdownToPdf",
};

const WORKBENCH_KEYS = [
  "loadFile", "pageSize", "orientation", "portrait", "landscape", "margin",
  "marginNone", "marginNormal", "marginWide", "printHint", "print", "placeholder",
  "emptyPreview", "truncated", "converting", "convert", "download",
];

function get(obj, dotPath) {
  return dotPath.split(".").reduce((o, k) => (o == null ? undefined : o[k]), obj);
}

const required = [];
for (const key of new Set(Object.values(TOOL_SLUG_TO_KEY))) {
  for (const f of ["title", "homeDesc", "pageDesc"]) {
    required.push(`ToolsCatalog.${key}.${f}`);
  }
  required.push(`Tools.${key}`);
}
for (const tp of ["htmlToPdf", "markdownToPdf"]) {
  for (const k of WORKBENCH_KEYS) {
    required.push(`ToolPages.${tp}.${k}`);
  }
}

const report = {};
for (const locale of LOCALES) {
  const data = JSON.parse(fs.readFileSync(path.join(MESSAGES_DIR, `${locale}.json`), "utf8"));
  const miss = required.filter((p) => get(data, p) === undefined);
  if (miss.length) report[locale] = miss;
}

if (Object.keys(report).length === 0) {
  console.log("OK — no missing keys");
} else {
  console.log(JSON.stringify(report, null, 2));
  process.exit(1);
}
