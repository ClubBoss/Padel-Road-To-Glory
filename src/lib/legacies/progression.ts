import {skillThresholds} from '../../experimental/skillWeb/xpCurve';
import {nodeOf} from '../../experimental/skillWeb/manifest';
import type {SkillWebCareerV1} from '../../experimental/skillWeb/careerPlan';
import { TECHNIQUE_PROFILE_V1, TECHNIQUE_REQUIREMENTS_V1, TECHNIQUE_ACTIVE_CAP_V1,
  techniqueAdmittedV1, type TechniqueIdV1 } from '../../experimental/athleteMastery9/techniqueRegistryV1';
import type { RebuildReceipt } from "./specializationRebuild";
import type { SportingSetup } from '../../experimental/livePractice/sportingSetup';

export const axes=['power','agility','control','endurance'] as const;
export type Axis=typeof axes[number];
export type AxisRanks=Readonly<Record<Axis,number>>;
export type RpgState=Readonly<{
  version:1; xp:number; ranks:AxisRanks; effort:AxisRanks; sets:number; earnedSets:readonly string[];
  claimedTraining:readonly string[]; learnedAngle:boolean; activeAngle:boolean;
  /** Integrated RPG candidate only (Air / Net Rush). Absent from every earlier save. */
  learnedNetRush?:true; activeNetRush?:true;
  flatDrivePilotV1?:1; flatDriveOrdinaryMatch?:string; learnedFlatDrive?:true; activeFlatDrive?:true;
  techniqueProfileV1?:typeof TECHNIQUE_PROFILE_V1;
  athleteDevelopmentV1?:1|2|3;
  techniqueOrdinaryMatch?:string;
  learnedTechniqueIdsV1?:readonly TechniqueIdV1[];
  activeTechniqueIdsV1?:readonly TechniqueIdV1[];
  techniqueCatalogueV2?:1;
  rebuildReceiptV1?:RebuildReceipt;
  skillWebV1?:SkillWebCareerV1;
}>;
const zero=()=>({power:0,agility:0,control:0,endurance:0});
export const freshRpg=():RpgState=>({version:1,xp:0,ranks:zero(),effort:zero(),sets:0,earnedSets:[],claimedTraining:[],learnedAngle:false,activeAngle:false});
export const thresholds=[10,20,35,50,70,95,125,160] as const;
export const level=(s:RpgState)=>thresholds.filter(n=>n<=s.xp).length;
/** Pilot pacing only. Display levels and earned points intentionally diverge after level 8. */
export const LONG_ATHLETE_THRESHOLDS:readonly number[] = Object.freeze([
  ...thresholds,...Array.from({length:92},(_,i)=>160+Math.ceil(12*Math.expm1((i+1)*Math.log1p(.02))/.02)),
]);
export const hasLongAthlete=(s:RpgState|undefined)=>s?.athleteDevelopmentV1===2 || s?.athleteDevelopmentV1===3;
export const LONG_ATHLETE_POINT_LEVELS = [12,25,45] as const;
const SKILL_WEB_THRESHOLDS=skillThresholds(LONG_ATHLETE_THRESHOLDS);
export const athleteThresholds=(s:RpgState):readonly number[]=>s.skillWebV1?SKILL_WEB_THRESHOLDS:hasLongAthlete(s)?LONG_ATHLETE_THRESHOLDS:thresholds;
export const athleteLevel=(s:RpgState)=>athleteThresholds(s).filter(n=>n<=s.xp).length;
export const nextAthleteXp=(s:RpgState)=>athleteThresholds(s).find(n=>n>s.xp);
export const nextAthletePointXp=(s:RpgState)=>s.skillWebV1?nextAthleteXp(s):thresholds.find(n=>n>s.xp) ??
  (hasLongAthlete(s)?LONG_ATHLETE_POINT_LEVELS.map(l=>LONG_ATHLETE_THRESHOLDS[l-1]).find(n=>n>s.xp):undefined);
export const earnedSp=(s:RpgState)=>s.skillWebV1?athleteLevel(s):level(s)+(hasLongAthlete(s)?
  LONG_ATHLETE_POINT_LEVELS.filter(l=>LONG_ATHLETE_THRESHOLDS[l-1]<=s.xp).length:0);
export const remainingSp=(s:RpgState)=>(s.skillWebV1?100:thresholds.length+(hasLongAthlete(s)?LONG_ATHLETE_POINT_LEVELS.length:0))-earnedSp(s);
export const ELEMENT_TRAINING_AXES=['power','agility','control'] as const;
export type ElementTrainingAxis=typeof ELEMENT_TRAINING_AXES[number];
export const ELEMENT_TRAINING_EFFORT_CAP=90;
export const canTrainElementAtCap=(s:RpgState)=>level(s)===thresholds.length;
export const elementSessionAxis=(id:unknown):ElementTrainingAxis|undefined=>
  typeof id==='string' ? /^\d+:earth:[1-9]\d*:(power|agility|control)$/.exec(id)?.[1] as ElementTrainingAxis|undefined : undefined;
export const availableSp=(s:RpgState)=>s.skillWebV1?earnedSp(s)-Object.entries(s.skillWebV1.ranks).reduce((sum,[id,n])=>sum+(nodeOf(id)?.costs.slice(0,n).reduce((a,b)=>a+b,0)??0),0):earnedSp(s)-axes.reduce((n,k)=>n+s.ranks[k],0)-Number(s.activeAngle)-Number(s.activeNetRush===true)-Number(s.activeFlatDrive===true)-(s.techniqueProfileV1===TECHNIQUE_PROFILE_V1?(s.activeTechniqueIdsV1?.length??0):0);
export function creditSet(s:RpgState,{id,won}:{id:string;won:boolean}):RpgState {
  if(!id||s.earnedSets.includes(id))return s;
  return {...s,xp:s.xp+(won?12:10),sets:s.sets+1,earnedSets:[...s.earnedSets,id]};
}
/** Training accelerates the chosen rank, not general XP, and never mints an item or currency. */
export function creditTraining(s:RpgState,{id,axis,effort}:{id:string;axis:Axis;effort:number}):RpgState{
  if(!id||!Number.isSafeInteger(effort)||effort<1||s.claimedTraining.includes(id))return s;
  return {...s,effort:{...s.effort,[axis]:s.effort[axis]+effort},claimedTraining:[...s.claimedTraining,id]};
}
export const effortRank=(s:RpgState,axis:Axis)=> Number(s.effort[axis]>=30) + Number(s.effort[axis]>=90);
export const permanentRank=(s:RpgState,axis:Axis)=>s.ranks[axis]+effortRank(s,axis)+(s.skillWebV1?.ranks[`${axis==='power'?'fire':axis==='agility'?'air':axis==='control'?'water':'earth'}_foundation`]??0);
export const allocate=(s:RpgState,k:Axis):RpgState=>!s.skillWebV1&&availableSp(s)>0?{...s,ranks:{...s.ranks,[k]:s.ranks[k]+1}}:s;
export const flatDriveAccess=(s:RpgState)=>s.flatDrivePilotV1===1 &&
  typeof s.flatDriveOrdinaryMatch==='string' && s.earnedSets.includes(s.flatDriveOrdinaryMatch) &&
  permanentRank(s,'power')>=2;
export const learnFlatDrive=(s:RpgState):RpgState=>flatDriveAccess(s)&&!s.learnedFlatDrive?{...s,learnedFlatDrive:true}:s;
export function toggleFlatDrive(s:RpgState):RpgState {
  if(s.flatDrivePilotV1!==1) return s;
  if(s.activeFlatDrive){const {activeFlatDrive:_off,...rest}=s;return rest;}
  return flatDriveAccess(s)&&s.learnedFlatDrive&&availableSp(s)>0?{...s,activeFlatDrive:true}:s;
}
export const techniqueProfileSignedOrdinary=(s:RpgState)=>s.techniqueProfileV1===TECHNIQUE_PROFILE_V1 &&
  typeof s.techniqueOrdinaryMatch==='string' && s.earnedSets.includes(s.techniqueOrdinaryMatch);
export const techniqueEquippedCountV1=(s:RpgState)=>Number(s.activeAngle)+Number(s.activeNetRush===true)+(s.activeTechniqueIdsV1?.length??0);
const mayAddLegacyTechnique=(s:RpgState)=>s.techniqueProfileV1!==TECHNIQUE_PROFILE_V1 ||
  techniqueProfileSignedOrdinary(s)&&techniqueEquippedCountV1(s)<TECHNIQUE_ACTIVE_CAP_V1;
export const techniqueLearnedV1=(s:RpgState,id:TechniqueIdV1)=>id==='soft_angle'?s.learnedAngle:
  id==='net_rush'?s.learnedNetRush===true:Boolean(s.learnedTechniqueIdsV1?.includes(id));
export const techniqueEquippedV1=(s:RpgState,id:TechniqueIdV1)=>id==='soft_angle'?s.activeAngle:
  id==='net_rush'?s.activeNetRush===true:Boolean(s.activeTechniqueIdsV1?.includes(id));
export const techniqueAccessV1=(s:RpgState,id:TechniqueIdV1)=>techniqueProfileSignedOrdinary(s) && techniqueAdmittedV1(id,s) &&
  (Object.entries(TECHNIQUE_REQUIREMENTS_V1[id]) as [Axis,number][]).every(([axis,min])=>permanentRank(s,axis)>=min);
export function learnTechniqueV1(s:RpgState,id:TechniqueIdV1):RpgState {
  if(!techniqueAccessV1(s,id)||techniqueLearnedV1(s,id))return s;
  if(id==='soft_angle')return learnAngle(s);
  if(id==='net_rush')return learnNetRush(s);
  return {...s,learnedTechniqueIdsV1:[...(s.learnedTechniqueIdsV1??[]),id].sort()};
}
export function toggleTechniqueV1(s:RpgState,id:TechniqueIdV1):RpgState {
  if(s.techniqueProfileV1!==TECHNIQUE_PROFILE_V1||!techniqueAdmittedV1(id,s))return s;
  if(!techniqueEquippedV1(s,id)&&(!techniqueAccessV1(s,id)||!techniqueLearnedV1(s,id)||availableSp(s)<1||
      techniqueEquippedCountV1(s)>=TECHNIQUE_ACTIVE_CAP_V1))return s;
  if(id==='soft_angle')return toggleAngle(s);
  if(id==='net_rush')return toggleNetRush(s);
  if(s.activeTechniqueIdsV1?.includes(id)) {
    const {activeTechniqueIdsV1,...rest}=s;
    const next=activeTechniqueIdsV1.filter(x=>x!==id);
    return next.length?{...rest,activeTechniqueIdsV1:next}:rest;
  }
  return {...s,activeTechniqueIdsV1:[...(s.activeTechniqueIdsV1??[]),id].sort()};
}

export const angleAccess=(s:RpgState)=>s.sets>0&&permanentRank(s,'control')>0;
export const learnAngle=(s:RpgState):RpgState=>angleAccess(s)&&(s.techniqueProfileV1!==TECHNIQUE_PROFILE_V1||techniqueProfileSignedOrdinary(s))?{...s,learnedAngle:true}:s;
export const toggleAngle=(s:RpgState):RpgState=>s.activeAngle||(angleAccess(s)&&s.learnedAngle&&availableSp(s)>0&&mayAddLegacyTechnique(s))?{...s,activeAngle:!s.activeAngle}:s;
/** Air / Net Rush: the same earned budget as Soft Angle (one finished set, permanent Agility, then one refundable live point). */
export const netRushAccess=(s:RpgState)=>s.sets>0&&permanentRank(s,'agility')>0;
export const learnNetRush=(s:RpgState):RpgState=>netRushAccess(s)&&!s.learnedNetRush&&(s.techniqueProfileV1!==TECHNIQUE_PROFILE_V1||techniqueProfileSignedOrdinary(s))?{...s,learnedNetRush:true}:s;
export function toggleNetRush(s:RpgState):RpgState{
  if(s.activeNetRush){const {activeNetRush:_off,...rest}=s;return rest;}
  return netRushAccess(s)&&s.learnedNetRush&&availableSp(s)>0&&mayAddLegacyTechnique(s)?{...s,activeNetRush:true}:s;
}
/** Technique mastery (Integrated RPG v3): the permanent rank of the technique's element sets its tier.
 * Tier 1 from rank 1 (the learning gate), tier 2 from rank 3, tier 3 from rank 5. No separate mastery
 * currency, usage grind or item can raise it (D19/D30: effectiveness follows permanent attributes). */
export const MASTERY_TIER_RANKS=[1,3,5] as const;
export type MasteryTier=1|2|3;
export const masteryTier=(rank:number):MasteryTier=>rank>=5?3:rank>=3?2:1;
export type TechniqueId='angle'|'rush';
export const techniqueAxis:Readonly<Record<TechniqueId,Axis>>={angle:'control',rush:'agility'};
export const techniqueTier=(s:RpgState,t:TechniqueId)=>masteryTier(permanentRank(s,techniqueAxis[t]));
/** Permanent rank still needed for the next tier, or undefined at tier 3. */
export const nextTierRank=(s:RpgState,t:TechniqueId):number|undefined=>{const tier=techniqueTier(s,t);return tier===1?MASTERY_TIER_RANKS[1]:tier===2?MASTERY_TIER_RANKS[2]:undefined;};
/** `integrated` adds options only the Integrated RPG kernel executes; other kernels never receive them.
 * `mastery` (v3 only) freezes the tier of each equipped technique into the preparation. */
export function applyRpg(setup:SportingSetup,s:RpgState,integrated=false,mastery=false):SportingSetup{
  const [hero,...rest]=setup.athletes;
  const add=(x:typeof hero.effective)=>({power:x.power+permanentRank(s,'power'),agility:x.agility+permanentRank(s,'agility'),control:x.control+permanentRank(s,'control')});
  const rush=integrated&&s.activeNetRush===true&&s.learnedNetRush===true&&netRushAccess(s);
  const angle=s.activeAngle&&s.learnedAngle&&angleAccess(s);
  const tiers:{angle?:2|3;rush?:2|3}={};
  if(integrated&&mastery&&angle&&techniqueTier(s,'angle')>1)tiers.angle=techniqueTier(s,'angle') as 2|3;
  if(integrated&&mastery&&rush&&techniqueTier(s,'rush')>1)tiers.rush=techniqueTier(s,'rush') as 2|3;
  return {...setup,progression:{endurance:permanentRank(s,'endurance'),angle,...(rush?{tendency:'net_attacker' as const}:{}),...(Object.keys(tiers).length?{mastery:tiers}:{})},athletes:[{...hero,permanent:add(hero.permanent),effective:add(hero.effective)},...rest]};
}

/**
 * Athlete Development challenger (post-cap, flag athleteDevelopment1 on the ordinary technique pilot). It reuses the
 * existing element-training law (free session, +15 effort, a permanent rank at 30 and 90 effort, at most two per
 * element) and bounds it so builds stay distinct: training ranks across Power, Agility and Control share one budget
 * (2 after the level cap, 4 after the Crown), and each session must be earned by play: every 10 XP earned after the
 * cap opens one session. No currency, respec, new points or gear can qualify a rank.
 */
export const DEVELOPMENT_XP_PER_SESSION=10;
export const developmentBudget=(crowned:boolean)=>crowned?4:2;
export const developmentRanksUsed=(s:RpgState)=>ELEMENT_TRAINING_AXES.reduce((n,a)=>n+effortRank(s,a),0);
export const developmentSessionsClaimed=(s:RpgState)=>s.claimedTraining.filter(id=>elementSessionAxis(id)!==undefined).length;
export const developmentSessionsEarned=(s:RpgState)=>
  canTrainElementAtCap(s)?Math.max(0,Math.floor((s.xp-thresholds[thresholds.length-1])/DEVELOPMENT_XP_PER_SESSION)):0;
export type DevelopmentBlock='cap'|'element'|'budget'|'earn';
/** Why the next session on this element is not open, or undefined when it is. */
export function developmentBlock(s:RpgState,axis:ElementTrainingAxis,crowned:boolean):DevelopmentBlock|undefined{
  if(!canTrainElementAtCap(s))return 'cap';
  if(s.effort[axis]>=ELEMENT_TRAINING_EFFORT_CAP)return 'element';
  // Below the element cap a session always works toward one new rank, so it must fit in the shared budget.
  if(developmentRanksUsed(s)+1>developmentBudget(crowned))return 'budget';
  if(developmentSessionsClaimed(s)>=developmentSessionsEarned(s))return 'earn';
  return undefined;
}
/** A stored Athlete Development state never exceeds its budget or the sessions its post-cap XP has earned. */
export const validDevelopment=(s:RpgState,crowned:boolean)=>
  developmentRanksUsed(s)<=developmentBudget(crowned)&&developmentSessionsClaimed(s)<=developmentSessionsEarned(s);

/** Fresh profile only; an unrelated or malformed marker is never accepted as ordinary data. */
export function bindsAthleteDevelopment(s:RpgState|undefined,enabled:boolean|2|3):boolean{
  return enabled ? s?.athleteDevelopmentV1===(enabled===true?1:enabled) : !Object.hasOwn(s??{},'athleteDevelopmentV1');
}

/** P/A/C effort in this fresh profile comes only from its exactly-once, fixed 15-effort drills.
 * Endurance uses the old Earth path and its independent extension bonus; do not reprice it. */
export function validDevelopmentHistory(s:RpgState,crowned:boolean,identity:string):boolean{
  return validDevelopment(s,crowned) && ELEMENT_TRAINING_AXES.every(axis=>{
    const drillIds=s.claimedTraining.filter(id=>elementSessionAxis(id)===axis);
    return s.effort[axis]===drillIds.length*15 && s.effort[axis]<=ELEMENT_TRAINING_EFFORT_CAP &&
      drillIds.every(id=>id.startsWith(identity+':earth:'));
  });
}
