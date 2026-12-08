import type {DeltaState} from '../w19/deltaEngine';
import {RPG_AXES,talentBit,type TalentAxis,type RpgMatchInput} from '../../core/match/rpgEffects';
export interface RpgProgress {version:1;model:'A'|'C';allocation:'T0'|'T1';learned:TalentAxis[];active:TalentAxis[]}
export const freshRpg=(model:RpgProgress['model']='A',allocation:RpgProgress['allocation']='T1'):RpgProgress=>({version:1,model,allocation,learned:[],active:[]});
export const TALENT_COST=15;
export const capacity=3;
export const usedCapacity=(s:DeltaState)=>(s.equipped?2:0)+(s.rpg?.active.length??0);
export function validRpg(s:DeltaState):boolean{
 const r=s.rpg;
 if(!r)return s.sportingEngine!=='causal_v4';
 if(s.sportingEngine!=='causal_v4'||!s.athleteKit||s.equipment?.architecture?.kind!=='fixed'||s.gearLevel!==0||s.athlete.equippedItems.racket!=='racket_starter'||r.version!==1||!['A','C'].includes(r.model)||!['T0','T1'].includes(r.allocation))return false;
 if(!Array.isArray(r.learned)||!Array.isArray(r.active)||new Set(r.learned).size!==r.learned.length||new Set(r.active).size!==r.active.length)return false;
 return (r.allocation==='T1'||r.learned.length===0&&r.active.length===0)&&usedCapacity(s)<=capacity&&(!r.learned.length||s.cleared>0)
 &&r.learned.every(a=>RPG_AXES.includes(a)&&s.athlete.axes[a]>=5)&&r.active.every(a=>r.learned.includes(a))
 &&s.learned.every(a=>s.cleared>0&&s.athlete.axes[a]>=(a==='control'?6:5)&&s.athlete.perkMastery[a==='power'?'perk_net_poach':a==='agility'?'perk_glass_retriever':'perk_precision_lob']?.level===1&&s.athlete.perkMastery[a==='power'?'perk_net_poach':a==='agility'?'perk_glass_retriever':'perk_precision_lob']?.xp===0);
}
export function toggleMinor(s:DeltaState,a:TalentAxis):DeltaState{
 const r=s.rpg;if(!r||r.allocation!=='T1'||s.draft||!s.cleared||!RPG_AXES.includes(a)||s.athlete.axes[a]<5)return s;
 if(r.active.includes(a))return {...s,rpg:{...r,active:r.active.filter(x=>x!==a)}};
 if(usedCapacity(s)>=capacity)return s;
 const learned=r.learned.includes(a);
 if(!learned&&s.xp<TALENT_COST)return s;
 return {...s,xp:s.xp-(learned?0:TALENT_COST),rpg:{...r,learned:learned?r.learned:[...r.learned,a],active:[...r.active,a]}};
}
export function clearSignature(s:DeltaState):DeltaState{return s.rpg&&!s.draft&&s.equipped?{...s,equipped:null}:s;}
export function rpgMatchInput(s:DeltaState):RpgMatchInput|undefined{
 if(!s.rpg)return undefined;
 const permanent={...s.athlete.axes},competence={...permanent};
 if(s.preparedAxis)competence[s.preparedAxis]+=.8;
 return {version:1,model:s.rpg.model,allocation:s.rpg.allocation,...(s.equipped?{signature:s.equipped}:{}),permanent,competence,activeMask:s.rpg.active.reduce((n,a)=>n|talentBit(a),0)};
}
