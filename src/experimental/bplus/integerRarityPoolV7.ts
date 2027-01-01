// v7 logical equal-budget slot roles. Separate from v6 and all signed old
// item vectors. Same rarity budget and smooth whole-kit conversion.
import type { GearAxesV5 } from './integerRarityPoolV5';
import { rarityPoolModel,RARITY_POOL_ORDER } from './rarityPool';
import { BALANCE_BUDGET } from './equipmentBalance';
import { RARITY_BUDGET_V6 } from './integerRarityPoolV6';
const SPEC={
 racket:{axis:'power',other:'control',roles:['drive','precision','allround']},
 shoes:{axis:'agility',other:'endurance',roles:['sprint','stability','tempo']},
 jersey:{axis:'agility',other:'endurance',roles:['motion','focus','versatile']},
 shorts:{axis:'agility',other:'endurance',roles:['flex','balance','stride']},
 overgrip:{axis:'power',other:'control',roles:['firm','touch','hybrid']},
 wristband:{axis:'control',other:'endurance',roles:['steady','swift','flex']},
} as const;
const AXES=['power','agility','control','endurance'] as const;
const zero=():GearAxesV5=>({power:0,agility:0,control:0,endurance:0});
export function integerPoolPointsV7(id:string,level:number,balance=false):GearAxesV5|undefined{
 const model=rarityPoolModel(id);if(!model||!Number.isInteger(level)||level<1||level>5)return;
 const spec=SPEC[model.slot],r=RARITY_POOL_ORDER.indexOf(model.rarity),role=(spec.roles as readonly string[]).indexOf(model.role);
 if(role<0)return;
 const budget=(balance?BALANCE_BUDGET:RARITY_BUDGET_V6)[r]![level-1]!,d=Math.max(Math.ceil(2*budget/3),Math.ceil(budget/2)+1),middle=Math.ceil(budget/2);
 const a=[d,budget-d,middle][role]!,out=zero();out[spec.axis]=a;out[spec.other]=budget-a;return out;
}
export function rawKitPointsV7(kit:readonly {id:string;level:number}[]):GearAxesV5{
 const sum=zero();
 for(const item of kit){const p=integerPoolPointsV7(item.id,item.level);if(!p)continue;for(const a of AXES)sum[a]+=p[a];}
 return sum;
}
export function rawKitPointsBalance(kit:readonly {id:string;level:number}[]):GearAxesV5{const sum=zero();for(const item of kit){const p=integerPoolPointsV7(item.id,item.level,true);if(p)for(const a of AXES)sum[a]+=p[a];}return sum;}
