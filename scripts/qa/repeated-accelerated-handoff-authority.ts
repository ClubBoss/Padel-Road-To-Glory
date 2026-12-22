/** Actual frozen earned A633v2 setup, one bounded contact-window replay;
 * same tick intent across scheduling modes; no new signed set/reward. */
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {decodeCandidate} from '../../src/experimental/liveSettlement/candidateSave';
import {preparedLiveSetup} from '../../src/experimental/liveSettlement/deltaAdapter';
import {LiveMatchRecorder,verifyLiveRecord} from '../../src/experimental/liveSettlement/record';
import {CONVERGENCE_SCALE} from '../../src/experimental/livePractice/sportingSetup';
import {AssistedManualTransition} from '../../src/experimental/livePractice/assistedManualTransition';
import {MatchPlayback} from '../../src/experimental/livePractice/playbackSpeed';
import {replayPoint} from '../../src/experimental/livePractice/simulation';
const carrier=JSON.parse(fs.readFileSync(process.argv[2]!,'utf8'));
const save=decodeCandidate(carrier.row.payload,true,true,2,true,true,true,true,false,true,3,'rpg3',true,true,true,2,true,true,true);
assert(save?.delta.draft&&save.rpg&&save.result?.source==='live');
assert(verifyLiveRecord(save.result.record).ok);
const setup=preparedLiveSetup(save.delta,save.rpg)!;
assert.equal(setup.a633CareerV1,2);
const p=new LiveMatchRecorder(setup,CONVERGENCE_SCALE).newPoint();
while(p.ready&&!p.result)p.step(null);
const start=p.tick,control=new LiveMatchRecorder(setup,CONVERGENCE_SCALE).newPoint();
while(control.ready&&!control.result)control.step(null);
assert.equal(control.tick,start);
const a=new AssistedManualTransition(true),playback=new MatchPlayback();
let wall=0,episode=0,localTick=0;const pulses:number[]=[];
const idle={input:false,commitment:false};
function press(){
  const slowed=playback.takeover({input:true,commitment:false});
  const eligible=!p.ready&&!p.result&&p.authority==='auto'&&!p.manualCommitment;
  const started=a.start(wall,eligible,slowed);if(started)pulses.push(wall);
  episode++;localTick=0;return started;
}
function frame(holding:boolean){
 wall+=16;
 const accelerated=playback.speed>1&&p.authority==='auto'&&!p.manualCommitment&&!holding&&!p.result;
 const elapsed=a.elapsed(wall,.016);
 const n=playback.run(elapsed,1,()=>!p.result,()=>{
  const aim=holding?{x:.5,y:-.2}:undefined;
  p.step(null,aim,{held:holding});control.step(null,aim,{held:holding});localTick++;return true;
 });
 a.observeAcceleratedAuto(n>0?.016:0,accelerated&&!p.result&&p.authority==='auto'&&!p.manualCommitment);
}
assert(press());while(localTick<4&&!p.result)frame(true);
a.cancel(wall);const firstCancel=wall;for(let i=0;i<16&&!p.result;i++)frame(false);
assert.equal(p.authority,'auto');assert(!p.manualCommitment);assert(!a.active);
assert(!press()); // ordinary regrip is not another pulse
for(let i=0;i<4&&!p.result;i++)frame(false);
assert.equal(playback.select(3,idle),3);
for(let i=0;i<35&&!p.result;i++)frame(false);
assert(!p.result,'exact predeclared setup ended before reorientation window');
assert(press());while(localTick<4&&!p.result)frame(true);
a.cancel(wall);const secondCancel=wall;for(let i=0;i<12&&!p.result;i++)frame(false);
assert.deepEqual(p.inputs,control.inputs);assert.deepEqual(p.events,control.events);
assert.deepEqual(p.athletes,control.athletes);
assert.deepEqual(replayPoint(p.replayData()).events,p.events);
assert.equal(pulses.length,2);
console.log(JSON.stringify({rival:setup.rivalName,matchSeq:save.delta.matchSeq,priorSigned:save.result.record.matchId,initialTick:start,endTick:p.tick,episodes:episode,pulses,firstCancel,secondCancel,sameInputsActorsEventsReplay:true,contacts:p.hits,terminal:!!p.result,claims:carrier.claims.length},null,2));
