import * as pdfjs from "pdfjs-dist";

if (typeof globalThis.window !== "undefined") {
    pdfjs.GlobalWorkerOptions.workerSrc = new URL(
        "pdfjs-dist/build/pdf.worker.min.mjs",
        import.meta.url,
    ).toString();
}

export { pdfjs };
