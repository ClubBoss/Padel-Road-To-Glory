#!/usr/bin/env node
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, statSync } from 'node:fs';
import { isAbsolute, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { performance } from 'node:perf_hooks';
import { indexedSourcePaths, sourceModuleCaseClashes, workingSourcePaths } from './module-name-case.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const cli = 'node_modules/vitest/vitest.mjs';
const requested = process.argv.slice(2);
const start = performance.now();
const portable = path => path.replaceAll('\\', '/');
const run = (args, capture = false) => {
  const out = spawnSync(process.execPath, args, {
    cwd: root, encoding: 'utf8', stdio: capture ? 'pipe' : 'inherit',
    maxBuffer: 16 * 1024 * 1024,
  });
  if (out.error) throw out.error;
  if (out.status !== 0) throw new Error(out.stderr || out.stdout || `${args[0]} failed (${out.signal || out.status})`);
  return out.stdout;
};

try {
  if (!requested.length) throw new Error('Usage: node scripts/ci/preflight.mjs <exact test file> [<exact test file> ...]');
  process.chdir(root);
  const selected = [...new Set(requested.map(input => {
    const file = portable(relative(root, resolve(root, input)));
    if (input.startsWith('-') || isAbsolute(input) || file.startsWith('../') ||
        file.includes(':') || !existsSync(file) || !statSync(file).isFile()) {
      throw new Error(`Select an exact repository-relative test file, not a filter, flag or directory: ${input}`);
    }
    return file;
  }))].sort();

  assert.deepEqual(sourceModuleCaseClashes([...indexedSourcePaths(), ...workingSourcePaths()]), [],
    'Case-colliding source modules in the index or working files; use distinct module names.');
  console.log('PASS: indexed + working source module names');
  if (!existsSync(cli) || !existsSync('node_modules/typescript/bin/tsc')) {
    throw new Error('Install the existing frozen-lockfile dependencies before running preflight.');
  }
  // A successful partial filter is not proof that every requested file ran.
  // Keep --json last: Vitest accepts an optional output filename after it.
  const rows = JSON.parse(run([cli, 'list', ...selected, '--filesOnly', '--json'], true));
  const discovered = [...new Set(rows.map(row => portable(relative(root, row.file))))].sort();
  assert.deepEqual(discovered, selected, 'Vitest discovery does not exactly match the requested files.');
  console.log(`Running selected files only (normal test timeouts and skips):\n${selected.join('\n')}`);
  run([cli, 'run', '--testTimeout=30000', ...selected]);
  // This is the existing full static lint, including strict TypeScript checks.
  run(['scripts/lint-static.mjs']);
  console.log(`LOCAL PREFLIGHT PASS in ${((performance.now()-start)/1000).toFixed(1)}s. Selected files + static checks ONLY; full CI remains required.`);
} catch (error) {
  console.error(`LOCAL PREFLIGHT FAILED: ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
}
