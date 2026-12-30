import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

export default defineConfig({
  root: import.meta.dirname, base: './', plugins: [react(), viteSingleFile()], worker: { format: 'es' }, logLevel: 'error',
  resolve: { alias: [{ find: /^(.*)\/edition\/(sim|ui)$/, replacement: '$1/edition/v2/$2' }] },
  build: { outDir: process.env.STAND_OUT, emptyOutDir: true, assetsInlineLimit: 100_000_000, cssCodeSplit: false, chunkSizeWarningLimit: 9000, minify: false },
});
