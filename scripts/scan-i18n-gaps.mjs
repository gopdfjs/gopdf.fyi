#!/usr/bin/env node
/** Scan locale JSON for missing keys referenced by tool slugs + HtmlPdfWorkbench. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const MESSAGES_DIR = path.join(ROOT, "apps/web/messages");
const TOOL_SLUG_REGISTRY = path.join(ROOT, "apps/web/lib/toolSlugRegistry.json");

const LOCALES = [
  "de", "en-CA", "en-GB", "en-US", "es", "fr", "ja", "ko", "ru", "zh-CN", "zh-TW",
];

/** Single source of truth: apps/web/lib/toolSlugRegistry.json (also used by toolSlugToMessageKey.ts). */
const TOOL_SLUG_TO_KEY = JSON.parse(fs.readFileSync(TOOL_SLUG_REGISTRY, "utf8"));

const WORKBENCH_KEYS = [
  "loadFile", "pageSize", "orientation", "portrait", "landscape", "margin",
  "marginNone", "marginNormal", "marginWide", "printHint", "print", "placeholder",
  "emptyPreview", "truncated", "converting", "convert", "download",
];

const SPECS_DIR = path.join(ROOT, ".claude/skills/i18n-sync/specs");

/** Every dot-path declared in i18n spec JSON must exist in all locale files. */
function collectSpecDotPaths() {
  const keys = new Set();
  if (!fs.existsSync(SPECS_DIR)) return keys;
  for (const file of fs.readdirSync(SPECS_DIR).filter((f) => f.endsWith(".json") && !f.startsWith("_"))) {
    const spec = JSON.parse(fs.readFileSync(path.join(SPECS_DIR, file), "utf8"));
    for (const block of Object.values(spec)) {
      if (block && typeof block === "object" && !Array.isArray(block)) {
        for (const dotPath of Object.keys(block)) keys.add(dotPath);
      }
    }
  }
  return keys;
}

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
for (const dotPath of collectSpecDotPaths()) {
  required.push(dotPath);
}

const requiredUnique = [...new Set(required)];

const report = {};
for (const locale of LOCALES) {
  const data = JSON.parse(fs.readFileSync(path.join(MESSAGES_DIR, `${locale}.json`), "utf8"));
  const miss = requiredUnique.filter((p) => get(data, p) === undefined);
  if (miss.length) report[locale] = miss;
}

if (Object.keys(report).length === 0) {
  console.log("OK — no missing keys");
} else {
  console.log(JSON.stringify(report, null, 2));
  process.exit(1);
}
