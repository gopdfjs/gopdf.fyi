import { createWorker } from "tesseract.js";
import { PDFDocument } from "pdf-lib";
import * as pdfjs from "pdfjs-dist";

// Initialize pdfjs worker
pdfjs.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjs.version}/pdf.worker.min.js`;

export async function ocrPdf(
  file: File, 
  lang: string = "eng",
  onProgress: (p: number) => void
): Promise<string> {
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjs.getDocument({ data: arrayBuffer }).promise;
  const numPages = pdf.numPages;
  let fullText = "";

  const worker = await createWorker(lang, 1, {
    logger: (m) => {
      if (m.status === "recognizing text") onProgress(m.progress);
    },
  });

  for (let i = 1; i <= numPages; i++) {
    const page = await pdf.getPage(i);
    const viewport = page.getViewport({ scale: 2.0 });
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d")!;
    canvas.height = viewport.height;
    canvas.width = viewport.width;

    await page.render({ canvasContext: context, viewport }).promise;
    const { data: { text } } = await worker.recognize(canvas);
    fullText += `--- Page ${i} ---\n${text}\n\n`;
  }

  await worker.terminate();
  return fullText;
}

export async function createSearchablePdf(file: File, text: string): Promise<Uint8Array> {
  // This is a simplified version that just appends text as a new page or metadata.
  // Real searchable PDF (sandwich) is complex in browser.
  // For now, we'll return a new PDF with the extracted text.
  const doc = await PDFDocument.create();
  const pages = text.split("--- Page");
  for (const pageText of pages) {
    if (!pageText.trim()) continue;
    const page = doc.addPage();
    page.drawText(pageText.trim(), { x: 50, y: page.getHeight() - 50, size: 10 });
  }
  return doc.save();
}
