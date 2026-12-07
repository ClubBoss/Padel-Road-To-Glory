import assert from 'node:assert/strict';
import {initializeFunctionalWorld,ELITE_CASE_CAP} from '../src/experimental/v10d/career';
import {initializeEquipment,openEquipmentCase,equipFrame,tradeFrame,buyPointCase,availablePool,validEquipment,enableRareArchiveResearch,tradeValue} from '../src/experimental/v10b/rewards';
import {FRAMES,CASE_POINT_PRICE} from '../src/experimental/v10b/catalog';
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

 // Compare post-trade copies, then a legal spend-down sequence.
 for(const target of rares){
  const initial=equipFrame(s,'borrowed');
  const sold=tradeFrame(initial,target,initial.equipment!.revision);
  assert.ok(!sold.equipment!.owned.includes(target));
  let depleted=sold;
  while(depleted.equipment!.points>=CASE_POINT_PRICE){
   const next=buyPointCase(depleted,depleted.equipment!.revision,availablePool(depleted));
   assert.notEqual(next,depleted);depleted=next;
  }
  for(const [scenario,state] of [['immediate',sold],['spent',depleted]] as const){
   const before=serializeDelta(state);
   const archive=enableRareArchiveResearch(state);
   assert.notEqual(archive,state);
   assert.ok(archive.equipment!.owned.includes(target));
   assert.equal(archive.equipment!.points,state.equipment!.points);
   assert.equal(archive.equipment!.tradedPoints,state.equipment!.tradedPoints);
   assert.deepEqual(archive.equipment!.cases,state.equipment!.cases);
   assert.deepEqual(archive.athlete,state.athlete);
   assert.equal(archive.xp,state.xp);
   assert.equal(archive.equipment!.equipped,state.equipment!.equipped);
   assert.equal(tradeValue(archive,target),0);
   assert.equal(tradeFrame(archive,target,archive.equipment!.revision),archive);
   assert.equal(enableRareArchiveResearch(archive),archive);
   assert.equal(serializeDelta(state),before);
   const saved=deserializeDelta(serializeDelta(archive));assert.ok(saved);assert.equal(serializeDelta(saved),serializeDelta(archive));
   assert.ok(validEquipment(archive));
   const tampered={...archive,equipment:{...archive.equipment!,owned:archive.equipment!.owned.filter(id=>id!==target)}};
   assert.equal(deserializeDelta(serializeDelta(tampered)),null);
   rows.push({seed:i,target,scenario,missingBefore:!state.equipment!.owned.includes(target),points:state.equipment!.points,restored:archive.equipment!.rareArchive!.restored,tradeBlocked:true,cashUnchanged:true,ppUnchanged:true,historyUnchanged:true});
  }
 }
 // All previously sold rares, simultaneous reconciliation, no new payout.
 let multi=equipFrame(s,'borrowed');
 for(const target of rares)multi=tradeFrame(multi,target,multi.equipment!.revision);
 const recovered=enableRareArchiveResearch(multi);
 assert.equal(recovered.equipment!.rareArchive!.restored.length,3);
 assert.ok(rares.every(id=>recovered.equipment!.owned.includes(id)&&tradeValue(recovered,id)===0));
 assert.equal(recovered.equipment!.points,multi.equipment!.points);
 assert.ok(deserializeDelta(serializeDelta(recovered)));
 rows.push({seed:i,scenario:'all-three',restored:recovered.equipment!.rareArchive!.restored,points:recovered.equipment!.points});
}
console.log(JSON.stringify({scope:'six earned cap careers; immediate and spent-down rare trade recovery; protected lifetime ownership; no new PP',rows},null,2));
