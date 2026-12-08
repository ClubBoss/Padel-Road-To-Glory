import assert from 'node:assert/strict';
import {writeFileSync} from 'node:fs';
import {createArchiveCareer,createSportFirst} from '../src/experimental/v10g/sportFirst';
import {advanceDelta,canPlayChampion,prepareDeltaMatch,lockDeltaTactic,settleDeltaMatch,improveDeltaAxis,deltaFrontier,startDeltaTour,deltaEliteUnlocked,deltaTourAllowedPlans,effectiveAxes,type DeltaState} from '../src/experimental/w19/deltaEngine';
import {startHomeProgram} from '../src/experimental/v10c/development';
import {archiveModel,buyArchiveCase,archivePurchaseAllowed,archiveTier,equipArchiveModel,type ArchiveLoadout} from '../src/experimental/bplus/archive';
import {deserializeDelta,serializeDelta} from '../src/experimental/w19/deltaStorage';
import {getPartnerGrowth} from '../src/core/progression/partnerGrowth';
import {toggleMinor} from '../src/experimental/v10i/rpg';
import {openEquipmentCase,equipFrame} from '../src/experimental/v10b/rewards';
import {ownedAccessories,equipAccessory,accessory} from '../src/experimental/v10h/athleteKit';
const axes=['power','agility','control'] as const,events=['glass','overhead','precision'] as const;
const sum=(x:{power:number;agility:number;control:number})=>x.power+x.agility+x.control;
function prepare(s:DeltaState){const a=[...axes].sort((a,b)=>s.athlete.axes[a]-s.athlete.axes[b])[0]!;s=advanceDelta(startHomeProgram(s,a,true),s.clockMs+300000);s=improveDeltaAxis(s,a);if(s.cleared>0&&s.matchSeq%8===0)s=toggleMinor(s,a);return s;}
function gear(s:DeltaState){
 if(s.archive){
 const tier=archiveTier(s.cleared),req={kind:'sport' as const};
 if(archivePurchaseAllowed(s,tier,req,s.archive.revision))s=buyArchiveCase(s,tier,req,s.archive.revision);
 for(const id of s.archive!.owned){const slot=archiveModel(id).slot,p=s.archive!.equipped[slot];if(!p||sum(archiveModel(id).bonus)>sum(archiveModel(p).bonus))s=equipArchiveModel(s,id,s.archive!.revision);}
 }else{
 for(const c of s.equipment!.cases.filter(c=>!c.receipt))s=openEquipmentCase(s,c.id);
 let best=s;for(const id of s.equipment!.owned){const x=equipFrame(s,id);if(sum(effectiveAxes(x))>sum(effectiveAxes(best)))best=x;}s=best;
 for(const id of ownedAccessories(s)){const slot=accessory(id).slot;if(sum(accessory(id).bonus)>sum(accessory(s.athleteKit!.active[slot]).bonus))s=equipAccessory(s,id,s.athleteKit!.revision);}
 }return s;
}
const fixed:any[]=[],late:any[]=[],stresses:any[]=[];
function compare(s:DeltaState){
 const p=s.archive!;const common:ArchiveLoadout={},all=p.equipped,three:ArchiveLoadout={};
 for(const id of p.owned){const m=archiveModel(id),prev=common[m.slot];if(m.grade==='common'&&(!prev||sum(m.bonus)>sum(archiveModel(prev).bonus)))common[m.slot]=id;}
 for(const slot of ['racket','shoes','overgrip'] as const)if(all[slot])three[slot]=all[slot];
 const variants:[string,ArchiveLoadout][]=[['starter',{}],['earned-common',common],['earned-best',all],['natural-three-slots',three]];
 for(const rival of deltaFrontier(s).ordinaryRivals){
  const rows=[];
  for(const [label,equipped] of variants){
   let won=0,points=0,total=0;const samples=[];
   for(let i=0;i<32;i++){const q={...s,athlete:{...s.athlete,createdAtMs:1796800000000+i*7919},archive:{...p,equipped}};
    const d=prepareDeltaMatch(q,false,'balanced',undefined,false,rival.name).draft;assert.ok(d);assert.equal(d.rivalName,rival.name);
    const m=d.choices.balanced;const w=m.events.filter(e=>e.winningPair==='player_pair').length;const n=m.events.length;const win=Number(m.winner==='player_pair');won+=win;points+=w;total+=n;samples.push({win,w,n});
   }
   rows.push({label,won,points,total,equipped,effective:effectiveAxes({...s,archive:{...p,equipped}}),samples});
  }
  fixed.push({tier:s.cleared+1,rival:rival.name,seq:s.matchSeq,permanent:s.athlete.axes,partner:s.athlete.selectedPartnerId,partnerGrowth:getPartnerGrowth(s.athlete,s.athlete.selectedPartnerId),talent:s.rpg,rows});
 }
}
for(const mode of ['control','sport','focus'] as const)for(let seed=0;seed<6;seed++){
 let s=mode==='control'?createSportFirst(1796800400000+seed*7919,true,true,'causal_v4'):createArchiveCareer(1796800400000+seed*7919,mode);
 let crown=0,allCups=0,eliteFirst=0,earned=0;const seen=new Set<number>();
 const trace=[];
 for(let i=0;i<160;i++){
  s=prepare(s);
  if(mode==='sport'&&seed===0&&s.cleared<4&&canPlayChampion(s)&&!seen.has(s.cleared)){seen.add(s.cleared);compare(s);}
  let ev:typeof events[number]|undefined,elite=false,plan:'balanced'|'net_pressure'|'patient_defense'='balanced';
  if(s.cleared===4){
   if(!crown)crown=s.matchSeq;
   if(events.every(e=>s.arenaMedals?.includes(e))){
    if(!allCups)allCups=s.matchSeq;
    if(!s.tour?.active)s=startDeltaTour(s,'styles',deltaEliteUnlocked(s));
    elite=Boolean(s.tour?.active?.elite);
    ev=events.find(e=>!s.tour?.active?.rounds.some(r=>r.event===e));
    if(ev&&s.tour){plan=deltaTourAllowedPlans(s.tour,ev)[0]??'balanced';}
   }else ev=events.find(e=>!s.arenaMedals?.includes(e));
  }
  if(!canPlayChampion(s)){ev=undefined;elite=false;plan='balanced';}
  const before=s;
  const d=lockDeltaTactic(prepareDeltaMatch(s,canPlayChampion(s),plan,ev,elite),plan);
  assert.ok(d.draft,mode+':'+seed+':'+i);
  s=settleDeltaMatch(d,plan);assert.equal(s.matchSeq,before.matchSeq+1);
  s=gear(s);assert.ok(deserializeDelta(serializeDelta(s)),mode+':'+seed+':'+i);
  const count=s.archive?s.archive.cases.filter(c=>c.kind==='earned').length:s.equipment!.cases.filter(c=>c.seq!==undefined).length;
  earned=count;
  const eliteCount=(s.tour?.eliteCompleted?.styles??0)+(s.tour?.eliteCompleted?.mastery??0);
  if(eliteCount&&!eliteFirst)eliteFirst=s.matchSeq;
  if([31,63,95,127,159].includes(i))trace.push({sets:s.matchSeq,bytes:serializeDelta(s).length,cases:s.archive?.cases.length??s.equipment!.cases.length,owned:s.archive?.owned.length??s.equipment!.owned.length,pp:s.archive?s.archive.ppHalf/2:s.equipment!.points,earned});
 }
 late.push({mode,seed,crown,allCups,eliteFirst,eliteCount:(s.tour?.eliteCompleted?.styles??0)+(s.tour?.eliteCompleted?.mastery??0),earned,sets:s.matchSeq,trace});
}
// Mathematical scaling only, no invented playable chapters.
for(const tier of [3,5,10,20,100])stresses.push({tier,sport:12*tier,focus:28*tier,earnedExpected:4*tier,renewablePer8:4*tier,oldTierSportPurchasingPower:4*tier/12,minimumNetPPPerPurchase:-12*tier});
writeFileSync('docs/evidence/bplus/targeted.json',JSON.stringify({fixed,late,stresses},null,2));
console.log(JSON.stringify({fixed:fixed.map(x=>({tier:x.tier,rival:x.rival,rows:x.rows.map((r:any)=>({label:r.label,won:r.won,pointShare:r.points/r.total}))})),late,stresses}));

