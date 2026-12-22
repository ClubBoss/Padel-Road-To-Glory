/** Only wall-time scheduling compared on exact previously earned/frozen setup.
 * No new match, career migration or reward. */
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {decodeCandidate,encodeCandidate,CANDIDATE_SLOT} from '../../src/experimental/liveSettlement/candidateSave';
import {CandidateCareer} from '../../src/experimental/liveSettlement/candidateCareer';
import {MemoryAuthority} from '../../src/experimental/liveSettlement/authority';
import {incExtension} from '../../src/experimental/incrementalV02/extension';
import {preparedLiveSetup} from '../../src/experimental/liveSettlement/deltaAdapter';
import {LiveMatchRecorder,verifyLiveRecord} from '../../src/experimental/liveSettlement/record';
import {CONVERGENCE_SCALE} from '../../src/experimental/livePractice/sportingSetup';
import {AssistedManualTransition} from '../../src/experimental/livePractice/assistedManualTransition';
import {MatchPlayback} from '../../src/experimental/livePractice/playbackSpeed';
import {replayPoint} from '../../src/experimental/livePractice/simulation';
const car=JSON.parse(fs.readFileSync(process.argv[2]!,'utf8'));
const base=decodeCandidate(car.row.payload,true,true,2,true,true,true,true,false,true,3,'rpg3',true,true,true,2,true,true,true);
assert(base?.rpg&&base.delta.draft&&base.result?.source==='live');
const now=base.delta.clockMs;
const a=new MemoryAuthority(),b=new MemoryAuthority();
await a.adopt(CANDIDATE_SLOT,car.row.payload);
await b.adopt(CANDIDATE_SLOT,encodeCandidate({...base,premiumControlJourneyV1:1}));
const make=(a:MemoryAuthority,controlJourney:boolean)=>new CandidateCareer(a,true,true,incExtension('phase2-200',2,'rpg3'),true,false,{
 integratedRpgV1:true,integratedDepthPilot:true,staminaCareer:true,crownMastery:true,equipmentMastery:true,outfitStyles:true,outfitPacing:true,
 techniqueMastery:true,athleteDevelopment:3,crownSeries:true,clubRevisit:true,premiumJourney:2,a633Career:2,economyPilot:true,incremental3:true,cashCommission:true,
 duplicateFocus:true,equipmentJourney:true,specializationRebuild:true,masteryJourney:true,controlJourney});
const direct=await make(a,false).open(now),help=await make(b,true).open(now);
await assert.rejects(make(a,true).open(now));await assert.rejects(make(b,false).open(now));
const setup=preparedLiveSetup(direct.save.delta,direct.save.rpg!)!;
assert.deepEqual(setup,preparedLiveSetup(help.save.delta,help.save.rpg!));assert(setup.a633CareerV1===2&&setup.premiumMasteryJourneyV1===1);
assert(verifyLiveRecord(base.result.record).ok);
const points=[new LiveMatchRecorder(setup,CONVERGENCE_SCALE).newPoint(),new LiveMatchRecorder(setup,CONVERGENCE_SCALE).newPoint()];
for(const p of points)while(p.ready&&!p.result)p.step(null);
const originalTick=points[0]!.tick;
assert.equal(points[1]!.tick,originalTick);
const histories=[];
for(const [index,p] of points.entries()){
 const playback=new MatchPlayback(),assist=new AssistedManualTransition();
 if(index)assert(assist.start(0,true));
 let ticks=0,wall=0,cancelAt=0,manual=false,holding=false;
 while(ticks<24&&!p.result){
   wall+=16;
   const elapsed=index?assist.elapsed(wall,.016):.016;
   playback.run(elapsed,1,()=>!p.result&&ticks<24,()=>{
     const hold=ticks<4;
     if(!hold&&ticks===4){cancelAt=wall;if(index)assist.cancel(wall);}
     p.step(null,hold?{x:.5,y:-.2}:undefined,{held:hold});
     ticks++;manual ||= p.manualCommitment;holding ||= p.aimCommand?.phase==='holding';
     return true;
   });
 }
 assert(manual&&holding);
 if(index)assert(!assist.start(wall,true));
 const replay=replayPoint(p.replayData());
 assert.deepEqual(replay.events,p.events);
 histories.push({ticks,wall,cancelAt,manual,holding,phase:p.aimCommand?.phase,events:p.events.length});
}
assert.deepEqual(points[0]!.inputs,points[1]!.inputs);assert.deepEqual(points[0]!.athletes,points[1]!.athletes);assert.deepEqual(points[0]!.events,points[1]!.events);
assert.equal((await a.read(CANDIDATE_SLOT))!.payload,car.row.payload);
if(process.argv[3])fs.writeFileSync(process.argv[3],JSON.stringify({row:help.row,claims:car.claims}));
console.log(JSON.stringify({matchSeq:base.delta.matchSeq,rival:setup.rivalName,kit:setup.unifiedKitV1,technique:setup.techniqueLoadoutV1,initialTick:originalTick,direct:histories[0],assisted:histories[1],sameInputEvents:true,signedPrior:base.result.record.matchId,claims:car.claims.length},null,2));
