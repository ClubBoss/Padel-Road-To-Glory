import { describe, expect, it } from 'vitest';
import { allocate, availableSp, creditSet, creditTraining, freshRpg, learnAngle, toggleAngle, type RpgState } from '../../lib/legacies/progression';
import { createArchiveCareer } from '../v10g/sportFirst';
import { readPreparationTarget, writePreparationTarget, type PreparationTarget } from './rematchPreparation';
import { applyKitFitting } from './kitFitting';
import {
  buildAxes, buildLiveAxes, buildSteps, enduranceProgress, careerBuildEnabled, recipePreparationUpdate, readCareerBuild, readMatchRecipes, reviewMatchRecipe, sameRecipe,
  saveMatchRecipe, writeCareerBuild, type MatchRecipe,
} from './careerBuild';

const A = { overgrip: '1:overgrip:rare', shorts: '2:shorts:rare' } as const;
const B = { overgrip: '2:overgrip:rare', shorts: '2:shorts:common' } as const;
function fixture() {
  const base = createArchiveCareer(1234, 'sport-stable');
  return { ...base, archive: { ...base.archive!, revision: 14, owned: [...Object.values(A), ...Object.values(B)], equipped: A } };
}
function store() {
  const m = new Map<string, string>();
  return { m, getItem: (id: string) => m.get(id) ?? null, setItem: (id: string, v: string) => { m.set(id, v); }, removeItem: (id: string) => { m.delete(id); } };
}
const rpgWith = (xp: number, sets = 1): RpgState => ({ ...freshRpg(), xp, sets });

describe('career build direction', () => {
  it('is local-only, scoped to one career, and fails closed on bad data', () => {
    const p = store();
    expect(writeCareerBuild('ns', 1, 'agility-control', p)).toBe(true);
    expect(readCareerBuild('ns', 1, p)).toBe('agility-control');
    expect(readCareerBuild('ns', 2, p)).toBeUndefined();
    expect(readCareerBuild('other', 1, p)).toBeUndefined();
    expect(writeCareerBuild('ns', 1, 'endurance-power' as never, p)).toBe(false);
    p.m.set([...p.m.keys()][0]!, '{bad');
    expect(readCareerBuild('ns', 1, p)).toBeUndefined();
    expect(writeCareerBuild('ns', 1, undefined, p)).toBe(false);
    expect(writeCareerBuild('ns', 1, 'power', p)).toBe(false);
    expect([...p.m.values()]).toEqual(['{bad']);
  });

  it('is enabled only on loopback /playtest with the exact flag', () => {
    const at = (hostname: string, search: string, pathname = '/playtest') => careerBuildEnabled({ hostname, search, pathname });
    expect(at('127.0.0.1', '?careerBuild1=1')).toBe(true);
    expect(at('example.com', '?careerBuild1=1')).toBe(false);
    expect(at('127.0.0.1', '?careerBuild1=1&careerBuild1=1')).toBe(false);
    expect(at('127.0.0.1', '?careerBuild1=1', '/')).toBe(false);
    for (const excluded of ['offline','localoffline','proof','seed','savekey','cup'])
      expect(at('127.0.0.1', '?careerBuild1=1&'+excluded+'=1')).toBe(false);
  });

  it('routes each next step to an existing action on the weakest build axis', () => {
    const s = fixture();
    expect(buildAxes('power-control')).toEqual(['power', 'control']);
    const none = buildSteps(s, rpgWith(0), 'power-control');
    expect(none.pointAxis).toBeUndefined();
    const lowest = s.athlete.axes.power <= s.athlete.axes.control ? 'power' : 'control';
    expect(none.drillAxis).toBe(lowest);
    // Two free points: both go to the build, the lower permanent rank first, and the second evens it out.
    const rpg = rpgWith(20);
    const first = buildSteps(s, rpg, 'agility-control').pointAxis!;
    const after = allocate(rpg, first);
    const second = buildSteps(s, after, 'agility-control').pointAxis;
    expect(new Set([first, second])).toEqual(new Set(['agility', 'control']));
    // Soft Angle is offered only to Control builds, and only once the existing learn rule is met.
    const controlRank = allocate(rpgWith(10), 'control');
    expect(buildSteps(s, controlRank, 'power-control').learnAngle).toBe(true);
    expect(buildSteps(s, controlRank, 'power-agility').learnAngle).toBe(false);
    expect(buildSteps(s, { ...controlRank, learnedAngle: true }, 'control').learnAngle).toBe(false);
    // Capped axes do not get a drill; the other build axis still does.
    const capped = { ...s, athlete: { ...s.athlete, axes: { ...s.athlete.axes, power: 30 } } };
    expect(buildSteps(capped, rpg, 'power-control').drillAxis).toBe('control');
    expect(buildSteps(capped, rpg, 'power').drillAxis).toBeUndefined();
  });

  it('reserves the last earned point for a deliberate choice between a permanent rank and a refundable technique', () => {
    const s = fixture();
    const loss = creditSet(freshRpg(), { id: 'ordinary-set', won: false });
    const earned = creditTraining(loss, { id: 'water-drill', axis: 'control', effort: 30 });
    const learned = learnAngle(earned);
    expect(availableSp(learned)).toBe(1);
    expect(buildSteps(s, learned, 'control')).toMatchObject({ pointNeedsTechniqueReview: true, angleReview: 'equip' });
    expect(buildSteps(s, learned, 'power').pointNeedsTechniqueReview).toBe(true);
    expect(buildSteps(s, earned, 'control')).toMatchObject({ pointNeedsTechniqueReview: true, learnAngle: true });
    const chosen = toggleAngle(learned);
    expect(availableSp(chosen)).toBe(0);
    expect(buildSteps(s, chosen, 'control')).toMatchObject({ pointNeedsTechniqueReview: false, angleReview: 'equipped' });
    const spent = allocate(learned, 'control');
    expect(buildSteps(s, spent, 'control')).toMatchObject({ pointNeedsTechniqueReview: false, angleReview: 'needs-point' });
    expect(buildSteps(s, loss, 'power').pointNeedsTechniqueReview).toBe(false);
    expect(buildSteps(s, loss, 'control').pointNeedsTechniqueReview).toBe(true);
    expect(buildSteps(s, earned, 'control').angleReview).toBeUndefined();
    expect(buildSteps(s, {...learned, xp: 20}, 'control').pointNeedsTechniqueReview).toBe(false);
    expect(buildSteps({...s, draft: {} as NonNullable<typeof s.draft>}, learned, 'control').angleReview).toBeUndefined();
  });

  it('builds Endurance only through the existing Earth route and live points', () => {
    const s = fixture();
    expect(buildAxes('endurance')).toEqual([]);
    expect(buildLiveAxes('endurance')).toEqual(['endurance']);
    const steps = buildSteps(s, rpgWith(20), 'endurance');
    expect(steps.drillAxis).toBeUndefined();
    expect(steps.kitAxis).toBeUndefined();
    expect(steps.pointAxis).toBe('endurance');
    expect(steps.earthDrill).toBe(true);
    expect(steps.learnAngle).toBe(false);
    const trained = { ...rpgWith(20), effort: { ...freshRpg().effort, endurance: 30 } };
    expect(enduranceProgress(trained)).toEqual({ live: 1, effort: 30, goal: 90 });
    const done = { ...trained, effort: { ...trained.effort, endurance: 90 } };
    expect(buildSteps(s, done, 'endurance').earthDrill).toBe(false);
    expect(enduranceProgress(done)?.goal).toBeUndefined();
    expect(buildSteps(s, undefined, 'endurance').earthDrill).toBe(false);
  });
});

describe('portable match builds', () => {
  const recipe = (kit: MatchRecipe['kit'], plan: MatchRecipe['plan'] = 'net_pressure', side?: 'left' | 'right'): MatchRecipe =>
    ({ plan, ...(side ? { side } : {}), kit });

  it('saves two builds, revalidates the kit, and equips through the existing atomic fitting only', () => {
    const s = fixture(), p = store();
    const snapshot = JSON.stringify(s);
    expect(saveMatchRecipe('ns', s.athlete.createdAtMs, 'A', recipe(A, 'net_pressure', 'left'), p)).toBe(true);
    expect(saveMatchRecipe('ns', s.athlete.createdAtMs, 'B', recipe(B, 'patient_defense'), p)).toBe(true);
    const saved = readMatchRecipes('ns', s.athlete.createdAtMs, p);
    expect(saved.A?.side).toBe('left');
    expect(JSON.stringify(s)).toBe(snapshot);
    expect(reviewMatchRecipe(s, saved.A!, true)).toMatchObject({ kind: 'ready', kit: 'current' });
    const b = reviewMatchRecipe(s, saved.B!, true);
    if (b.kind !== 'ready' || b.kit !== 'review') throw new Error('B should need a fitting');
    const worn = applyKitFitting(s, b.fitting.fitting);
    expect(worn.archive?.equipped).toEqual(B);
    expect(sameRecipe(saved.B, recipe(worn.archive!.equipped, 'patient_defense'))).toBe(true);
    expect(reviewMatchRecipe(worn, saved.B!, true)).toMatchObject({ kind: 'ready', kit: 'current' });
  });

  it('marks a whole build stale when its kit or side is no longer available; no partial apply', () => {
    const s = fixture(), p = store();
    saveMatchRecipe('ns', s.athlete.createdAtMs, 'B', recipe(B, 'balanced', 'right'), p);
    const saved = readMatchRecipes('ns', s.athlete.createdAtMs, p).B!;
    const lost = { ...s, archive: { ...s.archive!, owned: s.archive!.owned.filter(id => id !== B.shorts) } };
    expect(reviewMatchRecipe(lost, saved, true).kind).toBe('stale');
    expect(reviewMatchRecipe(s, saved, false).kind).toBe('stale');
    expect(reviewMatchRecipe({ ...s, draft: {} as NonNullable<typeof s.draft> }, saved, true).kind).toBe('stale');
  });

  it('keeps the worn kit for kit-free builds and preserves corrupt or foreign data untouched', () => {
    const s = fixture(), p = store();
    expect(saveMatchRecipe('ns', s.athlete.createdAtMs, 'A', recipe({}), p)).toBe(true);
    const a = readMatchRecipes('ns', s.athlete.createdAtMs, p).A!;
    expect(reviewMatchRecipe(s, a, true)).toMatchObject({ kind: 'ready', kit: 'current' });
    expect(readMatchRecipes('ns', s.athlete.createdAtMs + 1, p)).toEqual({});
    const id = [...p.m.keys()][0]!;
    p.m.set(id, JSON.stringify({ version: 2, career: s.athlete.createdAtMs, recipes: {} }));
    expect(saveMatchRecipe('ns', s.athlete.createdAtMs, 'B', recipe(B), p)).toBe(false);
    expect(JSON.parse(p.m.get(id)!).version).toBe(2);
    expect(saveMatchRecipe('ns', s.athlete.createdAtMs, 'A', { plan: 'smash' as never, kit: A }, p)).toBe(false);
    expect(saveMatchRecipe('ns', s.athlete.createdAtMs, 'A', recipe({ shorts: '1:overgrip:rare' } as never), p)).toBe(false);
  });
});

it('stores plan and side together in one existing preparation preference, and keeps a foreign or absent target unchanged', () => {
  const target:PreparationTarget={career:1234,seq:2,frontier:0,rival:'Mia & Leo',champion:false,plan:'balanced',side:'right',development:'live'};
  const p=store();
  const staged=recipePreparationUpdate(target,true,true,true,'net_pressure','left');
  writePreparationTarget('ns',staged,p);
  expect(readPreparationTarget('ns',p)).toEqual({...target,plan:'net_pressure',side:'left'});
  expect(recipePreparationUpdate(target,false,true,true,'net_pressure','left')).toBeUndefined();
  expect(recipePreparationUpdate(target,true,false,true,'net_pressure','left')).toBeUndefined();
  expect(recipePreparationUpdate(target,true,true,false,'net_pressure','left')?.side).toBe('right');
});
