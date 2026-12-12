// End-to-end kernel proof using existing career actions. Optional evidence
// fixtures carry ordinary engine-earned results, without seeded ranks or rewards.
import assert from 'node:assert/strict';
import type { MatchPlan } from '../../src/core/match/rallyTrace';
import { archiveModel } from '../../src/experimental/bplus/archive';
import { PHYSICAL_POWER_V1_SCALE } from '../../src/experimental/livePractice/sportingSetup';
import { MemoryAuthority } from '../../src/experimental/liveSettlement/authority';
import { CandidateCareer, type CandidateAction } from '../../src/experimental/liveSettlement/candidateCareer';
import { preparedLiveSetup } from '../../src/experimental/liveSettlement/deltaAdapter';
import { playLiveSet } from '../../src/experimental/liveSettlement/driver';
import { verifyLiveRecord } from '../../src/experimental/liveSettlement/record';
import { canPlayChampion, DELTA_ARENA_EVENTS, deltaTourAllowedPlans, deltaTourUnlocked } from '../../src/experimental/w19/deltaEngine';

const career = new CandidateCareer(new MemoryAuthority());
let now = 1796800400000;
await career.open(now);
const rows: unknown[] = [];
const cupTactics = { glass: 'patient_defense', overhead: 'net_pressure', precision: 'balanced' } as const;
async function action(value: CandidateAction) {
  const snapshot = await career.open();
  const status = await career.write(snapshot, value);
  assert.equal(status, 'applied', JSON.stringify(value));
  return career.open();
}
async function train(axis: 'power' | 'agility' | 'control', sessions: number) {
  for (let i = 0; i < sessions; i++) {
    if ((await career.open()).save.delta.athlete.axes[axis] >= 30) return;
    await action({ type: 'train', axis });
    now += 61_000;
    await action({ type: 'advance', now });
  }
}
async function equipEarnedItems() {
  const current = await career.open();
  const archive = current.save.delta.archive!;
  for (const model of archive.owned) {
    const slot = archiveModel(model).slot;
    const equipped = (await career.open()).save.delta.archive!.equipped[slot];
    if (!equipped || archiveModel(model).bonus.power + archiveModel(model).bonus.agility + archiveModel(model).bonus.control >
      archiveModel(equipped).bonus.power + archiveModel(equipped).bonus.agility + archiveModel(equipped).bonus.control) await action({ type: 'equip', model });
  }
}
async function set(live: boolean, assist = false, cup?: (typeof DELTA_ARENA_EVENTS)[number], plan: MatchPlan = 'balanced') {
  const before = (await career.open()).save.delta;
  const champion = canPlayChampion(before);
  const prepared = await action({ type: 'prepare', args: [champion, plan, cup] });
  const setup = preparedLiveSetup(prepared.save.delta);
  const draft = prepared.save.delta.draft!;
  let proof;
  if (live && setup) {
    const record = playLiveSet(setup, PHYSICAL_POWER_V1_SCALE, assist ? 'assist' : 'idle');
    const replay = verifyLiveRecord(record);
    assert(replay.ok);
    const results = await Promise.all([career.settle(record, prepared.save.reservation!), career.settle(record, prepared.save.reservation!)]);
    assert.deepEqual(results.map(r => r.status).sort(), ['applied', 'duplicate']);
    const saved = (await career.open()).save.result;
    assert(saved?.source === 'live');
    proof = { winner: record.outcome.winner, record: record.matchId, receipt: saved.receipt,
      heldInputs: record.attempts.flatMap(a => a.inputs).filter(a => a.racket?.held).length, kernel: record.kernelVersion };
  } else {
    if (cup || before.tour?.active || before.cleared === 4) assert.equal(setup, null);
    await action({ type: 'canonical' });
  }
  const next = (await career.open()).save;
  assert.equal(next.delta.matchSeq, before.matchSeq + 1);
  rows.push({ seq: next.delta.matchSeq, rival: draft.rivalName, champion, cup: draft.arenaEvent, source: next.result?.source,
    xp: next.delta.xp, cleared: next.delta.cleared, equipment: next.delta.archive?.equipped, permanent: next.delta.athlete.axes,
    effective: draft.athleteAxes, earnedMedals: next.delta.arenaMedals, proof });
  return next.delta;
}
await train('power', 3);
await train('control', 3);
assert.deepEqual((await career.open()).save.delta.athlete.axes, { power: 5, agility: 6, control: 6 });
let current = await set(true);
await equipEarnedItems();
for (let i = 0; i < 20 && current.cleared < 1; i++) current = await set(canPlayChampion(current));
assert(current.cleared >= 1);
await equipEarnedItems();
current = await set(true, true);
for (let i = 0; i < 70 && current.cleared < 4; i++) {
  await equipEarnedItems();
  if (i % 3 === 0) await train((['power', 'agility', 'control'] as const)[(i / 3) % 3]!, 7);
  current = await set(false);
}
assert.equal(current.cleared, 4, 'actual titles');
async function qualifyForCup() {
  // The existing career resets local wins on each title (including a cup).
  for (let i = 0; i < 20 && !canPlayChampion(current); i++) current = await set(false);
  assert(canPlayChampion(current));
}
for (const event of DELTA_ARENA_EVENTS) {
  for (let i = 0; i < 10 && !current.arenaMedals?.includes(event); i++) {
    await equipEarnedItems();
    if (i % 2 === 0) await train((['power', 'agility', 'control'] as const)[(i / 2) % 3]!, 12);
    await qualifyForCup();
    current = await set(false, false, event, cupTactics[event]);
  }
}
assert(deltaTourUnlocked(current), 'earned Arena qualification: ' + JSON.stringify({ medals: current.arenaMedals, axes: current.athlete.axes }));
current = (await action({ type: 'startTour', format: 'styles' })).save.delta;
for (const event of DELTA_ARENA_EVENTS) {
  for (let attempt = 0; attempt < 8 && current.tour?.active && !current.tour.active.rounds.some(round => round.event === event); attempt++) {
    const tactic = deltaTourAllowedPlans(current.tour, event)[0]!;
    await qualifyForCup();
    current = await set(false, false, event, tactic);
  }
}
assert.equal(current.tour?.active, undefined);
assert.equal(current.tour?.completed.styles, 1);
console.log(JSON.stringify({ rows, final: { seq: current.matchSeq, titles: current.titles, medals: current.arenaMedals, tour: current.tour } }));
