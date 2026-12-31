import { expect,it } from 'vitest';
import { readFileSync,writeFileSync } from 'node:fs';
import { careerOptions } from '../../../scripts/economy-pilot/playable';
import { incExtension,type IncSave } from '../incrementalV02/extension';
import { MemoryAuthority } from './authority';
import { CandidateCareer } from './candidateCareer';
import { careerFiles,fileText } from './careerFile';
import { preparedLiveSetup } from './deltaAdapter';
import { LiveMatchRecorder } from './record';
import { CONVERGENCE_SCALE } from '../livePractice/sportingSetup';
import { encodeCandidate } from './candidateSave';
const start=1798444803000;
const make=(a:MemoryAuthority,pool:false|7|8,fresh=false)=>new CandidateCareer(a,true,true,
 incExtension('phase2-200',2,'rpg3',true,true,true,false,true,false,true,false,true,true),true,false,{
 ...careerOptions,economyPilot:true,incremental3:true,upgradeTarget:2,a633Career:2,clubRevisit:true,premiumJourney:3,controlJourney:true,visionLongTerm:7,rankedRosterPolicy:2,partnerGrowthV1:1,
 unifiedPremiumTestV1:1,unifiedCareerWorldV1:1,club4ChangeoverV1:1,racketRolesV1:1,rarityOverlapV1:1,worldDrawV1:1,regionalRotationV1:1,manualServiceCareer:6,clubSeasonV1:1,
 ...(pool===8?{rarityPoolFreshV1:1 as const,taskRewardsFreshV1:1 as const,...(fresh?{sportMasteryFreshV1:1 as const}:{})}:pool===7?{rarityPoolV1:7 as const}:{})
 });
const files=(c:CandidateCareer)=>careerFiles(c,'ordinary','mastery-adoption',(_known,apply)=>apply(),()=>({length:0,key:()=>null,getItem:()=>null,setItem:()=>{},removeItem:()=>{}}));
const mastery=(s:IncSave)=>s.inc?.world?.sportMasteryV1;
it('only fresh ordinary V7 enrollment; old bytes stay old, separated TEST saves stay out',async()=>{
 const old=make(new MemoryAuthority(),8),oldRow=await old.open(start);
 const adopted=make(new MemoryAuthority(),8,true),fresh=await adopted.open(start);
 const test=make(new MemoryAuthority(),7),other=await test.open(start);
 expect(fresh.save.delta.archive?.sportMasteryEnrolledV1).toBe(1);
 expect(oldRow.save.delta.archive?.sportMasteryEnrolledV1).toBeUndefined();
 expect(other.save.delta.archive?.sportMasteryEnrolledV1).toBeUndefined();
 const file=await files(old).save(),found=files(adopted).read(file.text);
 if('problem' in found)throw Error(found.problem);
 expect(await files(adopted).restore(found)).toBe(true);
 expect((await adopted.open()).row.payload).toBe(oldRow.row.payload);
 expect((await adopted.open()).save.delta.archive?.sportMasteryEnrolledV1).toBeUndefined();
 expect(test.readForeign(fresh.row.payload)).toBeNull();
 expect(adopted.readForeign(encodeCandidate({...fresh.save,delta:{...fresh.save.delta,archive:{...fresh.save.delta.archive!,sportMasteryEnrolledV1:2 as 1}}}))).toBeNull();
 // A genuine previous old ordinary witness and a law TEST wrapper, when
 // provided by manager's immutable QA archive; no generated substitute.
 if(process.env.PADEL_D02_PRIOR_WITNESS){
  const pair=JSON.parse(readFileSync(process.env.PADEL_D02_PRIOR_WITNESS,'utf8'));
  const raw=pair.ordinary.row.payload as string;
  const copy=fileText({career:raw,notes:{},savedAt:start,build:'old-signed'});
  const legacy=files(adopted).read(copy);if('problem' in legacy)throw Error(legacy.problem);
  expect(await files(adopted).restore(legacy)).toBe(true);
  expect((await adopted.open()).row.payload).toBe(raw);
  expect((await adopted.open()).save.delta.archive?.sportMasteryEnrolledV1).toBeUndefined();
  expect(adopted.readForeign(pair.career[0].payload)).toBeNull();
  expect(files(adopted).read(pair.backup)).toEqual({problem:'foreign'});
  expect(files(adopted).read(JSON.stringify({...JSON.parse(pair.backup),kind:'padel-career'}))).toEqual({problem:'version'});
 }
});
it('same real legal set grants recognition only; signed backup, replay fence and full economy parity',async()=>{
 async function played(fresh:boolean){
  const auth=new MemoryAuthority(),c=make(auth,8,fresh),s=await c.open(start);
  const ready=await c.writeSnapshot(s,{type:'prepare',args:[false,'balanced',undefined,false]},start);
  if(ready.status!=='applied')throw Error('prepare');
  const setup=preparedLiveSetup(ready.snapshot.save.delta,ready.snapshot.save.rpg)!;
  const recorder=new LiveMatchRecorder(setup,CONVERGENCE_SCALE);
  while(!recorder.finished){const p=recorder.newPoint();while(!p.result&&recorder.withinBudget(p))p.step(null,null);recorder.complete(p);}
  const record=recorder.build(),reservation=ready.snapshot.save.reservation!;
  expect(await c.write(ready.snapshot,{type:'checkpoint',checkpoint:recorder.checkpoint(),finished:record})).toBe('applied');
  expect((await c.settle(record,reservation,start)).status).toBe('applied');
  const after=await c.open(),claim=await auth.claim(record.slot);
  expect(claim?.state).toBe('applied');expect(claim?.matchId).toBe(record.matchId);
  expect((await c.settle(record,reservation,start)).status).not.toBe('applied');
  expect((await c.open()).row.payload).toBe(after.row.payload);
  return {after,claim,record,backup:(await files(c).save()).text};
 }
 const old=await played(false),newer=await played(true);
 expect(mastery(old.after.save as IncSave)).toBeUndefined();
 expect(mastery(newer.after.save as IncSave)).toEqual({glass:1,lob:1,winner:0,last:[1,['glass','lob']]});
 function comparable(s:IncSave){
  const {sportMasteryEnrolledV1:marker,...archive}=s.delta.archive!;
  const {sportMasteryV1:marks,...world}=s.inc!.world!;
  return {delta:{...s.delta,archive},rpg:s.rpg,inc:{...s.inc,world}};
 }
 expect(comparable(newer.after.save as IncSave)).toEqual(comparable(old.after.save as IncSave));
 expect(newer.record).toEqual(old.record);
 const target=make(new MemoryAuthority(),8,true),found=files(target).read(newer.backup);
 if('problem' in found)throw Error(found.problem);
 expect(await files(target).restore(found)).toBe(true);
 expect((await target.open()).row.payload).toBe(newer.after.row.payload);
 expect(mastery((await target.open()).save as IncSave)).toEqual(mastery(newer.after.save as IncSave));
 if(process.env.PADEL_D02_ADOPT_PROOF)writeFileSync(process.env.PADEL_D02_ADOPT_PROOF,JSON.stringify({career:[newer.after.row],claims:[newer.claim],backup:newer.backup,ordinary:{row:old.after.row,claims:[old.claim]},mastery:mastery(newer.after.save as IncSave),equal:true}));
},45000);
