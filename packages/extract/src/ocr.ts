import { createWorker } from "tesseract.js";
import { pdfjs } from "@gopdf/page-render";

/** Runs OCR in the browser; requires client-side DOM for canvas rendering. */
export async function ocrPdf(
  file: File,
  lang: string = "eng",
  onProgress: (p: number) => void
): Promise<string> {
  const pdf = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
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
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    const ctx = canvas.getContext("2d")!;
    await page.render({ canvasContext: ctx, viewport, canvas }).promise;

    const {
      data: { text },
    } = await worker.recognize(canvas);
    fullText += text + "\n\n";
    onProgress(i / numPages);
  }

  await worker.terminate();
  return fullText.trim();
}
