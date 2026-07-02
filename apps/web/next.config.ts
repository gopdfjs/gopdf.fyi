import createNextIntlPlugin from 'next-intl/plugin';
import type { NextConfig } from "next";

const withNextIntl = createNextIntlPlugin(
  './i18n/request.ts'
);

const nextConfig: NextConfig = {
  transpilePackages: ["react-pdf", "pdfjs-dist", "@gopdf/ui", "@gopdf/compare"],
  turbopack: {
    resolveAlias: {
      canvas: "./lib/canvas-stub.ts",
    },
  },
};

export default withNextIntl(nextConfig);
