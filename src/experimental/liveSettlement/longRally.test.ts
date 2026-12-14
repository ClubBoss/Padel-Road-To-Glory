import { describe, expect, it } from 'vitest';
import type { SportingSetup } from '../livePractice/sportingSetup';
import { restoreCheckpoint } from './isolation';
import { attemptsWithinBudget, DEFAULT_SCALE, LEGACY_ATTEMPT_TICK_LIMIT, LIMITS, LiveMatchRecorder, verifyLiveRecord } from './record';
import fixtures from './longRallyFixtures.json';

describe('Wave II authentic long rallies', () => {
  for (const fixture of fixtures) {
    it('completes and verifies the set containing point ' + fixture.seed, () => {
      let recorder = new LiveMatchRecorder(fixture.setup as unknown as SportingSetup);
      let found = false;
      while (!recorder.finished) {
        const index = recorder.attempts.length;
        const point = recorder.newPoint();
        while (!point.result && recorder.withinBudget(point)) {
          point.step(null);
          if (index === fixture.index && point.tick === LEGACY_ATTEMPT_TICK_LIMIT) expect(point.result).toBeUndefined();
        }
        expect(point.result).toBeDefined();
        if (index === fixture.index) {
          expect(point.seed).toBe(fixture.seed);
          expect(point.serve).toMatchObject(fixture.spec);
          expect(point.tick).toBe(fixture.ticks);
          expect(point.hits).toBe(fixture.hits);
          expect(point.result).toEqual({ winner: 'far', reason: 'direct_wall' });
          found = true;
        }
        recorder.complete(point);
        if (index === fixture.index && !recorder.finished) {
          const resumed = restoreCheckpoint(recorder.checkpoint(), recorder.setup);
          expect(resumed).not.toBeNull();
          recorder = resumed!;
        }
      }
      expect(found).toBe(true);
      const record = recorder.build();
      expect(record.matchId).toBe(fixture.seed === 2739249336 ? '037744db469daf' : '1c00cd92907b1c');
      const verified = verifyLiveRecord(record);
      expect(verified).toMatchObject({ ok: true, outcome: record.outcome });
      console.info(JSON.stringify({ seed: fixture.seed, matchId: record.matchId, outcome: record.outcome, attempts: record.attempts.length, replayMs: verified.ok ? verified.replayMs : null, bytes: JSON.stringify(record).length }));
    });
  }

  it('live-limits-2 (legacy policy) keeps total CPU/input limits, accepts an exact terminal bound and rejects overflow before replay', () => {
    const recorder = new LiveMatchRecorder(fixtures[0]!.setup as unknown as SportingSetup, DEFAULT_SCALE, 'live-limits-2');
    const done = { winner: 'far', reason: 'direct_wall' } as const;
    expect(recorder.withinBudget({ tick: LIMITS.maxTicksPerAttempt, inputs: [], result: undefined })).toBe(false);
    expect(recorder.withinBudget({ tick: LIMITS.maxTicksPerAttempt, inputs: [], result: done })).toBe(true);
    expect(recorder.withinBudget({ tick: LIMITS.maxTicksPerAttempt + 1, inputs: [], result: done })).toBe(false);
    const attempt = { ticks: LIMITS.maxTicksPerAttempt, inputs: [] };
    expect(attemptsWithinBudget(Array(300).fill(attempt))).toBe(true);
    expect(attemptsWithinBudget(Array(301).fill(attempt))).toBe(false);
    expect(attemptsWithinBudget(Array(401).fill({ ticks: 1, inputs: [] }))).toBe(false);
    expect(attemptsWithinBudget(Array(12).fill({ ticks: 7200, inputs: Array(7200).fill(null) }))).toBe(false);
    expect(attemptsWithinBudget([{ ticks: 7200, inputs: Array(7201).fill(null) }])).toBe(false);
    expect(restoreCheckpoint({ ...recorder.checkpoint(), attempts: Array(301).fill(attempt) }, recorder.setup)).toBeNull();
  });
});
