import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';
import { defineConfig } from 'vite';

/**
 * Isolated Vite build config for exporting the standalone runnable Art Lab II preview.
 * Does NOT modify the canonical game build or vite.config.ts.
 */
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  publicDir: false,
  build: {
    outDir: 'dist-art-lab-export',
    emptyOutDir: true,
    rollupOptions: {
      input: path.resolve(__dirname, 'art-lab-standalone.html'),
    },
  },
});
