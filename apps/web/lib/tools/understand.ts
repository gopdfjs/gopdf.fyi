import { PDFDocument, PDFName, PDFDict, PDFStream, PDFRawStream } from "pdf-lib";
import { readFileAsArrayBuffer } from "@gopdf/pdf-lib";

export interface PdfAnalysisResult {
  fileName: string;
  fileSizeStr: string;
  pages: number;
  title: string;
  author: string;
  creator: string;
  producer: string;
  creationDate: string;
  modDate: string;
  page1Size: string;
  fontCount: number;
  formCount: number;
  imageCount: number;
  imageRawSizeMb: string;
  isEncrypted: boolean;
}

export async function analyzePdf(file: File): Promise<PdfAnalysisResult> {
  const bytes = await readFileAsArrayBuffer(file);
  const sizeMb = (file.size / 1024 / 1024).toFixed(2);
  const fileSizeStr = `${sizeMb} MB (${file.size.toLocaleString()} bytes)`;

  let doc: PDFDocument;
  let isEncrypted = false;
  try {
    doc = await PDFDocument.load(bytes, { updateMetadata: false });
  } catch (e: unknown) {
    if (e instanceof Error && e.message.includes('encrypted')) {
      isEncrypted = true;
      // We can't parse it fully without password, return partial result
      return {
        fileName: file.name,
        fileSizeStr,
        pages: 0, title: "", author: "", creator: "", producer: "", creationDate: "", modDate: "", page1Size: "", fontCount: 0, formCount: 0, imageCount: 0, imageRawSizeMb: "0",
        isEncrypted: true
      };
    }
    throw e;
  }

  let page1Size = "N/A";
  if (doc.getPageCount() > 0) {
    const page = doc.getPage(0);
    const { width, height } = page.getSize();
    page1Size = `${Math.round(width)}x${Math.round(height)} pt`;
  }

  let imageCount = 0;
  let formCount = 0;
  let fontCount = 0;
  let totalImageSize = 0;

  const objects = doc.context.enumerateIndirectObjects();
  for (const [, obj] of objects) {
    let dict: PDFDict | undefined;

    if (obj instanceof PDFDict) {
      dict = obj;
    } else if (obj instanceof PDFStream || obj instanceof PDFRawStream) {
      dict = (obj as unknown as { dict: PDFDict }).dict;
    }

    if (dict) {
      const type = dict.get(PDFName.of('Type'));
      const subtype = dict.get(PDFName.of('Subtype'));

      if (type === PDFName.of('Font')) {
        fontCount++;
      }

      if (subtype === PDFName.of('Image')) {
        imageCount++;
        if (obj instanceof PDFRawStream) {
          totalImageSize += obj.contents.length;
        }
      } else if (subtype === PDFName.of('Form')) {
        formCount++;
      }
    }
  }

  return {
    fileName: file.name,
    fileSizeStr,
    pages: doc.getPageCount(),
    title: doc.getTitle() || "N/A",
    author: doc.getAuthor() || "N/A",
    creator: doc.getCreator() || "N/A",
    producer: doc.getProducer() || "N/A",
    creationDate: doc.getCreationDate()?.toLocaleString() || "N/A",
    modDate: doc.getModificationDate()?.toLocaleString() || "N/A",
    page1Size,
    fontCount,
    formCount,
    imageCount,
    imageRawSizeMb: (totalImageSize / 1024 / 1024).toFixed(2),
    isEncrypted
  };
}
