import { describe, expect, it } from 'vitest';
import { advanceDevelopment, cancelHomeProgram, HOME_MS, startHomeProgram, toggleHomeProgram } from '../v10c/development';
import { createArchiveCareer } from '../v10g/sportFirst';
import { decodeCandidate, encodeCandidate, wrapCandidate } from '../liveSettlement/candidateSave';
import { CandidateCareer } from '../liveSettlement/candidateCareer';
import { MemoryAuthority } from '../liveSettlement/authority';
import { drillLeg, phaseOf, type DrillPlan } from './twoDrillPlan';

const fresh = () => createArchiveCareer(1796800400000, 'sport-stable');
const plan: DrillPlan = { id: '198ab33f-2992-445f-8f06-4cc917fc70f1', career: fresh().athlete.createdAtMs, seq: fresh().matchSeq,
  axes: ['power', 'control'], target: 'same-target' };
const start = () => startHomeProgram(fresh(), 'power', false, plan.id + ':0');
const roundtrip = (state: ReturnType<typeof fresh>) => decodeCandidate(encodeCandidate(wrapCandidate(state)))!.delta;

describe('deliberate two-drill itinerary', () => {
  it('honors only full tagged completion and never starts the next drill', () => {
    const running = roundtrip(start());
    expect(phaseOf(plan, running)).toBe('first-active');
    const partial = advanceDevelopment(running, HOME_MS - 1, false);
    expect(phaseOf(plan, partial)).toBe('first-active');
    const completed = roundtrip(advanceDevelopment(partial, 1, false));
    expect(phaseOf(plan, completed)).toBe('second');
    expect(completed.development?.home).toBeNull();
    expect(completed.athlete.axes).toEqual(advanceDevelopment(startHomeProgram(fresh(), 'power'), HOME_MS, false).athlete.axes);
    const second = startHomeProgram(completed, 'control', false, plan.id + ':1');
    expect(phaseOf(plan, second)).toBe('second-active');
    expect(phaseOf(plan, roundtrip(advanceDevelopment(second, HOME_MS, false)))).toBe('done');
  });
  it('does not count a stop, a different same-axis drill, a paused drill or an old/wrong-career receipt', () => {
    const running = start();
    const paused = toggleHomeProgram(running);
    expect(phaseOf(plan, advanceDevelopment(paused, HOME_MS, false))).toBe('first-active');
    const stopped = cancelHomeProgram(running);
    expect(phaseOf(plan, roundtrip(stopped))).toBe('first');
    const unrelated = roundtrip(advanceDevelopment(startHomeProgram(stopped, 'power'), HOME_MS, false));
    expect(phaseOf(plan, unrelated)).toBe('first');
    const completed = roundtrip(advanceDevelopment(running, HOME_MS, false));
    expect(phaseOf({...plan, career:plan.career + 1}, completed)).toBe('invalid');
    expect(phaseOf({...plan, axes:['agility','control']}, completed)).toBe('first');
    expect(phaseOf({...plan, seq:plan.seq + 1}, completed)).toBe('invalid');
  });
});

it('keeps default saves byte-compatible and ignores optional wrong-career or malformed receipts', () => {
  const normal = advanceDevelopment(startHomeProgram(fresh(), 'power'), HOME_MS, false);
  expect(normal.development).not.toHaveProperty('homeCompletion');
  expect(roundtrip(normal).development).toEqual(normal.development);
  const finished = advanceDevelopment(start(), HOME_MS, false);
  const receipt = finished.development!.homeCompletion!;
  const wrongCareer = {...finished, development:{...finished.development!, homeCompletion:{...receipt, career:receipt.career + 1}}};
  expect(phaseOf(plan, roundtrip(wrongCareer))).toBe('first');
  const malformed = {...finished, development:{...finished.development!, homeCompletion:{...receipt, id:'garbage'}}};
  expect(phaseOf(plan, roundtrip(malformed))).toBe('first');
  expect(roundtrip(malformed).athlete.axes).toEqual(finished.athlete.axes);
  expect(startHomeProgram(finished, 'power', false, drillLeg(plan, 0))).toBe(finished);
});


it('admits only a single authoritative Start across two writers and keeps the old economy', async () => {
  const authority = new MemoryAuthority();
  const firstTab = new CandidateCareer(authority);
  const otherTab = new CandidateCareer(authority);
  const a = await firstTab.open(plan.career);
  const b = await otherTab.open(plan.career);
  const startAction = { type: 'develop' as const, change: (s: ReturnType<typeof fresh>) =>
    startHomeProgram(s, 'power', false, drillLeg(plan, 0)) };
  const results = await Promise.all([firstTab.write(a, startAction), otherTab.write(b, startAction)]);
  expect(results.sort()).toEqual(['applied', 'stale']);
  const started = await firstTab.open();
  expect(started.save.delta.development?.home?.drillId).toBe(drillLeg(plan, 0));
  expect(await firstTab.write(started, { type: 'advance', now: plan.career + HOME_MS })).toBe('applied');
  const reloaded = await new CandidateCareer(authority).open();
  expect(phaseOf(plan, reloaded.save.delta)).toBe('second');
  expect(reloaded.save.delta.development?.home).toBeNull();
  expect(reloaded.save.delta.athlete.economy.cashCents).toBe(a.save.delta.athlete.economy.cashCents);
  expect(reloaded.save.result).toEqual(a.save.result);
});
