import assert from 'node:assert/strict';
import {initializeFunctionalWorld,ELITE_CASE_CAP} from '../src/experimental/v10d/career';
import {initializeEquipment,openEquipmentCase,equipFrame,tradeFrame,tradeValue,buyPointCase,availablePool,validEquipment,enableTargetResearch,buyKnownTarget,enableRenewalResearch} from '../src/experimental/v10b/rewards';
import {FRAMES,CASE_POINT_PRICE} from '../src/experimental/v10b/catalog';
import {initializeDevelopment,startHomeProgram,FOCUSED_HOME_MS} from '../src/experimental/v10c/development';
import {advanceDelta,createDelta,canPlayChampion,deltaRival,deltaTourAllowedPlans,improveDeltaAxis,buyHomeTrainingEquipment,prepareDeltaMatch,settleDeltaMatch,startDeltaTour,enablePostTitleResearch,type DeltaState,type DeltaArenaEvent} from '../src/experimental/w19/deltaEngine';
import {getRivalProfile} from '../src/core/match/rivalProfiles';
import {serializeDelta,deserializeDelta} from '../src/experimental/w19/deltaStorage';
const cups=['glass','overhead','precision'] as const;
const rares=['placement','overhead','kingfisher'] as const;
function improve(s:DeltaState){
 const axis=(['power','agility','control'] as const).reduce((a,b)=>s.athlete.axes[a]<=s.athlete.axes[b]?a:b);
 s=buyHomeTrainingEquipment(s,axis);s=advanceDelta(startHomeProgram(s,axis,true),s.clockMs+FOCUSED_HOME_MS);
 s=improveDeltaAxis(s,axis);
 for(const c of s.equipment!.cases.filter(c=>!c.receipt))s=openEquipmentCase(s,c.id);
 const item=[...s.equipment!.owned].sort((a,b)=>FRAMES[b].axes[axis]-FRAMES[a].axes[axis])[0]!;
 return equipFrame(s,item);
}
function play(s:DeltaState,event?:DeltaArenaEvent,elite=false){
 const champion=canPlayChampion(s),r=deltaRival(s,champion,'club',champion?event:undefined,champion&&elite);
 const p=getRivalProfile(r.name,r.axes).recommendedPlan;
 const tactic=champion&&event&&s.tour?.active?(deltaTourAllowedPlans(s.tour,event)[0]??p):p;
 const next=settleDeltaMatch(prepareDeltaMatch(s,champion,p,champion?event:undefined,champion&&elite),tactic);
 assert.equal(next.matchSeq,s.matchSeq+1);assert.equal(next.athlete.economy.cashCents-s.athlete.economy.cashCents,next.last!.cashCents);
 assert.ok(deserializeDelta(serializeDelta(next)));return improve(next);
}
const rows=[];
for(let i=0;i<6;i++){
 let s=initializeFunctionalWorld(initializeDevelopment(initializeEquipment(createDelta(1796600000040+i))));
 for(let m=0;m<200&&s.cleared<4;m++)s=play(s);
 assert.equal(s.cleared,4);
 for(const e of cups)for(let m=0;m<150&&!s.arenaMedals?.includes(e);m++)s=play(s,e);
 assert.equal(s.arenaMedals?.length,3);
 // One normal tour then ten elite tours: last tour must produce no new case.
 for(let j=0;j<=ELITE_CASE_CAP+1;j++){
  s=startDeltaTour(s,'styles',j>0);assert.ok(s.tour?.active);
  for(let m=0;m<220&&s.tour?.active;m++){
   const event=cups.find(e=>!s.tour!.active!.rounds.some(r=>r.event===e))!;
   s=play(s,event,j>0);
  }
  assert.equal(s.tour?.active,undefined);
  assert.equal(s.equipment!.cases.filter(c=>c.id.startsWith('milestone:elite:')).length,Math.min(j,ELITE_CASE_CAP));
 }
 const cap=s.equipment!.cases.length;
 // Actual closed exchange: open as many affordable cases as possible, do not trade.
 while(s.equipment!.points>=CASE_POINT_PRICE){
  const next=buyPointCase(s,s.equipment!.revision,availablePool(s));assert.notEqual(next,s);
  assert.ok(deserializeDelta(serializeDelta(next)));s=next;
 }
 // Execute each isolated policy on a copy of the exact earned post-cap state.
 const source=serializeDelta(s);
 for(const target of rares){
  assert.ok(s.equipment!.owned.includes(target));
  const probe=equipFrame(s,'borrowed');
  const after=tradeFrame(probe,target,probe.equipment!.revision);
  for(const price of [52,57] as const){
   const enabled=enableTargetResearch(after,price);
   const rev=enabled.equipment!.revision;
   const bought=buyKnownTarget(enabled,target,rev);
   const ok=bought!==enabled;
   if(ok){
    assert.equal(bought.equipment!.points,enabled.equipment!.points-price);
    assert.ok(bought.equipment!.owned.includes(target));
    assert.equal(buyKnownTarget(bought,target,rev),bought);
    assert.equal(buyKnownTarget(bought,target,bought.equipment!.revision),bought);
    assert.equal(openEquipmentCase(bought,bought.equipment!.cases.at(-1)!.id),bought);
    const saved=deserializeDelta(serializeDelta(bought));assert.ok(saved);assert.equal(serializeDelta(saved),serializeDelta(bought));
    const sold=tradeFrame(bought,target,bought.equipment!.revision);
    assert.equal(sold.equipment!.points,bought.equipment!.points+FRAMES[target].value);
    assert.ok(sold.equipment!.points<enabled.equipment!.points);
    assert.equal(deserializeDelta(serializeDelta({...bought,equipment:{...bought.equipment!,points:bought.equipment!.points+1}})),null);
   }
   const protectedState=enableTargetResearch(probe,price,true);
   assert.equal(tradeFrame(protectedState,target,protectedState.equipment!.revision),protectedState);
   assert.equal(buyKnownTarget(after,target,after.equipment!.revision),after);
   rows.push({seed:i,target,price,available:ok,points:enabled.equipment!.points,afterPoints:bought.equipment!.points,cap,ppPurchases:s.equipment!.purchases,sets:s.matchSeq,protected:true});
  }
 }
 assert.equal(serializeDelta(s),source);
 // Actual sporting rewards after original cap. Start from an existing earned state,
 // enable the candidate after cap, and require both styles and mastery per reward.
 for(const direct of [false,true]){
  let next=enableRenewalResearch(enableTargetResearch(s,52,true));
  assert.ok(next.equipment!.research?.renewalBase);
  if(direct)next=enablePostTitleResearch(next);
  const start=next.matchSeq;
  const cycles=[];
  for(let cycle=0;cycle<3;cycle++){
   const before=next.equipment!.cases.length;
   for(const format of ['styles','mastery'] as const){
    next=startDeltaTour(next,format,true);
    const roundStart=next.matchSeq;
    for(let m=0;m<220&&next.tour?.active;m++){
     const event=cups.find(e=>!next.tour!.active!.rounds.some(r=>r.event===e))!;
     next=play(next,event,true);
    }
    if(next.tour?.active){cycles.push({cycle,format,completed:false,sets:next.matchSeq-roundStart});break;}
    cycles.push({cycle,format,completed:true,sets:next.matchSeq-roundStart,cases:next.equipment!.cases.length});
    assert.equal(settleDeltaMatch(next,'balanced'),next);
    if(format==='styles')assert.equal(next.equipment!.cases.length,before);
    else assert.equal(next.equipment!.cases.length,before+1);
   }
   if(next.tour?.active)break;
  }
  assert.ok(validEquipment(next));assert.ok(deserializeDelta(serializeDelta(next)));
  rows.push({seed:i,renewal:true,direct,sets:next.matchSeq-start,cycles,awards:next.equipment!.cases.filter(c=>c.id.startsWith('milestone:renewal:')).length,points:next.equipment!.points});
 }
}
console.log(JSON.stringify({scope:'actual earned cap careers and isolated target/renewal transactions',rows},null,2));
