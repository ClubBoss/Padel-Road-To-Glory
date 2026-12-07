import assert from 'node:assert/strict';
import {initializeFunctionalWorld} from '../src/experimental/v10d/career';
import {initializeEquipment,openEquipmentCase,buyPointCase,availablePool,equipFrame,buyBasicFrame,enableFrameTuningResearch} from '../src/experimental/v10b/rewards';
import {FRAMES,CASE_POINT_PRICE,type FrameId,LEGACY_FRAME_IDS} from '../src/experimental/v10b/catalog';
import {enableArchitectureResearch} from '../src/experimental/v10b/architectureResearch';
import {initializeDevelopment,startHomeProgram,startCoach} from '../src/experimental/v10c/development';
import {suggestDevelopmentAxis} from '../src/experimental/v10c/developmentResearch';
import {advanceDelta,collectDelta,buyDeltaGear,buyHomeTrainingEquipment,improveDeltaHome,canPlayChampion,createDelta,deltaRival,deltaEliteUnlocked,deltaTourAllowedPlans,improveDeltaAxis,prepareDeltaMatch,settleDeltaMatch,startDeltaTour,startDeltaStudy,type DeltaArenaEvent,type DeltaState} from '../src/experimental/w19/deltaEngine';
import {getRivalProfile} from '../src/core/match/rivalProfiles';
import {serializeDelta,deserializeDelta} from '../src/experimental/w19/deltaStorage';
import type {MatchPlan} from '../src/core/match/rallyTrace';
const axes=['power','agility','control'] as const;
const cups=['glass','overhead','precision'] as const;
const rows=[];
const horizon=144;
const noAbsence=process.argv.includes('--no-absence');
const lowRecovery=process.argv.includes('--low-recovery');
for(const arm of ['A','A4','B1','B1-gear-first'] as const)
for(const engagement of ['low','ordinary','optimized'] as const){
 if(arm==='B1-gear-first'&&engagement!=='ordinary')continue;
 if(noAbsence&&(engagement!=='ordinary'||!['A4','B1'].includes(arm)))continue;
 if(lowRecovery&&(engagement!=='low'||arm!=='A4'))continue;
 for(const build of ['power','agility','control','hybrid'] as const)for(let seed=0;seed<(noAbsence?3:6);seed++){
  let s=initializeFunctionalWorld(initializeDevelopment(initializeEquipment(createDelta(1796600000700+seed,(['cafe_runner','club_intern','weekend_recreational'] as const)[seed%3]))));
  s=arm==='A'||arm==='A4'?enableArchitectureResearch(s,'fixed'):enableFrameTuningResearch(s);
  if(arm==='A4')s={...s,eliteCalibration:'sport-first-v1'};
  const initialCash=s.athlete.economy.cashCents;
  let purse=0,contract=0,gear=0,home=0,props=0,basic=0,gearActions=0,homeActions=0,propActions=0,basicActions=0,trainingStarts=0,studyStarts=0,coachStarts=0,trainingMinutes=0,collectActions=0,offlineContract=0,caseOpens=0,caseBuys=0,switches=0,xpActions=0,first=0,crown=0,elite=0,eligible=0,streak=0,maxLoss=0,loss20=0,firstHome=0,allHome=0,firstProp=0,allProps=0,firstGear=0,firstUseful=0,firstDesired=0,firstBrandAffordable=0,brandCost=0,brandBonus=0,brandBuy=0,brandPayback=0,brandMax=0,firstNoCash=0,nextPurchaseBlocked=0,blockedSets=0,firstRecovered=0;
  let brandContractBase=0,brandPurseBase=0,minBrandWallet=Number.MAX_SAFE_INTEGER;
  const checkpoints=[];
  const favorite:FrameId=build==='power'?'club-drive':build==='agility'?'sparrow':build==='control'?'club-touch':'club-blend';
  const desired:FrameId=build==='power'?'overhead':build==='agility'?'kingfisher':build==='control'?'placement':'kingfisher';
  const interval=engagement==='low'?12:engagement==='ordinary'?6:4;
  const collect=(x:DeltaState,offline:boolean)=>{
   const next=collectDelta(x),amount=next.athlete.economy.cashCents-x.athlete.economy.cashCents;
   contract+=amount;offlineContract+=offline?amount:0;collectActions+=Number(amount>0);
   return next;
  };
  for(let m=0;m<horizon;m++){
   const focus=build==='hybrid'?axes[m%3]!:build;
   const axis=suggestDevelopmentAxis(s.athlete.axes,focus,'guided',streak)??focus;
   if(!noAbsence&&m&&m%12===0){
    // Same scheduled absence, independent of purchases and results. Low/ordinary/optimized get the same schedule.
    s=collect(advanceDelta(s,s.clockMs+8*3600000),true);
   }
   if(m%interval===0){
    const buyGear=()=>{
     if(arm==='A'||arm==='A4')return;
     const before=s;s=buyDeltaGear(s,100);gear+=before.athlete.economy.cashCents-s.athlete.economy.cashCents;gearActions+=Number(before!==s);
     if(!firstGear&&before!==s)firstGear=m+1;
    };
    if(arm==='B1-gear-first')buyGear();
    // Home/training preferences: ordinary and low focus one prop before moving home; optimized buys all.
    const want=engagement==='optimized'?axes:[axis];
    for(const a of want){
     const before=s;s=buyHomeTrainingEquipment(s,a);const paid=before.athlete.economy.cashCents-s.athlete.economy.cashCents;
     props+=paid;propActions+=Number(paid>0);if(paid&&!firstProp)firstProp=m+1;
    }
    if(s.development!.equipment.length===3&&!allProps)allProps=m+1;
    if(m%(interval*2)===0){
     const before=s;s=improveDeltaHome(s);const paid=before.athlete.economy.cashCents-s.athlete.economy.cashCents;
     home+=paid;homeActions+=Number(paid>0);if(paid&&!firstHome)firstHome=m+1;
    }
    if(s.housing===3&&!allHome)allHome=m+1;
    if(s.cleared&& !s.equipment!.owned.includes('sparrow')){
     const before=s;s=buyBasicFrame(s);const paid=before.athlete.economy.cashCents-s.athlete.economy.cashCents;
     basic+=paid;basicActions+=Number(paid>0);
    }
    if(arm==='B1')buyGear();
    const extended=engagement!=='low'||lowRecovery&&streak>=3;
    const before=s;s=startHomeProgram(s,axis,extended);
    if(s!==before){trainingStarts++;trainingMinutes+=extended?5:1;}
    if(engagement!=='low'){const b=s;s=startDeltaStudy(s);studyStarts+=Number(s!==b);}
    // Matched clock opportunity even when activity is capped or not started.
    s=collect(advanceDelta(s,s.clockMs+300000),false);
    if(engagement==='optimized'&&m%16===0){const b=s;s=startCoach(s,axis);coachStarts+=Number(b!==s);s=collect(advanceDelta(s,s.clockMs+30000),false);}
   }
   const wallet=s.athlete.economy.cashCents;
   if(wallet<2000){blockedSets++;if(!firstNoCash)firstNoCash=m+1;}
   if(firstNoCash&&!firstRecovered&&wallet>=2000)firstRecovered=m+1;
   if(wallet<2000&&s.development!.equipment.length<3)nextPurchaseBlocked++;
   // Counterfactual optional brand: NOT a runtime system. Buy once when actual wallet has $500 after Crown.
   // Fixed 10% contract uplift, limited to 5% sporting purse since purchase and total $1000 bonus.
   // Projection preserves actual sporting path, no compound income, no paid or new source in game.
   if(s.cleared===4&&wallet>=50000&&!firstBrandAffordable){
    firstBrandAffordable=m+1;brandBuy=m+1;brandCost=50000;brandMax=100000;brandContractBase=contract;brandPurseBase=purse;
   }
   if(s.cleared===4&&s.arenaMedals?.length===3&&!s.tour?.active)s=startDeltaTour(s,'styles',deltaEliteUnlocked(s));
   const champ=canPlayChampion(s);
   const event:DeltaArenaEvent|undefined=champ&&s.cleared===4?(s.tour?.active?cups.find(e=>!s.tour!.active!.rounds.some(r=>r.event===e)):cups.find(e=>!s.arenaMedals?.includes(e))??cups[m%3]):undefined;
   const isElite=Boolean(event&&s.tour?.active?.elite);
   const rival=deltaRival(s,champ,'club',event,isElite);
   const suggested=getRivalProfile(rival.name,rival.axes).recommendedPlan;
   const plan:MatchPlan=engagement==='optimized'||streak>=3||build==='hybrid'?suggested:focus==='power'?'net_pressure':focus==='agility'?'patient_defense':'balanced';
   const allowed=event&&s.tour?.active?deltaTourAllowedPlans(s.tour,event):[];
   const tactic=allowed.includes(suggested)?suggested:allowed[0]??plan;
   const choice=engagement==='optimized'?[...s.equipment!.owned].sort((a,b)=>FRAMES[b].axes[focus]-FRAMES[a].axes[focus])[0]!:s.equipment!.owned.includes(favorite)?favorite:s.equipment!.equipped==='borrowed'?s.equipment!.owned.find(id=>id!=='borrowed')??'borrowed':s.equipment!.equipped;
   if(s.equipment!.equipped!==choice){s=equipFrame(s,choice);switches++;}
   const before=s;s=settleDeltaMatch(prepareDeltaMatch(s,champ,plan,event,isElite),tactic);
   assert.equal(s.matchSeq,before.matchSeq+1);purse+=s.last!.cashCents;
   assert.equal(settleDeltaMatch(s,tactic),s);
   streak=s.last!.match.winner==='player_pair'?0:streak+1;maxLoss=Math.max(maxLoss,streak);if(streak===20)loss20++;
   if(s.cleared&&!first)first=m+1;if(s.cleared===4&&!crown)crown=m+1;
   if(deltaEliteUnlocked(s)&&!eligible)eligible=m+1;
   if(s.tour?.eliteCompleted?.styles&&!elite)elite=m+1;
   for(const c of s.equipment!.cases.filter(c=>!c.receipt)){s=openEquipmentCase(s,c.id);caseOpens++;assert.equal(openEquipmentCase(s,c.id),s);}
   if(!LEGACY_FRAME_IDS.filter(id=>id!=='borrowed'&&id!=='sparrow').every(id=>s.equipment!.owned.includes(id as FrameId))&&s.equipment!.points>=CASE_POINT_PRICE){const b=s;s=buyPointCase(s,s.equipment!.revision,availablePool(s));caseBuys+=Number(b!==s);}
   if(s.equipment!.owned.some(id=>id!=='borrowed')&&!firstUseful)firstUseful=m+1;
   if(s.equipment!.owned.includes(desired)&&!firstDesired)firstDesired=m+1;
   if(m%(engagement==='low'?3:engagement==='ordinary'?2:1)===0){const b=s;s=improveDeltaAxis(s,axis);xpActions+=Number(s!==b);}
   // Bonus projection accrued on actual income events only after hypothetical purchase.
   // Contract collection happens before match, so use prior checkpoint totals stored separately below.
   if(brandBuy)brandBonus=Math.min(brandMax,Math.floor((contract-brandContractBase)*.1),Math.floor((purse-brandPurseBase)*.05));
   if(brandBuy)minBrandWallet=Math.min(minBrandWallet,s.athlete.economy.cashCents-brandCost+brandBonus);
   if(brandBuy&&brandBonus>=brandCost&&!brandPayback)brandPayback=m+1;
   assert.equal(s.athlete.economy.cashCents,initialCash+purse+contract-gear-home-props-basic);
   if(m%12===0||[23,71,143].includes(m)){const r=deserializeDelta(serializeDelta(s));assert.ok(r);s=r;}
   if([23,71,143].includes(m))checkpoints.push({sets:m+1,first,crown,eligible,elite,maxLoss,loss20,purse,contract,offlineContract,gear,home,props,basic,cash:s.athlete.economy.cashCents,earned:s.athlete.economy.lifetimeEarnedCents,initialCash,axes:s.athlete.axes,firstHome,allHome,firstProp,allProps,firstGear,firstUseful,firstDesired,firstBrandAffordable,brandCost,brandBonus,brandPayback,brandWallet:s.athlete.economy.cashCents-brandCost+brandBonus,minBrandWallet:brandBuy?minBrandWallet:null,firstNoCash,firstRecovered,blockedSets,nextPurchaseBlocked,gearActions,homeActions,propActions,basicActions,trainingStarts,trainingMinutes,studyStarts,coachStarts,collectActions,caseOpens,caseBuys,switches,xpActions,points:s.equipment!.points,owned:s.equipment!.owned.length,gearLevel:s.gearLevel});
  }
  rows.push({arm,engagement,build,seed,checkpoints});
 }
}
console.log(JSON.stringify({horizon,noAbsence,...(lowRecovery?{lowRecovery:true}:{}),scope:'actual earned career, matched opportunities; optional brand is a post-hoc projection only',rows},null,2));
