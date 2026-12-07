import assert from 'node:assert/strict';
import {initializeFunctionalWorld} from '../src/experimental/v10d/career';
import {initializeEquipment,openEquipmentCase,buyPointCase,buyKnownTarget,enableTargetResearch,availablePool,equipFrame,validEquipment} from '../src/experimental/v10b/rewards';
import {CASE_POINT_PRICE,FRAMES} from '../src/experimental/v10b/catalog';
import {initializeDevelopment,startHomeProgram} from '../src/experimental/v10c/development';
import {advanceDelta,buyHomeTrainingEquipment,canPlayChampion,createDelta,deltaRival,deltaEliteUnlocked,deltaTourAllowedPlans,improveDeltaAxis,prepareDeltaMatch,settleDeltaMatch,startDeltaTour,type DeltaArenaEvent} from '../src/experimental/w19/deltaEngine';
import {getRivalProfile} from '../src/core/match/rivalProfiles';
import {serializeDelta,deserializeDelta} from '../src/experimental/w19/deltaStorage';
const axes=['power','agility','control'] as const;
const cups=['glass','overhead','precision'] as const;
const targets=['overhead','kingfisher','placement'] as const;
const rows=[];
for(const price of [0,52,57] as const){
 for(let i=0;i<18;i++){
  let s=initializeFunctionalWorld(initializeDevelopment(initializeEquipment(createDelta(1796600000090+i,(['cafe_runner','club_intern','weekend_recreational'] as const)[i%3]))));
  if(price)s=enableTargetResearch(s,price);
  const target=targets[i%3]!;
  let acquired=0,acquisitionSource='',allRare=0,minutes=0,firstMinutes=0,random=0,known=0,spent=0,acquisitionSpend=0;
  for(let m=0;m<96;m++){
   const axis=axes[m%3]!;
   if(m%4===0){s=buyHomeTrainingEquipment(s,axis);s=advanceDelta(startHomeProgram(s,axis,true),s.clockMs+300000);minutes+=5;}
   if(s.cleared===4&&s.arenaMedals?.length===3&&!s.tour?.active)s=startDeltaTour(s,'styles',deltaEliteUnlocked(s));
   const champion=canPlayChampion(s);
   const event:DeltaArenaEvent|undefined=champion&&s.cleared===4?(s.tour?.active?cups.find(e=>!s.tour!.active!.rounds.some(r=>r.event===e)):cups.find(e=>!s.arenaMedals?.includes(e))??cups[m%3]):undefined;
   const elite=Boolean(event&&s.tour?.active?.elite);
   const r=deltaRival(s,champion,'club',event,elite);
   const p=getRivalProfile(r.name,r.axes).recommendedPlan;
   s=settleDeltaMatch(prepareDeltaMatch(s,champion,p,event,elite),event&&s.tour?.active?deltaTourAllowedPlans(s.tour,event)[0]??p:p);
   for(const c of s.equipment!.cases.filter(c=>!c.receipt)){
    s=openEquipmentCase(s,c.id);
    if(!acquired&&s.equipment!.owned.includes(target)){acquired=s.matchSeq;firstMinutes=minutes;acquisitionSource='earned';acquisitionSpend=spent;}
   }
   const before=s;
   if(price&&!s.equipment!.owned.includes(target)) {
    s=buyKnownTarget(s,target,s.equipment!.revision);
    if(s!==before){known++;spent+=price;}
   }else if(s.equipment!.points>=CASE_POINT_PRICE){
    s=buyPointCase(s,s.equipment!.revision,availablePool(s));
    if(s!==before){random++;spent+=CASE_POINT_PRICE;}
   }
   if(!acquired&&s.equipment!.owned.includes(target)){acquired=s.matchSeq;firstMinutes=minutes;acquisitionSource=s.equipment!.cases.at(-1)?.target?'known':'random';acquisitionSpend=spent;}
   if(!allRare&&targets.every(id=>s.equipment!.owned.includes(id)))allRare=s.matchSeq;
   s=improveDeltaAxis(s,axis);
   const frame=[...s.equipment!.owned].sort((a,b)=>FRAMES[b].axes[axis]-FRAMES[a].axes[axis])[0]!;
   s=equipFrame(s,frame);
   assert.ok(validEquipment(s));
   if(m%12===0){const saved=deserializeDelta(serializeDelta(s));assert.ok(saved);s=saved;}
  }
  rows.push({price,seed:i,target,acquired,acquisitionSource,firstMinutes,acquisitionSpend,allRare,random,known,spent,points:s.equipment!.points,owned:s.equipment!.owned,duplicatePoints:s.equipment!.cases.reduce((n,c)=>n+(c.receipt?.points??0),0),sportingCases:s.equipment!.cases.filter(c=>c.seq!==undefined).length,cleared:s.cleared});
 }
}
console.log(JSON.stringify({scope:'matched 18 seeds per arm, hybrid, same scheduled 5m opportunities, no trade; random auto-buy vs save for target',rows},null,2));
