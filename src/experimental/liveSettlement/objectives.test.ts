import { describe, expect, it } from 'vitest';
import { LIVE_CAPABILITIES, liveCupObjective, pointFacts, type LiveCapability, type LiveCup, type PointFacts } from './objectives';
import type { PracticeEvent } from '../livePractice/simulation';
import { stageSetup, STAGE_IDS } from '../livePractice/careerSetup';
import { playLiveSet } from './driver';
import { verifyLiveRecord } from './record';

const ALL: Record<LiveCup, LiveCapability> = { glass: { available: true }, overhead: { available: true }, precision: { available: true } };
const win = (extra: Partial<PointFacts> = {}): PointFacts => ({ winner: 'near', glassRecovery: false, terminalOverhead: false, lobOrBandeja: false, unforcedError: false, ...extra });
const lose = (extra: Partial<PointFacts> = {}): PointFacts => ({ winner: 'far', glassRecovery: false, terminalOverhead: false, lobOrBandeja: false, unforcedError: false, ...extra });

const stroke = (actor: 'alex' | 'mateo' | 'mia' | 'leo', action: string, offGlass = false): PracticeEvent =>
  ({ kind: 'stroke', tick: 1, actor, action: action as never, x: 0, y: 1, z: 1, reach: 0.3, offGlass, speed: 10 });
const point = (winner: 'near' | 'far'): PracticeEvent => ({ kind: 'point', tick: 9, winner, reason: 'second_bounce' });

describe('live cup objective reader', () => {
  it('counts glass recoveries by BOTH partners, each qualifying point once, and requires the set win', () => {
    const facts = [win({ glassRecovery: true }), win({ glassRecovery: true }), win({ glassRecovery: true }), lose({ glassRecovery: true }), win()];
    expect(liveCupObjective('glass', facts, 'near')).toMatchObject({ status: 'available', value: 3, target: 3, achieved: true });
    expect(liveCupObjective('glass', facts, 'far')).toMatchObject({ achieved: false });
    expect(liveCupObjective('glass', facts.slice(0, 2), 'near')).toMatchObject({ value: 2, achieved: false });
  });

  it('reads glass facts from real kernel events for both partners and ignores authority events', () => {
    const base = [stroke('alex', 'glass_recover_fh', true), stroke('mia', 'forehand'), point('near')];
    expect(pointFacts(base)).toEqual({ winner: 'near', glassRecovery: true });
    expect(pointFacts([stroke('mateo', 'glass_recover_bh', true), stroke('leo', 'backhand'), point('near')])?.glassRecovery).toBe(true);
    const withAuthority: PracticeEvent[] = [{ kind: 'authority', tick: 0, authority: 'manual', x: 0, z: 0, vx: 0, vz: 0 }, ...base];
    expect(pointFacts(withAuthority)).toEqual(pointFacts(base));
    // A recovery that is itself the rally-losing error is not a success; one that is not off the glass is not a recovery.
    expect(pointFacts([stroke('alex', 'glass_recover_fh', true), point('far')])?.glassRecovery).toBe(false);
    expect(pointFacts([stroke('alex', 'glass_recover_fh', false), point('near')])?.glassRecovery).toBe(false);
    expect(pointFacts([stroke('alex', 'forehand'), point('near')])?.glassRecovery).toBe(false);
  });

  it('marks overhead and precision UNAVAILABLE for rewarded live play (never zero) until the kernel classifies strokes', () => {
    expect(LIVE_CAPABILITIES.overhead.available).toBe(false);
    expect(LIVE_CAPABILITIES.precision.available).toBe(false);
    for (const cup of ['overhead', 'precision'] as const) {
      const r = liveCupObjective(cup, [win(), win()], 'near');
      expect(r.status).toBe('unavailable');
      expect('value' in r).toBe(false);
    }
  });

  it('keeps the experimental thresholds and error limit once classification exists (capabilities forced on in a model)', () => {
    const smashes = (n: number) => Array.from({ length: n }, () => win({ terminalOverhead: true }));
    expect(liveCupObjective('overhead', smashes(3), 'near', ALL)).toMatchObject({ achieved: true, target: 3 });
    expect(liveCupObjective('overhead', smashes(2), 'near', ALL)).toMatchObject({ achieved: false });
    const lobs = Array.from({ length: 4 }, () => win({ lobOrBandeja: true }));
    expect(liveCupObjective('precision', [...lobs, lose({ unforcedError: true }), lose({ unforcedError: true })], 'near', ALL)).toMatchObject({ achieved: true, target: 4, errors: 2, errorLimit: 2 });
    expect(liveCupObjective('precision', [...lobs, ...Array.from({ length: 3 }, () => lose({ unforcedError: true }))], 'near', ALL)).toMatchObject({ achieved: false, errors: 3 });
    // An unclassified point makes the objective unavailable, not zero.
    const unknown: PointFacts = { winner: 'near', glassRecovery: false };
    expect(liveCupObjective('overhead', [unknown], 'near', ALL).status).toBe('unavailable');
  });

  it('never throws and never fabricates causal data on real replayed sets', () => {
    for (const stage of STAGE_IDS) {
      const r = verifyLiveRecord(playLiveSet(stageSetup(stage).setup));
      expect(r.ok).toBe(true);
      if (!r.ok) continue;
      const glass = liveCupObjective('glass', r.facts, r.outcome.winner);
      expect(glass.status).toBe('available');
      expect(liveCupObjective('overhead', r.facts, r.outcome.winner).status).toBe('unavailable');
    }
  });
});
