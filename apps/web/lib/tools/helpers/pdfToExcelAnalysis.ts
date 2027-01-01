import { fileToBytes } from "@/lib/fileBytes";
import { getPdfEngine } from "@/lib/pdfEngine";
import { exportTables } from "./pdfToExcel/buildWorkbook";
import { detectTablesFromFragments } from "./pdfToExcel/detectTables";
import type {
  AnalyzeProgress,
  DetectOptions,
  DetectedTable,
  ExportFormat,
  ExportOptions,
  PdfTableAnalysis,
  SheetMode,
  TextFragment,
} from "./pdfToExcel/types";

export type {
  DetectedTable,
  DetectOptions,
  ExportFormat,
  ExportOptions,
  PdfTableAnalysis,
  SheetMode,
  TextFragment,
};

export { exportTables, detectTablesFromFragments };
export { parseCellValue, mergeContinuationRows } from "./pdfToExcel/parseCellValue";

function runsToFragments(
  runs: Array<{ text: string; x: number; y: number; width: number }>,
): TextFragment[] {
  return runs
    .filter((run) => run.text.trim().length > 0)
    .map((run) => ({
      text: run.text.trim(),
      x: run.x,
      y: run.y,
      width: run.width,
    }));
}

/** Re-run detection from cached fragments (manual column boundary offsets). */
export function detectTablesFromPages(
  fragmentsByPage: TextFragment[][],
  options: DetectOptions = {},
): DetectedTable[] {
  const tables: DetectedTable[] = [];
  fragmentsByPage.forEach((fragments, pageIndex) => {
    tables.push(...detectTablesFromFragments(fragments, pageIndex, options));
  });
  return tables;
}

/** Extract positioned text and detect tables on every page. */
export async function analyzePdfTables(
  file: File,
  onProgress?: (progress: AnalyzeProgress) => void,
  options: DetectOptions = {},
): Promise<PdfTableAnalysis> {
  const engine = await getPdfEngine();
  const runs = await engine.extractPdfTextRuns(await fileToBytes(file), (current, total) => {
    onProgress?.({ current, total });
  });

  const pageCount = runs.length > 0 ? Math.max(...runs.map((r) => r.pageIndex)) + 1 : 0;
  const fragmentsByPage: TextFragment[][] = Array.from({ length: pageCount }, () => []);
  for (const run of runs) {
    fragmentsByPage[run.pageIndex].push(...runsToFragments([run]));
  }

  const tables = detectTablesFromPages(fragmentsByPage, options);
  return { tables, pageCount, fragmentsByPage };
}

/** Analyze PDF tables and export to Excel or CSV. */
export async function pdfToExcel(
  file: File,
  exportOptions: ExportOptions,
  onProgress?: (progress: AnalyzeProgress) => void,
  detectOptions: DetectOptions = {},
): Promise<{ blob: Blob; analysis: PdfTableAnalysis }> {
  const analysis = await analyzePdfTables(file, onProgress, detectOptions);
  const blob = await exportTables(analysis.tables, exportOptions);
  return { blob, analysis };
}
