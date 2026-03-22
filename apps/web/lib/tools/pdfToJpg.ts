import { readFileAsArrayBuffer } from "@gopdf/pdf-lib";

export async function pdfToImages(
  file: File,
  quality = 0.92,
  scale = 2
): Promise<{ blob: Blob; page: number }[]> {
  const { pdfjs } = await import("../pdfWorker");
  const bytes = await readFileAsArrayBuffer(file);
  const pdf = await pdfjs.getDocument({ data: new Uint8Array(bytes.slice(0)) }).promise;
  const results: { blob: Blob; page: number }[] = [];

  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const viewport = page.getViewport({ scale });
    const canvas = document.createElement("canvas");
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    const ctx = canvas.getContext("2d")!;
    await page.render({ canvas, canvasContext: ctx, viewport }).promise;
    const blob = await new Promise<Blob>((res) =>
      canvas.toBlob((b) => res(b!), "image/jpeg", quality)
    );
    results.push({ blob, page: i });
  }
  return results;
}
