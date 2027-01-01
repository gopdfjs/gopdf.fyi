import { getPdfEngine } from "@/lib/pdfEngine";

export const MARKDOWN_STYLE = `
    font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif;
    font-size: 15px; line-height: 1.6; color: #1f2328; word-wrap: break-word;
`;

export async function markdownToHtml(source: string): Promise<string> {
  const engine = await getPdfEngine();
  return engine.markdownToHtml(source);
}
