// Research-only counterfactual. Deliberately not imported by the app or save
// serializer. Existing earned case and PP rules remain unchanged.
import {CASE_POOLS,FRAMES,type FrameId} from '../src/experimental/v10b/catalog';
import {availablePool} from '../src/experimental/v10b/rewards';
import type {DeltaState} from '../src/experimental/w19/deltaEngine';
export function knownTargetTrial(s:DeltaState,item:FrameId,price:number){
 const e=s.equipment!;
 if(s.draft||e.owned.includes(item)||!CASE_POOLS[availablePool(s)].some(([id])=>id===item)||
  !Number.isSafeInteger(price)||price<=FRAMES[item].value||e.points<price)return null;
 return {receipt:{kind:'research-only-known-target' as const,item,spent:price,balanceBefore:e.points},
  points:e.points-price,owned:[...e.owned,item],discovered:[...new Set([...e.discovered,item])],equipped:e.equipped};
}
