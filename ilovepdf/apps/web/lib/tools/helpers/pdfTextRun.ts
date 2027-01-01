/** Editable text run in PDF user space (origin bottom-left). */
export interface PdfTextRun {
  id: string;
  pageIndex: number;
  text: string;
  x: number;
  y: number;
  width: number;
  height: number;
  fontSize: number;
  fontName: string;
}
