import { fileToBytes } from "@/lib/fileBytes";
import { getPdfEngine } from "@/lib/pdfEngine";

export type PageNumberPosition =
  | "top-left"
  | "top-center"
  | "top-right"
  | "bottom-left"
  | "bottom-center"
  | "bottom-right";

export async function addPageNumbers(
  file: File,
  opts: {
    position: PageNumberPosition;
    startNumber: number;
    fontSize: number;
    prefix: string;
    suffix: string;
    color?: string;
  },
): Promise<Uint8Array> {
  const engine = await getPdfEngine();
  return engine.addPageNumbers(await fileToBytes(file), opts);
}
