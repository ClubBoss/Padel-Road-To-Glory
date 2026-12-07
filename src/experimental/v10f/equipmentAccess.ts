import { CASE_POOLS, FRAMES, type FrameId } from '../v10b/catalog';
import { availablePool, tradeValue, pointPurchaseEligibility } from '../v10b/rewards';
import type { DeltaState } from '../w19/deltaEngine';
import { ELITE_CASE_CAP } from '../v10d/career';

/** Honest discovery guidance; no new entitlement or acquisition rule. */
export function equipmentAccess(s: DeltaState, item: FrameId) {
 const e=s.equipment!;
 const pool=availablePool(s);
 const odds=(id:keyof typeof CASE_POOLS)=>CASE_POOLS[id].find(([frame])=>frame===item)?.[1]??0;
 const unopened=e.cases.filter(c=>!c.receipt&&odds(c.pool)>0).length;
 const tradeable=e.owned.reduce((sum,id)=>sum+tradeValue(s,id),0);
 const laterOdds=odds('circuit-1');
 const championOdds=odds('title-1');
 const eliteRemaining=ELITE_CASE_CAP-e.cases.filter(c=>c.id.startsWith('milestone:elite:')).length;
 const futureSport=s.cleared<4 || (s.arenaMedals?.length??0)<3 || eliteRemaining>0;
 return {owned:e.owned.includes(item),discovered:e.discovered.includes(item),poolOdds:odds(pool),laterOdds,championOdds,unopened,points:e.points,tradeable,
  ppReady:pointPurchaseEligibility(s,e.revision,{pool}).allowed, canFund:pointPurchaseEligibility({...s,equipment:{...e,points:e.points+tradeable}},e.revision,{pool}).allowed,
  futureSport,eliteRemaining,deterministic:item==='sparrow'||item==='borrowed',rarity:FRAMES[item].rarity};
}
