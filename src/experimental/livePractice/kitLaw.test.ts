import { describe, expect, it } from 'vitest';
import { newGame } from '../../../scripts/economy-pilot/playable';
import { PARTNERS_CATALOG } from '../../content/catalogs/gameCatalog';
import { archiveModelsFor, ARCHIVE_SLOTS, nextMasteryRarity, type ModelId } from '../bplus/archive';
import { itemPoints, kitPoints } from '../bplus/kitPoints';
import { MemoryAuthority } from '../liveSettlement/authority';
import { preparedLiveSetup } from '../liveSettlement/deltaAdapter';
import { LiveMatchRecorder, verifyLiveRecord } from '../liveSettlement/record';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { dressedCourt, mateCourt, MATE_STEP, rivalKit, validKitLaw } from './kitLaw';
import { ELO_PER_X, strengthOfCourt } from './playerFormula';
import { CONVERGENCE_SCALE, setupBuilds } from './sportingSetup';

const flat = (v: number) => ({ power: v, agility: v, control: v }), zero = flat(0);
const models = archiveModelsFor({ racketRolesV1: 1 } as never);
const rating = (axes: number, id: ModelId, level: 1 | 5 = 1) => ELO_PER_X * (strengthOfCourt(dressedCourt(flat(axes), itemPoints({ id, level }))) - strengthOfCourt(dressedCourt(flat(axes), zero)));

describe('Kit law 1: every item is worth having', () => {
  it('gives each of the six slots a visible share, and as much to a finished athlete as to a beginner', () => {
    for (const m of models) { expect(rating(5, m.id), m.id).toBeGreaterThan(9); expect(rating(25, m.id)).toBeCloseTo(rating(5, m.id), 6); }
    for (const slot of ARCHIVE_SLOTS) for (const tier of [1, 2, 3, 4]) {
      const at = (grade: string) => models.filter(m => m.slot === slot && m.tier === tier && m.grade === grade).map(m => rating(12, m.id))[0]!;
      expect(at('rare')).toBeGreaterThan(at('common') * 1.25); expect(at('epic')).toBeGreaterThan(at('rare') * 1.2);
    }
  });
  it('makes a copied item reach the next rarity and keeps growing a Legendary', () => {
    for (const m of models) { const next = nextMasteryRarity(m.id), top = kitPoints([{ id: m.id, level: 5 }]);
      if (next) { const then = kitPoints([{ id: next, level: 1 }]); for (const a of ['power', 'agility', 'control'] as const) expect(Math.abs(top[a] - then[a])).toBeLessThan(.011); } // One hundredth of rounding in the catalogue.
      else expect(rating(12, m.id, 5)).toBeGreaterThan(rating(12, m.id) * 1.15); }
  });
});

describe('Kit law 1: the partner is of the athlete’s level', () => {
  it('stays between a little below and a little above, whoever they are and however strong the athlete is', () => {
    for (const partner of Object.values(PARTNERS_CATALOG)) for (const v of [2, 5, 10, 18, 28]) for (const step of MATE_STEP) {
      const hero = dressedCourt(flat(v), zero);
      expect(ELO_PER_X * (strengthOfCourt(mateCourt(partner.axes, hero, step)) - strengthOfCourt(hero))).toBeCloseTo(step, 6);
    }
    expect([...MATE_STEP].sort((a, b) => a - b)).toEqual([...MATE_STEP]); expect(MATE_STEP[0]).toBeGreaterThanOrEqual(-60); expect(MATE_STEP[4]).toBeLessThanOrEqual(40);
  });
  it('dresses the rivals more from club to club, and most for a title', () => {
    FRONTIERS.forEach((_, i) => { expect(rivalKit(i, true)).toBeGreaterThan(rivalKit(i, false)); if (i) expect(rivalKit(i, false)).toBeGreaterThan(rivalKit(i - 1, false)); });
  });
});

describe('Kit law 1: a frozen match', () => {
  it('is stamped in Career World, replays from its record, refuses a changed kit and leaves older sets alone', async () => {
    const g = newGame(new MemoryAuthority(), 'rpg3', false, false, 2, true, true, true, true), s = await g.open(7000123);
    const r = await g.writeSnapshot(s, { type: 'prepare', args: [false, 'balanced', undefined, undefined, 'Mia & Leo'], courtSideV1: 'left' } as never); if (r.status !== 'applied') throw Error(r.status);
    const { delta, rpg } = r.snapshot.save, setup = preparedLiveSetup(delta, rpg)!;
    expect(setup.kitLawV1).toEqual({ v: 1, bare: setup.athletes[0].effective, points: zero, mate: MATE_STEP[0] });
    const rec = new LiveMatchRecorder(setup, CONVERGENCE_SCALE);
    while (!rec.finished) { const p = rec.newPoint(); while (!p.result && rec.withinBudget(p)) p.step(null); rec.complete(p); }
    const record = rec.build(); expect(verifyLiveRecord(record).ok).toBe(true);
    expect(verifyLiveRecord({ ...record, setup: { ...setup, kitLawV1: { ...setup.kitLawV1!, points: flat(3) } } }).ok).toBe(false);
    const { kitLawV1: _, ...draft } = delta.draft!, old = preparedLiveSetup({ ...delta, draft }, rpg)!;
    expect(old).not.toHaveProperty('kitLawV1'); expect(setupBuilds(old, CONVERGENCE_SCALE).mateo!.power).toBeGreaterThan(setupBuilds(setup, CONVERGENCE_SCALE).mateo!.power);
  });
  it('accepts only a complete and bounded mark', () => {
    const ok = { v: 1, bare: flat(5), points: flat(1), mate: 0 };
    expect(validKitLaw(ok)).toBe(true);
    for (const bad of [{ ...ok, v: 2 }, { ...ok, mate: 200 }, { ...ok, mate: .5 }, { ...ok, points: flat(-1) }, { ...ok, bare: { power: 1 } }, { ...ok, extra: 1 }, null]) expect(validKitLaw(bad)).toBe(false);
  });
});
