// Bun preload for headless QA scripts: Vite's import.meta.glob does not exist outside Vite.
// Asset URL globs resolve to empty maps; nothing else in the source is changed.
// Usage: bun --preload ./scripts/qa/vite-glob-shim.ts scripts/qa/<script>.ts
import { plugin } from 'bun';

plugin({
  name: 'vite-import-meta-glob-shim',
  setup(build) {
    build.onLoad({ filter: /\/src\/.*\.tsx?$/ }, async (args) => {
      const text = await Bun.file(args.path).text();
      return {
        contents: text.replace(/import\.meta\.glob\(/g, '((..._glob: unknown[]) => ({}))('),
        loader: args.path.endsWith('.tsx') ? 'tsx' : 'ts',
      };
    });
  },
});
