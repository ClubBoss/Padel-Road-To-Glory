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
}>;
const zero=()=>({power:0,agility:0,control:0,endurance:0});
export const freshRpg=():RpgState=>({version:1,xp:0,ranks:zero(),effort:zero(),sets:0,earnedSets:[],claimedTraining:[],learnedAngle:false,activeAngle:false});
export const thresholds=[10,20,35,50,70,95,125,160] as const;
export const level=(s:RpgState)=>thresholds.filter(n=>n<=s.xp).length;
export const ELEMENT_TRAINING_AXES=['power','agility','control'] as const;
export type ElementTrainingAxis=typeof ELEMENT_TRAINING_AXES[number];
export const ELEMENT_TRAINING_EFFORT_CAP=90;
export const canTrainElementAtCap=(s:RpgState)=>level(s)===thresholds.length;
export const elementSessionAxis=(id:unknown):ElementTrainingAxis|undefined=>
  typeof id==='string' ? /^\d+:earth:[1-9]\d*:(power|agility|control)$/.exec(id)?.[1] as ElementTrainingAxis|undefined : undefined;
export const availableSp=(s:RpgState)=>level(s)-axes.reduce((n,k)=>n+s.ranks[k],0)-Number(s.activeAngle)-Number(s.activeNetRush===true)-Number(s.activeFlatDrive===true);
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
export const permanentRank=(s:RpgState,axis:Axis)=>s.ranks[axis]+effortRank(s,axis);
export const allocate=(s:RpgState,k:Axis):RpgState=>availableSp(s)>0?{...s,ranks:{...s.ranks,[k]:s.ranks[k]+1}}:s;
export const flatDriveAccess=(s:RpgState)=>s.flatDrivePilotV1===1 &&
  typeof s.flatDriveOrdinaryMatch==='string' && s.earnedSets.includes(s.flatDriveOrdinaryMatch) &&
  permanentRank(s,'power')>=2;
export const learnFlatDrive=(s:RpgState):RpgState=>flatDriveAccess(s)&&!s.learnedFlatDrive?{...s,learnedFlatDrive:true}:s;
export function toggleFlatDrive(s:RpgState):RpgState {
  if(s.flatDrivePilotV1!==1) return s;
  if(s.activeFlatDrive){const {activeFlatDrive:_off,...rest}=s;return rest;}
  return flatDriveAccess(s)&&s.learnedFlatDrive&&availableSp(s)>0?{...s,activeFlatDrive:true}:s;
}
export const angleAccess=(s:RpgState)=>s.sets>0&&permanentRank(s,'control')>0;
export const learnAngle=(s:RpgState):RpgState=>angleAccess(s)?{...s,learnedAngle:true}:s;
export const toggleAngle=(s:RpgState):RpgState=>s.activeAngle||(angleAccess(s)&&s.learnedAngle&&availableSp(s)>0)?{...s,activeAngle:!s.activeAngle}:s;
/** Air / Net Rush: the same earned budget as Soft Angle (one finished set, permanent Agility, then one refundable live point). */
export const netRushAccess=(s:RpgState)=>s.sets>0&&permanentRank(s,'agility')>0;
export const learnNetRush=(s:RpgState):RpgState=>netRushAccess(s)&&!s.learnedNetRush?{...s,learnedNetRush:true}:s;
export function toggleNetRush(s:RpgState):RpgState{
  if(s.activeNetRush){const {activeNetRush:_off,...rest}=s;return rest;}
  return netRushAccess(s)&&s.learnedNetRush&&availableSp(s)>0?{...s,activeNetRush:true}:s;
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
