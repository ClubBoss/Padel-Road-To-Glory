import { describe, expect, it } from 'vitest';
import { LIVE_OBJECTIVE_VERSION, readLiveObjectives, type LiveObjectiveCounts } from '../livePractice/liveObjectives';
import { stageSetup, STAGE_IDS } from '../livePractice/careerSetup';
import { DEFAULT_POLICY, liveCupObjective } from './objectives';
import { playLiveSet } from './driver';
import { verifyLiveRecord } from './record';

const counts = (c: Partial<LiveObjectiveCounts> = {}): LiveObjectiveCounts => ({ version: LIVE_OBJECTIVE_VERSION, glass: 0, overhead: 0, precision: 0, unforcedErrors: 0, unavailable: ['vibora'], overheadSupport: 'smash-only', ...c });

describe('live cup policy over the PR79 objective reader (single reader owner)', () => {
  it('keeps the experimental thresholds and requires the set win', () => {
    expect(liveCupObjective('glass', counts({ glass: 3 }), 'near')).toMatchObject({ status: 'available', value: 3, target: 3, achieved: true });
    expect(liveCupObjective('glass', counts({ glass: 2 }), 'near')).toMatchObject({ achieved: false });
    expect(liveCupObjective('glass', counts({ glass: 9 }), 'far')).toMatchObject({ achieved: false });
    expect(liveCupObjective('precision', counts({ precision: 4, unforcedErrors: 2 }), 'near')).toMatchObject({ achieved: true, target: 4, errors: 2, errorLimit: 2 });
    expect(liveCupObjective('precision', counts({ precision: 4, unforcedErrors: 3 }), 'near')).toMatchObject({ achieved: false });
    expect(liveCupObjective('precision', counts({ precision: 3 }), 'near')).toMatchObject({ achieved: false });
  });

  it('Overhead is smash-only (accepted for the isolated candidate), threshold 3, set win required; switching the policy off makes it unavailable, never zero', () => {
    const c = counts({ overhead: 3 });
    expect(DEFAULT_POLICY.overheadSmashOnlyAccepted).toBe(true);
    expect(liveCupObjective('overhead', c, 'near')).toMatchObject({ status: 'available', support: 'smash-only', target: 3, achieved: true });
    expect(liveCupObjective('overhead', counts({ overhead: 2 }), 'near')).toMatchObject({ achieved: false });
    expect(liveCupObjective('overhead', c, 'far')).toMatchObject({ achieved: false });
    expect(liveCupObjective('overhead', c, 'near', { overheadSmashOnlyAccepted: false })).toMatchObject({ status: 'unavailable' });
  });

  it('rejects an unknown reader version instead of guessing', () => {
    expect(liveCupObjective('glass', { ...counts({ glass: 9 }), version: 'live-event-objective-v9' as never }, 'near')).toMatchObject({ status: 'unavailable', reason: 'unknown_reader_version' });
  });

  it('reads real replayed sets through the one reader, with identical counts on a second replay', () => {
    for (const stage of STAGE_IDS) {
      const rec = playLiveSet(stageSetup(stage).setup);
      const a = verifyLiveRecord(rec), b = verifyLiveRecord(rec);
      expect(a.ok && b.ok).toBe(true);
      if (!a.ok || !b.ok) continue;
      expect(a.objectives).toEqual(b.objectives);
      expect(a.objectives).toEqual(readLiveObjectives(a.points, 'near'));
      expect(a.points).toHaveLength(a.outcome.scoredPoints);
    }
  });
});
