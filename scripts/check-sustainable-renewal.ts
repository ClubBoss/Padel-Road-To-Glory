import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {initializeFunctionalWorld,ELITE_CASE_CAP} from '../src/experimental/v10d/career';
import {initializeEquipment,openEquipmentCase,equipFrame,buyPointCase,availablePool,validEquipment,enableTargetResearch,enableRenewalResearch,enablePackedLedgerResearch,enableSingleEliteResearch,SINGLE_ELITE_TRIAL_CAP} from '../src/experimental/v10b/rewards';
import {FRAMES,CASE_POINT_PRICE} from '../src/experimental/v10b/catalog';
import {initializeDevelopment,startHomeProgram,FOCUSED_HOME_MS} from '../src/experimental/v10c/development';
import {advanceDelta,createDelta,canPlayChampion,deltaRival,deltaTourAllowedPlans,improveDeltaAxis,buyHomeTrainingEquipment,prepareDeltaMatch,settleDeltaMatch,startDeltaTour,cancelDeltaTour,type DeltaState,type DeltaArenaEvent} from '../src/experimental/w19/deltaEngine';
import {getRivalProfile} from '../src/core/match/rivalProfiles';
import {computeChecksum} from '../src/adapters/storage/saveStorage';
import {serializeDelta,deserializeDelta} from '../src/experimental/w19/deltaStorage';
const cups=['glass','overhead','precision'] as const;
function improve(s:DeltaState){
 const axis=(['power','agility','control'] as const).reduce((a,b)=>s.athlete.axes[a]<=s.athlete.axes[b]?a:b);
 s=buyHomeTrainingEquipment(s,axis);s=advanceDelta(startHomeProgram(s,axis,true),s.clockMs+FOCUSED_HOME_MS);
 s=improveDeltaAxis(s,axis);
 for(const c of s.equipment!.cases.filter(c=>!c.receipt))s=openEquipmentCase(s,c.id);
 const item=[...s.equipment!.owned].sort((a,b)=>FRAMES[b].axes[axis]-FRAMES[a].axes[axis])[0]!;
 return equipFrame(s,item);
}
function play(s:DeltaState,event?:DeltaArenaEvent,elite=false,capture?:(state:DeltaState)=>void){
 const champion=canPlayChampion(s),r=deltaRival(s,champion,'club',champion?event:undefined,champion&&elite);
 const p=getRivalProfile(r.name,r.axes).recommendedPlan;
 const tactic=champion&&event&&s.tour?.active?(deltaTourAllowedPlans(s.tour,event)[0]??p):p;
 const next=settleDeltaMatch(prepareDeltaMatch(s,champion,p,champion?event:undefined,champion&&elite),tactic);
 assert.equal(next.matchSeq,s.matchSeq+1);assert.equal(next.athlete.economy.cashCents-s.athlete.economy.cashCents,next.last!.cashCents);
 assert.ok(deserializeDelta(serializeDelta(next)));capture?.(next);return improve(next);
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

 // Actual closed exchange: open as many affordable cases as possible, do not trade.
 while(s.equipment!.points>=CASE_POINT_PRICE){
  const next=buyPointCase(s,s.equipment!.revision,availablePool(s));assert.notEqual(next,s);
  assert.ok(deserializeDelta(serializeDelta(next)));s=next;
 }

 const original=serializeDelta(s);
 const packed=enablePackedLedgerResearch(s);
 assert.notEqual(packed,s);
 assert.deepEqual(packed.equipment!.cases,s.equipment!.cases);
 assert.deepEqual(deserializeDelta(serializeDelta(packed))!.equipment,packed.equipment);
 const arms=[];
 for(const arm of ['pair','single'] as const){
  let next=arm==='pair'?enableRenewalResearch(enableTargetResearch(s,52,true)):enableSingleEliteResearch(packed);
  assert.notEqual(next,s);
  if(arm==='single'){
   // Discarded branch of the same state, with an active renewal budget.
   // A completed normal tournament must not consume that budget or earn a case.
   let normal=startDeltaTour(next,'styles',false);
   for(let m=0;m<240&&normal.tour?.active;m++){
    const event=cups.find(e=>!normal.tour!.active!.rounds.some(r=>r.event===e))!;
    normal=play(normal,event,false);
   }
   assert.equal(normal.tour?.active,undefined);
   assert.equal(normal.equipment!.cases.length,next.equipment!.cases.length);
   assert.deepEqual(normal.equipment!.caseLedger,next.equipment!.caseLedger);
   assert.ok(deserializeDelta(serializeDelta(normal)));
   rows.push({seed:i,kind:'normal-no-reward',sets:normal.matchSeq-next.matchSeq,awards:0});
  }
  const start=next.matchSeq;
  const initialCases=next.equipment!.cases.length;
  const cycles=[];
  let maxCases=initialCases;
  const targetCount=arm==='pair'?6:SINGLE_ELITE_TRIAL_CAP+2;
  // A cancelled tour never produces an entitlement.
  next=startDeltaTour(next,'styles',true);
  const beforeCancel=next.equipment!.cases.length;
  next=cancelDeltaTour(next);
  assert.equal(next.equipment!.cases.length,beforeCancel);
  for(let tour=0;tour<targetCount;tour++){
   const format=tour%2?'mastery':'styles';
   const countBefore=next.equipment!.cases.length;
   next=startDeltaTour(next,format,true);
   assert.ok(next.tour?.active);
   const roundStart=next.matchSeq;
   for(let m=0;m<240&&next.tour?.active;m++){
    const event=cups.find(e=>!next.tour!.active!.rounds.some(r=>r.event===e))!;
    next=play(next,event,true,state=>{
     if(i===0&&arm==='single'&&tour===SINGLE_ELITE_TRIAL_CAP-1&&!state.tour?.active&&process.env.RENEWAL_BROWSER_FIXTURE){
      assert.ok(state.equipment!.cases.length>64);
      assert.ok(state.equipment!.cases.some(c=>!c.receipt));
      writeFileSync(process.env.RENEWAL_BROWSER_FIXTURE,serializeDelta(state));
     }
    });
   }
   assert.equal(next.tour?.active,undefined);
   const awarded=next.equipment!.cases.length-countBefore;
   assert.equal(awarded,arm==='single'?Number(tour<SINGLE_ELITE_TRIAL_CAP):Number(tour%2===1));
   assert.equal(settleDeltaMatch(next,'balanced'),next);
   const earned=next.equipment!.cases.at(-1)!;
   if(awarded)assert.equal(openEquipmentCase(next,earned.id),next);
   cycles.push({tour:tour+1,format,sets:next.matchSeq-roundStart,awarded,points:next.equipment!.points});
   if(arm==='single'){
    while(next.equipment!.points>=CASE_POINT_PRICE){
     const before=next;
     next=buyPointCase(next,next.equipment!.revision,availablePool(next));
     assert.notEqual(next,before);
     assert.equal(buyPointCase(next,before.equipment!.revision,availablePool(next)),next);
    }
   }
   assert.ok(validEquipment(next));
   const restored=deserializeDelta(serializeDelta(next));assert.ok(restored);
   assert.deepEqual(restored.equipment,next.equipment);
   maxCases=Math.max(maxCases,next.equipment!.cases.length);
   next=restored;
  }
  if(arm==='single'){
   const before=next.equipment!.cases.length;
   next=startDeltaTour(next,'styles',false);
   const normalStart=next.matchSeq;
   for(let m=0;m<240&&next.tour?.active;m++){
    const event=cups.find(e=>!next.tour!.active!.rounds.some(r=>r.event===e))!;
    next=play(next,event,false);
   }
   assert.equal(next.tour?.active,undefined);
   assert.equal(next.equipment!.cases.length,before);
   assert.ok(next.matchSeq>normalStart);
   // Invalid packed receipt / duplicate id / invalid PP balance cannot be decoded as valid.
   const raw=serializeDelta(next), env=JSON.parse(raw);
   const fail=(mutate:(x:any)=>void)=>{
    const x=JSON.parse(env.payload);mutate(x);
    const payload=JSON.stringify(x);
    assert.equal(deserializeDelta(JSON.stringify({payload,checksum:computeChecksum(payload)})),null);
   };
   fail(x=>x.equipment.packedCases[0][1]=99);
   fail(x=>x.equipment.packedCases.push(x.equipment.packedCases[0]));
   fail(x=>x.equipment.points++);
   fail(x=>{delete x.equipment.caseLedger;});
   fail(x=>x.equipment.packedCases.splice(x.equipment.packedCases.findIndex((r:any[])=>typeof r[0]==='string'&&r[0].startsWith('milestone:single-elite:')),1));
   const json=JSON.stringify(next);
   const packedPayload=JSON.parse(raw).payload;
   rows.push({seed:i,kind:'storage',cases:maxCases,purchases:next.equipment!.purchases,rawBytes:json.length,packedBytes:packedPayload.length,rawCaseBytes:JSON.stringify(next.equipment!.cases).length,packedCaseBytes:JSON.stringify(JSON.parse(packedPayload).equipment.packedCases).length,points:next.equipment!.points});
  }
  arms.push({seed:i,kind:arm,cycles,initialCases,maxCases,sets:next.matchSeq-start,awards:cycles.reduce((n,c)=>n+c.awarded,0)});
 }
 assert.equal(serializeDelta(s),original);
 rows.push(...arms);
}
console.log(JSON.stringify({scope:'six actual post-cap careers; bounded single elite renewal vs pair; lossless save experiment',rows},null,2));
