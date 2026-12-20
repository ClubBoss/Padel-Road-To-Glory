import { describe, expect, it } from 'vitest';
import { allocate, availableSp, creditSet, freshRpg, learnAngle, level, thresholds, toggleAngle, type RpgState } from '../../lib/legacies/progression';
import { incExtension } from '../incrementalV02/extension';
import { CONVERGENCE_SCALE } from '../livePractice/sportingSetup';
import { MemoryAuthority } from '../liveSettlement/authority';
import { CandidateCareer, type CandidateAction } from '../liveSettlement/candidateCareer';
import { encodeCandidate } from '../liveSettlement/candidateSave';
import { preparedLiveSetup } from '../liveSettlement/deltaAdapter';
import { LiveMatchRecorder, verifyLiveRecord } from '../liveSettlement/record';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { canPlayChampion, deltaFrontier } from '../w19/deltaEngine';
import { athleteHorizon, pointsInvested, reachableGoals } from './athleteHorizon';

function cappedWater(): RpgState {
  let s = freshRpg();
  for (let i = 0; i < 16; i += 1) s = creditSet(s, { id: `s${i}`, won: true });
  s = toggleAngle(learnAngle(allocate(s, 'control')));
  while (availableSp(s) > 0) s = allocate(s, 'control');
  return s;
}

describe('athlete horizon (read-only goals)', () => {
  it('names a blocked second specialization exactly when every point is invested', () => {
    const water = cappedWater();
    expect(pointsInvested(water)).toBe(true);
    // A bare Delta-like state without base development: only technique and Endurance goals.
    const goals = athleteHorizon({ athlete: { axes: { power: 4, agility: 6, control: 5 } } } as never, water, { integrated: true });
    expect(goals.find(g => g.kind === 'learn' && g.technique === 'rush')).toMatchObject({ blocked: 'points-invested' });
    expect(goals.find(g => g.kind === 'technique')).toBeUndefined(); // Soft Angle is already tier 3
    expect(goals.find(g => g.kind === 'endurance')).toMatchObject({ rank: 0, goal: 30, sessions: 2, route: 'training' });

  });

  it('never offers Net Rush outside the integrated career', () => {
    expect(athleteHorizon({ athlete: { axes: { power: 4, agility: 6, control: 5 } } } as never, cappedWater())
      .some(g => 'technique' in g && g.technique === 'rush')).toBe(false);
  });
});

// DISPOSABLE ENGINEERING FIXTURE: one in-memory Crown Mastery career created from zero by this test.
// Every set is a verified Auto Live set settled by the real authority; nothing is minted.
describe('after the Crown on a disposable integrated career', () => {
  it('keeps at least three distinct reachable athlete goals and ordinary Live after four titles', async () => {
    const store = new MemoryAuthority();
    const opts = { crownSeries: true, signedTrial: true, integratedRpgV1: true, integratedDepthPilot: true,
      staminaCareer: true, crownMastery: true } as const;
    const g = new CandidateCareer(store, true, true, incExtension('phase2-200', 2), true, true, opts);
    let now = 1797000023000;
    const open = () => g.open(now);
    const write = async (action: CandidateAction) => g.write(await open(), action);
    for (let i = 0; i < 90 && (await open()).save.delta.cleared < FRONTIERS.length; i += 1) {
      for (let k = 0; k < 4; k += 1) {
        const r = (await open()).save.rpg!;
        const step = !r.learnedAngle ? 'learn-angle' : !r.activeAngle ? 'toggle-angle' : undefined;
        if (step && await write({ type: step }) === 'applied') continue;
        if (availableSp(r) <= 0 || await write({ type: 'allocate', axis: 'control' }) !== 'applied') break;
      }
      await write({ type: 'train', axis: 'control' });
      now += 30 * 60 * 1000;
      await write({ type: 'advance', now });
      const before = await open();
      expect(await g.write(before, { type: 'prepare', args: [canPlayChampion(before.save.delta), 'balanced'] })).toBe('applied');
      const prep = await open();
      const setup = preparedLiveSetup(prep.save.delta, prep.save.rpg)!;
      const rec = new LiveMatchRecorder(setup, CONVERGENCE_SCALE);
      while (!rec.finished) { const p = rec.newPoint(); while (!p.result && rec.withinBudget(p)) p.step(null); rec.complete(p); }
      const record = rec.build();
      expect(verifyLiveRecord(record)).toMatchObject({ ok: true });
      if (setup.heroMasteryV1 !== undefined || setup.racketVariantV1 !== undefined)
        expect(await g.write(prep, { type: 'checkpoint', checkpoint: rec.checkpoint(), finished: record })).toBe('applied');
      expect(await g.settle(record, prep.save.reservation!)).toMatchObject({ status: 'applied' });
      now += 60 * 1000;
    }
    const s = await open();
    expect(s.save.delta.cleared).toBe(FRONTIERS.length);
    expect(level(s.save.rpg!)).toBe(thresholds.length);
    const goals = athleteHorizon(s.save.delta, s.save.rpg!, { integrated: true });
    const reachable = reachableGoals(goals);
    expect(new Set(reachable.map(goal => goal.kind)).size).toBeGreaterThanOrEqual(2);
    expect(reachable.length).toBeGreaterThanOrEqual(3);
    // The ceiling is named, not hidden: a capped Water build cannot open Air under current rules.
    expect(goals.find(goal => goal.kind === 'learn' && goal.technique === 'rush')).toMatchObject({ blocked: 'points-invested' });
    // An Endurance goal is advanced by its named route (one Earth session through the real authority).
    const endurance = goals.find(goal => goal.kind === 'endurance');
    expect(endurance).toBeDefined();
    expect(await write({ type: 'train-earth' })).toBe('applied');
    now += 61 * 1000;
    expect(await write({ type: 'advance', now })).toBe('applied');
    expect((await open()).save.rpg!.effort.endurance).toBeGreaterThan(endurance!.kind === 'endurance' ? endurance!.effort : 0);
    // Ordinary Live after the fourth title still prepares for a named Arena pair.
    const rival = deltaFrontier((await open()).save.delta).ordinaryRivals[0]!.name;
    expect(await write({ type: 'prepare', postCrownLive: true, args: [false, 'balanced', undefined, false, rival] })).toBe('applied');
    expect(preparedLiveSetup((await open()).save.delta, (await open()).save.rpg)).not.toBeNull();
    // Return: a fresh reader of the same store sees the same career byte for byte.
    const warm = await new CandidateCareer(store, true, true, incExtension('phase2-200', 2), true, true, opts).open(now);
    expect(warm.row.payload).toBe(encodeCandidate((await open()).save));
  }, 300_000);
});
