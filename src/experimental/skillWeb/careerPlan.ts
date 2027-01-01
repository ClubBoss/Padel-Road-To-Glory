/** Versioned isolated TEST plan. No functions, gear, active slots or mutable derived perks in a record. */
import { nodeOf, NODES, type Axis } from './manifest';
import { blocks, costOf, levelAt, planProblems, type Build, type Athlete } from './progression';
export type SkillWebCareerV1=Readonly<{v:1;ranks:Build;resetAt?:number}>;
export type FrozenSkillWebV1=Readonly<{v:1;level:number;own:Athlete['own'];ranks:Build}>;
const DAY=86_400_000;
const exact=(v:unknown,keys:readonly string[])=>Boolean(v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k)));
const isRanks=(v:unknown):v is Build=>Boolean(v&&typeof v==='object'&&!Array.isArray(v)&&Object.entries(v).every(([id,n])=>nodeOf(id)&&Number.isSafeInteger(n)&&n>=1));
const isOwn=(o:unknown):o is Athlete['own']=>exact(o,['power','agility','control','endurance'])&&Object.values(o as object).every(n=>Number.isSafeInteger(n)&&n>=0&&n<=30);
export const freshSkillWeb=():SkillWebCareerV1=>({v:1,ranks:{}});
export const availableSkillPoints=(s:SkillWebCareerV1,xp:number)=>levelAt(xp)-costOf(s.ranks);
export function validFrozenSkillWeb(value:unknown):value is FrozenSkillWebV1 {
 const x=value as FrozenSkillWebV1;
 return exact(x,['v','level','own','ranks'])&&x.v===1&&Number.isSafeInteger(x.level)&&x.level>=0&&x.level<=100&&isOwn(x.own)&&isRanks(x.ranks)&&planProblems({ranks:x.ranks,active:[]},{level:x.level,own:x.own}).length===0;
}
export const freezeSkillWeb=(s:SkillWebCareerV1,xp:number,own:Athlete['own']):FrozenSkillWebV1=>({v:1,level:levelAt(xp),own:{...own},ranks:{...s.ranks}});
export function validSkillWeb(s:unknown,xp:number,own:Athlete['own'],clock:number,cleared:number):s is SkillWebCareerV1 {
 const x=s as SkillWebCareerV1;
 return Boolean(x&&exact(x,Object.hasOwn(x,'resetAt')?['v','ranks','resetAt']:['v','ranks'])&&x.v===1&&isRanks(x.ranks)&&validFrozenSkillWeb(freezeSkillWeb(x,xp,own))&&(!Object.hasOwn(x,'resetAt')||Number.isSafeInteger(x.resetAt)&&x.resetAt!>=0&&x.resetAt!<=clock&&cleared>=1));
}
export function buySkillRank(s:SkillWebCareerV1,xp:number,own:Athlete['own'],id:string,rank:number):SkillWebCareerV1|null {
 const n=nodeOf(id),a={level:levelAt(xp),own};
 if(!n||rank!==(s.ranks[id]??0)+1||blocks(n,rank,a,s.ranks).length||costOf(s.ranks)+n.costs[rank-1]!>a.level)return null;
 return {...s,ranks:{...s.ranks,[id]:rank}};
}
export function resetSkillWeb(s:SkillWebCareerV1,clock:number,cleared:number):SkillWebCareerV1|null {
 return cleared>=1&&Object.keys(s.ranks).length>0&&Number.isSafeInteger(clock)&&clock>=0&&(s.resetAt===undefined||clock-s.resetAt>=DAY)?{v:1,ranks:{},resetAt:clock}:null;
}
export const foundationRank=(s:SkillWebCareerV1|undefined,axis:Axis)=>s?.ranks[`${axis==='power'?'fire':axis==='agility'?'air':axis==='control'?'water':'earth'}_foundation`]??0;
export const ownedTechniques=(s:FrozenSkillWebV1)=>NODES.filter(n=>n.active&&n.technique&&s.ranks[n.id]).map(n=>({id:n.technique!,tier:s.ranks[n.id] as 1|2|3})).sort((a,b)=>a.id<b.id?-1:1);
