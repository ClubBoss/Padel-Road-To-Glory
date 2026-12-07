import { describe, expect, it } from 'vitest';
import { enableLoot } from '../v8b/earnedLoot';
import { careerVariant, PR40_KEY } from '../v8c/variant';
import { earnedFrames, enableEarnedFrames, equipClubFrame, settleCareerAwards } from '../v9a/earnedFrames';
import { canPlayChampion, createDelta, effectiveAxes, lockDeltaTactic, playDeltaMatch,
  prepareDeltaMatch, settleDeltaMatch, startDeltaStudy, advanceDelta, type DeltaState } from '../w19/deltaEngine';
import { deserializeDelta, serializeDelta } from '../w19/deltaStorage';
import { CASE_POINT_PRICE, CASE_POOLS, FRAMES } from './catalog';
import { availablePool, buyBasicFrame, buyPointCase, equipFrame, initializeEquipment, openEquipmentCase, tradeFrame, tradeValue } from './rewards';

const time = 1796600000000;
const save = (s: DeltaState) => deserializeDelta(serializeDelta(s))!;
const candidate = (seed = time) => initializeEquipment(createDelta(seed));

function firstOutcome(winner: 'player_pair' | 'opponent_pair') {
  for (let n = 0; n < 100; n++) {
    const state = candidate(time + n);
    const draft = prepareDeltaMatch(state, false, 'balanced');
    if (draft.draft?.choices.balanced.winner === winner) return { state, draft };
  }
  throw new Error('No recorded match for requested outcome');
}

function championReadyCareer() {
  const state = candidate();
  return { ...state, athlete: { ...state.athlete, axes: { power: 25, agility: 25, control: 25 } } };
}

function advanceCareer(target: number) {
  let s = championReadyCareer();
  for (let i = 0; i < 75 && s.cleared < target; i++) s = playDeltaMatch(s, canPlayChampion(s), 'balanced');
  expect(s.cleared).toBe(target);
  return s;
}

describe('V10.B earned equipment', () => {
  it('settles the unchanged first-match trace, full purse and XP with an independent entitlement', () => {
    const { state, draft } = firstOutcome('player_pair');
    const original = createDelta(state.athlete.createdAtMs);
    const sameSet = settleDeltaMatch(prepareDeltaMatch(original,false,'balanced'),'balanced');
    const resumed = save(lockDeltaTactic(draft,'balanced'));
    const result = save(settleDeltaMatch(resumed,'balanced'));
    expect(result.last?.match).toEqual(sameSet.last?.match);
    expect(result.last?.cashCents).toBe(sameSet.last?.cashCents);
    expect(result.xp).toBe(sameSet.xp);
    expect(result.athlete.economy.cashCents - state.athlete.economy.cashCents).toBe(result.last?.cashCents);
    expect(result.equipment?.cases).toEqual([{ id: 'milestone:first-win', pool: 'club-1', seq: 1 }]);
    expect(settleDeltaMatch(result,'balanced')).toBe(result);
    expect(settleDeltaMatch(resumed,'net_pressure')).toBe(resumed);
  });

  it('maintains loss payout, XP and free recovery without case or spending', () => {
    const { state, draft } = firstOutcome('opponent_pair');
    const result = settleDeltaMatch(draft,'balanced');
    expect(result.xp).toBe(state.xp + 12);
    expect(result.last?.cashCents).toBe(600);
    expect(result.equipment?.cases).toHaveLength(0);
    const studied = advanceDelta(startDeltaStudy(result),result.clockMs + 30_000);
    expect(studied.athlete.economy.cashCents).toBe(result.athlete.economy.cashCents);
    expect(studied.xp).toBe(result.xp + 12);
  });

  it('bounds qualifying ordinary repeats, records actual titles and excludes old arena farming', () => {
    let s = championReadyCareer();
    for (let n = 0; n < 30; n++) s = playDeltaMatch(s,false,'balanced');
    expect(s.wins).toBeGreaterThan(22);
    expect(s.equipment?.cases.map(c => c.id)).toEqual(['milestone:first-win','win:0:2']);
    const title = playDeltaMatch(s,true,'balanced');
    expect(title.cleared).toBe(1);
    expect(title.equipment?.cases.at(-1)?.id).toBe('milestone:title:1');
    const regional = advanceCareer(2);
    const old = regional.equipment?.cases[0];
    expect(availablePool(regional)).toBe('circuit-1');
    expect(old?.pool).toBe('club-1');
    expect(openEquipmentCase(regional,old!.id).equipment?.cases[0]?.receipt?.item).toBe(
      openEquipmentCase(title,old!.id).equipment?.cases[0]?.receipt?.item);
    let arena = advanceCareer(4);
    for (let n = 0; n < 2; n++) {
      for (let i = 0; i < 12 && !canPlayChampion(arena); i++) arena = playDeltaMatch(arena,false,'balanced');
      const result = prepareDeltaMatch(arena,true,'balanced','glass');
      expect(result.draft).toBeTruthy();
      arena = settleDeltaMatch(result,'balanced');
      arena = playDeltaMatch(playDeltaMatch(arena,false,'balanced'),false,'balanced');
    }
    expect(arena.equipment?.cases.filter(c => c.id === 'milestone:cup:glass')).toHaveLength(1);
    expect(arena.equipment?.cases.some(c => c.id.startsWith('win:4'))).toBe(false);
    expect(save(arena).equipment).toEqual(arena.equipment);
  });

  it('settles draws once, converts only current duplicates and preserves discovered models after trade', () => {
    let s = advanceCareer(4);
    for (const entry of s.equipment!.cases) {
      const before = s;
      s = openEquipmentCase(s,entry.id);
      const receipt = s.equipment!.cases.find(c => c.id === entry.id)!.receipt!;
      expect(receipt.points).toBe(before.equipment!.owned.includes(receipt.item) ? FRAMES[receipt.item].value : 0);
      expect(openEquipmentCase(save(s),entry.id)).toEqual(s);
      expect(s.athlete.economy).toEqual(before.athlete.economy);
    }
    const item = s.equipment!.owned.find(i => tradeValue(s,i) > 0)!;
    const equipped = equipFrame(s,item);
    expect(tradeValue(equipped,item)).toBe(0);
    expect(tradeValue(s,'borrowed')).toBe(0);
    const revision = s.equipment!.revision;
    const traded = tradeFrame(s,item,revision);
    expect(traded.equipment!.owned).not.toContain(item);
    expect(traded.equipment!.discovered).toContain(item);
    expect(traded.equipment!.points).toBe(s.equipment!.points + FRAMES[item].value);
    expect(tradeFrame(traded,item,revision)).toBe(traded);
    expect(save(traded)).toEqual(traded);
  });

  it('makes every PP purchase a net sink and prevents simultaneous duplicate purchase and rerolls', () => {
    let s = advanceCareer(4);
    for (const c of s.equipment!.cases) s = openEquipmentCase(s,c.id);
    for (const pool of Object.values(CASE_POOLS)) {
      expect(pool.reduce((sum,[,weight]) => sum + weight,0)).toBe(100);
      for (const [item] of pool) expect(FRAMES[item].value).toBeLessThan(CASE_POINT_PRICE);
    }
    expect(s.equipment!.points).toBeGreaterThanOrEqual(CASE_POINT_PRICE);
    const old = s;
    s = buyPointCase(s,s.equipment!.revision,availablePool(s));
    const item = s.equipment!.cases.at(-1)!.receipt!.item;
    expect(s.equipment!.points).toBeLessThan(old.equipment!.points);
    const receipt = s.equipment!.cases.at(-1)!.receipt!;
    const residual = receipt.points ? 0 : tradeValue(s,item);
    expect(s.equipment!.points + residual).toBeLessThan(old.equipment!.points);
    expect(buyPointCase(s,old.equipment!.revision,availablePool(s))).toBe(s);
    expect(save(s)).toEqual(s);
    expect(deserializeDelta(serializeDelta({ ...s, equipment: { ...s.equipment!, points: s.equipment!.points + 1 } }))).toBeNull();
  });

  it('keeps basic access deterministic and freezes actual profile effects during a set', () => {
    const { state, draft } = firstOutcome('player_pair');
    const result = settleDeltaMatch(draft,'balanced');
    const economy = state.athlete.economy;
    const broke = { ...state, athlete: { ...state.athlete, economy: { ...economy, cashCents: 0, lifetimeSpentCents: economy.lifetimeEarnedCents } } };
    expect(buyBasicFrame(broke)).toBe(broke);
    expect(startDeltaStudy(broke).study).not.toBeNull();
    expect(prepareDeltaMatch(broke,false,'balanced').draft).not.toBeNull();
    const bought = buyBasicFrame(result);
    expect(bought.equipment!.points).toBe(0);
    expect(buyBasicFrame(bought)).toBe(bought);
    expect(tradeValue(bought,'sparrow')).toBe(0);
    const basic = equipFrame(bought,'sparrow');
    expect(basic.athlete.axes).toEqual(state.athlete.axes);
    expect(effectiveAxes(basic).agility).toBeGreaterThan(effectiveAxes(bought).agility);
    expect(effectiveAxes(basic).power).toBeLessThan(effectiveAxes(bought).power);
    const opening = prepareDeltaMatch(basic,false,'patient_defense');
    expect(opening.draft?.equipmentFrame).toBe('sparrow');
    expect(opening.draft?.athleteAxes).toEqual(effectiveAxes(basic));
    expect(equipFrame(opening,'borrowed')).toBe(opening);
    expect(save(opening)).toEqual(opening);
  });

  it('migrates PR40 ownership without writing legacy state, re-crediting history or changing its saved opening', () => {
    const { state } = firstOutcome('player_pair');
    const old = enableEarnedFrames(enableLoot(createDelta(state.athlete.createdAtMs),'choice'),'bag');
    let legacy = settleCareerAwards(old,playDeltaMatch(old,false,'balanced'));
    legacy = equipClubFrame(legacy,earnedFrames(legacy)!.prizes[0]!.item as 'club-touch');
    legacy = prepareDeltaMatch(legacy,false,'balanced');
    const raw = serializeDelta(legacy);
    const migrated = initializeEquipment(save(legacy), earnedFrames(legacy)?.prizes);
    expect(migrated.equipment?.equipped).toBe(legacy.clubFrame);
    expect(migrated.equipment?.cases).toEqual([]);
    expect(migrated.equipment?.points).toBe(0);
    expect(migrated.athlete.economy).toEqual(legacy.athlete.economy);
    expect(migrated.draft).toEqual(legacy.draft);
    expect(serializeDelta(legacy)).toBe(raw);
    expect(save(migrated)).toEqual(migrated);
    const next = settleDeltaMatch(migrated,'balanced');
    expect(next.last?.match).toEqual(settleDeltaMatch(legacy,'balanced').last?.match);
    expect(next.equipment?.cases.some(c => c.id === 'milestone:first-win')).toBe(false);
    expect(careerVariant('?v10a2=1&homeproof=1&gear=earned&prep=auto&reveal=bag').key).toBe(PR40_KEY);
    const variant = careerVariant('?v10b=1&import=pr40');
    expect(careerVariant(variant.languageHref(false).split('?')[1]!).key).toBe(variant.key);
    expect(variant.key).not.toBe(PR40_KEY);
  });
});
