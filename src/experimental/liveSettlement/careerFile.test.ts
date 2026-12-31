import { afterEach, expect, it, vi } from 'vitest';
import { newGame } from '../../../scripts/economy-pilot/playable';
import { LIVING_HOME_DB_SUFFIX } from '../livingHome/flag';
import { athleteDisplayNameKey } from '../waveX2/athleteDisplayName';
import { MemoryAuthority } from './authority';
import { computeChecksum } from '../../adapters/storage/saveStorage';
import { careerFiles, fileName, KEPT_CAREER, UNREADABLE_CAREER, type FoundCareer } from './careerFile';
import { CANDIDATE_SLOT } from './candidateSave';
import { openTabCareer, rememberRestored, rememberTabCareer } from './reopenKnownCareer';

afterEach(() => vi.restoreAllMocks());
const DB = 'db';
function box(start: Record<string, string> = {}) {
  const map = new Map(Object.entries(start));
  return { map, get length() { return map.size; }, key: (i: number) => [...map.keys()][i] ?? null, getItem: (k: string) => map.get(k) ?? null, setItem: (k: string, v: string) => { map.set(k, v); }, removeItem: (k: string) => { map.delete(k); } };
}
const game = (authority: MemoryAuthority) => newGame(authority, 'rpg3', false, false, 2, true, true, true);
/** One phone: its career started at `born`, with `sets` played as far as the summary is concerned. */
async function phone(born: number, notes: Record<string, string> = {}) {
  const authority = new MemoryAuthority(), career = game(authority), store = box(notes);
  await career.open(born);
  const restored = vi.fn((_known, apply: () => void) => apply());
  return { authority, career, store, restored, files: careerFiles(career, DB, 'abc', restored, () => store) };
}
const good = (it: unknown) => { expect(it).not.toHaveProperty('problem'); return it as FoundCareer; };

it('carries a career to another phone byte for byte, with its own notes and nobody else\'s', async () => {
  const name = athleteDisplayNameKey(DB, 5000)!, side = 'padel_rtg_career_world_side_v1', stars = 'padel_rtg_career_world_shot_stars_v1';
  const a = await phone(5000, { [name]: 'Marta', [side]: '{"id":5000,"side":"left"}', [stars]: '{"id":5000,"shots":["lob"]}', padel_rtg_career_world_comfort_v1: '{"big":true}', [athleteDisplayNameKey(DB, 7)!]: 'Other', secret: 'x' });
  const { text, name: file } = await a.files.save();
  expect(file).toMatch(/^padel-career-\d{4}-\d\d-\d\d\.json$/);
  const b = await phone(9000, { 'padel:return-summary-v1:seen:5000': 'old', padel_rtg_career_world_comfort_v1: '{"big":false}' });
  const found = good(b.files.read(text));
  expect(Object.keys(found.copy.notes).sort()).toEqual([name, side, stars].sort());
  expect(found.glance).toMatchObject({ name: 'Marta', sets: 0, titles: 0 });
  expect(await b.files.restore(found)).toBe(true);
  const row = await b.authority.read(CANDIDATE_SLOT);
  expect(row).toEqual({ careerId: CANDIDATE_SLOT, rev: 2, payload: (await a.authority.read(CANDIDATE_SLOT))!.payload });
  expect((await b.career.open()).save.identity).toBe('5000');
  expect(Object.fromEntries(b.store.map)).toEqual({ [name]: 'Marta', [side]: '{"id":5000,"side":"left"}', [stars]: '{"id":5000,"shots":["lob"]}', padel_rtg_career_world_comfort_v1: '{"big":false}' });
});

it('names what is wrong with a file and changes nothing', async () => {
  const a = await phone(5000), { text } = await a.files.save(), file = JSON.parse(text);
  const problem = (raw: string) => (a.files.read(raw) as { problem?: string }).problem;
  for (const foreign of ['', 'hello', '{}', 'null', '[]', '"padel-career"', '{"kind":"other"}']) expect(problem(foreign)).toBe('foreign');
  expect(problem(text.slice(0, -300))).toBe('damaged');
  expect(problem(JSON.stringify({ ...file, career: file.career.replace('5000', '5001') }))).toBe('damaged');
  expect(problem(JSON.stringify({ ...file, career: 7 }))).toBe('damaged');
  expect(problem(JSON.stringify({ ...file, v: 2 }))).toBe('version');
  // Whole, but not a career this game's rules accept.
  const other = new MemoryAuthority(); await newGame(other, 'rpg3').open(5000);
  expect(problem(JSON.stringify({ ...file, career: (await other.read(CANDIDATE_SLOT))!.payload }))).toBe('version');
  // A note that belongs to something else is left out; a broken list of notes does not cost the career.
  expect(good(a.files.read(JSON.stringify({ ...file, notes: { evil: 'x', padel_rtg_career_world_side_v1: '{"id":1}' } }))).copy.notes).toEqual({});
  expect(good(a.files.read(JSON.stringify({ ...file, notes: 'x', savedAt: 'x' }))).glance.savedAt).toBe(0);
  expect((await a.authority.read(CANDIDATE_SLOT))!.rev).toBe(1);
});

/** A career whose summary shows sets played, without playing them. */
function played(files: ReturnType<typeof careerFiles>, career: { readForeign: (p: string) => unknown }, sets: number) {
  const read = career.readForeign.bind(career);
  vi.spyOn(career as { readForeign: (p: string) => unknown }, 'readForeign').mockImplementation(p => {
    const save = read(p) as { delta: { matchSeq: number } } | null; return save && { ...save, delta: { ...save.delta, matchSeq: sets } };
  });
  return files;
}
it('keeps the career it replaced, clears the ledger, and can go back', async () => {
  const a = await phone(5000), b = await phone(9000);
  played(b.files, b.career, 12);
  await b.authority.settle({ careerId: CANDIDATE_SLOT, slot: 's1', matchId: 'm', outcomeDigest: 'd', owner: 'o', at: 1, mutate: payload => ({ payload }) });
  expect(await b.files.restore(good(b.files.read((await a.files.save()).text)))).toBe(true);
  expect(await b.authority.claim('s1')).toBeUndefined();
  const before = (await b.files.before())!;
  expect(before.id).toBe(9000);
  expect(await b.files.restore(before)).toBe(true);
  expect((await b.career.open()).save.identity).toBe('9000');
  expect((await b.files.before())!.id).toBe(5000);
});
it('re-importing an identical played career preserves the earlier undo copy', async () => {
  const a = await phone(5000), b = await phone(9000);
  played(a.files, a.career, 6);
  played(b.files, b.career, 12);
  const copy = good(b.files.read((await a.files.save()).text));
  expect(await b.files.restore(copy)).toBe(true);
  const prior = await b.authority.read(KEPT_CAREER);
  expect((await b.files.before())!.id).toBe(9000);
  await b.authority.settle({ careerId: CANDIDATE_SLOT, slot: 's1', matchId: 'm', outcomeDigest: 'd', owner: 'o', at: 1, mutate: payload => ({ payload }) });
  const existing = await b.authority.claim('s1');
  expect(await b.files.restore(copy)).toBe(true);
  expect(await b.authority.read(KEPT_CAREER)).toEqual(prior);
  expect(await b.authority.claim('s1')).toEqual(existing);
  expect((await b.files.before())!.id).toBe(9000);
});
it('a career without a set does not take the place of the one kept before', async () => {
  const a = await phone(5000), b = await phone(9000);
  expect(await b.files.restore(good(b.files.read((await a.files.save()).text)))).toBe(true);
  expect(await b.authority.read(KEPT_CAREER)).toBeUndefined();
});
it('opens over a career that is gone or cannot be read, and keeps the unreadable one', async () => {
  const text = (await (await phone(5000)).files.save()).text;
  const empty = new MemoryAuthority(), apply = vi.fn(), files = careerFiles(game(empty), DB, '', apply, () => box());
  await expect(files.save()).rejects.toThrow();
  expect(await files.restore(good(files.read(text)))).toBe(true);
  const broken = new MemoryAuthority(); await broken.adopt(CANDIDATE_SLOT, 'broken');
  const over = careerFiles(game(broken), DB, '', apply, () => box());
  expect(await over.now()).toBeUndefined();
  expect(await over.restore(good(over.read(text)))).toBe(true);
  expect(JSON.parse((await broken.read(`${UNREADABLE_CAREER}-1-${computeChecksum('broken')}`))!.payload).career).toBe('broken');
  expect(await over.before()).toBeUndefined();
});
it('a write from another tab in between is read again; a storage failure changes nothing', async () => {
  const a = await phone(5000), b = await phone(9000), found = good(b.files.read((await a.files.save()).text));
  const real = b.authority.restore.bind(b.authority); let once = true;
  vi.spyOn(b.authority, 'restore').mockImplementation(async args => {
    if (once) { once = false; const row = (await b.authority.read(CANDIDATE_SLOT))!; await b.authority.commit(CANDIDATE_SLOT, row.rev, row.payload); }
    return real(args);
  });
  expect(await b.files.restore(found)).toBe(true);
  expect((await b.authority.read(CANDIDATE_SLOT))!.rev).toBe(3);
  vi.spyOn(b.authority, 'restore').mockRejectedValue(new Error('quota')); b.restored.mockClear();
  expect(await b.files.restore(found)).toBe(false);
  expect(b.restored).not.toHaveBeenCalled();
});
it('another open tab follows the restored career, and still reports a career that changed without the player', async () => {
  const a = await phone(5000), b = await phone(9000), tab = box(), other = box(), shared = box();
  const mine = await b.career.open(); rememberTabCareer(DB, mine, () => other);
  let known: Parameters<typeof rememberRestored>[1];
  b.restored.mockImplementation(k => { known = k; });
  await b.files.restore(good(b.files.read((await a.files.save()).text)));
  expect(await openTabCareer(b.career, DB, mine, () => other, () => shared)).toEqual({ problem: 'stale' });
  rememberRestored(DB, known!, () => tab, () => shared);
  for (const [seen, session] of [[undefined, tab], [undefined, other], [mine, other]] as const)
    expect(await openTabCareer(b.career, DB, seen, () => session, () => shared)).toMatchObject({ current: { save: { identity: '5000' } } });
});
it('names the file by the day it was made', () => expect(fileName(new Date(2026, 0, 5).getTime())).toBe('padel-career-2026-01-05.json'));

it('the main career and the Living Home trial never take each other\'s copies or notes', async () => {
  const make = async (living: boolean, db: string) => {
    const authority = new MemoryAuthority(), career = newGame(authority, 'rpg3', false, false, 2, true, true, true, true, living), side = 'padel_rtg_career_world_side_v1';
    await career.open(5000);
    const store = box({ [side]: '{"id":5000,"side":"left"}', [side + '_living']: '{"id":5000,"side":"right"}' });
    return { authority, files: careerFiles(career, db, 'abc', vi.fn(), () => store) };
  };
  const main = await make(false, DB), trial = await make(true, DB + LIVING_HOME_DB_SUFFIX);
  const mine = await main.files.save(), its = await trial.files.save();
  expect(its.name).toMatch(/^padel-living-home-\d{4}/);
  expect(main.files.read(its.text)).toEqual({ problem: 'living' });
  expect(trial.files.read(mine.text)).toEqual({ problem: 'main' });
  expect(good(main.files.read(mine.text)).copy.notes).toEqual({ padel_rtg_career_world_side_v1: '{"id":5000,"side":"left"}' });
  expect(good(trial.files.read(its.text)).copy.notes).toEqual({ padel_rtg_career_world_side_v1_living: '{"id":5000,"side":"right"}' });
});

it('copies an unreadable career byte for byte and keeps it through later restores', async () => {
  const name = athleteDisplayNameKey(DB, 5000)!;
  const a = await phone(5000, { [name]: 'Marta' }), good1 = await phone(9000), good2 = await phone(9500);
  const whole = (await a.authority.read(CANDIDATE_SLOT))!, broken = whole.payload.slice(0, -40);
  // Readable shape, wrong checksum: what a save from a later or damaged version looks like to this one.
  const unreadable = JSON.stringify({ ...JSON.parse(whole.payload), checksum: 'nope' });
  for (const bytes of [broken, unreadable]) {
    expect((await a.authority.commit(CANDIDATE_SLOT, (await a.authority.read(CANDIDATE_SLOT))!.rev, bytes)).ok).toBe(true);
    const copy = JSON.parse((await a.files.save()).text);
    expect(copy.career).toBe(bytes);
    expect((await a.authority.read(CANDIDATE_SLOT))!.payload).toBe(bytes);
  }
  // A corrupt envelope's claimed ID is not trusted to select local notes.
  expect(JSON.parse((await a.files.save()).text).notes).toEqual({});
  for (const source of [good1, good2]) expect(await a.files.restore(good(a.files.read((await source.files.save()).text)))).toBe(true);
  const kept = await a.authority.read(`${UNREADABLE_CAREER}-3-${computeChecksum(unreadable)}`);
  expect(JSON.parse(kept!.payload).career).toBe(unreadable);
  expect((await a.authority.read(CANDIDATE_SLOT))!.payload).toBe((await good2.authority.read(CANDIDATE_SLOT))!.payload);
});

it('keeps two unreadable strings with the same checksum at distinct restored revisions, with exact bytes and no leaked notes', async () => {
  const a = await phone(5000, { [athleteDisplayNameKey(DB, 9000)!]: 'Other career', secret: 'private' });
  const goodCareer = await phone(9500), copy = good(a.files.read((await goodCareer.files.save()).text));
  const first = 'Aa', second = 'B@';
  expect(first).not.toBe(second);
  expect(computeChecksum(first)).toBe(computeChecksum(second));
  const kept: string[] = [];
  for (const bytes of [first, second]) {
    const current = (await a.authority.read(CANDIDATE_SLOT))!;
    expect((await a.authority.commit(CANDIDATE_SLOT, current.rev, bytes)).ok).toBe(true);
    const row = (await a.authority.read(CANDIDATE_SLOT))!;
    const exported = JSON.parse((await a.files.save()).text);
    expect(exported.career).toBe(bytes);
    expect(exported.notes).toEqual({});
    expect(await a.files.restore(copy)).toBe(true);
    expect((await a.authority.read(CANDIDATE_SLOT))!.rev).toBe(row.rev + 1);
    kept.push(`${UNREADABLE_CAREER}-${row.rev}-${computeChecksum(bytes)}`);
  }
  expect(kept[0]).not.toBe(kept[1]);
  for (const [i, bytes] of [first,second].entries())
    expect(JSON.parse((await a.authority.read(kept[i]!)!)!.payload).career).toBe(bytes);
  expect((await a.authority.read(CANDIDATE_SLOT))!.payload).toBe(copy.copy.career);
  expect(await a.files.before()).toBeUndefined();
});

it('does not use an unreadable envelope claiming another athlete ID to export their local notes', async () => {
  const name = athleteDisplayNameKey(DB, 9000)!;
  const a = await phone(5000, { [name]: 'Other athlete', padel_rtg_career_world_side_v1: '{"id":9000,"side":"left"}' });
  const other = await phone(9000), source = (await other.authority.read(CANDIDATE_SLOT))!;
  const forged = JSON.stringify({ ...JSON.parse(source.payload), checksum: 'not-valid' });
  const row = (await a.authority.read(CANDIDATE_SLOT))!;
  expect((await a.authority.commit(CANDIDATE_SLOT, row.rev, forged)).ok).toBe(true);
  const exported = JSON.parse((await a.files.save()).text);
  expect(exported.career).toBe(forged);
  expect(exported.notes).toEqual({});
  expect(a.store.getItem(name)).toBe('Other athlete');
});
