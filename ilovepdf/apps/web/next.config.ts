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
    },
  },
};

export default withNextIntl(nextConfig);
