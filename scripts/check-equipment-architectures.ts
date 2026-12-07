import assert from 'node:assert/strict';
import {initializeFunctionalWorld} from '../src/experimental/v10d/career';
import {initializeEquipment,openEquipmentCase,buyPointCase,availablePool,equipFrame,buyBasicFrame,enableFrameTuningResearch,validEquipment} from '../src/experimental/v10b/rewards';
import {CASE_POINT_PRICE,FRAMES,type FrameId,LEGACY_FRAME_IDS} from '../src/experimental/v10b/catalog';
import {enableArchitectureResearch,buyResearchFit,researchFitQuote,remainingFitSteps,fitRank,architectureSpend,frameRole,FIT_CASH,type GearArchitecture} from '../src/experimental/v10b/architectureResearch';
import {suggestDevelopmentAxis} from '../src/experimental/v10c/developmentResearch';
import {initializeDevelopment,startHomeProgram,startCoach} from '../src/experimental/v10c/development';
import {advanceDelta,buyDeltaGear,quoteDeltaGear,gearLimit,canPlayChampion,createDelta,deltaRival,deltaEliteUnlocked,deltaTourAllowedPlans,improveDeltaAxis,prepareDeltaMatch,settleDeltaMatch,startDeltaTour,effectiveAxes,buyHomeTrainingEquipment,improveDeltaHome,startDeltaStudy,collectDelta,type DeltaState,type DeltaArenaEvent} from '../src/experimental/w19/deltaEngine';
import {getRivalProfile} from '../src/core/match/rivalProfiles';
import {serializeDelta,deserializeDelta} from '../src/experimental/w19/deltaStorage';
import type {PrimaryAxisId} from '../src/core/types';
import type {MatchPlan} from '../src/core/match/rallyTrace';

const axes=['power','agility','control'] as const;
const cups=['glass','overhead','precision'] as const;
const arms=['A','B0','B1','C','D','Cpp','Dpp'] as const;
type Arm=typeof arms[number];
const arm=(process.argv[2]??'A') as Arm, mode=process.argv[3]??'equal';
assert.ok(arms.includes(arm)&&['equal','realistic'].includes(mode));
const favoriteOnly=process.argv[4]==='favorite';
const count=12, limit=288, ceiling=FIT_CASH.reduce((a,b)=>a+b,0);
const rows=[],probes:unknown[]=[];
const newKind=(a:Arm):GearArchitecture|undefined=>a==='A'?'fixed':a==='C'||a==='Cpp'?'individual':a==='D'||a==='Dpp'?'fitting':undefined;
function newCareer(n:number){
 let s=initializeFunctionalWorld(initializeDevelopment(initializeEquipment(createDelta(1796600000500+n,(['cafe_runner','club_intern','weekend_recreational'] as const)[n%3]))));
 const kind=newKind(arm);
 if(kind)s=enableArchitectureResearch(s,kind,arm.endsWith('pp'));
 if(arm==='B1')s=enableFrameTuningResearch(s);
 return s;
}
const equippedFor=(s:DeltaState,focus:PrimaryAxisId)=>[...s.equipment!.owned].sort((a,b)=>{
 const x=effectiveAxes(equipFrame(s,a))[focus],y=effectiveAxes(equipFrame(s,b))[focus];
 return y-x||Number(b===s.equipment!.equipped)-Number(a===s.equipment!.equipped);
})[0]!;
const collected=(s:DeltaState)=>LEGACY_FRAME_IDS.every(id=>s.equipment!.owned.includes(id as FrameId));
function matchSetup(s:DeltaState,m:number,focus:PrimaryAxisId,adaptive:boolean){
 const champion=canPlayChampion(s);
 const event:DeltaArenaEvent|undefined=champion&&s.cleared===4?(s.tour?.active?cups.find(e=>!s.tour!.active!.rounds.some(r=>r.event===e)):cups.find(e=>!s.arenaMedals?.includes(e))??cups[m%3]):undefined;
 const elite=Boolean(event&&s.tour?.active?.elite);
 const rival=deltaRival(s,champion,'club',event,elite);
 const recommended=getRivalProfile(rival.name,rival.axes).recommendedPlan;
 const plan:MatchPlan=adaptive?recommended:focus==='power'?'net_pressure':focus==='agility'?'patient_defense':'balanced';
 const allowed=event&&s.tour?.active?deltaTourAllowedPlans(s.tour,event):[];
 return {champion,event,elite,plan,tactic:allowed.includes(recommended)?recommended:allowed[0]??plan};
}
function spendFit(s:DeltaState,available:number,pp:boolean){
 let actions=0,cash=0,ppSpent=0;
 const id=s.equipment!.equipped;
 for(let k=0;k<3;k++){
  const q=researchFitQuote(s,id);
  if(!q)break;
  const payment=pp&&q.allowPP&&s.equipment!.points>=q.pp?'pp':'cash';
  if(payment==='cash'&&q.cash>available-cash)break;
  const before=s;
  s=buyResearchFit(s,id,s.equipment!.revision,payment);
  if(s===before)break;
  assert.equal(buyResearchFit(s,id,before.equipment!.revision,payment),s);
  cash+=before.athlete.economy.cashCents-s.athlete.economy.cashCents;
  ppSpent+=before.equipment!.points-s.equipment!.points;actions++;
 }
 return {s,actions,cash,ppSpent};
}
function tune(s:DeltaState,budget:number,target:number){
 let requested=Math.min(target,gearLimit(s))-s.gearLevel;
 while(requested>0&&quoteDeltaGear(s,requested).total>budget)requested--;
 return buyDeltaGear(s,requested);
}
// Paired frozen state: exact same earned Cash, gear access, athlete, rival, plan and seed.
// A keeps the budget. B0/B1/C/D spend exactly the same amount. Fresh A source has no legacy gear.
function probe(s:DeltaState,focus:PrimaryAxisId,m:number,n:number,policy:string){
 const {champion,event,elite,plan,tactic}=matchSetup(s,m,focus,true);
 if(s.athlete.economy.cashCents<ceiling||gearLimit(s)<25)return;
 const source=serializeDelta(s),id=equippedFor(s,focus);
 const base=equipFrame(s,id);
 const results=[];
 for(const a of ['A','B0','B1','C','D'] as const){
  const e=base.equipment!;
  const {architecture: _architecture,...plain}=e;
  let x:DeltaState={...base,equipment:{...plain,...(a==='B1'?{frameResearch:'equal-career-tuning' as const}:{}),...(newKind(a)?{architecture:{version:1 as const,kind:newKind(a)!,allowPP:false,investments:{}}}:{})}};
  const before=x.athlete.economy.cashCents;
  for(const stage of [5,15,25]){
   if(a==='B0'||a==='B1')x=tune(x,ceiling,stage);
   if(a==='C'||a==='D')x=buyResearchFit(x,id,x.equipment!.revision,'cash');
   x=advanceDelta(x,x.clockMs+30000);
  }
  assert.equal(before-x.athlete.economy.cashCents,a==='A'?0:ceiling);
  assert.ok(deserializeDelta(serializeDelta(x)));
  const d=prepareDeltaMatch(x,champion,plan,event,elite).draft!;
  const matches=[{item:id,won:d.choices[tactic].winner==='player_pair',axes:effectiveAxes(x),rank:fitRank(x,id)}];
  for(const other of x.equipment!.owned.filter(other=>other!==id)){
   const changed=equipFrame(x,other);
   const otherDraft=prepareDeltaMatch(changed,champion,plan,event,elite).draft!;
   matches.push({item:other,won:otherDraft.choices[tactic].winner==='player_pair',axes:effectiveAxes(changed),rank:fitRank(changed,other)});
  }
  results.push({arm:a,spent:before-x.athlete.economy.cashCents,matches});
 }
 assert.equal(serializeDelta(s),source);
 probes.push({seed:n,policy,set:m,phase:elite?'elite':event?'cup':champion?'title':'ordinary',event:event??null,focus,item:id,cash:base.athlete.economy.cashCents,results});
}
for(const policy of ['power','agility','control','hybrid'] as const)for(let n=0;n<count;n++){
 let s=newCareer(n);
 let first=0,crown=0,cupsAt=0,eligible=0,eliteFirst=0,firstFrame=0,targetAt=0,collectionAt=0,favoriteMaxAt=0,allAxesAt=0;
 let streak=0,maxStreak=0,loss20=0,eliteSets=0,eliteWins=0,qual=0,trainStarts=0,trainMinutes=0,studyStarts=0,coachStarts=0,gearActions=0,gearSpend=0,homeSpend=0,basicSpend=0,ppFit=0,caseBuys=0,caseOpens=0,duplicatePP=0,switches=0,roleSwitches=0,newRareEquips=0,unfittedSwitches=0,upgradeBlockedBudget=0;
 let awayReturns=0,firstReturnCash=0;
 const target:FrameId=policy==='power'?'overhead':policy==='agility'?'kingfisher':policy==='control'?'placement':(['overhead','kingfisher','placement'] as const)[n%3]!;
 const checkpoints=[];
 const spent=(before:DeltaState,after:DeltaState)=>before.athlete.economy.cashCents-after.athlete.economy.cashCents;
 for(let m=0;m<limit;m++){
  if(m&&m%16===0&&mode==='realistic'){
   const before=s.athlete.economy.cashCents;
   s=collectDelta(advanceDelta(s,s.clockMs+8*3600000));awayReturns++;
   if(!firstReturnCash)firstReturnCash=s.athlete.economy.cashCents-before;
  }
  const focus:PrimaryAxisId=policy==='hybrid'?axes[m%3]!:policy;
  const axis=suggestDevelopmentAxis(s.athlete.axes,focus,'guided',streak)??focus;
  if(s.cleared===4&&s.arenaMedals?.length===3&&!s.tour?.active)s=startDeltaTour(s,'styles',deltaEliteUnlocked(s));
  const setup=matchSetup(s,m,focus,policy==='hybrid'||streak>=3);
  // Role-driven equip only when a career cup is being played; otherwise respect the build.
  const relevant=setup.event==='glass'?'agility':setup.event==='overhead'?'power':setup.event==='precision'?'control':focus;
  const ordinaryFavorite:FrameId=policy==='power'?'club-drive':policy==='agility'?'sparrow':policy==='control'?'club-touch':'club-blend';
  const chosen=favoriteOnly?(s.equipment!.owned.includes(ordinaryFavorite)?ordinaryFavorite:'borrowed'):equippedFor(s,relevant);
  if(chosen!==s.equipment!.equipped){
   const old=s.equipment!.equipped;
   switches++;roleSwitches+=Number(frameRole(old)!==frameRole(chosen));
   newRareEquips+=Number(FRAMES[chosen].rarity==='rare');
   unfittedSwitches+=Number(fitRank(s,old)>fitRank(s,chosen));
   s=equipFrame(s,chosen);
  }
  if(m%4===0){
   const beforeHome=s;
   // Shared policy for useful existing alternatives, no waste spending.
   for(const a of axes)s=buyHomeTrainingEquipment(s,a);
   if(m%12===0)s=improveDeltaHome(s);
   homeSpend+=spent(beforeHome,s);
   if(s.cleared>=1&&!s.equipment!.owned.includes('sparrow')){
    const b=s;s=buyBasicFrame(s);basicSpend+=spent(b,s);
   }
   const budget=mode==='equal'?Math.max(0,ceiling-gearSpend):Number.MAX_SAFE_INTEGER;
   if(s.equipment!.equipped!=='borrowed'){
    if(arm==='B0'||arm==='B1'){
     const before=s;
     s=tune(s,budget,mode==='equal'?25:55);
     gearActions+=Number(s!==before);gearSpend+=spent(before,s);
    }else if(arm!=='A'){
     const q=researchFitQuote(s,s.equipment!.equipped);
     if(q&&q.cash>budget)upgradeBlockedBudget++;
     const r=spendFit(s,budget,arm.endsWith('pp')&&collected(s));
     s=r.s;gearActions+=r.actions;gearSpend+=r.cash;ppFit+=r.ppSpent;
    }
   }
   const begun=startHomeProgram(s,axis,true);trainStarts+=Number(begun!==s);trainMinutes+=begun===s?0:5;
   const study=startDeltaStudy(begun);studyStarts+=Number(study!==begun);
   s=collectDelta(advanceDelta(study,s.clockMs+300000));
   // Existing free coach, at most one appointment each 16 sets, common time.
   if(m%16===0){const coach=startCoach(s,axis);coachStarts+=Number(coach!==s);s=advanceDelta(coach,s.clockMs+30000);}
  }
  if(arm==='A'&&mode==='equal'&&[95,143,239,287].includes(m))probe(s,relevant,m,n,policy);
  const before=s;
  s=settleDeltaMatch(prepareDeltaMatch(s,setup.champion,setup.plan,setup.event,setup.elite),setup.tactic);
  assert.equal(s.matchSeq,before.matchSeq+1);
  assert.equal(s.athlete.economy.cashCents-before.athlete.economy.cashCents,s.last!.cashCents);
  assert.equal(settleDeltaMatch(s,setup.tactic),s);
  const won=s.last!.match.winner==='player_pair';
  if(!setup.champion)qual++;
  if(setup.elite){eliteSets++;eliteWins+=Number(won);}
  streak=won?0:streak+1;maxStreak=Math.max(streak,maxStreak);if(streak===20)loss20++;
  if(s.cleared&&!first)first=s.matchSeq;
  if(s.cleared===4&&!crown)crown=s.matchSeq;
  if(s.arenaMedals?.length===3&&!cupsAt)cupsAt=s.matchSeq;
  if(deltaEliteUnlocked(s)&&!eligible)eligible=s.matchSeq;
  if((s.tour?.eliteCompleted?.styles??0)>0&&!eliteFirst)eliteFirst=s.matchSeq;
  for(const c of s.equipment!.cases.filter(c=>!c.receipt)){
   const beforePP=s.equipment!.points;
   s=openEquipmentCase(s,c.id);caseOpens++;duplicatePP+=s.equipment!.points-beforePP;
   assert.equal(openEquipmentCase(s,c.id),s);
  }
  // Rational completionist policy: never buy a case solely to receive another duplicate.
  const poolComplete=LEGACY_FRAME_IDS.filter(id=>id!=='borrowed'&&id!=='sparrow').every(id=>s.equipment!.owned.includes(id as FrameId));
  if(!poolComplete&&s.equipment!.points>=CASE_POINT_PRICE){
   const before=s;s=buyPointCase(s,s.equipment!.revision,availablePool(s));
   if(s!==before){caseBuys++;duplicatePP+=s.equipment!.points-before.equipment!.points+CASE_POINT_PRICE;}
  }
  if(!firstFrame&&s.equipment!.owned.some(id=>id!=='borrowed'))firstFrame=s.matchSeq;
  if(!targetAt&&s.equipment!.owned.includes(target))targetAt=s.matchSeq;
  if(!collectionAt&&collected(s))collectionAt=s.matchSeq;
  if(!favoriteMaxAt&&((arm==='B0'||arm==='B1')?s.gearLevel>=25:fitRank(s,s.equipment!.equipped)>=3))favoriteMaxAt=s.matchSeq;
  s=improveDeltaAxis(s,axis);
  if(!allAxesAt&&axes.every(a=>s.athlete.axes[a]===30))allAxesAt=s.matchSeq;
  if(m%12===0||[95,143,287].includes(m)){
   const saved=deserializeDelta(serializeDelta(s));assert.ok(saved,'save '+arm+' '+policy+' '+n+' '+m);s=saved;
   assert.ok(validEquipment(s));
   if(s.equipment!.architecture){const a=architectureSpend(s.equipment!.architecture);assert.equal(a.cash,gearSpend);assert.equal(a.pp,ppFit);}
  }
  if([95,143,287].includes(m))checkpoints.push({set:m+1,first,crown,cupsAt,eligible,eliteFirst,firstFrame,targetAt,collectionAt,favoriteMaxAt,allAxesAt,maxStreak,loss20,eliteSets,eliteWins,qual,trainStarts,trainMinutes,studyStarts,coachStarts,gearActions,gearSpend,homeSpend,basicSpend,ppFit,caseBuys,caseOpens,duplicatePP,switches,roleSwitches,newRareEquips,unfittedSwitches,upgradeBlockedBudget,awayReturns,firstReturnCash,points:s.equipment!.points,owned:s.equipment!.owned.length,cash:s.athlete.economy.cashCents,earned:s.athlete.economy.lifetimeEarnedCents,spent:s.athlete.economy.lifetimeSpentCents,bank:s.bankCents,axes:s.athlete.axes,gearLevel:s.gearLevel,fitSteps:s.equipment!.architecture?architectureSpend(s.equipment!.architecture).steps:0,remaining:s.equipment!.architecture?remainingFitSteps(s):55-s.gearLevel,caseRecords:s.equipment!.cases.length,wins:s.wins,titles:s.titles});
 }
 rows.push({policy,seed:n,target,checkpoints});
}
console.log(JSON.stringify({arm,mode,...(favoriteOnly?{favoriteOnly:true}:{}),count,limit,ceiling,rows,probes},null,2));
