import { describe, expect, it } from 'vitest';
import { stageSetup, type StageId } from '../livePractice/careerSetup';
import { PHYSICAL_POWER_V1_SCALE, type SportingSetup } from '../livePractice/sportingSetup';
import type { Styles } from '../livePractice/simulation';
import { restoreCheckpoint } from './isolation';
import { attemptsWithinBudget, checkRecordShape, DEFAULT_LIMITS_VERSION, LIMITS, LIMITS_V3, LiveMatchRecorder, verifyLiveRecord, type LiveMatchRecord } from './record';

/**
 * P0.1 live-limits-3. Fixtures are REAL attacking-pair sets (seed tags from the Engine Diagnostic) whose unbounded point ran past
 * the legacy 7200-tick ceiling. The rally is never shortened, forced or re-seeded: it is the same deterministic kernel point.
 */
const ATT: Styles = { near: 'attacking', far: 'attacking' };
const withTag = (stage: StageId, tag: string, styles: Styles): SportingSetup => {
  const base = stageSetup(stage).setup; const [h, p, a, b] = base.athletes;
  return { ...base, seed: base.seed + tag, styles, athletes: [h, p, a, b] } as SportingSetup;
};
const FIXTURES: { stage: StageId; tag: string; longTicks: number }[] = [
  { stage: 'advanced', tag: '#r373', longTicks: 9012 },
  { stage: 'advanced', tag: '#h359', longTicks: 11596 }, // longest rally measured (193 s)
  { stage: 'advanced', tag: '#h210', longTicks: 10427 },
  { stage: 'intermediate', tag: '#r39', longTicks: 10232 },
];
function play(setup: SportingSetup, limits: 'live-limits-2' | 'live-limits-3') {
  const rec = new LiveMatchRecorder(setup, PHYSICAL_POWER_V1_SCALE, limits);
  let longest = 0, blockedAt: number | undefined, guard = 0;
  while (!rec.finished && guard++ < 500) {
    const point = rec.newPoint();
    while (!point.result && rec.withinBudget(point)) point.step(null, null, undefined);
    longest = Math.max(longest, point.tick);
    if (!point.result) { blockedAt = point.tick; break; }
    rec.complete(point);
  }
  return { rec, longest, blockedAt };
}

describe('P0.1 live-limits-3', () => {
  it('is the recorder default, raises only the per-point ceiling and leaves the set-level budgets untouched', () => {
    expect(DEFAULT_LIMITS_VERSION).toBe('live-limits-3');
    expect(LIMITS_V3).toEqual({ ...LIMITS, maxTicksPerAttempt: 14400, maxInputsPerAttempt: 14400 });
    expect(LIMITS_V3.maxTicksTotal).toBe(LIMITS.maxTicksTotal);
    expect(LIMITS_V3.maxInputsTotal).toBe(LIMITS.maxInputsTotal);
  });
  for (const f of FIXTURES) {
    it(`${f.stage}${f.tag}: legacy policy still stops the over-budget point; v3 completes, verifies and resumes the same set`, () => {
      const setup = withTag(f.stage, f.tag, ATT);
      const legacy = play(setup, 'live-limits-2');
      expect(legacy.blockedAt).toBe(LIMITS.maxTicksPerAttempt); // guard preserved, nothing invented: the point has no result at the ceiling
      const v3 = play(setup, 'live-limits-3');
      expect(v3.blockedAt).toBeUndefined();
      expect(v3.longest).toBe(f.longTicks);
      expect(v3.rec.finished).toBe(true);
      const record = v3.rec.build();
      expect(record.limits).toBe('live-limits-3');
      const verified = verifyLiveRecord(JSON.parse(JSON.stringify(record)));
      expect(verified).toMatchObject({ ok: true, outcome: record.outcome });
      // Same seeds, same inputs: a second mint is bit-identical.
      expect(play(setup, 'live-limits-3').rec.build().matchId).toBe(record.matchId);
      // Interrupted-and-reloaded around the long attempt resumes the identical set.
      const idx = record.attempts.findIndex(a => a.ticks === f.longTicks);
      const cp = { ...v3.rec.checkpoint(), attempts: record.attempts.slice(0, idx + 1) };
      const resumed = restoreCheckpoint(cp, setup, PHYSICAL_POWER_V1_SCALE);
      expect(resumed).not.toBeNull();
      expect(resumed!.attempts.map(a => a.ticks)).toEqual(record.attempts.slice(0, idx + 1).map(a => a.ticks));
      // A v3 record cannot be replayed as a legacy record: relabelling it v2 exceeds the v2 ceiling and is rejected before any replay.
      const relabel = { ...record, limits: undefined } as unknown as LiveMatchRecord;
      expect(checkRecordShape(relabel)).toMatchObject({ ok: false, reason: 'limits' });
    });
  }
  it('ordinary (short) sets mint byte-identical records under both policies apart from the policy label', () => {
    const setup = withTag('advanced', '#ord1', { near: 'balanced', far: 'balanced' });
    const a = play(setup, 'live-limits-2').rec.build(), b = play(setup, 'live-limits-3').rec.build();
    expect(a.limits).toBeUndefined();
    expect(a.matchId).toBe(b.matchId);
    expect(a.outcomeDigest).toBe(b.outcomeDigest);
    const { limits, ...rest } = b; void limits;
    expect(JSON.stringify(rest)).toBe(JSON.stringify(a));
    expect(verifyLiveRecord(a)).toMatchObject({ ok: true });
    expect(verifyLiveRecord(b)).toMatchObject({ ok: true });
  });
  it('still bounds resources: a point beyond 14400 ticks, a total overflow and an unknown policy are all refused', () => {
    const rec = new LiveMatchRecorder(withTag('advanced', '#b1', ATT));
    const done = { winner: 'far', reason: 'direct_wall' } as const;
    expect(rec.withinBudget({ tick: 14400, inputs: [], result: undefined })).toBe(false);
    expect(rec.withinBudget({ tick: 14400, inputs: [], result: done })).toBe(true);
    expect(rec.withinBudget({ tick: 14401, inputs: [], result: done })).toBe(false);
    expect(rec.withinBudget({ tick: 1, inputs: Array(14401).fill(null), result: done })).toBe(false);
    const att = { ticks: 14400, inputs: [] };
    expect(attemptsWithinBudget(Array(150).fill(att), true, LIMITS_V3)).toBe(true);
    expect(attemptsWithinBudget(Array(151).fill(att), true, LIMITS_V3)).toBe(false); // 2.16M total ticks unchanged
    expect(attemptsWithinBudget([{ ticks: 14401, inputs: [] }], true, LIMITS_V3)).toBe(false);
    const rr = play(withTag('advanced', '#ord1', { near: 'balanced', far: 'balanced' }), 'live-limits-3').rec.build();
    expect(checkRecordShape({ ...rr, limits: 'live-limits-9' })).toMatchObject({ ok: false, reason: 'unsupported_version', recoverable: true });
  });
});
