import { execFileSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';

// Keep the same extensionless module-name rule in CI and the local preflight.
export function sourceModuleCaseClashes(paths) {
  const stems = new Map();
  for (const path of paths) {
    const stem = path.replaceAll('\\','/').match(/^(.+)\.(?:tsx?|mjs|jsx?)$/)?.[1];
    if (!stem) continue;
    const key = stem.toLowerCase();
    if (!stems.has(key)) stems.set(key, new Set());
    stems.get(key).add(stem);
  }
  return [...stems.values()].filter(names => names.size > 1)
    .map(names => [...names].sort().join(' / ')).sort();
}

export function workingSourcePaths(folder = 'src') {
  return readdirSync(folder, { withFileTypes: true }).flatMap(entry => {
    const path = join(folder, entry.name);
    return entry.isDirectory() ? workingSourcePaths(path) : [path];
  });
}

// An insensitive filesystem may hide an offending tracked spelling. Read the
// exact index, not ls/find output, and include non-ignored new working files.
export function indexedSourcePaths() {
  const paths = execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard', '--', 'src'],
    { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 }).split('\0').filter(Boolean);
  if (!paths.length) throw new Error('No indexed source paths; run from a Git checkout at the repository root.');
  return paths;
}
