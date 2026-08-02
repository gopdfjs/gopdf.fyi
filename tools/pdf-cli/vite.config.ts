import { defineConfig } from "vite";
import { resolve } from "node:path";

const NODE_BUILTINS = [
  "node:child_process",
  "node:fs",
  "node:path",
  "node:url",
  "child_process",
  "fs",
  "path",
  "process",
  "url",
];

export default defineConfig({
  build: {
    lib: {
      entry: {
        cli: resolve(__dirname, "src/cli.ts"),
        diag: resolve(__dirname, "src/diag.ts"),
      },
      formats: ["es"],
      fileName: (_format, entryName) => `${entryName}.mjs`,
    },
    rollupOptions: {
      external: [...NODE_BUILTINS, "pdf-lib"],
    },
    target: "node18",
    outDir: "dist",
    minify: false,
    emptyOutDir: true,
  },
});
