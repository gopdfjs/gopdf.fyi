import fs from "node:fs";
import path from "node:path";
import { ALL_LOCALES } from "./constants.js";

type JsonObject = Record<string, unknown>;
type Spec = Record<string, JsonObject>;

function setDeep(obj: JsonObject, dotPath: string, value: unknown): void {
  const parts = dotPath.split(".");
  let current: JsonObject = obj;
  for (let i = 0; i < parts.length - 1; i++) {
    if (!current[parts[i]] || typeof current[parts[i]] !== "object") {
      current[parts[i]] = {};
    }
    current = current[parts[i]] as JsonObject;
  }
  current[parts[parts.length - 1]] = value;
}

function loadLocale(
  messagesDir: string,
  locale: string,
): { filePath: string; data: JsonObject } | null {
  const filePath = path.join(messagesDir, `${locale}.json`);
  if (!fs.existsSync(filePath)) {
    console.warn(`  ⚠  ${locale}.json not found — skipping`);
    return null;
  }
  return { filePath, data: JSON.parse(fs.readFileSync(filePath, "utf8")) as JsonObject };
}

function saveLocale(filePath: string, data: JsonObject): void {
  fs.writeFileSync(filePath, `${JSON.stringify(data, null, 2)}\n`);
}

/** Merge translation spec JSON into all locale message files. */
export function runTranslate(specPath: string, messagesDir: string): void {
  if (!specPath) {
    throw new Error(
      "Usage: gopdf-locale translate <translations-spec.json> [--messages-dir=DIR]",
    );
  }

  const resolvedSpec = path.resolve(specPath);
  const spec = JSON.parse(fs.readFileSync(resolvedSpec, "utf8")) as Spec;
  const defaults = spec["*"] ?? {};

  let changed = 0;

  for (const locale of ALL_LOCALES) {
    const result = loadLocale(messagesDir, locale);
    if (!result) {
      continue;
    }

    const { filePath, data } = result;
    const overrides = spec[locale] ?? {};
    const merged = { ...defaults, ...overrides };

    if (Object.keys(merged).length === 0) {
      console.log(`  –  ${locale}.json  (no keys for this locale)`);
      continue;
    }

    for (const [dotPath, value] of Object.entries(merged)) {
      setDeep(data, dotPath, value);
    }

    saveLocale(filePath, data);
    console.log(`  ✓  ${locale}.json  (${Object.keys(merged).length} key(s) written)`);
    changed++;
  }

  console.log(`\nDone. Updated ${changed}/${ALL_LOCALES.length} locale files.`);
}
