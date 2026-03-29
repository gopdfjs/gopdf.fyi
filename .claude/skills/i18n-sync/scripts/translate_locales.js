#!/usr/bin/env node
/**
 * translate_locales.js — General-purpose i18n key injection tool
 *
 * Usage:
 *   node translate_locales.js <translations-spec.json>
 *
 * Spec format:
 *   A JSON object where each top-level key is a locale (or "*" for all locales),
 *   and the value is an object whose keys are dot-separated paths into the locale
 *   JSON file, and whose values are the translated strings.
 *
 * Example spec (save as e.g. .agents/skills/i18n-sync/pending/my-keys.json):
 * {
 *   "*": {
 *     "ToolPages.pdfToWord.convertingPage": "Processing page {current} of {total}..."
 *   },
 *   "de": {
 *     "ToolPages.pdfToWord.convertingPage": "Seite {current} von {total} wird verarbeitet..."
 *   },
 *   "zh-CN": {
 *     "ToolPages.pdfToWord.convertingPage": "正在处理第 {current} 页，共 {total} 页..."
 *   }
 * }
 *
 * Logic:
 *   - "*" entries are written to ALL locales as the default/fallback value.
 *   - Locale-specific entries (e.g. "de", "zh-CN") override the "*" default for that locale.
 *   - Keys are dot-separated paths, deeply merged (not overwritten) into the locale JSON.
 *
 * All 11 supported locales:
 *   de, en-CA, en-GB, en-US, es, fr, ja, ko, ru, zh-CN, zh-TW
 */

const fs = require('fs');
const path = require('path');

const MESSAGES_DIR = path.resolve(__dirname, '../../../../apps/web/messages');
const ALL_LOCALES = ['de', 'en-CA', 'en-GB', 'en-US', 'es', 'fr', 'ja', 'ko', 'ru', 'zh-CN', 'zh-TW'];

// ── Helpers ───────────────────────────────────────────────────────────────────

/** Deeply set a value at a dot-separated path inside an object. */
function setDeep(obj, dotPath, value) {
  const parts = dotPath.split('.');
  let cur = obj;
  for (let i = 0; i < parts.length - 1; i++) {
    if (!cur[parts[i]] || typeof cur[parts[i]] !== 'object') cur[parts[i]] = {};
    cur = cur[parts[i]];
  }
  cur[parts[parts.length - 1]] = value;
}

/** Load a locale JSON file, returning an empty object if it doesn't exist. */
function loadLocale(locale) {
  const filePath = path.join(MESSAGES_DIR, `${locale}.json`);
  if (!fs.existsSync(filePath)) {
    console.warn(`  ⚠  ${locale}.json not found — skipping`);
    return null;
  }
  return { filePath, data: JSON.parse(fs.readFileSync(filePath, 'utf8')) };
}

/** Write a locale JSON file with consistent formatting. */
function saveLocale(filePath, data) {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2) + '\n');
}

// ── Main ──────────────────────────────────────────────────────────────────────

const specPath = process.argv[2];
if (!specPath) {
  console.error('Usage: node translate_locales.js <translations-spec.json>');
  process.exit(1);
}

const spec = JSON.parse(fs.readFileSync(path.resolve(specPath), 'utf8'));
const defaults = spec['*'] ?? {};

let changed = 0;

for (const locale of ALL_LOCALES) {
  const result = loadLocale(locale);
  if (!result) continue;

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
