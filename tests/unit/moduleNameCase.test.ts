import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';

/** macOS and Windows see `Album.tsx` and `album.ts` as the same import path; Linux CI does not. */
function clashes(folder: string): string[] {
  const seen = new Map<string, string>();
  const found: string[] = [];
  for (const entry of readdirSync(folder, { withFileTypes: true })) {
    if (entry.isDirectory()) { found.push(...clashes(join(folder, entry.name))); continue; }
    const name = entry.name.match(/^(.+)\.(?:tsx?|mjs|jsx?)$/)?.[1];
    if (!name) continue;
    const before = seen.get(name.toLowerCase());
    if (before && before !== name) found.push(join(folder, `${before} / ${name}`));
    seen.set(name.toLowerCase(), name);
  }
  return found;
}

it('has no source modules whose import paths differ only by letter case', () => {
  expect(clashes('src')).toEqual([]);
});
