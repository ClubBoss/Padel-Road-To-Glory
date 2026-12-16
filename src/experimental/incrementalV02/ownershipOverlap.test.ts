import { expect, it } from 'vitest';
import { CONVERGENCE_SCALE } from '../livePractice/sportingSetup';
import { MemoryAuthority } from '../liveSettlement/authority';
import { CandidateCareer } from '../liveSettlement/candidateCareer';
import { preparedLiveSetup } from '../liveSettlement/deltaAdapter';
import { LiveMatchRecorder } from '../liveSettlement/record';
import { cancelHomeProgram } from '../v10c/development';
import { incExtension } from './extension';
import { INC_VERSION_V2 } from './state';

it('fences overlapping V2 terminal recovery and stale training while preserving the original drill', async () => {
  const now = 1796800400000;
  const authority = new MemoryAuthority();
  const caller = () => new CandidateCareer(authority, true, true, incExtension('phase2-200', INC_VERSION_V2));
  const a = caller(), b = caller();
  const fresh = await a.open(now);
  expect(fresh.save.delta.athlete.economy.ledgerVersion).toBe(2);
  expect(await a.write(fresh, { type: 'train', axis: 'power' })).toBe('applied');
  const drill = await b.open(now);
  const beforeEffort = drill.save.delta.development!.effort.power;
  const beforeRank = drill.save.delta.athlete.axes.power;
  const active = drill.save.delta.development!.home!;
  expect(active.effort).toBeGreaterThan(0);

  expect(await a.write(drill, { type: 'prepare', args: [false, 'balanced'] })).toBe('applied');
  expect(await b.write(drill, { type: 'develop', change: cancelHomeProgram })).toBe('stale');
  const prep = await b.open(now);
  expect(prep.save.delta.development!.home).toEqual(active);
  const setup = preparedLiveSetup(prep.save.delta, prep.save.rpg)!;
  const recording = new LiveMatchRecorder(setup, CONVERGENCE_SCALE);
  while (!recording.finished) {
    const point = recording.newPoint();
    while (!point.result) point.step(null);
    recording.complete(point);
  }
  const terminal = recording.build();
  expect(await a.write(prep, { type: 'checkpoint', checkpoint: recording.checkpoint(), finished: terminal })).toBe('applied');
  const pendingA = await a.open(now), pendingB = await b.open(now);
  const reservation = pendingA.save.reservation!;
  const later = now + active.durationMs + 1000;
  expect(pendingA.save.interrupted?.finished?.matchId).toBe(terminal.matchId);
  expect(pendingB.row).toEqual(pendingA.row);
  expect(await authority.claim(terminal.slot)).toBeUndefined();
  const [one, two, elapsed, otherDrill, stop] = await Promise.all([
    a.settle(pendingA.save.interrupted!.finished!, reservation, later),
    b.settle(pendingB.save.interrupted!.finished!, reservation, later),
    b.write(pendingB, { type: 'advance', now: later }),
    b.write(pendingB, { type: 'train', axis: 'agility' }),
    b.write(pendingB, { type: 'develop', change: cancelHomeProgram }),
  ]);
  expect([one.status, two.status].sort()).toEqual(['applied', 'duplicate']);
  expect([elapsed, otherDrill, stop]).toEqual(['rejected', 'rejected', 'rejected']);
  const done = await caller().open(later);
  expect(done.row.rev).toBe(pendingA.row.rev + 1);
  expect(done.save.delta.matchSeq).toBe(1);
  expect(done.save.result).toMatchObject({ source: 'live', receipt: { matchId: terminal.matchId } });
  expect(done.save.reservation).toBeNull();
  expect(done.save.interrupted).toBeNull();
  expect(done.save.delta.development?.home).toEqual(active);
  expect(done.save.delta.development?.effort.power).toBe(beforeEffort);
  expect(done.save.delta.athlete.axes.power).toBe(beforeRank);
  expect(await authority.claim(terminal.slot)).toMatchObject({ state: 'applied', matchId: terminal.matchId });

  const complete = later + active.remainingMs + 1000;
  expect(await b.write(done, { type: 'advance', now: complete })).toBe('applied');
  const progress = await caller().open(complete);
  expect(progress.save.delta.development?.home).toBeNull();
  expect(progress.save.delta.development?.effort.power).toBe(beforeEffort + active.effort);
  expect(progress.save.delta.athlete.axes.power).toBe(beforeRank);
  expect((await a.settle(terminal, reservation, complete)).status).toBe('duplicate');
  expect((await caller().open(complete)).row).toEqual(progress.row);
}, 90000);
