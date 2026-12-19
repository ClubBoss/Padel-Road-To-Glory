import type { SportingSetup } from '../../experimental/livePractice/sportingSetup';

export const axes=['power','agility','control','endurance'] as const;
export type Axis=typeof axes[number];
export type AxisRanks=Readonly<Record<Axis,number>>;
export type RpgState=Readonly<{
  version:1; xp:number; ranks:AxisRanks; effort:AxisRanks; sets:number; earnedSets:readonly string[];
  claimedTraining:readonly string[]; learnedAngle:boolean; activeAngle:boolean;
  /** Integrated RPG candidate only (Air / Net Rush). Absent from every earlier save. */
  learnedNetRush?:true; activeNetRush?:true;
}>;
const zero=()=>({power:0,agility:0,control:0,endurance:0});
export const freshRpg=():RpgState=>({version:1,xp:0,ranks:zero(),effort:zero(),sets:0,earnedSets:[],claimedTraining:[],learnedAngle:false,activeAngle:false});
export const thresholds=[10,20,35,50,70,95,125,160] as const;
export const level=(s:RpgState)=>thresholds.filter(n=>n<=s.xp).length;
export const availableSp=(s:RpgState)=>level(s)-axes.reduce((n,k)=>n+s.ranks[k],0)-Number(s.activeAngle)-Number(s.activeNetRush===true);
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
/** `integrated` adds options only the Integrated RPG kernel executes; other kernels never receive them. */
export function applyRpg(setup:SportingSetup,s:RpgState,integrated=false):SportingSetup{
  const [hero,...rest]=setup.athletes;
  const add=(x:typeof hero.effective)=>({power:x.power+permanentRank(s,'power'),agility:x.agility+permanentRank(s,'agility'),control:x.control+permanentRank(s,'control')});
  const rush=integrated&&s.activeNetRush===true&&s.learnedNetRush===true&&netRushAccess(s);
  return {...setup,progression:{endurance:permanentRank(s,'endurance'),angle:s.activeAngle&&s.learnedAngle&&angleAccess(s),...(rush?{tendency:'net_attacker' as const}:{})},athletes:[{...hero,permanent:add(hero.permanent),effective:add(hero.effective)},...rest]};
}
