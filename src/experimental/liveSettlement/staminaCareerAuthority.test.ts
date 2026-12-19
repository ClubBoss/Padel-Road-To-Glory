import {expect,it} from 'vitest';
import {incExtension} from '../incrementalV02/extension';
import {CONVERGENCE_SCALE} from '../livePractice/sportingSetup';
import {PracticePoint, RACKET_D23_STAMINA_CAREER} from '../livePractice/simulation';
import {fullStamina, staminaCareerEnabled} from '../livePractice/unifiedStamina';
import {MemoryAuthority} from './authority';
import {CandidateCareer} from './candidateCareer';
import {decodeCandidate} from './candidateSave';
import {preparedLiveSetup} from './deltaAdapter';
import {D23_RPG_KERNEL_V5,D23_STAMINA_CAREER_KERNEL,LiveMatchRecorder,verifyLiveRecord} from './record';
import {restoreCheckpoint} from './isolation';

const now=1797000023000;
const extension=incExtension('phase2-200',2);
const game=(store:MemoryAuthority, staminaCareer:boolean)=>
  new CandidateCareer(store,true,true,extension,true,false,{integratedRpgV1:true,integratedDepthPilot:true,staminaCareer});
const setupOf=(snapshot: Awaited<ReturnType<CandidateCareer['open']>>) =>
  preparedLiveSetup(snapshot.save.delta,snapshot.save.rpg)!;
const finish=(r:LiveMatchRecorder,first=freshPoint(r))=>{
  let p=first;
  while(!r.finished) {
    while(!p.result && r.withinBudget(p)) p.step(null);
    r.complete(p);
    if(!r.finished) p=r.newPoint();
  }
  return r.build();
};
const freshPoint=(r:LiveMatchRecorder)=>r.newPoint();

it('enables a single exact named-loopback career route',()=>{
  const q=new URLSearchParams('rpgLive1=1&rpgDepth1=1&staminaCareer1=1');
  expect(staminaCareerEnabled('/playtest','127.0.0.1',q)).toBe(true);
  expect(staminaCareerEnabled('/convergence/cup','127.0.0.1',q)).toBe(false);
  expect(staminaCareerEnabled('/playtest','external',q)).toBe(false);
  q.append('staminaCareer1','1');
  expect(staminaCareerEnabled('/playtest','127.0.0.1',q)).toBe(false);
});

it('resumes the exact derived reservoirs, independently verifies, and settles once in a disposable authority',async()=>{
  const storage=new MemoryAuthority(), g=game(storage,true);
  const opening=await g.open(now);
  expect(await g.write(opening,{type:'prepare',args:[false,'balanced']})).toBe('applied');
  const prep=await g.open(now), setup=setupOf(prep);
  expect(setup.staminaCareerV1).toBe(1);
  expect(decodeCandidate(prep.row.payload)).toBeNull();
  expect(() => new LiveMatchRecorder({...setup,champion:true},CONVERGENCE_SCALE)).toThrow();
  expect(() => new LiveMatchRecorder({...setup,bo3Leg:{version:'bo3-rpg-v2',ordinal:0,first:'near'}},CONVERGENCE_SCALE)).toThrow();
  const r=new LiveMatchRecorder(setup,CONVERGENCE_SCALE);
  const p=r.newPoint();
  expect(p.racketVersion).toBe(RACKET_D23_STAMINA_CAREER);
  expect(p.unifiedStaminaV1).toEqual(fullStamina());
  const spec=r.next();
  const forged=new PracticePoint('serve',spec.seed,spec.styles,spec.builds,spec.receiver,spec.spec,p.racketVersion,undefined,setup.opponentPolicyV1,{...fullStamina(),alex:.2});
  expect(r.owns(forged)).toBe(false);
  for(let i=0;!p.result&&r.withinBudget(p);i++){
    const hold=i>=160&&i<700;
    p.step(null,hold ? {x:-.35,y:-.65} : null,{held:hold});
  }
  expect(p.inputs.some(x=>x.racket?.held)).toBe(true);
  r.complete(p);
  expect(r.newPoint().unifiedStaminaV1).not.toEqual(fullStamina());
  const persisted=r.checkpoint();
  expect(await g.write(prep,{type:'checkpoint',checkpoint:persisted})).toBe('applied');
  const restarted=game(storage,true), warm=await restarted.open(now);
  const reopened=restoreCheckpoint(warm.save.interrupted!.checkpoint,setupOf(warm),CONVERGENCE_SCALE)!;
  expect(reopened.newPoint().unifiedStaminaV1).toEqual(r.newPoint().unifiedStaminaV1);
  expect(reopened.newPoint().replayData()).toEqual(r.newPoint().replayData());
  const record=finish(reopened);
  expect(record.kernelVersion).toBe(D23_STAMINA_CAREER_KERNEL);
  const verified=verifyLiveRecord(record);
  expect(verified).toMatchObject({ok:true});
  expect(verified.ok && verified.points.some(x=>x.events.some(e=>e.kind==='stroke'&&e.requested==='pressure'))).toBe(true);
  expect(verifyLiveRecord({...record,kernelVersion:D23_RPG_KERNEL_V5})).toMatchObject({ok:false,reason:'kernel_mismatch'});
  const attempted={...record,attempts:record.attempts.map((a,i)=>i===0?{...a,unifiedStaminaV1:fullStamina()}:a)};
  expect(verifyLiveRecord(attempted)).toMatchObject({ok:false,reason:'limits'});
  expect(await restarted.settle(record,prep.save.reservation!)).toMatchObject({status:'orphaned'});
  expect(await restarted.write(warm,{type:'checkpoint',checkpoint:reopened.checkpoint(),finished:record})).toBe('applied');
  const states=await Promise.all([restarted.settle(record,prep.save.reservation!),restarted.settle(record,prep.save.reservation!)]);
  expect(states.map(x=>x.status).sort()).toEqual(['applied','duplicate']);
  const paid=await restarted.open(now);
  expect(paid.save.delta.matchSeq).toBe(opening.save.delta.matchSeq+1);
  expect(paid.save.rpg?.earnedSets.filter(id=>id===record.matchId)).toHaveLength(1);
  expect(decodeCandidate(paid.row.payload)).toBeNull();
  expect(decodeCandidate(paid.row.payload,true)).toEqual(paid.save);
  await expect(game(storage,false).readExisting()).rejects.toThrow();
});
