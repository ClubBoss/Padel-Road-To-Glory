import { describe, expect, it } from 'vitest';
import { canPlayChampion, createDelta, equipDeltaEdition, effectiveAxes, improveDeltaEdition, playDeltaMatch, prepareDeltaMatch, lockDeltaTactic, settleDeltaMatch, type DeltaState } from '../../src/experimental/w19/deltaEngine';
import { serializeDelta } from '../../src/experimental/w19/deltaStorage';
import { applyEarnedPrize, deserializeLoot, enableLoot, lootSaveKey, lootState, openPrize, prizeItem, toggleChampionShirt, type LootMode } from '../../src/experimental/v8b/earnedLoot';

const T = 1765100000000;
function athlete(mode?: LootMode, seed = T): DeltaState {
  const s = createDelta(seed);
  const ready = { ...s, athlete: { ...s.athlete, axes: { power:30, agility:30, control:30 } } };
  return mode ? enableLoot(ready, mode) : ready;
}
function step(s: DeltaState) {
  return applyEarnedPrize(s, playDeltaMatch(s, canPlayChampion(s), 'balanced'));
}
function reach(s: DeltaState, title: number) {
  for (let i=0; i<120 && s.cleared<title; i++) s=step(s);
  expect(s.cleared).toBe(title);
  return s;
}
describe('V8B earned prize experiment', () => {
  it('B0 is unchanged; B1 and B2 grant equal functional state and deterministic prize provenance', () => {
    const b0 = reach(athlete(), 4);
    const b1 = reach(athlete('direct'),4);
    const b2 = reach(athlete('bag'),4);
    expect(lootState(b0)).toBeUndefined();
    expect(b1.athlete).toEqual(b2.athlete);
    expect(b1.workshop).toEqual(b2.workshop);
    expect(b1.last).toEqual(b2.last);
    const prizes = lootState(b2)!.prizes;
    expect(prizes.map(p=>p.id)).toEqual(['first-win','title-1','title-2','title-3','title-4']);
    expect(prizes.map(p=>p.spent)).toEqual([0,0,9000,9000,0]);
    expect(prizes[4]!.cashRetained).toBe(9000);
    expect(b1.athlete.economy.cashCents + 18000).toBe(b0.athlete.economy.cashCents);
    expect(effectiveAxes(b1)).toEqual(effectiveAxes(b0));
    expect(lootState(b1)!.prizes.map(p=>({...p,opened:false}))).toEqual(prizes);
    expect(prizeItem('title-2',T)).not.toBe(prizeItem('title-2',T+1));
    expect(prizeItem('title-2',T)).not.toBe(prizeItem('title-3',T));
    expect(lootSaveKey('direct')).not.toBe(lootSaveKey('bag'));
    expect(deserializeLoot(serializeDelta(b1),'direct')).toEqual(b1);
    expect(deserializeLoot(serializeDelta(b1),'bag')).toBeNull();
    expect(deserializeLoot(serializeDelta(b2),'bag')).toEqual(b2);
  });
  it('settles only once on an actual selected match; reveal and cosmetics are power neutral', () => {
    const s = athlete('bag');
    const draft = lockDeltaTactic(prepareDeltaMatch(s,false,'balanced'),'balanced');
    const settled = applyEarnedPrize(draft, settleDeltaMatch(draft,'balanced'));
    expect(settled.wins).toBe(1);
    expect(lootState(settled)!.prizes).toHaveLength(1);
    const replay = settleDeltaMatch(settled,'balanced');
    expect(applyEarnedPrize(settled,replay)).toBe(settled);
    const opened = openPrize(settled,'first-win');
    expect(openPrize(opened,'first-win')).toBe(opened);
    expect(opened.athlete).toBe(settled.athlete);
    expect(deserializeLoot(serializeDelta(opened),'bag')).toEqual(opened);
    const title = reach(opened,1);
    const shirt = toggleChampionShirt(title);
    expect(lootState(shirt)!.championShirt).toBe(true);
    expect(effectiveAxes(shirt)).toEqual(effectiveAxes(title));
    expect(shirt.athlete).toBe(title.athlete);
  });
  it('preserves direct acquisition, tier restrictions, equipment tradeoffs and duplicate ownership', () => {
    const early = athlete('direct');
    expect(improveDeltaEdition(early,'placement')).toBe(early);
    let s = reach(early,2);
    const desired = prizeItem('title-3',T);
    if (desired!=='placement' && desired!=='overhead') throw new Error('frame expected');
    s = improveDeltaEdition(s,desired);
    expect(s.workshop?.[desired]).toBe(0);
    const bought = s.athlete.ownedItemIds;
    const other = desired==='placement'?'overhead':'placement';
    const attack = equipDeltaEdition(s,'overhead'), control = equipDeltaEdition(s,'placement');
    expect(effectiveAxes(attack).power).toBeGreaterThan(effectiveAxes(control).power);
    expect(effectiveAxes(control).control).toBeGreaterThan(effectiveAxes(attack).control);
    expect(attack.athlete.equippedItems.racket).not.toBe(control.athlete.equippedItems.racket);
    s=reach(s,4);
    expect(lootState(s)!.prizes.slice(-2).every(p=>p.spent===0 && p.cashRetained===9000)).toBe(true);
    expect(s.athlete.ownedItemIds).toEqual(bought);
    expect(s.workshop?.[other]).toBe(0);
    const again=step(s);
    expect(lootState(again)!.prizes).toEqual(lootState(s)!.prizes);
  });
  it('losses retain the V7 purse and XP without earning prizes', () => {
    const fresh = createDelta(T);
    let s = enableLoot({...fresh, athlete:{...fresh.athlete,axes:{power:1,agility:1,control:1}}},'bag');
    let losses=0;
    for(let i=0;i<12;i++){
      const normal=playDeltaMatch(s,false,'balanced');
      const after=applyEarnedPrize(s,normal);
      if(normal.last?.match.winner==='opponent_pair'){
        losses++;
        expect(after).toBe(normal);
        expect(after.last!.cashCents).toBeGreaterThan(0);
        expect(after.last!.xp).toBeGreaterThan(0);
      }
      s=after;
    }
    expect(losses).toBeGreaterThan(0);
  });
});
