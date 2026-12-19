import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

const rootDir = import.meta.dirname;

export default defineConfig(() => {
  return {
    build: { license: { fileName: 'third-party-licenses.md' } },
    plugins: [
      react(),
      tailwindcss(),
      // Keep reference attachments and superseded unverified art out of the build.
      {
        name: 'exclude-reference-and-unverified-art',
        apply: 'build',
        writeBundle(output): void {
          // Use the resolved directory actually written, including approved package variants.
          const outDir = output.dir ?? (output.file ? path.dirname(output.file) : undefined);
          if (!outDir) throw new Error('Build output directory is required for asset exclusion');
          for (const folder of ['aistudio', 'sprites', 'w17']) {
            fs.rmSync(path.resolve(rootDir, outDir, 'assets', folder), {recursive: true, force: true});
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(rootDir, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
