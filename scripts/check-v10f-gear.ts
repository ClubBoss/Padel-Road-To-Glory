import {knownTargetTrial} from './v10f-target-challenger';
import assert from 'node:assert/strict';
import {initializeFunctionalWorld,ELITE_CASE_CAP} from '../src/experimental/v10d/career';
import {initializeEquipment,openEquipmentCase,equipFrame,tradeFrame,tradeValue,buyPointCase,availablePool,validEquipment} from '../src/experimental/v10b/rewards';
import {FRAMES,CASE_POINT_PRICE,type FrameId} from '../src/experimental/v10b/catalog';
import {initializeDevelopment,startHomeProgram,FOCUSED_HOME_MS} from '../src/experimental/v10c/development';
import {advanceDelta,createDelta,canPlayChampion,deltaRival,deltaTourAllowedPlans,improveDeltaAxis,buyHomeTrainingEquipment,prepareDeltaMatch,settleDeltaMatch,startDeltaTour,type DeltaState,type DeltaArenaEvent} from '../src/experimental/w19/deltaEngine';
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
// Search actual finite PP/trade-in paths after all earned cases have been opened.
// No fabricated cash, PP, awards or gear. Equip borrowed to preserve one usable frame.
// Collapse only by sufficient future variables: current owned set, PP, next draw ID.
function reachable(s:DeltaState,target:FrameId,allowTrade:boolean){
 const initial=s.equipment!;
 if(initial.owned.includes(target))return {found:true,visited:1,minPurchases:0};
 const q=[equipFrame(s,'borrowed')], seen=new Set<string>();let i=0;
 while(i<q.length&&seen.size<50000){
  const cur=q[i++]!,e=cur.equipment!;
  const sig=[e.owned.slice().sort().join(','),e.points,e.purchases].join('|');
  if(seen.has(sig))continue;seen.add(sig);
  if(e.owned.includes(target))return {found:true,visited:seen.size,minPurchases:e.purchases-initial.purchases};
  if(e.points>=CASE_POINT_PRICE){
   const next=buyPointCase(cur,e.revision,availablePool(cur));
   if(next!==cur&&validEquipment(next))q.push(next);
  }
  if(allowTrade)for(const id of e.owned)if(tradeValue(cur,id)>0){
   const next=tradeFrame(cur,id,e.revision);if(next!==cur&&validEquipment(next))q.push(next);
  }
 }
 return {found:false,visited:seen.size,truncated:seen.size>=50000};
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
 // A voluntary traded model is a real accessibility risk, not lost collection.
 // For every rare owned model, separately test recovery after its real trade-in.
 for(const target of rares){
  const original=s.equipment!.owned.includes(target);
  const probe=original?equipFrame(s,'borrowed'):s;
  const after=original?tradeFrame(probe,target,probe.equipment!.revision):probe;
  assert.ok(!after.equipment!.owned.includes(target));
  assert.equal(after.equipment!.discovered.includes(target),probe.equipment!.discovered.includes(target));
  assert.ok(deserializeDelta(serializeDelta(after)));
  const noTrade=reachable(after,target,false),withTrade=reachable(after,target,true);
  const potential=after.equipment!.points+after.equipment!.owned.reduce((n,id)=>n+FRAMES[id].value,0);
  // Counterfactual only: a known target at the current 38 PP sink would be
  // fundable iff balance + legally tradeable gear cover price. No policy code.
  const before=serializeDelta(after);
  const trials=[38,52,57,76].map(price=>{
   const receipt=knownTargetTrial(after,target,price);
   if(receipt){assert.equal(receipt.points,after.equipment!.points-price);assert.ok(receipt.points>=0);assert.ok(receipt.owned.includes(target));assert.equal(receipt.equipped,after.equipment!.equipped);assert.ok(price>FRAMES[target].value);}
   assert.equal(serializeDelta(after),before);
   return {price,available:!!receipt,receipt:receipt?.receipt,afterPP:receipt?.points};
  });
  rows.push({trials,seed:i,sets:s.matchSeq,target,originallyOwned:original,cap,sportingCases:cap,ppPurchases:s.equipment!.purchases,
    pp:after.equipment!.points,owned:after.equipment!.owned,noTrade,withTrade,
    targeted38Current:after.equipment!.points>=CASE_POINT_PRICE,targeted38WithTrade:potential>=CASE_POINT_PRICE,
    potential});
 }
}
console.log(JSON.stringify({scope:'six earned cap-exhaustion careers, 18 target probes; known-target trials are isolated research-only ledger projections, no live policy',rows},null,2));
