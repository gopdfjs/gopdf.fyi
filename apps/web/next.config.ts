import path from "node:path";
import { fileURLToPath } from "node:url";
import createNextIntlPlugin from "next-intl/plugin";
import type { NextConfig } from "next";

const withNextIntl = createNextIntlPlugin("./i18n/request.ts");

const appDir = path.dirname(fileURLToPath(import.meta.url));
/** ws/prj — includes linked gopdfjs workspace packages outside ilovepdf repo */
const wsPrjRoot = path.resolve(appDir, "../../../..");

const nextConfig: NextConfig = {
  transpilePackages: [
    "react-pdf",
    "@gopdf/component",
    "@gopdfjs/engine",
    "@gopdfjs/adapter-browser",
  ],
  outputFileTracingRoot: wsPrjRoot,
  turbopack: {
    root: wsPrjRoot,
    resolveAlias: {
      canvas: path.join(appDir, "lib/canvas-stub.ts"),
    },
  },
};

export default withNextIntl(nextConfig);
