import { createEngine } from "@gopdfjs/engine";
import { createBrowserAdapter } from "@gopdfjs/adapter-browser";
import type { Gopdf } from "@gopdfjs/engine";

let enginePromise: Promise<Gopdf> | null = null;

/** Lazy singleton — browser adapter + unified GoPDF facade (RFC 0077). */
export function getPdfEngine(): Promise<Gopdf> {
  if (typeof window === "undefined") {
    return new Promise(() => {});
  }
  enginePromise ??= createBrowserAdapter().then((adapter) => createEngine(adapter));
  return enginePromise;
}
