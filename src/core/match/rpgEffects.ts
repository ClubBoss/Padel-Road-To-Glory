import type {PrimaryAxes} from '../types';
import type {NetAction,NetState} from './netRally';
import type {RallyPair} from './rallyTrace';
export const RPG_AXES=['power','agility','control'] as const;
export type TalentAxis=typeof RPG_AXES[number];
export interface RpgMatchInput {
 version:1; model:'A'|'C'; competence:PrimaryAxes; permanent:PrimaryAxes; activeMask:number; allocation:'T0'|'T1'; signature?:TalentAxis;
}
export const talentBit=(a:TalentAxis)=>1<<RPG_AXES.indexOf(a);
export function validRpgMatchInput(r:unknown):r is RpgMatchInput{
 if(!r||typeof r!=='object')return false;
 const x=r as RpgMatchInput;
 return x.version===1&&['A','C'].includes(x.model)&&Number.isInteger(x.activeMask)&&x.activeMask>=0&&x.activeMask<=7
 &&RPG_AXES.every(a=>Number.isInteger(x.permanent?.[a])&&x.permanent[a]>=1&&x.permanent[a]<=30&&Number.isFinite(x.competence?.[a])&&x.competence[a]>=x.permanent[a]&&x.competence[a]<=x.permanent[a]+.800001)
 &&RPG_AXES.filter(a=>x.competence[a]>x.permanent[a]).length<=1
 &&RPG_AXES.every(a=>!(x.activeMask&talentBit(a))||x.permanent[a]>=5)
 &&['T0','T1'].includes(x.allocation)&&(x.allocation==='T1'||x.activeMask===0)
 &&(x.signature===undefined||RPG_AXES.includes(x.signature)&&x.permanent[x.signature]>=(x.signature==='control'?6:5))
 &&RPG_AXES.filter(a=>x.activeMask&talentBit(a)).length+(x.signature?2:0)<=3;
}
/** Minor effects only at actual pair execution, not a global point bonus.
 * At most one matching minor per action; magnitude depends on permanent competence.
 * Control is contextual: placement while not in possession. */
export function minorEffect(r:RpgMatchInput|undefined,action:NetAction,before:NetState,actor:RallyPair){
 if(!r||actor!=='player_pair')return undefined;
 const axis:TalentAxis|undefined=action==='smash'||action==='volley'?'power':action==='glass_return'?'agility':action==='lob'&&before.net!==actor?'control':undefined;
 if(!axis||!(r.activeMask&talentBit(axis)))return undefined;
 return {axis,advantage:Math.round((.45+.015*r.permanent[axis])*1000)/1000};
}
