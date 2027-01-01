import createQpdf, { type QpdfInstance } from "@neslinesli93/qpdf-wasm";
import { linearizeWithQpdf, QpdfError, type WebOptimizeErrorKind, type WebOptimizeResult } from "./linearize";

export type LinearizeReply =
  | { ok: true; result: WebOptimizeResult }
  | { ok: false; kind: WebOptimizeErrorKind };

const scope = self as unknown as {
  onmessage: ((event: MessageEvent<Uint8Array>) => void) | null;
  postMessage(message: LinearizeReply, transfer?: Transferable[]): void;
};

scope.onmessage = async ({ data }) => {
  try {
    const load = createQpdf as unknown as (options: object) => Promise<QpdfInstance>;
    const qpdf = await load({
      locateFile: () => new URL("@neslinesli93/qpdf-wasm/dist/qpdf.wasm", import.meta.url).href,
    });
    const result = linearizeWithQpdf(qpdf, data);
    scope.postMessage({ ok: true, result }, [result.bytes.buffer as ArrayBuffer]);
  } catch (error) {
    scope.postMessage({ ok: false, kind: error instanceof QpdfError ? error.kind : "failed" });
  }
};
