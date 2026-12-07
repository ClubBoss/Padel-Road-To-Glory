import assert from 'node:assert/strict';
import { CASE_POINT_PRICE, CASE_POOLS, FRAMES, type FrameId } from '../src/experimental/v10b/catalog';
import { availablePool, buyPointCase, equipFrame, initializeEquipment, openEquipmentCase, tradeFrame, tradeValue } from '../src/experimental/v10b/rewards';
import { advanceDelta, buyDeltaGear, canPlayChampion, createDelta, DELTA_AXES, deltaRival, improveDeltaAxis, playDeltaMatch, prepareDeltaMatch, settleDeltaMatch, startDeltaStudy, type DeltaState } from '../src/experimental/w19/deltaEngine';
import { deserializeDelta, serializeDelta } from '../src/experimental/w19/deltaStorage';
import type { MatchPlan } from '../src/core/match/rallyTrace';

const start = 1796600000000;
const seeds = 36;
let eligibleCases = 0, wins = 0, losses = 0, ppCases = 0, duplicatePP = 0, tradedPP = 0;
let purses = 0, maxCareerCases = 0, minCleared = 4, reachedArena = 0, farmingMatches = 0;
const titleDistribution: Record<number, number> = {};

function resolveEquipment(state: DeltaState, run: number) {
  for (const entry of state.equipment!.cases.filter(c => !c.receipt)) {
    state = openEquipmentCase(state,entry.id);
    duplicatePP += state.equipment!.cases.find(c => c.id === entry.id)!.receipt!.points;
  }
  if (run % 3 !== 0) {
    const equipped = state.equipment!.equipped;
    const index = run % 3 === 1 ? 'control' : 'agility';
    const best = state.equipment!.owned.reduce((a,b) => FRAMES[a].axes[index] < FRAMES[b].axes[index] ? b : a,equipped);
    state = equipFrame(state,best);
  }
  if (run % 3 === 2) {
    for (const item of state.equipment!.owned) {
      tradedPP += tradeValue(state,item);
      state = tradeFrame(state,item,state.equipment!.revision);
    }
  }
  while (state.equipment!.points >= CASE_POINT_PRICE) {
    const before = state.equipment!;
    state = buyPointCase(state,before.revision,availablePool(state));
    assert.notEqual(state.equipment, before);
    const entry = state.equipment!.cases.at(-1)!;
    duplicatePP += entry.receipt!.points;
    const residual = entry.receipt!.points ? 0 : tradeValue(state,entry.receipt!.item);
    assert.ok(state.equipment!.points + residual < before.points);
    assert.equal(buyPointCase(state,before.revision,availablePool(state)),state);
    ppCases++;
  }
  return state;
}

for (let run = 0; run < seeds; run++) {
  let state = initializeEquipment(createDelta(start + run));
  for (let match = 0; match < 64; match++) {
    state = advanceDelta(state,state.clockMs + 45_000);
    const champion = canPlayChampion(state);
    const rival = deltaRival(state,champion);
    const plan: MatchPlan = rival.axes.agility >= rival.axes.power + 2 ? 'net_pressure' :
      rival.axes.power >= rival.axes.control + 2 ? 'patient_defense' : 'balanced';
    const before = state;
    if (state.cleared === 4 && champion) {
      const cup = (['glass','overhead','precision'] as const).find(id => !state.arenaMedals?.includes(id)) ?? 'glass';
      state = settleDeltaMatch(prepareDeltaMatch(state,true,plan,cup),plan);
    } else {
      state = playDeltaMatch(state,champion,plan);
    }
    assert.equal(state.matchSeq,before.matchSeq + 1);
    assert.equal(state.athlete.economy.cashCents - before.athlete.economy.cashCents,state.last!.cashCents);
    purses++;
    const won = state.last!.match.winner === 'player_pair';
    wins += Number(won);
    losses += Number(!won);
    const difference = state.equipment!.cases.length - before.equipment!.cases.length;
    eligibleCases += difference;
    if (!won || (!champion && before.localWins >= 2)) assert.equal(difference,0);
    state = resolveEquipment(state,run);
    const axis = [...DELTA_AXES].sort((a,b) => state.athlete.axes[a] - state.athlete.axes[b])[0]!;
    state = improveDeltaAxis(state,axis);
    if (!state.pending && state.gearLevel < 12) state = buyDeltaGear(state,1);
    if (!won) state = startDeltaStudy(state);
  }
  assert.ok(deserializeDelta(serializeDelta(state)));
  minCleared = Math.min(minCleared,state.cleared);
  reachedArena += Number(state.cleared === 4);
  titleDistribution[state.cleared] = (titleDistribution[state.cleared] ?? 0) + 1;
  maxCareerCases = Math.max(maxCareerCases,state.equipment!.cases.filter(c => c.seq !== undefined).length);
  const capped = state.equipment!.cases.length;
  let after = state;
  for (let n = 0; n < 50; n++) {
    after = playDeltaMatch(after,false,'balanced');
    farmingMatches++;
  }
  const remaining = state.cleared === 4 ? 0 : Math.max(0,2-state.localWins);
  assert.ok(after.equipment!.cases.length - capped <= remaining);
}

const plans: MatchPlan[] = ['net_pressure','patient_defense','balanced'];
const profiles: FrameId[] = ['borrowed','club-touch','club-drive','sparrow','placement','overhead','kingfisher'];
const buildResults: Record<string, Record<string,{ wins:number; points:number; differentTraces:number }>> = {};
for (const plan of plans) {
  const result: Record<string,{ wins:number; points:number; differentTraces:number }> = {};
  for (const item of profiles) {
    let matchWins = 0, points = 0, differentTraces = 0;
    for (let i = 0; i < 160; i++) {
      const state = initializeEquipment(createDelta(start + i));
      const sample = { ...state, matchSeq: plan === 'patient_defense' ? 1 : 0 };
      const baseline = playDeltaMatch(sample,false,plan);
      const projected = playDeltaMatch({ ...sample, equipment: { ...sample.equipment!, equipped:item } },false,plan);
      matchWins += Number(projected.last!.match.winner === 'player_pair');
      points += projected.last!.match.events.filter(p => p.winningPair === 'player_pair').length;
      differentTraces += Number(JSON.stringify(projected.last!.match.events) !== JSON.stringify(baseline.last!.match.events));
    }
    result[item] = { wins:matchWins, points, differentTraces };
    if (item !== 'borrowed') assert.ok(differentTraces > 0);
  }
  buildResults[plan] = result;
}
const ppPoolRefund = Object.fromEntries(Object.entries(CASE_POOLS).map(([id,pool]) => [id,
  pool.reduce((acc,[item,weight]) => acc + FRAMES[item].value * weight / 100,0)]));
console.log(JSON.stringify({ seeds, purses, wins, losses, eligibleCases, maxCareerCases, titleDistribution, minCleared, reachedArena,
  farmingMatches, duplicatePP, tradedPP, ppCases, ppPoolRefund, ppPrice:CASE_POINT_PRICE, maximumSingleRefund:27,
  profileTrialsPerCell:160, buildResults },null,2));
