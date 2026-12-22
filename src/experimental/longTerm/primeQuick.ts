import type {PrimaryAxes} from '../../core/types';
import type {RpgState} from '../../lib/legacies/progression';
import {primeProjection,PRIME_AXES} from './athletePrime';
/** Classic Quick consumes raw strength, not the Live physical map. The same
 * earned XP form and half weighting are applied in its native strength units.
 * This does not grant ranks, training effort, or new competition eligibility. */
export function primeQuickForm(rpg:RpgState,axes:PrimaryAxes):PrimaryAxes {
 const form=primeProjection(rpg,axes).form;
 return {power:form.power*.5,agility:form.agility*.5,control:form.control*.5};
}
export function validPrimeQuickForm(value:unknown):value is PrimaryAxes {
 return Boolean(value&&typeof value==='object'&&Object.keys(value).length===3&&PRIME_AXES.every(axis=>{
 const n=(value as PrimaryAxes)[axis];return Number.isFinite(n)&&n>=0&&n<=1&&Math.abs(n*2000-Math.round(n*2000))<1e-8;
 }));
}
export function withPrimeQuick(axes:PrimaryAxes,form?:PrimaryAxes):PrimaryAxes {
 if(!form)return axes;
 const axis=(a:keyof PrimaryAxes)=>Math.round((axes[a]+form[a])*10000)/10000;
 return {power:axis('power'),agility:axis('agility'),control:axis('control')};
}
