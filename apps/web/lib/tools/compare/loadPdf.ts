import { loadPdfFromFile, type PdfDocument } from "@gopdf/page-render";

/** Load PDF for compare; slice buffer so pdf.js worker transfer does not detach source. */
export async function loadComparePdf(file: File): Promise<PdfDocument> {
    return loadPdfFromFile(file);
}
