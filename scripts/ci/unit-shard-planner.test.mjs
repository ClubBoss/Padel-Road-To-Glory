import { expect, it } from 'vitest';
import { planTestShards, readTimingWeights } from './unit-shard-planner.mjs';

const row = (file, project = '') => ({ file, key: `${project}\0${file}` });
const weights = { schema: 1, defaultMs: 200, perFileOverheadMs: 200, measuredMs: {
  'heavy.test.ts': 60000, 'medium.test.ts': 30000, 'deleted.test.ts': 999999,
} };
const flatten = bins => bins.flatMap(bin => bin.entries.map(entry => entry.key));

it('partitions the complete discovered membership once, independently of input order', () => {
  const files = [row('heavy.test.ts'), row('medium.test.ts'), ...Array.from({length: 42}, (_, i) => row('new-' + i + '.test.ts'))];
  const a = planTestShards(files, 6, weights), b = planTestShards([...files].reverse(), 6, weights);
  expect(a).toEqual(b);
  expect(flatten(a).sort()).toEqual(files.map(f => f.key).sort());
  expect(new Set(flatten(a)).size).toBe(files.length);
  expect(a.map(bin => bin.index)).toEqual([0, 1, 2, 3, 4, 5]);
  expect(a.every(bin => bin.entries.length > 0)).toBe(true);
  expect(flatten(a)).not.toContain(row('deleted.test.ts').key);
  expect(a.find(bin => bin.entries.some(e => e.file === 'heavy.test.ts')).entries[0].file).toBe('heavy.test.ts');
});

it('includes renamed and newly added tests with a positive default; stale timings never add a test', () => {
  const files = [row('renamed.test.ts'), row('heavy.test.ts'), row('new.test.ts')];
  const bins = planTestShards(files, 2, weights);
  expect(bins.flatMap(bin => bin.entries).map(e => [e.file, e.weight]).sort()).toEqual([
    ['heavy.test.ts', 60200], ['new.test.ts', 400], ['renamed.test.ts', 400],
  ]);
  expect(planTestShards(files.filter(f => f.file !== 'heavy.test.ts'), 2, weights).flatMap(bin => bin.entries).every(e => e.weight === 400)).toBe(true);
});

it('treats missing timing data as advisory rather than dropping discovered files', () => {
  const fallback = readTimingWeights(new URL('./does-not-exist-timing.json', import.meta.url));
  const files = [row('a.test.ts'), row('b.test.ts')], bins = planTestShards(files, 2, fallback);
  expect(flatten(bins).sort()).toEqual(files.map(f => f.key).sort());
  expect(bins.flatMap(bin => bin.entries).every(e => e.weight > 0)).toBe(true);
});

it('uses reported long-file child timings only for discovered split members and adjusts the remnant only after a complete split', () => {
  const split = { original: 'heavy.test.ts', remainingMs: 1500, members: {'part-a.test.ts': 25000, 'part-b.test.ts': 15000} };
  const t = {...weights, splitAdjustment: split};
  const incomplete = planTestShards([row('heavy.test.ts'), row('part-a.test.ts')], 2, t).flatMap(b => b.entries);
  expect(incomplete.find(e => e.file === split.original).weight).toBe(60200);
  const complete = planTestShards([row('heavy.test.ts'), row('part-a.test.ts'), row('part-b.test.ts')], 2, t).flatMap(b => b.entries);
  expect(complete.map(e => [e.file, e.weight]).sort()).toEqual([['heavy.test.ts', 1700], ['part-a.test.ts', 25200], ['part-b.test.ts', 15200]]);
});

it('never conflates projects using the same file; duplicate specifications or invalid weights fail closed', () => {
  const sameFile = [row('same.test.ts','project-a'), row('same.test.ts','project-b')];
  expect(flatten(planTestShards(sameFile, 2, weights)).sort()).toEqual(sameFile.map(f=>f.key).sort());
  expect(() => planTestShards([sameFile[0], sameFile[0]], 2, weights)).toThrow('Duplicate discovered test');
  expect(() => planTestShards(sameFile, 2, {...weights, measuredMs: {'same.test.ts': 0}})).toThrow('Invalid measured timings');
  expect(() => planTestShards(sameFile, 0, weights)).toThrow('Invalid shard count');
});
