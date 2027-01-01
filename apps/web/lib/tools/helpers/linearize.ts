import type { QpdfInstance } from "@neslinesli93/qpdf-wasm";

export type WebOptimizeErrorKind = "password" | "failed";

export interface WebOptimizeResult {
  bytes: Uint8Array;
  /** `/E` of the linearization dictionary: bytes a viewer needs to show page 1. */
  firstPageBytes: number;
}

export class QpdfError extends Error {
  constructor(readonly kind: WebOptimizeErrorKind) {
    super(kind);
    this.name = "QpdfError";
  }
}

/** qpdf exit codes: 0 success, 3 success with warnings. */
const QPDF_WARNINGS = 3;

interface WritableFs {
  writeFile(path: string, data: Uint8Array): void;
  readFile(path: string): Uint8Array;
}

/** Linearizes with one qpdf module instance. Use a fresh instance per call. */
export function linearizeWithQpdf(qpdf: QpdfInstance, input: Uint8Array): WebOptimizeResult {
  const fs = qpdf.FS as unknown as WritableFs;
  fs.writeFile("/in.pdf", input);

  const status = qpdf.callMain(["--linearize", "/in.pdf", "/out.pdf"]);
  if (status !== 0 && status !== QPDF_WARNINGS) {
    // Exit codes alone do not name the cause. Files that only restrict permissions linearize
    // fine, so a failure on an encrypted file means it needs a password to open.
    const encrypted = new TextDecoder("latin1").decode(input).includes("/Encrypt");
    throw new QpdfError(encrypted ? "password" : "failed");
  }
  if (qpdf.callMain(["--check-linearization", "/out.pdf"]) !== 0) throw new QpdfError("failed");

  const bytes = fs.readFile("/out.pdf");
  const head = new TextDecoder("latin1").decode(bytes.subarray(0, 1024));
  const firstPageBytes = Number(/\/Linearized\b[^>]*?\/E (\d+)/.exec(head)?.[1]);
  if (!firstPageBytes) throw new QpdfError("failed");

  return { bytes, firstPageBytes };
}
