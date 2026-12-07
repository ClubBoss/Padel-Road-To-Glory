import {Mulberry32Rng} from '../../adapters/rng/prng';
import {FRAMES,CASE_POOLS,isTourFrame,type FrameId,type PoolId} from './catalog';
import type {EquipmentCase} from './rewards';


export const PERMANENT_REWARDS = 'permanent-v1' as const;
export const PP_CHANCE = 35;
export const PP_BONUS = 12;
export const GUARANTEE = 3;
export const TOUR_GUARANTEE = 2;
export const targetCost = (id:FrameId) => isTourFrame(id)?48:36;
// Immutable v1 reference ordinary-win purses, copied from the reviewed frontier table.
const PURSES_V1=[2000,3200,4800,6800] as const;
export const tierPurse = (tier:number) => PURSES_V1[tier]!;
// Context is derived from the immutable entitlement identity, not current league.
export function earningTier(id:string):number {
 if(id==='milestone:first-win')return 0;
 const parts=id.split(':');
 if(parts[0]==='win')return Number(parts[1]);
 if(parts[1]==='title')return Number(parts[2])-1;
 return 3;
}
export function permanentPool(pool:PoolId,id:string):PoolId {
 return pool==='title-1'&&earningTier(id)>=1?'tour-1':pool;
}
export function duplicateCash(tier:number,item:FrameId):number {
 return Math.floor(tierPurse(tier)*(isTourFrame(item)?0.4:FRAMES[item].rarity==='rare'?0.3:0.2));
}
export function bonusPoints(seed:number,id:string,chance=PP_CHANCE,amount=PP_BONUS):number {
 return new Mulberry32Rng(seed+':permanent-pp-v1:'+id).nextInt(0,100)<chance?amount:0;
}
type Progress={owned:ReadonlySet<FrameId>;rareMisses:number;tourMisses:number};
export function eligibleMissing(pool:PoolId,owned:ReadonlySet<FrameId>):FrameId[] {
 const available:FrameId[]=CASE_POOLS[pool].map(([id])=>id).filter(id=>!owned.has(id));
 if(pool==='club-1')return available;
 if(pool==='tour-1'){
  const tour=available.filter(isTourFrame);
  if(tour.length)return tour;
 }
 return available.filter(id=>FRAMES[id].rarity==='rare'&&!isTourFrame(id));
}
export function permanentDraw(seed:number,entry:EquipmentCase,progress:Progress,threshold?:number){
 const missing=eligibleMissing(entry.pool,progress.owned);
 const club=entry.pool==='club-1';
 const tour=entry.pool==='tour-1'&&missing.some(isTourFrame);
 const misses=tour?progress.tourMisses:progress.rareMisses;
 const limit=threshold??(tour?TOUR_GUARANTEE:GUARANTEE);
 const rng=new Mulberry32Rng(seed+':equipment-v1:'+entry.id);
 let draw=rng.nextInt(0,100);
 let item:FrameId=CASE_POOLS[entry.pool][0]![0];
 for(const [id,weight] of CASE_POOLS[entry.pool]){if(draw<weight){item=id;break;}draw-=weight;}
 // Club collection has only four earned opportunities. Preserve natural new draws;
 // replace a duplicate with a missing club model, never add another entitlement.
 const guaranteed=missing.length>0&&!missing.includes(item)&&(club||misses>=limit-1);
 if(guaranteed)item=missing[rng.nextInt(0,missing.length)]!;
 const duplicate=progress.owned.has(item);
 const nextMisses=missing.length===0?0:missing.includes(item)?0:misses+1;
 return {item,duplicate,guaranteed,rareMisses:club||tour?progress.rareMisses:nextMisses,tourMisses:tour?nextMisses:progress.tourMisses};
}
// Opening order is explicit; target acquisitions can occur between sporting openings.
export function permanentProgress(cases:readonly EquipmentCase[]){
 const owned=new Set<FrameId>(['borrowed']);
 let rareMisses=0,tourMisses=0;
 const opened=cases.filter(c=>c.receipt).sort((a,b)=>(a.receipt!.opened??0)-(b.receipt!.opened??0));
 for(const c of opened){
  owned.add(c.receipt!.item);
  if(c.target===undefined){rareMisses=c.receipt!.rareMisses??0;tourMisses=c.receipt!.tourMisses??0;}
 }
 return {owned,rareMisses,tourMisses,opened};
}
