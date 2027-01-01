// Versioned six-rarity career pool. No real-money purchases; no change to legacy pools.
import type { PrimaryAxes } from '../../core/types';
import { Mulberry32Rng } from '../../adapters/rng/prng';
import type { ArchiveProgress, ArchiveCase, ArchiveSlot, ModelId } from './archive';
export const EQUIPMENT_BALANCE_DB_SUFFIX='_equipment_balance_test_v1';
export const RARITY_POOL_DB_SUFFIX='_six_rarity_test_v1';
export const RARITY_POOL_108_DB_SUFFIX='_six_rarity_test_v2';
export const RARITY_POOL_TARGET_DB_SUFFIX='_six_rarity_test_v3';
export const RARITY_POOL_HIGH_COURT_DB_SUFFIX='_six_rarity_test_v7';
export const RARITY_POOL_SMOOTH_DB_SUFFIX='_six_rarity_test_v6';
export const RARITY_POOL_FOUR_AXES_DB_SUFFIX='_six_rarity_test_v5';
export const RARITY_POOL_INTEGER_DB_SUFFIX='_six_rarity_test_v4';
export const RARITY_POOL_PRICE=18;
export const RARITY_POOL_ORDER=['common','rare','epic','mythic','legendary','ultra'] as const;
export type PoolRarity=typeof RARITY_POOL_ORDER[number];
export type RarityPoolId=`r:${ArchiveSlot}:${PoolRarity}:${string}`;
export const RARITY_POOL_BASE=[69,18,7,5.5,.45,.05] as const;
const BASE_SCALE=[1,1.5,2.1,3,3.9,5] as const, LEVEL_GAP=[0,.4,.7,.9,1], TOP_BONUS=[0,.08,.14,.18,.2];
const SLOT_WEIGHT={racket:1,shoes:1,jersey:1.7,shorts:1.8,overgrip:1,wristband:1.8};
const VECTORS={
 racket:[['drive',{power:1.2,agility:.25,control:.55}],['precision',{power:.6,agility:.25,control:1.15}],['allround',{power:.8,agility:.55,control:.65}]],
 shoes:[['sprint',{power:0,agility:1.1,control:.15}],['stability',{power:0,agility:.9,control:.35}],['tempo',{power:0,agility:1,control:.25}]],
 jersey:[['motion',{power:0,agility:.4,control:.1}],['focus',{power:0,agility:.3,control:.2}],['versatile',{power:0,agility:.35,control:.15}]],
 shorts:[['flex',{power:0,agility:.45,control:.05}],['balance',{power:0,agility:.35,control:.15}],['stride',{power:0,agility:.4,control:.1}]],
 overgrip:[['firm',{power:.3,agility:0,control:.55}],['touch',{power:.1,agility:0,control:.75}],['hybrid',{power:.2,agility:0,control:.65}]],
 wristband:[['steady',{power:0,agility:0,control:.35}],['swift',{power:0,agility:.1,control:.25}],['flex',{power:.05,agility:0,control:.30}]],
} satisfies Record<ArchiveSlot,[string,PrimaryAxes][]>;
export const rarityPoolModels=(Object.keys(VECTORS) as ArchiveSlot[]).flatMap(slot=>RARITY_POOL_ORDER.flatMap(rarity=>VECTORS[slot].map(([role,vector],index)=>{
 const id:RarityPoolId=`r:${slot}:${rarity}:${role}`;
 const scale=BASE_SCALE[RARITY_POOL_ORDER.indexOf(rarity)];
 const grade=rarity==='mythic'?'epic':rarity==='ultra'?'legendary':rarity;
 const bonus={power:vector.power*scale,agility:vector.agility*scale,control:vector.control*scale};
 return {id,slot,rarity,role,vector,grade,tier:1 as const,bonus,catalogueVersion:index===2?2 as const:1 as const};
})));
export const rarityPoolModelsFor=(p?:Pick<ArchiveProgress,'rarityPoolV1'>)=>(p?.rarityPoolV1===2||p?.rarityPoolV1===3||p?.rarityPoolV1===4||p?.rarityPoolV1===5||(p?.rarityPoolV1===6||p?.rarityPoolV1===7))?rarityPoolModels:rarityPoolModels.filter(x=>x.catalogueVersion===1);
const byId=new Map(rarityPoolModels.map(m=>[m.id,m]));
export const rarityPoolModel=(id:string)=>byId.get(id as RarityPoolId);
export const nativeRarity=(id:string)=>rarityPoolModel(id)?.rarity;
export function rarityPoolScale(id:string,level=1):number|undefined{
 const m=rarityPoolModel(id);if(!m)return;
 const i=RARITY_POOL_ORDER.indexOf(m.rarity),own=BASE_SCALE[i],next=BASE_SCALE[i+1];
 return next===undefined?own*(1+TOP_BONUS[level-1]):own+(next-own)*LEVEL_GAP[level-1];
}
export function rarityPoolPoints(id:string,level:number):PrimaryAxes|undefined{
 const m=rarityPoolModel(id),scale=rarityPoolScale(id,level);if(!m||scale===undefined)return;
 const size=scale*SLOT_WEIGHT[m.slot]; const round=(x:number)=>Math.round(x*100)/100;
 const power=round(m.vector.power*size),agility=round(m.vector.agility*size);
 return {power,agility,control:round(round((m.vector.power+m.vector.agility+m.vector.control)*size)-power-agility)};
}
export function rarityPoolMisses(p:Pick<ArchiveProgress,'cases'>):number{
 let misses=0;
 for(const c of p.cases){
  if(c.kind==='commission')continue;
  if(c.draws.some(d=>nativeRarity(d.id)==='legendary'||nativeRarity(d.id)==='ultra'))misses=0;
  else misses++;
 }
 return Math.min(misses,29);
}
export function rarityPoolOdds(p:Pick<ArchiveProgress,'cases'>):Record<PoolRarity,number>{
 const misses=rarityPoolMisses(p),boost=Math.max(0,misses-14);
 const rates=misses===29?[0,0,0,0,99.95,.05]:[69-boost,18,7,5.5,.45+boost,.05];
 return Object.fromEntries(RARITY_POOL_ORDER.map((r,i)=>[r,rates[i]])) as Record<PoolRarity,number>;
}
// Ordinal makes every actual paid/earned case share one transparent deterministic stream.
// Season/trophy tier remains in its signed receipt solely for unchanged native PP/Cash grants.
export function rarityPoolDraw(p:Pick<ArchiveProgress,'cases'|'owned'|'rarityPoolV1'>,seed:number):ArchiveCase['draws'][number]{
 const rng=new Mulberry32Rng(`${seed}:six-rarity-v1:${p.cases.length+1}`);
 const roll=rng.nextInt(0,10000), odds=rarityPoolOdds(p);
 let cutoff=0;
 const rarity=RARITY_POOL_ORDER.find(r=>{cutoff+=Math.round(odds[r]*100);return roll<cutoff;})!;
 const pool=rarityPoolModelsFor(p).filter(m=>m.rarity===rarity);
 const natural=pool[rng.nextInt(0,pool.length)]!,owned=p.owned.includes(natural.id);
 const missing=pool.filter(m=>!p.owned.some(id=>rarityPoolModel(id)?.slot===m.slot));
 // No loss of natural rarity, even when filling an empty slot.
 const replacement=owned&&missing.length?missing[rng.nextInt(0,missing.length)]:undefined;
 const item=replacement??natural;
 return {id:item.id as ModelId,duplicate:p.owned.includes(item.id),...(replacement?{protection:'slot' as const}:{})};
}

export function rarityPoolPaidBonus(p:Pick<ArchiveProgress,'cases'>,seed:number):{bonusPpHalf:number;cashCents:number}{
 const ordinal=p.cases.filter(c=>c.kind==='sport').length+1;
 const rng=new Mulberry32Rng(`${seed}:six-rarity-paid-bonus-v2:${ordinal}`);
 return {bonusPpHalf:rng.nextInt(0,100)<10?2:0,cashCents:25};
}

/** A complete series still needs six distinct slot families. Each owned exact
 * model can count only once; a rarity therefore has at most three full series. */
export function raritySeriesProgress(owned:readonly ModelId[]){
  const ids=new Set(owned),slots=Object.keys(VECTORS) as ArchiveSlot[];
  return RARITY_POOL_ORDER.map(rarity=>{
    const counts=slots.map(slot=>rarityPoolModels.filter(m=>m.slot===slot&&m.rarity===rarity&&ids.has(m.id)).length);
    const complete=Math.min(...counts),missing=slots.filter((_,i)=>counts[i]===complete);
    return {rarity,complete,have:complete===3?6:6-missing.length,missing:complete===3?[]:missing};
  });
}
export const nextRaritySeries=(owned:readonly ModelId[])=>raritySeriesProgress(owned).filter(s=>s.complete<3).sort((a,b)=>b.have-a.have||RARITY_POOL_ORDER.indexOf(a.rarity)-RARITY_POOL_ORDER.indexOf(b.rarity))[0];
