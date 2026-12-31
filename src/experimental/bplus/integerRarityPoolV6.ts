// Isolated v6 TEST: same provisional roles, wider rarity overlap and concave
// whole-kit effect. Raw item points remain integers; never convert per item.
import type { GearAxesV5 } from './integerRarityPoolV5';
import { rarityPoolModel,RARITY_POOL_ORDER } from './rarityPool';
export const RARITY_BUDGET_V6=[[2,3,4,5,6],[5,6,7,8,9],[8,9,10,12,14],[13,14,16,18,20],[18,20,22,24,26],[24,26,28,30,32]] as const;
const SPEC={
 racket:{axis:'power',other:'control',cap:10,otherCap:8,roles:['drive','precision','allround']},
 shoes:{axis:'agility',other:'endurance',cap:12,otherCap:9,roles:['sprint','stability','tempo']},
 jersey:{axis:'agility',other:'endurance',cap:9,otherCap:9,roles:['motion','focus','versatile']},
 shorts:{axis:'agility',other:'endurance',cap:10,otherCap:9,roles:['flex','balance','stride']},
 overgrip:{axis:'power',other:'control',cap:6,otherCap:10,roles:['firm','touch','hybrid']},
 wristband:{axis:'control',other:'endurance',cap:10,otherCap:9,roles:['steady','swift','flex']},
} as const;
const AXES=['power','agility','control','endurance'] as const;
const zero=():GearAxesV5=>({power:0,agility:0,control:0,endurance:0});
export function integerPoolPointsV6(id:string,level:number):GearAxesV5|undefined{
 const model=rarityPoolModel(id);if(!model||!Number.isInteger(level)||level<1||level>5)return;
 const spec=SPEC[model.slot],r=RARITY_POOL_ORDER.indexOf(model.rarity),role=(spec.roles as readonly string[]).indexOf(model.role);
 if(role<0)return;
 const budget=RARITY_BUDGET_V6[r]![level-1]!,lo=Math.max(0,budget-Math.round(spec.otherCap*32/13)),hi=Math.min(budget,Math.round(spec.cap*32/13));
 const first=[hi,lo,Math.floor((hi+lo)/2)][role]!,out=zero();
 out[spec.axis]=first;out[spec.other]=budget-first;return out;
}
export function rawKitPointsV6(kit:readonly {id:string;level:number}[]):GearAxesV5{
 const sum=zero();
 for(const item of kit){const points=integerPoolPointsV6(item.id,item.level);if(!points)continue;for(const a of AXES)sum[a]+=points[a];}
 return sum;
}
/** Smooth, strictly increasing, concave effective prior kit units. F(3)=1.5; F(48)=9.75. */
export const smoothGearUnitsV6=(raw:number):number=>.08*raw+2.352026685815822*Math.log1p(raw/4.233354354995962);
export const MAX_RAW_ENDURANCE_V6=88; // 4 eligible slots x round(9*32/13)
export const gearEnduranceCostFactorV6=(raw:number):number=>1-.016*smoothGearUnitsV6(Math.min(MAX_RAW_ENDURANCE_V6,Math.max(0,raw)));
