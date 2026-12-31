import { expect,it } from 'vitest';
import { writeFileSync } from 'node:fs';
import { PracticePoint,RACKET_SPORTING_CHOICE_CAREER_V1,RACKET_D23_STAMINA_A633_TECHNIQUES,replayPoint,physicalAxis,speedOf,reachOf,controlSpread,spendCourtStamina,type Build,type Aim,type PracticeEvent } from './simulation';
import { highCourtValueV1,highPowerTimeCutV1,bodyEnduranceCostFactorV1,HIGH_TAIL_V1 } from './highCourtV1';
import { fullStamina,advanceStamina } from './unifiedStamina';
import { gearEnduranceCostFactorV6,smoothGearUnitsV6,RARITY_BUDGET_V6 } from '../bplus/integerRarityPoolV6';
import { integerPoolPointsV7,rawKitPointsV7 } from '../bplus/integerRarityPoolV7';
import { rarityPoolModels,RARITY_POOL_ORDER } from '../bplus/rarityPool';
import { ARCHIVE_SLOTS } from '../bplus/archive';
import { kitPoints } from '../bplus/kitPoints';
import { courtLawAxis } from './playerFormula';
import { courtForm } from '../careerWorld/courtNumbers';
import type { PrimaryAxes } from '../../core/types';
const axes=['power','agility','control'] as const;
const base=(raw:PrimaryAxes,high=true,endurance=0,gear=0):Build=>({power:Math.min(20,raw.power),agility:Math.min(20,raw.agility),control:Math.min(20,raw.control),...(high?{highAxesV1:raw}:{}),progression:{endurance,angle:false},gearEnduranceV2:gear,techniqueLoadoutV1:{profile:'ordinary-techniques-v1',active:[]}});
const late={power:27,agility:27,control:27};
const minor=(raw:number,increment:number)=>.9*(smoothGearUnitsV6(raw+increment)-smoothGearUnitsV6(raw));
it('high tail is C1, bounded and strictly increasing at the approved one/two point upgrade scale',()=>{
 for(const a of axes){
  for(let x=0;x<=20;x++)expect(highCourtValueV1(x,a)).toBe(x);
  expect((highCourtValueV1(20+.00001,a)-20)/.00001).toBeCloseTo(1,4);
  for(let x=20;x<70;x++){
   expect(highCourtValueV1(x+1,a)-highCourtValueV1(x,a)).toBeGreaterThan(0);
   expect(highCourtValueV1(x+2,a)-highCourtValueV1(x+1,a)).toBeLessThan(highCourtValueV1(x+1,a)-highCourtValueV1(x,a));
   expect(highCourtValueV1(x,a)).toBeLessThan(20+HIGH_TAIL_V1[a]);
  }
 }
 expect(highPowerTimeCutV1(base({power:100,agility:20,control:20}),1,1)).toBeLessThan(.024);
 expect(highPowerTimeCutV1(base(late),0,1)).toBe(0);
 expect(1-.22*physicalAxis(base({power:100,agility:100,control:100}),'control')).toBeGreaterThan(.26);
 for(let rank=0;rank<=4;rank++)expect(spendCourtStamina(1,base(late,true,rank,88),.35)).toBe(advanceStamina(1,rank,.35*gearEnduranceCostFactorV6(88)));
 for(let rank=4;rank<60;rank++){expect(bodyEnduranceCostFactorV1(rank+1)).toBeLessThan(bodyEnduranceCostFactorV1(rank));expect(bodyEnduranceCostFactorV1(rank+1)).toBeGreaterThan(.5);}
});
function serve(b:Build,actor:'alex'|'mia'='alex'){
 const rival:Build={power:b.power,agility:b.agility,control:b.control,highAxesV1:b.highAxesV1};
 const p=new PracticePoint('serve',16,undefined,{alex:base(late),[actor]:actor==='alex'?b:rival},actor==='alex'?'near':'far',{server:actor,deuce:true,attempt:1},RACKET_SPORTING_CHOICE_CAREER_V1,undefined,{version:1,far:['all_rounder','defensive_retriever']},fullStamina());
 let hit:Extract<PracticeEvent,{kind:'serve'}>|undefined;
 for(let i=0;i<1000&&!p.result&&!hit;i++){p.step(null,null);hit=p.events.find((x):x is Extract<PracticeEvent,{kind:'serve'}>=>x.kind==='serve');}
 if(!hit)throw Error('No serve');
 return {hit,reserve:p.athletes.find(a=>a.id===actor)!.staminaV1!};
}
function run(b:Build,feed:'reach'|'glass'|'prep_attack',manual:boolean){
 const p=new PracticePoint(feed,16,undefined,{alex:b},'near',undefined,RACKET_D23_STAMINA_A633_TECHNIQUES,undefined,{version:1,far:['all_rounder','defensive_retriever']},fullStamina());
 while(!p.result&&p.tick<450&&!p.events.some(e=>e.kind==='stroke'&&e.actor==='alex')){
  const t=p.tick+1,held=manual&&(feed==='glass'?t>=84&&t<=124:feed==='prep_attack'?(t>=84&&t<99)||(t>=103&&t<=124):false);
  const move=manual&&feed==='reach'&&t>=72&&t<=96?{x:-1,z:0}:manual&&feed==='glass'&&t>=96&&t<=110?{x:-.45,z:.3}:null;
  const aim:Aim|null=held?(feed==='glass'?{x:1,y:.7}:{x:-.35,y:-.7}):null;
  p.step(move,aim,{held});
 }
 const own=p.events.find((e):e is Extract<PracticeEvent,{kind:'stroke'}>=>e.kind==='stroke'&&e.actor==='alex');
 const risk=p.lastRehearsalAimRisk(),travel=p.athletes[0]!.travel;
 while(!p.result&&p.tick<2400)p.step(null);
 expect(p.result).toBeDefined();
 expect(replayPoint(p.replayData()).events).toEqual(p.events);
 return {own,risk,travel,result:p.result,ticks:p.tick};
}
it('same actual early point replay, genuinely stronger late serve / movement / precision without input-authority advantage',()=>{
 const early={power:4,agility:6,control:5};
 for(const feed of ['reach','glass','prep_attack'] as const)expect(run(base(early,false),feed,true)).toEqual(run(base(early),feed,true));
 const pDelta=minor(44,1),aDelta=minor(66,2),cDelta=minor(66,1);
 const b=base(late),p=base({...late,power:late.power+pDelta}),a=base({...late,agility:late.agility+aDelta}),c=base({...late,control:late.control+cDelta});
 const v6=base(late,false);
 const curves={oldServe:serve(v6),highServe:serve(b),plusPowerServe:serve(p),rivalServe:serve(b,'mia'),rivalPlus:serve(p,'mia'),
 oldRun:speedOf({build:v6}),highRun:speedOf({build:b}),plusRun:speedOf({build:a}),oldReach:reachOf({build:v6}),highReach:reachOf({build:b}),plusReach:reachOf({build:a}),
 oldScatter:controlSpread(physicalAxis(v6,'control')),highScatter:controlSpread(physicalAxis(b,'control')),plusScatter:controlSpread(physicalAxis(c,'control')),
 manualGlass:[run(b,'glass',true),run(c,'glass',true)],manualPower:[run(b,'prep_attack',true),run(p,'prep_attack',true)],autoPower:[run(b,'prep_attack',false),run(p,'prep_attack',false)],move:[run(b,'reach',true),run(a,'reach',true)]};
 if(process.env.RARITY_V7_METRICS)writeFileSync(process.env.RARITY_V7_METRICS,JSON.stringify(curves,null,2));
 // Same served ball at this net-clearance floor cannot accelerate; never claim more speed on every shot. Mirror symmetry is exact.
 expect(curves.plusPowerServe.hit.speed).toBe(curves.highServe.hit.speed);expect(curves.rivalPlus.hit.speed).toBe(curves.plusPowerServe.hit.speed);
 for(const mode of [curves.manualPower,curves.autoPower]){const [old,up]=mode;expect(old?.own).toBeDefined();expect(up?.own?.target).toEqual(old?.own?.target);expect(up?.own?.tick).toBe(old?.own?.tick);expect(up?.own?.speed).toBeGreaterThan(old!.own!.speed);}
 expect(curves.move[1]!.travel).toBeGreaterThan(curves.move[0]!.travel!);expect(curves.move[1]!.own!.stretch).toBeLessThan(curves.move[0]!.own!.stretch);
 expect(curves.plusRun).toBeGreaterThan(curves.highRun);expect(curves.highRun).toBeGreaterThan(curves.oldRun);expect(curves.plusReach).toBeGreaterThan(curves.highReach);
 expect(curves.plusScatter).toBeLessThan(curves.highScatter);expect(curves.highScatter).toBeLessThan(curves.oldScatter);
 const glass=curves.manualGlass;expect(glass.every(x=>x.own&&x.risk)).toBe(true);expect(glass[0]!.risk!.aim).toEqual(glass[1]!.risk!.aim);expect(glass[1]!.risk!.lateralHalfSpan).toBeLessThan(glass[0]!.risk!.lateralHalfSpan);
 // The same legal serve gives the higher-gear body no free initial power from Endurance.
 const low=serve(base(late,true,4,40)),high=serve(base(late,true,12,41));expect(low.hit).toEqual(high.hit);expect(high.reserve).toBeGreaterThan(low.reserve);
});
it('full six-slot early/mid/late actual-reference units and every attainable UV specialist remain safe',()=>{
 const kit=(r:number,l:1|2|3|4|5,i=728)=>ARCHIVE_SLOTS.map((slot,k)=>({id:rarityPoolModels.filter(m=>m.slot===slot&&m.rarity===RARITY_POOL_ORDER[r])[Math.floor(i/3**k)%3]!.id,level:l,integerV7:1 as const}));
 const contexts=[{rank:{power:4,agility:6,control:5},endurance:0,r:0,l:1},{rank:{power:12,agility:12,control:12},endurance:4,r:2,l:3},{rank:{power:30,agility:30,control:30},endurance:12,r:5,l:5}] as const;
 const main=contexts.map(ctx=>{const k=kit(ctx.r,ctx.l),raw=rawKitPointsV7(k),converted=kitPoints(k),old=courtForm(ctx.rank,ctx.endurance,undefined,undefined,converted);return {raw,converted,old:{...old,saved:1-(1-old.saved)*gearEnduranceCostFactorV6(raw.endurance)},high:courtForm(ctx.rank,ctx.endurance,undefined,undefined,converted,0,0,true,raw.endurance)};});
 const peak=contexts[2],extremes=[];
 let lateZero=0,upgrades=0;const marginals={power:Infinity,agility:Infinity,control:Infinity,endurance:Infinity};
 for(let i=0;i<729;i++){
  const k=kit(5,5,i),p=kitPoints(k),raw=rawKitPointsV7(k),same=courtForm(peak.rank,12,undefined,undefined,p,0,0,true,raw.endurance);
  expect(Object.values(same).every(Number.isFinite)).toBe(true);
  for(let slot=0;slot<k.length;slot++){const prior=k.map((x,j)=>j===slot?{...x,level:4 as const}:x),before=rawKitPointsV7(prior),beforeP=kitPoints(prior),beforeF=courtForm(peak.rank,12,undefined,undefined,beforeP,0,0,true,before.endurance);upgrades++;for(const a of axes){if(raw[a]===before[a])continue;const delta=highCourtValueV1(courtLawAxis(30)+.9*p[a],a)-highCourtValueV1(courtLawAxis(30)+.9*beforeP[a],a);if(delta<=0)lateZero++;marginals[a]=Math.min(marginals[a],delta);}if(raw.endurance>before.endurance){const delta=same.saved-beforeF.saved;if(delta<=0)lateZero++;marginals.endurance=Math.min(marginals.endurance,delta);}}
  extremes.push(same);
 }
 expect(lateZero).toBe(0);expect(upgrades).toBe(4374);expect(Object.values(marginals).every(x=>Number.isFinite(x)&&x>0)).toBe(true);
 expect(main[0]!.raw.power+main[0]!.raw.agility+main[0]!.raw.control+main[0]!.raw.endurance).toBe(6*RARITY_BUDGET_V6[0][0]);
 expect(main[2]!.high.run).toBeGreaterThan(main[2]!.old.run);expect(main[2]!.high.spread).toBeLessThan(main[2]!.old.spread);expect(main[2]!.high.saved).toBeGreaterThan(main[2]!.old.saved);
 expect(integerPoolPointsV7(kit(0,5)[0]!.id,5)).toBeDefined();
 const sameBody={power:30,agility:30,control:30};
 const stages=[{label:'naked',k:[]},{label:'Common V',k:kit(0,5)},{label:'Rare II',k:kit(1,2)},{label:'mid Epic III / Mythic I',k:kit(2,3).map((x,i)=>i%2?kit(3,1)[i]!:x)},{label:'Ultra I',k:kit(5,1)},{label:'Ultra V',k:kit(5,5)}].map(({label,k})=>{const raw=rawKitPointsV7(k),g=kitPoints(k),form=courtForm(sameBody,12,undefined,undefined,g,0,0,true,raw.endurance),physical={power:courtLawAxis(30)+.9*g.power,agility:courtLawAxis(30)+.9*g.agility,control:courtLawAxis(30)+.9*g.control};return{label,raw,g,form,physical};});
 expect(stages[1]!.form).toEqual(stages[2]!.form);expect(stages[1]!.raw).toEqual(stages[2]!.raw);
 const lateStages=[stages[0]!,stages[3]!,stages[4]!,stages[5]!].map(x=>({label:x.label,manual:run(base(x.physical,true,12,x.raw.endurance),'prep_attack',true),auto:run(base(x.physical,true,12,x.raw.endurance),'prep_attack',false),glass:run(base(x.physical,true,12,x.raw.endurance),'glass',true)}));
 if(process.env.RARITY_V7_FORM)writeFileSync(process.env.RARITY_V7_FORM,JSON.stringify({main,stages,lateStages,lateZero,upgrades,marginals,extremes:{shot:[Math.min(...extremes.map(x=>x.shot)),Math.max(...extremes.map(x=>x.shot))],run:[Math.min(...extremes.map(x=>x.run)),Math.max(...extremes.map(x=>x.run))],spread:[Math.min(...extremes.map(x=>x.spread)),Math.max(...extremes.map(x=>x.spread))]}},null,2));
});
