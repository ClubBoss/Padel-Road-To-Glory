// Fresh v4 TEST: compact integer gear attributes. One gear point contributes
// exactly .5 prior kit units; the existing court kernel adds .9 × kit units.
// Body ranks, training, perk prerequisites and gear odds are not rescaled.
import type { PrimaryAxes } from '../../core/types';
import { rarityPoolModel,RARITY_POOL_ORDER } from './rarityPool';
export const INTEGER_GEAR_UNIT=.5;
const INIT:Readonly<Record<string,readonly [number,number,number]>>={
 'racket:drive':[2,1,0],'racket:precision':[1,0,2],'racket:allround':[1,1,1],
 'shoes:sprint':[0,2,0],'shoes:stability':[0,0,2],'shoes:tempo':[0,1,1],
 'jersey:motion':[0,2,0],'jersey:focus':[0,0,2],'jersey:versatile':[0,1,1],
 'shorts:flex':[0,2,0],'shorts:balance':[0,0,2],'shorts:stride':[0,1,1],
 'overgrip:firm':[2,0,0],'overgrip:touch':[0,0,2],'overgrip:hybrid':[1,0,1],
 'wristband:steady':[0,0,1],'wristband:swift':[0,1,0],'wristband:flex':[1,0,0]
};
const CAP={racket:20,shoes:14,jersey:11,shorts:11,overgrip:11,wristband:11};
const CONTROL={racket:10,shoes:4,jersey:5,shorts:4,overgrip:9,wristband:8};
const AGILITY={racket:6,shoes:12,jersey:8,shorts:9,overgrip:0,wristband:5};
/** Every level adds one whole point. Linear rarity progression permits a
 * developed lower rarity to beat an unupgraded higher rarity. Equal slot /
 * rarity / level budgets. Static axis ceilings keep any legal six-slot kit
 * inside the already-existing 20-unit signed court input limit. */
export function integerPoolPoints(id:string,level:number):PrimaryAxes|undefined{
 const m=rarityPoolModel(id);if(!m||!Number.isInteger(level)||level<1||level>5)return;
 const initial=INIT[m.slot+':'+m.role];if(!initial)return;
 const v=[...initial] as [number,number,number],base=v[0]+v[1]+v[2],n=RARITY_POOL_ORDER.indexOf(m.rarity);
 const budget=base+Math.round((CAP[m.slot]-base-4)*n/5)+(level-1);
 const w=[m.vector.power,m.vector.agility,m.vector.control],sum=w.reduce((a,b)=>a+b,0);
 const pivot=(m.slot==='shoes'||m.slot==='jersey'||m.slot==='shorts')?1:0,second=pivot===0?1:0;
 const extra=budget-base,a=Math.round(extra*w[pivot]!/sum),rest=extra-a,other=sum-w[pivot]!;
 const b=other?Math.round(rest*w[second]!/other):0;
 v[pivot]!+=a;v[second]!+=b;v[2]+=rest-b;
 if(v[2]>CONTROL[m.slot]){const overflow=v[2]-CONTROL[m.slot];v[2]=CONTROL[m.slot];v[m.slot==='racket'||m.slot==='overgrip'?0:1]+=overflow;}
 if(v[1]>AGILITY[m.slot]){const overflow=v[1]-AGILITY[m.slot];v[1]=AGILITY[m.slot];v[m.slot==='racket'?0:2]+=overflow;}
 return {power:v[0],agility:v[1],control:v[2]};
}
export function integerPoolKernelPoints(id:string,level:number):PrimaryAxes|undefined{
 const p=integerPoolPoints(id,level);return p&&{power:p.power*INTEGER_GEAR_UNIT,agility:p.agility*INTEGER_GEAR_UNIT,control:p.control*INTEGER_GEAR_UNIT};
}
