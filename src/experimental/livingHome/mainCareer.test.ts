import { expect, it } from 'vitest';
import { newGame, playCareer } from '../../../scripts/economy-pilot/playable';
import { BASE_SEED } from '../../../scripts/economy-pilot/trace';
import type { IncSave } from '../incrementalV02/extension';
import { dailyContext, dailyDay, type DailyBlock } from '../careerWorld/daily';
import { MemoryAuthority } from '../liveSettlement/authority';
import { CANDIDATE_SLOT, encodeCandidate } from '../liveSettlement/candidateSave';
import { careerFiles, fileText } from '../liveSettlement/careerFile';
import { claimedMasteryCopies, manualMergeProgress } from '../bplus/manualMerge';
import { kitItems, kitPoints } from '../bplus/kitPoints';
import { LIVING_HOME_DB_SUFFIX } from './flag';
import { gearGuidance } from './gearGuidance';
import { livingAct, livingAdvanced } from './hook';

/** The three kinds of career on one phone: a new main one, a main one from before, and the separate trial. */
type Kind = 'new' | 'older' | 'trial';
const game = async (kind: Kind, save?: IncSave) => {
  const authority = new MemoryAuthority();
  if (save) await authority.adopt(CANDIDATE_SLOT, encodeCandidate(save));
  return { authority, career: newGame(authority, 'rpg3', false, false, 2, true, true, true, true, kind === 'trial', kind !== 'older', false, false, kind === 'new') };
};
const born = async (kind: Kind) => (await (await game(kind)).career.open(BASE_SEED)).save as IncSave;

it('gives a new main career the home rules and its own mark, next to the club season', async () => {
  const fresh = await born('new');
  expect(fresh.delta.livingEnrolledV1).toBe(1);
  expect(fresh.delta.livingV1).toBeDefined();
  expect(fresh.delta.clubRatingV1).toBeDefined();
  expect(fresh.delta.archive?.manualMergeV1).toBeDefined();
  expect((await (await game('new', fresh)).career.open(BASE_SEED)).save.delta).toEqual(fresh.delta);
});

it('leaves a career from before exactly as it was, and never mixes it with the trial', async () => {
  const older = await born('older'), trial = await born('trial'), fresh = await born('new');
  expect(older.delta.livingV1).toBeUndefined();
  const today = await game('new', older), stored = (await today.career.readStored())!.payload;
  expect((await today.career.open(BASE_SEED)).save.delta).toEqual(older.delta);
  expect((await today.career.readStored())!.payload).toBe(stored);
  expect(today.career.readForeign(encodeCandidate(trial))).toBeNull();
  expect((await game('trial')).career.readForeign(encodeCandidate(fresh))).toBeNull();
  expect((await game('trial')).career.readForeign(encodeCandidate(trial))).not.toBeNull();
});

it('keeps a copy file of each in its own career', async () => {
  const main = 'padel_main', other = `padel_main${LIVING_HOME_DB_SUFFIX}`;
  for (const [kind, db, wrong, problem] of [['new', main, other, 'main'], ['trial', other, main, 'living']] as const) {
    const save = await born(kind), { career } = await game(kind);
    const text = fileText({ career: encodeCandidate(save), notes: {}, savedAt: 1, build: 'test' });
    expect(careerFiles(career, db, 'test', () => undefined).read(text)).toMatchObject({ copy: expect.anything() });
    expect(careerFiles(career, wrong, 'test', () => undefined).read(text)).toEqual({ problem });
  }
});

it('counts a minute of home training as a drill for the daily task, the rope too', async () => {
  const fresh = await born('new'), world = fresh.inc!.world!, delta = { ...fresh.delta, draft: null, matchSeq: 12 };
  const day = dailyDay(delta.clockMs);
  const board: DailyBlock = { v: 1, day, open: [{ k: 'drills', n: 2, have: 0, day }], done: {}, week: { no: Math.floor((day + 3) / 7), done: 0, k: 'games', n: 15, have: 0 }, bigs: 0 };
  expect(dailyContext(delta, world.rivals).seq).toBe(12);
  let h = { ...fresh, delta, inc: { ...fresh.inc!, world: { ...world, daily: board } } };
  const minute = (drill: 'rope' | 'wall') => {
    // A rested athlete: the half minute after a full bar is not what is measured here.
    const started = livingAct(h, { op: 'home-train', drill })!;
    h = livingAdvanced(started, { ...started, delta: { ...started.delta, clockMs: started.delta.clockMs + 61_000 } });
  };
  minute('rope');
  expect(h.inc.world.daily!.open).toEqual([{ k: 'drills', n: 2, have: 1, day }]);
  minute('wall');
  expect(h.inc.world.daily!.open).toEqual([]);
  expect(h.inc.world.daily!.done.drills).toBe(1);
});

it('offers a ready upgrade by hand when the next match asks for stronger gear', async () => {
  let found: IncSave | undefined;
  await playCareer(BASE_SEED, 'returning', 'rpg3', 40, 'mixed', save => {
    const p = save.delta.archive!;
    if (!found && !save.delta.draft && Object.values(p.equipped).some(id => id && manualMergeProgress(p, id).ready)) found = save;
  }, Array.from({ length: 40 }, (_, i) => i + 1), .9, 'collector', undefined, false, 2, true, false,
    { reputation: true, projects: true, world: true, unified: true, living: {}, main: true, season: 3, hoard: true });
  expect(found).toBeDefined();
  const state = found!.delta, hint = gearGuidance(state, 99, 'balanced')!;
  // A spare that beats a worn item is offered first; wearing the best of everything leaves the upgrade.
  expect(['upgrade', 'compare']).toContain(hint.kind);
  if (hint.kind !== 'upgrade') return;
  const p = state.archive!, after = Object.values(kitPoints(kitItems(p, p.equipped, claimedMasteryCopies(p).set(hint.model, manualMergeProgress(p, hint.model).target)))).reduce((a, b) => a + b, 0);
  expect(hint.after).toBe(Math.floor(after));
}, 90_000);
