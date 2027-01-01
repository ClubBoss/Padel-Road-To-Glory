// Fresh v5 TEST: six equal slot budgets, four genuine gear axes.
// Same unit for physical P/A/C as v4; Endurance reduces exertion only.
import { integerPoolPointsV7 } from './integerRarityPoolV7';
import { integerPoolPointsV6 } from './integerRarityPoolV6';
import type { PrimaryAxes } from '../../core/types';
import { rarityPoolModel,RARITY_POOL_ORDER } from './rarityPool';
export type GearAxesV5=PrimaryAxes&{endurance:number};
const GROWTH=[[1,1,1,1],[1,1,1,1],[1,1,1,2],[1,1,1,2],[1,1,2,2],[1,1,2,2]] as const;
const SPEC={
 racket:{axis:'power',other:'control',cap:10,otherCap:8,roles:['drive','precision','allround']},
 shoes:{axis:'agility',other:'endurance',cap:12,otherCap:9,roles:['sprint','stability','tempo']},
 jersey:{axis:'agility',other:'endurance',cap:9,otherCap:9,roles:['motion','focus','versatile']},
 shorts:{axis:'agility',other:'endurance',cap:10,otherCap:9,roles:['flex','balance','stride']},
 overgrip:{axis:'power',other:'control',cap:6,otherCap:10,roles:['firm','touch','hybrid']},
 wristband:{axis:'control',other:'endurance',cap:10,otherCap:9,roles:['steady','swift','flex']},
} as const;
export function integerPoolPointsV5(id:string,level:number):GearAxesV5|undefined{
 const model=rarityPoolModel(id);if(!model||!Number.isInteger(level)||level<1||level>5)return;
 const spec=SPEC[model.slot],r=RARITY_POOL_ORDER.indexOf(model.rarity),role=(spec.roles as readonly string[]).indexOf(model.role);
 if(role<0)return;
 const budget=2+r+GROWTH[r]!.slice(0,level-1).reduce((sum:number,n)=>sum+n,0);
 const lo=Math.max(0,budget-spec.otherCap),hi=Math.min(budget,spec.cap),a=[hi,lo,Math.floor((hi+lo)/2)][role]!;
 const out:GearAxesV5={power:0,agility:0,control:0,endurance:0};out[spec.axis]=a;out[spec.other]=budget-a;return out;
}
export function integerPoolKernelPointsV5(id:string,level:number):PrimaryAxes|undefined{
 const p=integerPoolPointsV5(id,level);return p&&{power:p.power*.5,agility:p.agility*.5,control:p.control*.5};
}
export const integerPoolEndurancePoints=(kit:readonly {id:string;level:number;integerV6?:1;integerV7?:1;balanceV1?:1}[]):number=>kit.reduce((sum,item)=>sum+((item.integerV7===1?integerPoolPointsV7:item.integerV6===1?integerPoolPointsV6:integerPoolPointsV5)(item.id,item.level,item.balanceV1===1)?.endurance??0),0);
export const MAX_GEAR_ENDURANCE_POINTS=36; // 4 slots × 9 points
export const gearEnduranceCostFactor=(points:number)=>1-.008*Math.min(MAX_GEAR_ENDURANCE_POINTS,Math.max(0,points));
