import { defineConfig } from "vite";
import { resolve } from "node:path";

const NODE_BUILTINS = [
  "node:child_process",
  "node:fs",
  "node:os",
  "node:path",
  "node:url",
  "child_process",
  "fs",
  "os",
  "path",
  "process",
  "url",
];

export default defineConfig({
  build: {
    lib: {
      entry: resolve(__dirname, "src/cli.ts"),
      formats: ["es"],
      fileName: () => "cli.mjs",
    },
    rollupOptions: {
      external: NODE_BUILTINS,
    },
    target: "node18",
    outDir: "dist",
    minify: false,
    emptyOutDir: true,
  },
});
