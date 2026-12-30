import { describe, expect, it } from 'vitest';
import { CONVERGENCE_SCALE, type SportingSetup } from '../livePractice/sportingSetup';
import fixture from './longRallyV4Fixture.json';
import { AutoFinisher } from './finishAuto';
import { restoreCheckpoint } from './isolation';
import { DEFAULT_LIMITS_VERSION, LIMITS, LIMITS_V3, LIMITS_V4, LiveMatchRecorder, verifyLiveRecord, type LimitsVersion } from './record';

/** live-limits-4. The fixture is a Career World set after the Crown on the clay court, where one rally of two strong pairs outlasts 240 s. */
const setup = fixture.setup as unknown as SportingSetup;
const recorder = (limits?: LimitsVersion) => new LiveMatchRecorder(setup, CONVERGENCE_SCALE, limits);

describe('live-limits-4', () => {
  it('is the recorder default and raises only the per-point ceilings', () => {
    expect(DEFAULT_LIMITS_VERSION).toBe('live-limits-4');
    expect(LIMITS_V4).toEqual({ ...LIMITS, maxTicksPerAttempt: 54000, maxInputsPerAttempt: 54000 });
  });
  it('a career stopped by the old ceiling goes on from its saved serve to the same rally and ends', () => {
    const old = recorder('live-limits-3'), stopped = new AutoFinisher(old);
    expect(stopped.run()).toBe('resource_limit');
    expect(old.attempts.length).toBe(fixture.attempt);
    // The same serve on every retry: under the old ceiling Auto could never pass it.
    expect(new AutoFinisher(old).run()).toBe('resource_limit');

    const saved = restoreCheckpoint(old.checkpoint(), setup, CONVERGENCE_SCALE)!;
    expect(new AutoFinisher(saved).run()).toBe('finished');
    const record = saved.build(), long = record.attempts[fixture.attempt]!;
    expect(long.ticks).toBe(fixture.ticks);
    expect(long.ticks).toBeGreaterThan(LIMITS_V3.maxTicksPerAttempt);
    expect(record.limits).toBe('live-limits-4');
    expect(verifyLiveRecord(JSON.parse(JSON.stringify(record)))).toMatchObject({ ok: true, outcome: record.outcome });
    expect(verifyLiveRecord({ ...record, limits: 'live-limits-3' })).toMatchObject({ ok: false, reason: 'limits' });
    // Interrupted after the long rally, the set still opens.
    const later = { ...saved.checkpoint(), attempts: record.attempts.slice(0, fixture.attempt + 1) };
    expect(restoreCheckpoint(later, setup, CONVERGENCE_SCALE)?.attempts.length).toBe(fixture.attempt + 1);
  });
  it('an ordinary set is recorded exactly as before', () => {
    const play = (limits?: LimitsVersion) => { const r = new LiveMatchRecorder({ ...setup, seed: fixture.ordinarySeed }, CONVERGENCE_SCALE, limits); new AutoFinisher(r).run(); return r.build(); };
    expect(JSON.stringify(play())).toBe(JSON.stringify(play('live-limits-3')));
  });
});
