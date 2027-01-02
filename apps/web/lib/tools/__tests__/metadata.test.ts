import { describe, expect, it } from "vitest";
import { PDFDocument } from "pdf-lib";
import { readPdfMetadata, writePdfMetadata } from "../metadata";

describe("PDF metadata", () => {
  it("writes and reads Unicode standard fields and keywords", async () => {
    const source = await PDFDocument.create();
    source.addPage();
    const output = await writePdfMetadata(await source.save(), {
      title: "Résumé 東京",
      author: "Zoë",
      subject: "测试",
      keywords: ["café", "例子"],
    });

    expect(await readPdfMetadata(output)).toEqual({
      title: "Résumé 東京",
      author: "Zoë",
      subject: "测试",
      keywords: ["café", "例子"],
    });
    expect((await PDFDocument.load(output)).getPageCount()).toBe(1);
  });

  it("can clear standard fields", async () => {
    const source = await PDFDocument.create();
    source.setTitle("Existing");
    source.setKeywords(["old"]);
    const output = await writePdfMetadata(await source.save(), {
      title: "",
      author: "",
      subject: "",
      keywords: [],
    });

    expect(await readPdfMetadata(output)).toEqual({
      title: "",
      author: "",
      subject: "",
      keywords: [],
    });
  });
});
