import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {expect,it} from 'vitest';
import {ordinaryMatchFeelProfile,ordinaryMatchFeelCourt,matchFeelTest,contactQuality,pointReasonWord} from './matchFeel';
import {activeServeHint} from '../livePractice/courtGuideCopy';
import {manualPressureResolutionReadout} from '../livePractice/courtContactReadout';
import {PracticePoint,type PracticeEvent} from '../livePractice/simulation';
import {verifyLiveRecord,LiveMatchRecorder,type LiveMatchRecord} from '../liveSettlement/record';
import {MemoryAuthority} from '../liveSettlement/authority';
import {newGame} from '../../../scripts/economy-pilot/playable';
import {BASE_SEED} from '../../../scripts/economy-pilot/trace';
import {preparedLiveSetup} from '../liveSettlement/deltaAdapter';
import {CONVERGENCE_SCALE} from '../livePractice/sportingSetup';

it('only adds visual feedback to a real ordinary release own recorded English court; no Alpha flag changed',()=>{
 const base={release:true,unifiedCareerWorld:true,isolated:false};
 expect(ordinaryMatchFeelProfile(base)).toBe(true);
 for(const p of [{release:false},{unifiedCareerWorld:false},{isolated:true}])expect(ordinaryMatchFeelProfile({...base,...p})).toBe(false);
 const court={enrolled:true,englishOwnLive:true,unified:true,ownCareer:true,separateSurface:false};
 expect(ordinaryMatchFeelCourt(court)).toBe(true);
 for(const p of [{enrolled:false},{englishOwnLive:false},{unified:false},{ownCareer:false},{separateSurface:true}])expect(ordinaryMatchFeelCourt({...court,...p})).toBe(false);
 expect(matchFeelTest(new URLSearchParams('unifiedAlphaTest=1'))).toBe(true);
 expect(matchFeelTest(new URLSearchParams(''))).toBe(false);
});

it('uses real held serve state and actual observed pressure downgrade, not Auto feedback or a promised landing',()=>{
 expect(activeServeHint(false)).toBe('Hold aim or Auto');expect(activeServeHint(true)).toBe('Hold until hit');
 const point=new PracticePoint('reach',1);
 while(!point.result&&point.tick<102)point.step(null,{x:0,y:-1});
 const actual=point.events.find(e=>e.kind==='stroke'&&e.actor==='alex'&&e.requested==='pressure'&&e.resolved==='placed');
 expect(actual?.kind).toBe('stroke');if(actual?.kind!=='stroke')throw Error('No actual recorded contact');
 const before=JSON.stringify(point.replayData());
 expect(manualPressureResolutionReadout(actual,true)).toBe('Pressure → placed forehand · 63 km/h');
 expect(manualPressureResolutionReadout(actual,false)).toBeUndefined();
 expect(manualPressureResolutionReadout({...actual,actor:'mateo'},true)).toBeUndefined();
 expect(manualPressureResolutionReadout({...actual,incoming:0},true)).toBeUndefined();
 expect(manualPressureResolutionReadout({...actual,resolved:'pressure'},true)).toBeUndefined();
 expect(JSON.stringify(point.replayData())).toBe(before);
});

const game=(a:MemoryAuthority)=>newGame(a,'rpg3',false,false,2,true,true,true,true,false,true,false,false,false,true,{sportMasteryFreshV1:1});
function observed(events:readonly PracticeEvent[]){
 const point=events.find(e=>e.kind==='point');
 return {reason:point?.kind==='point'?pointReasonWord(point,point.terminal):undefined,quality:events.map(contactQuality).filter(Boolean)};
}

it('reads old ordinary signed authority from the canonical fixture unchanged, including its shared execution mark',()=>{
 const dir='scripts/qa/fixtures/v7-signed-careers',file='0-1.json';
 const raw=gunzipSync(readFileSync(dir+'/'+file+'.gz')),manifest=JSON.parse(readFileSync(dir+'/manifest.json','utf8'));
 expect(createHash('sha256').update(raw).digest('hex')).toBe(manifest.fixtures.find((x:{file:string})=>x.file===file).sha256);
 const row=JSON.parse(raw.toString()),payload=row.payload,original=JSON.parse(JSON.parse(payload).payload);
 const record=original.result.record as LiveMatchRecord,before=JSON.stringify(record);
 // Ordinary historical records share this execution marker with other profiles.
 expect(record.setup.unifiedAlphaV1).toBe(1);
 const c=game(new MemoryAuthority()),opened=c.readForeign(payload);
 expect(opened?.result?.source).toBe('live');
 const verified=verifyLiveRecord(record);expect(verified.ok).toBe(true);
 if(!verified.ok)throw Error(verified.reason);
 const seen=verified.points.map(p=>observed(p.events));
 expect(seen.length).toBe(verified.outcome.scoredPoints);
 expect(seen.every(x=>Boolean(x.reason))).toBe(true);
 expect(JSON.stringify(record)).toBe(before);
 expect(row.payload).toBe(payload);
 expect(opened?.result?.source==='live'&&opened.result.record.matchId).toBe(record.matchId);
});

it('a fresh ordinary signed court still settles the exact one recorded outcome and reloads without a new reward',async()=>{
 const a=new MemoryAuthority(),c=game(a),start=await c.open(BASE_SEED);
 expect(start.save.ratingV1).toBeUndefined();
 const prep=await c.writeSnapshot(start,{type:'prepare',args:[false,'balanced',undefined,false]},BASE_SEED);
 expect(prep.status).toBe('applied');if(prep.status!=='applied')throw Error('prepare');
 const recorder=new LiveMatchRecorder(preparedLiveSetup(prep.snapshot.save.delta,prep.snapshot.save.rpg)!,CONVERGENCE_SCALE);
 while(!recorder.finished){
   const p=recorder.newPoint();while(!p.result&&recorder.withinBudget(p))p.step(null,null);
   const before=JSON.stringify(p.replayData());observed(p.events);expect(JSON.stringify(p.replayData())).toBe(before);
   recorder.complete(p);
 }
 const record=recorder.build(),reservation=prep.snapshot.save.reservation!,before=JSON.stringify(record);
 expect(await c.write(prep.snapshot,{type:'checkpoint',checkpoint:recorder.checkpoint(),finished:record})).toBe('applied');
 expect((await c.settle(record,reservation,BASE_SEED)).status).toBe('applied');
 const settled=await c.open(BASE_SEED),saved=settled.save;
 expect(saved.delta.matchSeq).toBe(1);expect(saved.ratingV1).toBeUndefined();expect(saved.result?.source).toBe('live');
 expect(saved.result?.source==='live'&&saved.result.record.matchId).toBe(record.matchId);
 expect(JSON.stringify(record)).toBe(before);
 expect((await c.settle(record,reservation,BASE_SEED)).status).not.toBe('applied');
 expect((await c.open(BASE_SEED)).save).toEqual(saved);
},30000);
