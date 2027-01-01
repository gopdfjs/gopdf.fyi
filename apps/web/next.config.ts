import path from "node:path";
import { fileURLToPath } from "node:url";
import createNextIntlPlugin from "next-intl/plugin";
import type { NextConfig } from "next";

const withNextIntl = createNextIntlPlugin("./i18n/request.ts");

const appDir = path.dirname(fileURLToPath(import.meta.url));
/** Monorepo root (ilovepdf) — for output file tracing in apps/web */
const monorepoRoot = path.resolve(appDir, "../..");

const nextConfig: NextConfig = {
  transpilePackages: [
    "react-pdf",
    "@gopdf/component",
    "@gopdfjs/engine",
    "@gopdfjs/adapter-browser",
  ],
  outputFileTracingRoot: monorepoRoot,
  turbopack: {
    resolveAlias: {
      canvas: path.join(appDir, "lib/canvas-stub.ts"),
      // Upstream @gopdfjs/*@0.1.0 ship dist/ only while declaring exports["."].development -> ./src/index.ts.
      "@gopdfjs/engine": "./node_modules/@gopdfjs/engine/dist/index.js",
      "@gopdfjs/adapter-browser": "./node_modules/@gopdfjs/adapter-browser/dist/index.js",
      // unzipper (via exceljs) requires this only inside Open.s3_v3, which we never call.
      "@aws-sdk/client-s3": "./lib/canvas-stub.ts",
      // The qpdf-wasm Emscripten glue requires these in its Node-only branch.
      fs: { browser: "./lib/canvas-stub.ts" },
      path: { browser: "./lib/canvas-stub.ts" },
    },
  },
};

export default withNextIntl(nextConfig);
