import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// Timings are advisory, never a source of test membership. A missing weights
// file is safe: every current test is still discovered with a positive weight.
const FALLBACK = { schema: 1, defaultMs: 200, perFileOverheadMs: 200, measuredMs: {} };
const byKey = (a, b) => a.key < b.key ? -1 : a.key > b.key ? 1 : 0;
const positive = n => Number.isSafeInteger(n) && n > 0;

export function readTimingWeights(file = new URL('./unit-timing-weights.json', import.meta.url)) {
  try {
    return JSON.parse(readFileSync(file, 'utf8'));
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    console.warn('CI timing weights absent; using equal positive weights for all discovered tests.');
    return FALLBACK;
  }
}

export function planTestShards(entries, count, timings = readTimingWeights()) {
  assert(Number.isSafeInteger(count) && count > 0, 'Invalid shard count');
  assert(timings.schema === 1 && positive(timings.defaultMs) && positive(timings.perFileOverheadMs), 'Invalid timing weights');
  const measured = timings.measuredMs;
  assert(measured && typeof measured === 'object' && !Array.isArray(measured) && Object.values(measured).every(positive), 'Invalid measured timings');
  const split = timings.splitAdjustment;
  if (split) assert(typeof split.original === 'string' && positive(split.remainingMs) &&
    split.members && Object.keys(split.members).length > 0 && Object.values(split.members).every(positive), 'Invalid split adjustment');

  // Vitest provides the real test specifications, including additions, removals,
  // renames and project variants; the manifest cannot create or remove a test.
  const keys = new Set();
  for (const entry of entries) {
    assert(typeof entry.key === 'string' && entry.key && typeof entry.file === 'string' && entry.file, 'Invalid discovered test');
    assert(!keys.has(entry.key), 'Duplicate discovered test: ' + entry.key);
    keys.add(entry.key);
  }
  const names = new Set(entries.map(entry => entry.file));
  const splitComplete = split && Object.keys(split.members).every(file => names.has(file));
  const ms = file => {
    if (splitComplete && file === split.original) return split.remainingMs;
    if (split && Object.hasOwn(split.members, file)) return split.members[file];
    return Object.hasOwn(measured, file) ? measured[file] : timings.defaultMs;
  };
  const weighted = entries.map(entry => ({ ...entry, weight: ms(entry.file) + timings.perFileOverheadMs }))
    .sort((a, b) => b.weight - a.weight || byKey(a, b));

  const bins = Array.from({ length: count }, (_, index) => ({ index, totalMs: 0, entries: [] }));
  for (const entry of weighted) {
    // Longest predicted processing time first; lightest shard first. Ties are
    // stable, so different runners compute exactly the same disjoint partition.
    const bin = bins.reduce((a, b) => b.totalMs < a.totalMs ? b : a);
    bin.entries.push(entry);
    bin.totalMs += entry.weight;
  }
  const assigned = bins.flatMap(bin => bin.entries.map(entry => entry.key));
  assert.equal(assigned.length, keys.size, 'Shard coverage count mismatch');
  assert.equal(new Set(assigned).size, keys.size, 'Duplicate test in shards');
  assert(assigned.every(key => keys.has(key)), 'Unknown test in shards');
  return bins;
}
