import type { RedactRegion } from "@gopdfjs/engine";
import type { PdfTextRun } from "./pdfTextRun";
import { fileToBytes } from "@/lib/fileBytes";
import { getPdfEngine } from "@/lib/pdfEngine";

export type RedactPatternKey = "ssn" | "creditCard" | "email";

export type RedactPatternDef = {
  key: RedactPatternKey;
  label: string;
  regex: RegExp;
};

/** Built-in sensitive-data patterns for search-and-redact. */
export const REDACT_PATTERNS: Record<RedactPatternKey, RedactPatternDef> = {
  ssn: {
    key: "ssn",
    label: "SSN",
    regex: /\b\d{3}-\d{2}-\d{4}\b/g,
  },
  creditCard: {
    key: "creditCard",
    label: "Credit card",
    regex: /\b(?:\d{4}[-\s]?){3}\d{4}\b/g,
  },
  email: {
    key: "email",
    label: "Email",
    regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g,
  },
};

export function matchAllPatterns(text: string, keys: RedactPatternKey[]): RegExpMatchArray[] {
  const matches: RegExpMatchArray[] = [];
  for (const key of keys) {
    const { regex } = REDACT_PATTERNS[key];
    regex.lastIndex = 0;
    for (const m of text.matchAll(regex)) {
      if (m.index !== undefined) matches.push(m);
    }
  }
  return matches;
}

const PATTERN_MATCH_PADDING_PT = 2;

type CharBox = {
  char: string;
  x: number;
  y: number;
  width: number;
  height: number;
};

function runsToCharBoxes(runs: PdfTextRun[]): CharBox[] {
  const boxes: CharBox[] = [];
  for (const run of runs) {
    const totalChars = run.text.length || 1;
    const charW = run.width / totalChars;
    let x = run.x;
    for (const ch of run.text) {
      boxes.push({ char: ch, x, y: run.y, width: charW, height: run.height });
      x += charW;
    }
  }
  return boxes;
}

function boxesToRegion(pageIndex: number, boxes: CharBox[], padding: number): RedactRegion | null {
  if (boxes.length === 0) return null;
  const x = Math.min(...boxes.map((b) => b.x)) - padding;
  const y = Math.min(...boxes.map((b) => b.y)) - padding;
  const right = Math.max(...boxes.map((b) => b.x + b.width)) + padding;
  const top = Math.max(...boxes.map((b) => b.y + b.height)) + padding;
  return {
    pageIndex,
    x,
    y,
    width: Math.max(1, right - x),
    height: Math.max(1, top - y),
  };
}

function findOnPage(runs: PdfTextRun[], pageIndex: number, patternKeys: RedactPatternKey[]): RedactRegion[] {
  const boxes = runsToCharBoxes(runs);
  const fullText = boxes.map((b) => b.char).join("");
  const matches = matchAllPatterns(fullText, patternKeys);
  const regions: RedactRegion[] = [];

  for (const match of matches) {
    if (match.index === undefined) continue;
    const start = match.index;
    const end = start + match[0].length;
    const slice = boxes.slice(start, end);
    const region = boxesToRegion(pageIndex, slice, PATTERN_MATCH_PADDING_PT);
    if (region) regions.push(region);
  }

  return regions;
}

/** Scan all pages for pattern matches via engine.extractPdfTextRuns. */
export async function findPatternRegions(
  file: File,
  patternKeys: RedactPatternKey[],
): Promise<RedactRegion[]> {
  if (patternKeys.length === 0) return [];
  const engine = await getPdfEngine();
  const runs = await engine.extractPdfTextRuns(await fileToBytes(file));
  const byPage = new Map<number, PdfTextRun[]>();
  for (const run of runs) {
    (byPage.get(run.pageIndex) ?? byPage.set(run.pageIndex, []).get(run.pageIndex)!).push(run);
  }

  const regions: RedactRegion[] = [];
  for (const [pageIndex, pageRuns] of byPage) {
    regions.push(...findOnPage(pageRuns, pageIndex, patternKeys));
  }
  return regions;
}
