import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "happy-dom",
    globals: true,
    passWithNoTests: true,
  },
  resolve: {
    alias: {
      "@gopdf/page-render": path.resolve(__dirname, "src/__tests__/pdfjsForTests.ts"),
    },
  },
});
