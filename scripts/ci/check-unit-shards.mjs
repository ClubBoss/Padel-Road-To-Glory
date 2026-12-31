import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { relative } from 'node:path';

// Run from the repository root after bun install. Discovery only; no test
// executes and no report or timing cache feeds the production/CI gates.
const daily = 'src/experimental/careerWorld/daily.test.tsx';
const cli = 'node_modules/vitest/vitest.mjs';
const list = args => {
  const out = spawnSync(process.execPath, [cli, 'list', '--filesOnly', '--json', ...args], {encoding:'utf8'});
  if (out.status !== 0) throw new Error(out.stderr || out.stdout || 'Vitest discovery failed');
  const rows = JSON.parse(out.stdout.split('\n').filter(line => !line.startsWith('CI unit shard plan: ')).join('\n'));
  return rows.map(row => (row.projectName ?? '') + '\0' + relative(process.cwd(), row.file).replaceAll('\\','/')).sort();
};
const full = list([]);
const ordinary = list(['--exclude',daily]);
const separated = full.filter(key => key.endsWith('\0'+daily));
assert.equal(separated.length, 1, 'The separate daily-career file was not discovered exactly once');
assert.deepEqual([...ordinary,...separated].sort(), full, 'Daily-career separation changed coverage');
const shards = Array.from({length:6}, (_, i) => list(['--config','scripts/ci/vitest.config.mjs','--exclude',daily,`--shard=${i+1}/6`]));
assert.equal(new Set(shards.flat()).size, ordinary.length, 'Duplicate/omitted unit shard file');
assert.deepEqual(shards.flat().sort(),ordinary,'Weighted shard discovery differs from normal Vitest discovery');
console.log(JSON.stringify({all:full.length,unit:ordinary.length,daily:separated.length,weighted:shards.map(shard=>shard.length)},null,2));
