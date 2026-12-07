import assert from 'node:assert/strict';
import {initializeFunctionalWorld} from '../src/experimental/v10d/career';
import {initializeEquipment,openEquipmentCase,buyPointCase,availablePool,equipFrame,buyBasicFrame,enableFrameTuningResearch} from '../src/experimental/v10b/rewards';
import {CASE_POINT_PRICE,FRAMES,type FrameId} from '../src/experimental/v10b/catalog';
import {suggestDevelopmentAxis} from '../src/experimental/v10c/developmentResearch';
import {initializeDevelopment,startHomeProgram} from '../src/experimental/v10c/development';
import {advanceDelta,buyDeltaGear,gearLimit,canPlayChampion,createDelta,deltaRival,deltaEliteUnlocked,deltaTourAllowedPlans,improveDeltaAxis,prepareDeltaMatch,settleDeltaMatch,startDeltaTour,effectiveAxes,type DeltaState,type DeltaArenaEvent} from '../src/experimental/w19/deltaEngine';
import {getRivalProfile} from '../src/core/match/rivalProfiles';
import {serializeDelta,deserializeDelta} from '../src/experimental/w19/deltaStorage';
import type {MatchPlan} from '../src/core/match/rallyTrace';
const axes=['power','agility','control'] as const;
const cups=['glass','overhead','precision'] as const;
const comparisons=[['overhead','club-drive'],['kingfisher','club-blend'],['placement','club-touch']] as const;
type PairStats={n:number;firstWins:number;secondWins:number;firstOnly:number;secondOnly:number};
const rows=[];
for(const policy of ['power','agility','control','hybrid'] as const){
 for(let n=0;n<16;n++){
  let s:DeltaState=initializeFunctionalWorld(initializeDevelopment(initializeEquipment(createDelta(1796600000300+n,(['cafe_runner','club_intern','weekend_recreational'] as const)[n%3]))));
  let streak=0,probes=0;
  const stats:Record<string,PairStats>={};
  const items:Record<string,number>={};
  const record=(key:string,a:boolean,b:boolean)=>{
   const x=stats[key]??(stats[key]={n:0,firstWins:0,secondWins:0,firstOnly:0,secondOnly:0});
   x.n++;x.firstWins+=Number(a);x.secondWins+=Number(b);x.firstOnly+=Number(a&&!b);x.secondOnly+=Number(b&&!a);
  };
  for(let m=0;m<144;m++){
   const focus=policy==='hybrid'?axes[m%3]!:policy;
   const axis=suggestDevelopmentAxis(s.athlete.axes,focus,'guided',streak)??focus;
   if(m%4===0){
    if(s.gearLevel<Math.min(25,gearLimit(s)))s=buyDeltaGear(s,Math.min(25,gearLimit(s))-s.gearLevel);
    s=advanceDelta(startHomeProgram(s,axis,true),s.clockMs+300000);
   }
   if(s.cleared===4&&s.arenaMedals?.length===3&&!s.tour?.active)s=startDeltaTour(s,'styles',deltaEliteUnlocked(s));
   const champion=canPlayChampion(s);
   const event:DeltaArenaEvent|undefined=champion&&s.cleared===4?(s.tour?.active?cups.find(e=>!s.tour!.active!.rounds.some(r=>r.event===e)):cups.find(e=>!s.arenaMedals?.includes(e))??cups[m%3]):undefined;
   const elite=Boolean(event&&s.tour?.active?.elite);
   const rival=deltaRival(s,champion,'club',event,elite);
   const recommended=getRivalProfile(rival.name,rival.axes).recommendedPlan;
   const plan:MatchPlan=policy==='hybrid'||streak>=3?recommended:policy==='power'?'net_pressure':policy==='agility'?'patient_defense':'balanced';
   const allowed=event&&s.tour?.active?deltaTourAllowedPlans(s.tour,event):[];
   const tactic=allowed[0]??plan;
   // Diagnostic counterfactual only: same state and seed, change only the legally owned racket.
   // Do not use these results to select the actual next frame or reroll a result.
   if(champion&&s.cleared>=2){
    const phase=elite?'elite':event?'cups':'title';
    const before=serializeDelta(s);
    const outcomes=new Map<FrameId,boolean>();
    const corrected=new Map<FrameId,boolean>();
    const axesByFrame=new Map<FrameId,ReturnType<typeof effectiveAxes>>();
    for(const id of s.equipment!.owned){
     const frame=equipFrame(s,id);
     const d:NonNullable<DeltaState['draft']>=prepareDeltaMatch(frame,champion,plan,event,elite).draft!;
     assert.equal(d.seq,s.matchSeq+1);
     outcomes.set(id,d.choices[tactic].winner==='player_pair');
     axesByFrame.set(id,effectiveAxes(frame));items[id]=(items[id]??0)+1;probes++;
     if(id==='placement'||id==='overhead'){
      const trial=enableFrameTuningResearch(frame);
      const alternate:NonNullable<DeltaState['draft']>=prepareDeltaMatch(trial,champion,plan,event,elite).draft!;
      corrected.set(id,alternate.choices[tactic].winner==='player_pair');probes++;
      record(phase+':'+id+'-equal-vs-original',corrected.get(id)!,outcomes.get(id)!);
     }
    }
    const intended=s.equipment!.equipped;
    const relevant=event==='glass'?'agility':event==='overhead'?'power':event==='precision'?'control':focus;
    const best=[...s.equipment!.owned].sort((a,b)=>axesByFrame.get(b)![relevant]-axesByFrame.get(a)![relevant])[0]!;
    record(phase+':fit-vs-current',outcomes.get(best)!,outcomes.get(intended)!);
    record(phase+':current-vs-borrowed',outcomes.get(intended)!,outcomes.get('borrowed')!);
    for(const [rare,club] of comparisons)if(outcomes.has(rare)&&outcomes.has(club)){
     record(phase+':'+rare+'-vs-'+club,outcomes.get(rare)!,outcomes.get(club)!);
     if(event)record(phase+':'+event+':'+rare+'-vs-'+club,outcomes.get(rare)!,outcomes.get(club)!);
     if(corrected.has(rare)){
      record(phase+':'+rare+'-equal-vs-'+club,corrected.get(rare)!,outcomes.get(club)!);
      if(event)record(phase+':'+event+':'+rare+'-equal-vs-'+club,corrected.get(rare)!,outcomes.get(club)!);
     }
    }
    assert.equal(serializeDelta(s),before);
   }
   const before=s;
   s=settleDeltaMatch(prepareDeltaMatch(s,champion,plan,event,elite),tactic);
   assert.equal(s.matchSeq,before.matchSeq+1);
   streak=s.last!.match.winner==='player_pair'?0:streak+1;
   for(const c of s.equipment!.cases.filter(c=>!c.receipt))s=openEquipmentCase(s,c.id);
   if(s.equipment!.points>=CASE_POINT_PRICE)s=buyPointCase(s,s.equipment!.revision,availablePool(s));
   if(s.cleared>=2&&!s.equipment!.owned.includes('sparrow'))s=buyBasicFrame(s);
   s=improveDeltaAxis(s,axis);
   const frame=[...s.equipment!.owned].sort((a,b)=>FRAMES[b].axes[focus]-FRAMES[a].axes[focus])[0]!;
   s=equipFrame(s,frame);
   if(m%12===0){const saved=deserializeDelta(serializeDelta(s));assert.ok(saved);s=saved;}
  }
  rows.push({policy,seed:n,probes,stats,items});
 }
}
console.log(JSON.stringify({scope:'64 earned careers, paired racket counterfactuals, same recorded preparation and deterministic seed, not used to choose match result',rows},null,2));
