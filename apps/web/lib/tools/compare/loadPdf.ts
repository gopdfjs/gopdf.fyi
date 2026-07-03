import type { ComparePdfDocument } from "@gopdf/compare";

/** Load PDF for compare; slice buffer so pdf.js worker transfer does not detach source. */
export async function loadComparePdf(file: File): Promise<ComparePdfDocument> {
    const bytes = await file.arrayBuffer();
    const { pdfjs } = await import("../../pdfWorker");
    const doc = await pdfjs.getDocument({ data: new Uint8Array(bytes.slice(0)) }).promise;
    return doc as unknown as ComparePdfDocument;
}
