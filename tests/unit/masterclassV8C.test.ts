import { describe, expect, it } from 'vitest';
import { careerVariant } from '../../src/experimental/v8c/variant';
import { createDelta, canPlayChampion, playDeltaMatch, type DeltaState } from '../../src/experimental/w19/deltaEngine';
import { serializeDelta } from '../../src/experimental/w19/deltaStorage';
import { applyEarnedPrize, deserializeLoot, enableLoot, lootState, resolvePrizeChoice } from '../../src/experimental/v8b/earnedLoot';
const seed=1765100000000;
const fresh=()=>{const s=createDelta(seed);return {...s,athlete:{...s.athlete,axes:{power:30,agility:30,control:30}}};};
function reach(s:DeltaState){for(let i=0;i<120&&s.cleared<2;i++)s=applyEarnedPrize(s,playDeltaMatch(s,canPlayChampion(s),'balanced'));expect(s.cleared).toBe(2);return s;}
describe('V8C integrated modes and choices',()=>{
  it('isolates controls, variants and language routes',()=>{
    const searches=['','?v8a=1','?loot=direct','?loot=bag','?v8c=1','?v8c=1&reward=cash','?v8c=1&reward=direct','?v8c=1&reward=bag','?v8c=1&guided=0'];
    const variants=searches.map(careerVariant);
    expect(new Set(variants.map(v=>v.key)).size).toBe(searches.length);
    for(const v of variants)expect(careerVariant(v.languageHref(false).split('?')[1]??'').key).toBe(v.key);
  });
  it('credits full cash, persists the choice, and never duplicates a frame or purse',()=>{
    const control=reach(fresh()), s=reach(enableLoot(fresh(),'choice'));
    expect(s.athlete.economy.cashCents).toBe(control.athlete.economy.cashCents);
    const loaded=deserializeLoot(serializeDelta(s),'choice')!;
    expect(loaded).toEqual(s);
    expect(lootState(loaded)?.prizes.find(p=>p.id==='title-2')?.choice).toBe('pending');
    const kept=resolvePrizeChoice(loaded,'title-2','cash');
    expect(kept.athlete).toEqual(loaded.athlete);
    expect(resolvePrizeChoice(kept,'title-2','gear')).toBe(kept);
    const gear=resolvePrizeChoice(loaded,'title-2','gear');
    expect(gear.athlete.economy.cashCents).toBe(loaded.athlete.economy.cashCents-9000);
    expect(resolvePrizeChoice(gear,'title-2','gear')).toBe(gear);
    expect(deserializeLoot(serializeDelta(gear),'choice')).toEqual(gear);
    expect(deserializeLoot(serializeDelta(gear),'direct')).toBeNull();
  });
});
