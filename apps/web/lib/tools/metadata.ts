import { PDFDocument } from "pdf-lib";

export type PdfMetadata = {
  title: string;
  author: string;
  subject: string;
  keywords: string[];
};

export async function readPdfMetadata(bytes: Uint8Array): Promise<PdfMetadata> {
  const pdf = await PDFDocument.load(bytes);
  return {
    title: pdf.getTitle() ?? "",
    author: pdf.getAuthor() ?? "",
    subject: pdf.getSubject() ?? "",
    keywords: (pdf.getKeywords() ?? "").split(/\s+/).filter(Boolean),
  };
}

export async function writePdfMetadata(
  bytes: Uint8Array,
  metadata: PdfMetadata,
): Promise<Uint8Array> {
  const pdf = await PDFDocument.load(bytes);
  pdf.setTitle(metadata.title);
  pdf.setAuthor(metadata.author);
  pdf.setSubject(metadata.subject);
  pdf.setKeywords(metadata.keywords);
  return pdf.save();
}
