import type * as PdfJs from "pdfjs-dist";
import { mergePdfDocumentInit } from "./documentInit";

let pdfjsInstance: typeof PdfJs | null = null;
let pdfjsLoad: Promise<typeof PdfJs> | null = null;

/** Load pdf.js once in the browser; never imports pdfjs-dist during SSR module evaluation. */
export async function getPdfjs(): Promise<typeof PdfJs> {
    if (typeof window === "undefined") {
        throw new Error("pdf.js requires a browser environment");
    }
    if (pdfjsInstance) return pdfjsInstance;
    pdfjsLoad ??= import("pdfjs-dist").then((mod) => {
        mod.GlobalWorkerOptions.workerSrc = new URL(
            "pdfjs-dist/build/pdf.worker.min.mjs",
            import.meta.url,
        ).toString();
        pdfjsInstance = mod;
        return mod;
    });
    return pdfjsLoad;
}

/** Lazy facade — existing call sites use `await pdfjs.getDocument(...).promise`. */
export const pdfjs = {
    getDocument(...args: Parameters<typeof PdfJs.getDocument>) {
        const src = args[0];
        if (src === undefined) {
            throw new Error("getDocument requires a source");
        }
        return {
            promise: getPdfjs().then((mod) =>
                mod.getDocument(mergePdfDocumentInit(src)).promise,
            ),
        };
    },
    get OPS() {
        if (!pdfjsInstance) {
            throw new Error("pdf.js OPS is available after the first getDocument call");
        }
        return pdfjsInstance.OPS;
    },
} as typeof PdfJs;
