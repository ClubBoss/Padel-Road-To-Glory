import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import {execFileSync} from 'node:child_process';
import path from 'path';
import {defineConfig} from 'vite';
import {releaseDefine, releasePlugin} from './scripts/release-page.mjs';
import {releaseOfflinePlugin} from './scripts/release-offline.mjs';

const rootDir = import.meta.dirname;

// Only clean, packaged source earns an exact support identifier. The existing
// candidate seal independently verifies the packaged files against that checkout.
function builtCommit(command: 'build' | 'serve'): string {
  if (command !== 'build') return '';
  const git = (...args: string[]) => execFileSync('git', args, {
    cwd: rootDir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'],
  }).trim();
  try {
    if (git('status', '--porcelain', '--untracked-files=normal', '--', '.', ':(exclude)node_modules')) return '';
    const id = git('rev-parse', 'HEAD');
    return /^[0-9a-f]{40}$/.test(id) ? id : '';
  } catch { return ''; } // A source snapshot without Git is not a pinned candidate.
}

export default defineConfig(({command, mode}) => {
  // `--mode release` is the player's build: Career World at a short address. Every other mode is unchanged.
  const release = command === 'build' && mode === 'release';
  return {
    define: {__PADEL_ALPHA_ART_LOCAL__: 'false', __PADEL_BUILD_ID__: JSON.stringify(builtCommit(command)), ...(release ? releaseDefine : {})},
    build: { license: { fileName: 'third-party-licenses.md' } },
    plugins: [
      react(),
      tailwindcss(),
      release && releasePlugin(),
      release && releaseOfflinePlugin(),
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
