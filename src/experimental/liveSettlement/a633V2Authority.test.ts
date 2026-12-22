import {expect,it} from 'vitest';
import { incExtension } from '../incrementalV02/extension';
import { RACKET_D23_STAMINA_A633_TECHNIQUES, RACKET_D23_STAMINA_A633_TECHNIQUES_V2, a633ReactionTicks, PracticePoint, replayPoint, reachOf } from '../livePractice/simulation';
import { isA633CareerFeedback } from '../livePractice/reachPrepFeedback';
import { CONVERGENCE_SCALE, validStaminaCareerSetup } from '../livePractice/sportingSetup';
import { MemoryAuthority } from './authority';
import { CandidateCareer } from './candidateCareer';
import { preparedLiveSetup } from './deltaAdapter';
import { D23_UNIFIED_A633_V2_KERNEL, D23_UNIFIED_A633_KERNEL, LiveMatchRecorder, verifyLiveRecord } from './record';
import { decodeCandidate, encodeCandidate } from './candidateSave';
import { restoreCheckpoint } from './isolation';
import { sportingWarmup,sportingWarmupPoint } from '../livePractice/sportingWarmup';
import { deltaFrontier } from '../w19/deltaEngine';
const now=1796800400000;
const make=(store:MemoryAuthority,a633Career:boolean|2)=>new CandidateCareer(store,true,true,incExtension('phase2-200',2),true,false,{
  integratedRpgV1:true,integratedDepthPilot:true,staminaCareer:true,crownMastery:true,equipmentMastery:true,outfitStyles:true,outfitPacing:true,
  techniqueMastery:true,athleteDevelopment:3,a633Career
});
it('separates reaction and perception from Agility under v2, retaining partner sync and athletic movement',()=>{
  const lo={power:5,agility:2,control:5},hi={...lo,agility:9};
  expect(a633ReactionTicks(hi,RACKET_D23_STAMINA_A633_TECHNIQUES)).toBeLessThan(a633ReactionTicks(lo,RACKET_D23_STAMINA_A633_TECHNIQUES));
  expect(a633ReactionTicks(hi,RACKET_D23_STAMINA_A633_TECHNIQUES_V2)).toEqual(a633ReactionTicks(lo,RACKET_D23_STAMINA_A633_TECHNIQUES_V2));
  expect(a633ReactionTicks({...hi,sync:100},RACKET_D23_STAMINA_A633_TECHNIQUES_V2)).toBeLessThan(a633ReactionTicks(hi,RACKET_D23_STAMINA_A633_TECHNIQUES_V2));
});
it('isolates the v2 save, freezes the exact setup, resumes a legal ordinary set and pays exactly once',async()=>{
  const store=new MemoryAuthority(),g=make(store,2);
  const start=await g.open(now);
  expect(start.save.unifiedA633V1).toBe(2);
  for(const v of [true,false])await expect(make(store,v).open(now)).rejects.toThrow();
  const other=new MemoryAuthority(),v1=await make(other,true).open(now);
  await expect(make(other,2).open(now)).rejects.toThrow();
  expect((await make(other,true).open(now)).row.payload).toBe(v1.row.payload);
  const name=deltaFrontier(start.save.delta).ordinaryRivals[0]!.name;
  const target={rivalName:name,ordinaryName:name,champion:false,live:true};
  const warm=sportingWarmup(start.save.delta,start.save.rpg!,target,'balanced','left','a633-v2')!;
  expect(warm.setup.a633CareerV1).toBe(2);
  expect(sportingWarmupPoint(warm).racketVersion).toBe(RACKET_D23_STAMINA_A633_TECHNIQUES_V2);
  expect((await g.open(now)).row.payload).toBe(start.row.payload);
  expect(await g.write(start,{type:'prepare',args:[false,'balanced',undefined,false,name]})).toBe('applied');
  const reserved=await g.open(now),setup=preparedLiveSetup(reserved.save.delta,reserved.save.rpg!)!;
  expect(setup).toMatchObject({a633CareerV1:2,unifiedAlphaV1:1,staminaCareerV1:1,champion:false});
  expect(isA633CareerFeedback({ordinary:true,execution:RACKET_D23_STAMINA_A633_TECHNIQUES_V2,frozen:setup})).toBe(true);
  expect(isA633CareerFeedback({ordinary:true,execution:RACKET_D23_STAMINA_A633_TECHNIQUES,frozen:setup})).toBe(false);
  for(const malformed of [{...setup,champion:true},{...setup,unifiedAlphaV1:undefined},{...setup,bo3Leg:{version:'bo3-rpg-v2',ordinal:1,first:'near'} as const},{...setup,economyPilotV1:1 as const}]){
    expect(validStaminaCareerSetup(malformed,CONVERGENCE_SCALE)).toBe(false);
    expect(()=>new LiveMatchRecorder(malformed,CONVERGENCE_SCALE)).toThrow();
  }
  expect(decodeCandidate(encodeCandidate({...reserved.save,unifiedA633V1:1}),true,true,2,true,true,true,true,false,true,3)).toBeNull();
  // A v2 marker cannot be moved to a legacy profile or an ordinary/protected reservation.
  expect(preparedLiveSetup({...reserved.save.delta,draft:{...reserved.save.delta.draft!,champion:true}},reserved.save.rpg)).toBeNull();
  const recorder=new LiveMatchRecorder(setup,CONVERGENCE_SCALE);
  const first=recorder.newPoint();
  while(!first.result&&recorder.withinBudget(first)) {
    const held=first.tick>=145&&first.tick<450;
    first.step(null,held?{x:-.3,y:-.66}:null,{held});
  }
  expect(replayPoint(first.replayData()).events).toEqual(first.events);
  recorder.complete(first);
  expect(await g.write(reserved,{type:'checkpoint',checkpoint:recorder.checkpoint()})).toBe('applied');
  const reopened=await make(store,2).open(now);
  const resumed=restoreCheckpoint(reopened.save.interrupted!.checkpoint,setup,CONVERGENCE_SCALE)!;
  expect(resumed.checkpoint()).toEqual(recorder.checkpoint());
  let legal:PracticePoint|undefined;
  while(!resumed.finished){
    const p=resumed.newPoint();
    while(!p.result&&resumed.withinBudget(p))p.step(null);
    if(!legal && p.events.some(e=>e.kind==='stroke'&&e.actor==='alex'&&e.incoming>0))legal=p;
    resumed.complete(p);
  }
  const record=resumed.build();
  expect(record.kernelVersion).toBe(D23_UNIFIED_A633_V2_KERNEL);
  expect(verifyLiveRecord(record).ok).toBe(true);
  expect(verifyLiveRecord({...record,kernelVersion:D23_UNIFIED_A633_KERNEL}).ok).toBe(false);
  expect(await g.write(reopened,{type:'checkpoint',checkpoint:resumed.checkpoint(),finished:record})).toBe('applied');
  const claims=await Promise.all([g.settle(record,reserved.save.reservation!),g.settle(record,reserved.save.reservation!)]);
  expect(claims.map(c=>c.status).sort()).toEqual(['applied','duplicate']);
  const paid=await make(store,2).open(now);
  expect(paid.save.delta.matchSeq).toBe(1);
  expect(paid.save.rpg?.earnedSets.filter(id=>id===record.matchId)).toHaveLength(1);
  for(const v of [true,false])await expect(make(store,v).open(now)).rejects.toThrow();
  // Predeclared legal served-point comparison: exact frozen v1 and v2 builds, seed, and serve.
  expect(legal).toBeDefined();
  const frozen=legal!.replayData();
  const outcomes=[RACKET_D23_STAMINA_A633_TECHNIQUES,RACKET_D23_STAMINA_A633_TECHNIQUES_V2].map(version=>{
    const p=new PracticePoint('serve',frozen.seed,frozen.styles,frozen.builds,frozen.receiver,frozen.serve,version,undefined,frozen.opponentPolicyV1,frozen.unifiedStaminaV1);
    while(!p.result&&p.tick<7200)p.step(null);
    expect(p.result).toBeDefined();expect(replayPoint(p.replayData()).events).toEqual(p.events);
    return {version,result:p.result,hits:p.hits,first:p.events.find(e=>e.kind==='stroke'&&e.actor==='alex'&&e.incoming>0)};
  });
  expect(outcomes[0]?.first).toBeDefined();
  expect(outcomes[1]?.first).toBeDefined();
  // Same actual incoming serve, matched power/control/sync, deliberately different Agility.
  const movement=[2,9].map(agility=>{
    const p=new PracticePoint('serve',frozen.seed,frozen.styles,{...frozen.builds,alex:{...frozen.builds.alex!,agility}},frozen.receiver,frozen.serve,
      RACKET_D23_STAMINA_A633_TECHNIQUES_V2,undefined,frozen.opponentPolicyV1,frozen.unifiedStaminaV1);
    let speed=0;
    while(!p.result&&p.tick<260){p.step(p.tick>145?{x:-1,z:0}:null);const a=p.athletes[0]!;speed=Math.max(speed,Math.hypot(a.vx,a.vz));}
    return {agility,speed,reach:reachOf(p.athletes[0]!)};
  });
  expect(movement[1]!.speed).toBeGreaterThan(movement[0]!.speed);
  expect(movement[1]!.reach).toBeGreaterThan(movement[0]!.reach);
  console.info('A633 v2 actual Manual movement, same serve and state',JSON.stringify(movement));
  console.info('A633 first legal Alex contact in recorded set, identical serve and stamina',JSON.stringify({seed:frozen.seed,serve:frozen.serve,outcomes}));
},30000);
