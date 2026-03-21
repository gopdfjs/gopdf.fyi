import { readFileAsArrayBuffer } from "../readFile";

export async function pdfToWord(file: File): Promise<Blob> {
  const { pdfjs } = await import("../pdfWorker");
  const { Document, Paragraph, TextRun, Packer, HeadingLevel } = await import("docx");

  const bytes = await readFileAsArrayBuffer(file);
  const pdf = await pdfjs.getDocument({ data: new Uint8Array(bytes) }).promise;

  const sections: InstanceType<typeof Paragraph>[] = [];

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    const lines = content.items
      .filter((item): item is { str: string; transform: number[] } => "str" in item)
      .map((item) => item.str)
      .join(" ")
      .trim();

    if (i > 1) {
      sections.push(new Paragraph({ text: `— Page ${i} —`, heading: HeadingLevel.HEADING_2 }));
    }
    sections.push(new Paragraph({ children: [new TextRun(lines)] }));
  }

  const doc = new Document({ sections: [{ children: sections }] });
  return Packer.toBlob(doc);
}
