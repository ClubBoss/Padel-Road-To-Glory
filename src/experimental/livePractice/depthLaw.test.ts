import { describe, expect, it } from 'vitest';
import { newGame } from '../../../scripts/economy-pilot/playable';
import { MemoryAuthority } from '../liveSettlement/authority';
import { depthLawOf, preparedLiveSetup, tourKind } from '../liveSettlement/deltaAdapter';
import { LiveMatchRecorder, verifyLiveRecord } from '../liveSettlement/record';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { readTogether, rivalRead, rivalRise, talentLean, talentPerk, talentRead, tourRating, validDepthLaw } from './depthLaw';
import { WEIGHT } from './playerFormula';
import { CONVERGENCE_SCALE, setupBuilds, type SportingSetup } from './sportingSetup';

const ranks = (power: number, agility: number, control: number) => ({ power, agility, control });
const play = (setup: SportingSetup) => { const rec = new LiveMatchRecorder(setup, CONVERGENCE_SCALE);
  while (!rec.finished) { const p = rec.newPoint(); while (!p.result && rec.withinBudget(p)) p.step(null); rec.complete(p); } return rec.build(); };
async function prepared() {
  const g = newGame(new MemoryAuthority(), 'rpg3', false, false, 2, true, true, true, true), s = await g.open(7000123);
  const r = await g.writeSnapshot(s, { type: 'prepare', args: [false, 'balanced', undefined, undefined, 'Mia & Leo'], courtSideV1: 'left' } as never); if (r.status !== 'applied') throw Error(r.status);
  return r.snapshot.save;
}

describe('Depth law 1: talent points are a character, not more power', () => {
  it('moves strength between the attributes and keeps its sum', () => {
    for (const r of [ranks(9, 0, 0), ranks(0, 9, 0), ranks(0, 0, 9), ranks(4, 3, 2)]) { const lean = talentLean(r);
      expect(WEIGHT.power * lean.power + WEIGHT.agility * lean.agility + WEIGHT.control * lean.control).toBeCloseTo(0, 9); }
    expect(talentLean(ranks(9, 0, 0)).power).toBeGreaterThan(0);
  });
  it('gives an even athlete nothing extra and each element its own touch', () => {
    expect(talentPerk(ranks(3, 3, 3))).toEqual({}); expect(talentRead(ranks(3, 3, 3))).toBe(0);
    expect(talentRead(ranks(0, 9, 0))).toBeGreaterThan(.1); expect(talentRead(ranks(9, 0, 0))).toBe(0);
    expect(talentPerk(ranks(0, 0, 9)).lob).toBeGreaterThan(1); expect(talentPerk(ranks(0, 9, 0)).volley_fh).toBeGreaterThan(1);
  });
});

describe('Depth law 1: the tour develops', () => {
  const card = ranks(9, 9, 9);
  it('grows with the number of sets, slower and slower, and never makes a rival weaker', () => {
    let before = -1, step = Infinity;
    for (const sets of [40, 80, 120, 160, 200, 240]) { const rise = rivalRise('regular', 'Nobody', card, sets); expect(rise).toBeGreaterThan(before); if (before >= 0) { expect(rise - before).toBeLessThan(step); step = rise - before; } before = rise; }
    expect(rivalRise('regular', 'Nobody', ranks(60, 60, 60), 40)).toBe(0); expect(tourRating(5000)).toBeLessThanOrEqual(2180);
  });
  it('keeps an order: a club evening, a cup, an elite cup; and one easier and one harder pair', () => {
    const at = (kind: 'regular' | 'arena' | 'elite', name = '') => rivalRise(kind, name, card, 120);
    expect(at('regular')).toBeLessThan(at('arena')); expect(at('arena')).toBeLessThan(at('elite'));
    expect(at('regular', 'Bruno & Alba')).toBeLessThan(at('regular', 'Santi & Clara'));
  });
  it('lets a very strong rival read the game, within a limit', () => {
    expect(rivalRead(1900)).toBe(0); expect(rivalRead(2050)).toBeGreaterThan(0); expect(rivalRead(9000)).toBe(.1); expect(readTogether(.2, .1)).toBeLessThan(.25);
  });
  it('leaves the road to the Crown alone and does not look at the athlete', async () => {
    const save = await prepared(), draft = save.delta.draft!;
    expect(tourKind(draft)).toBe('regular'); expect(depthLawOf(save.delta, save.rpg, draft).rise).toBe(0);
    const late = { ...save.delta, cleared: FRONTIERS.length }, strong = { ...late, athlete: { ...late.athlete, axes: ranks(30, 30, 30) } }, seq = { ...draft, seq: 150 };
    expect(depthLawOf(late, save.rpg, seq).rise).toBeGreaterThan(3); expect(depthLawOf(strong, save.rpg, seq).rise).toBe(depthLawOf(late, save.rpg, seq).rise);
  });
});

describe('Depth law 1: a frozen match', () => {
  it('is stamped in Career World, replays from its record, refuses a changed mark and leaves older sets alone', async () => {
    const { delta, rpg } = await prepared(), setup = preparedLiveSetup(delta, rpg)!;
    expect(setup.depthLawV1).toEqual({ v: 1, rise: 0, ranks: ranks(0, 0, 0) });
    const record = play(setup); expect(verifyLiveRecord(record).ok).toBe(true);
    expect(verifyLiveRecord({ ...record, setup: { ...setup, depthLawV1: { ...setup.depthLawV1!, rise: 2 } } }).ok).toBe(false);
    const { depthLawV1: _, ...draft } = delta.draft!, old = preparedLiveSetup({ ...delta, draft }, rpg)!;
    expect(old).not.toHaveProperty('depthLawV1'); expect(setupBuilds(old, CONVERGENCE_SCALE).alex).not.toHaveProperty('wide'); expect(setupBuilds(old, CONVERGENCE_SCALE).mia).not.toHaveProperty('fine');
    expect(verifyLiveRecord(play(old)).ok).toBe(true);
  });
  it('accepts only a complete and bounded mark', () => {
    const ok = { v: 1, rise: 2.5, ranks: ranks(1, 2, 3) };
    expect(validDepthLaw(ok)).toBe(true);
    for (const bad of [{ ...ok, v: 2 }, { ...ok, rise: -1 }, { ...ok, rise: 40 }, { ...ok, ranks: ranks(1, 2, -1) }, { ...ok, ranks: { power: 1 } }, { ...ok, extra: 1 }, null]) expect(validDepthLaw(bad)).toBe(false);
  });
});
