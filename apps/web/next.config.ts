import createNextIntlPlugin from 'next-intl/plugin';
import type { NextConfig } from "next";

const withNextIntl = createNextIntlPlugin(
  './i18n/request.ts'
);

const nextConfig: NextConfig = {
  transpilePackages: [
    "react-pdf",
    "pdfjs-dist",
    "@gopdf/component",
    "@gopdf/annotate",
    "@gopdf/author",
    "@gopdf/browser-files",
    "@gopdf/diff",
    "@gopdf/document",
    "@gopdf/extract",
    "@gopdf/redact",
    "@gopdf/repair",
    "@gopdf/grayscale",
    "@gopdf/inspect",
    "@gopdf/page-render",
    "@gopdf/shrink",
  ],
  turbopack: {
    resolveAlias: {
      canvas: "./lib/canvas-stub.ts",
    },
  },
};

export default withNextIntl(nextConfig);
