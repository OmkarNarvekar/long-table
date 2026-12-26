import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';

// `npm run build` makes one self-contained HTML file: fonts, styles, the game and its worker inlined.
// `--mode v2` builds the second edition: every import of src/edition/{sim,ui} is answered by src/edition/v2 instead.
export default defineConfig(({ mode }) => ({
  base: './',
  plugins: [react(), viteSingleFile()],
  worker: { format: 'es' as const },
  resolve: { alias: mode === 'v2' ? [{ find: /^(.*)\/edition\/(sim|ui)$/, replacement: '$1/edition/v2/$2' }] : [] },
  build: { outDir: mode === 'v2' ? 'dist-v2' : 'dist', target: ['es2020', 'safari14'], assetsInlineLimit: 100_000_000, cssCodeSplit: false, chunkSizeWarningLimit: 6000 },
}));
