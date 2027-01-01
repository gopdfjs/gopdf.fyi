import { fileToBytes } from "@/lib/fileBytes";
import { QpdfError, type WebOptimizeResult } from "./helpers/linearize";
import type { LinearizeReply } from "./helpers/linearize.worker";

export { QpdfError };
export type { WebOptimizeResult };

/** Linearizes in a throwaway worker, so the qpdf heap is freed after each run. */
export async function optimizeForWeb(file: File): Promise<WebOptimizeResult> {
  const bytes = await fileToBytes(file);
  const worker = new Worker(new URL("./helpers/linearize.worker.ts", import.meta.url), { type: "module" });
  try {
    return await new Promise<WebOptimizeResult>((resolve, reject) => {
      worker.onmessage = ({ data }: MessageEvent<LinearizeReply>) =>
        data.ok ? resolve(data.result) : reject(new QpdfError(data.kind));
      worker.onerror = () => reject(new QpdfError("failed"));
      worker.postMessage(bytes, [bytes.buffer as ArrayBuffer]);
    });
  } finally {
    worker.terminate();
  }
}
