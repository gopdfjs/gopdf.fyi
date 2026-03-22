import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig({
  build: {
    lib: {
      entry: resolve(__dirname, 'src/index.ts'),
      name: 'PdfCli',
      fileName: (format) => `index.${format === 'es' ? 'mjs' : 'cjs'}`,
      formats: ['es', 'cjs'],
    },
    rollupOptions: {
      external: ['fs', 'path', 'pdf-lib', 'url', 'process'],
    },
    target: 'node18',
    outDir: 'dist',
    minify: false,
    emptyOutDir: true
  }
});
