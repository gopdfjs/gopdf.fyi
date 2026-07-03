import { describe, it, expect } from "vitest";
import {
  pagesToHtml,
  pagesToPlainText,
  pagesToRtf,
  sanitizeHtml,
} from "../pdfToText/formatters";

describe("pdfToText formatters", () => {
  const pages = [
    { pageNumber: 1, lines: ["Line one", "Line two"] },
    { pageNumber: 2, lines: ["Second page"] },
  ];

  it("builds plain text with page separators", () => {
    const text = pagesToPlainText(pages);
    expect(text).toContain("--- Page 1 ---");
    expect(text).toContain("Line one");
    expect(text).toContain("--- Page 2 ---");
  });

  it("builds valid RTF with escaped braces", () => {
    const rtf = pagesToRtf([{ pageNumber: 1, lines: ["Brace {test}"] }]);
    expect(rtf.startsWith("{\\rtf1")).toBe(true);
    expect(rtf).toContain("\\{test\\}");
  });

  it("escapes and sanitizes dangerous text in HTML output", () => {
    const html = pagesToHtml([{ pageNumber: 1, lines: ["<script>alert(1)</script>"] }], {
      title: "Sample",
    });
    expect(html).not.toContain("<script>");
    const clean = sanitizeHtml(html);
    expect(clean).not.toContain("<script>");
    expect(clean).toContain("alert(1)");
  });
});
