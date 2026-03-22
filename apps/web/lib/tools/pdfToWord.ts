import type { TextItem } from "pdfjs-dist/types/src/display/api";
import { Document, Paragraph, TextRun, Packer, PageBreak } from "docx";
import { readFileAsArrayBuffer } from "../readFile";

export async function pdfToWord(file: File): Promise<Blob> {
  const { pdfjs } = await import("../pdfWorker");

  const bytes = await readFileAsArrayBuffer(file);
  const pdf = await pdfjs.getDocument({ data: new Uint8Array(bytes.slice(0)) }).promise;

  const children: Paragraph[] = [];

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    
    // Attempt to group items by line (using transform[5] which is Y coordinate)
    const items = content.items.filter((item): item is TextItem => "str" in item);
    const lines: Record<number, TextItem[]> = {};
    
    items.forEach(item => {
      const y = Math.round(item.transform[5]);
      if (!lines[y]) lines[y] = [];
      lines[y].push(item);
    });

    // Sort lines by Y descending (top to bottom)
    const sortedY = Object.keys(lines).map(Number).sort((a, b) => b - a);
    
    sortedY.forEach(y => {
      const lineItems = lines[y].sort((a, b) => a.transform[4] - b.transform[4]); // Sort by X
      const lineStr = lineItems.map(item => item.str).join(" ");
      if (lineStr.trim()) {
        children.push(new Paragraph({
          children: [new TextRun({ text: lineStr, font: "Calibri", size: 22 })],
          spacing: { after: 120 },
        }));
      }
    });

    if (i < pdf.numPages) {
      children.push(new Paragraph({ children: [new PageBreak()] }));
    }
  }

  const doc = new Document({
    sections: [{
      properties: {},
      children: children,
    }],
  });

  return Packer.toBlob(doc);
}
