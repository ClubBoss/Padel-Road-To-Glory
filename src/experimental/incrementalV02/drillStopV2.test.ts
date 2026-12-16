import { describe, expect, it } from 'vitest';
import { freshRpg } from '../../lib/legacies/progression';
import { advanceCandidate } from '../liveSettlement/candidateCareer';
import { decodeCandidate, encodeCandidate, wrapCandidate } from '../liveSettlement/candidateSave';
import { cancelHomeProgram, effortProgress, HOME_MS, startHomeProgram, toggleHomeProgram } from '../v10c/development';
import { createArchiveCareer } from '../v10g/sportFirst';
import { PHASE2 } from './economy';
import type { IncSave } from './extension';
import { enableExpandedLedgerOnFreshDelta } from './ledgerMigration';
import { act, afterAdvance, incCurve, incProgression, INC_VERSION_V2, reconcile } from './state';

describe('V2 Home drill interruption', () => {
  it('preserves credited growth and gives no credit for a stopped partial drill across save/reload', () => {
    const now = 1796800400000;
    const fresh = reconcile({
      ...wrapCandidate(enableExpandedLedgerOnFreshDelta(createArchiveCareer(now, 'sport-stable'))),
      rpg: freshRpg(),
    }, 'phase2-200', INC_VERSION_V2);
    const step = (before: IncSave, elapsed: number) => afterAdvance(
      before,
      advanceCandidate(before, before.delta.clockMs + elapsed, incProgression(PHASE2, before.inc)) as IncSave,
    );
    const start = (before: IncSave) => ({ ...before, delta: startHomeProgram(before.delta, 'power') });
    const equipped = act(fresh, { op: 'buy', track: 'power', count: 1 }, INC_VERSION_V2)!;
    const earned = step(start(equipped), HOME_MS);
    const curve = incCurve(PHASE2, earned.inc);
    const progress = effortProgress(earned.delta, 'power', curve);
    expect(earned.delta.development?.home).toBeNull();
    expect(earned.inc?.bonusEffort.power).toBeGreaterThan(0);
    expect(progress).not.toEqual(effortProgress(fresh.delta, 'power', curve));

    const running = step(start(earned), 15_000);
    const paused = step({ ...running, delta: toggleHomeProgram(running.delta) }, HOME_MS);
    expect(paused.delta.development?.home).toMatchObject({ paused: true, remainingMs: HOME_MS - 15_000 });
    const resumed = step({ ...paused, delta: toggleHomeProgram(paused.delta) }, 15_000);
    expect(resumed.delta.development?.home).toMatchObject({ paused: false, remainingMs: HOME_MS - 30_000 });

    const stopped = { ...resumed, delta: cancelHomeProgram(resumed.delta) };
    expect(stopped.delta.development?.home).toBeNull();
    expect(cancelHomeProgram(stopped.delta)).toBe(stopped.delta);
    const reopened = decodeCandidate(encodeCandidate(stopped)) as IncSave;
    expect(reopened).not.toBeNull();
    const later = step(reopened, HOME_MS * 2);
    expect(later.delta.development?.home).toBeNull();
    expect(later.delta.athlete.axes).toEqual(earned.delta.athlete.axes);
    expect(effortProgress(later.delta, 'power', curve)).toEqual(progress);
    expect(later.inc?.bonusEffort).toEqual(earned.inc?.bonusEffort);
    expect(reopened.delta.athlete.economy).toEqual(stopped.delta.athlete.economy);
  });
});
