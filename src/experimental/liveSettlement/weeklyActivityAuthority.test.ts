import { expect, it } from 'vitest';
import { careerOptions } from '../../../scripts/economy-pilot/playable';
import { dailyDay, weeklyDays } from '../careerWorld/daily';
import { incExtension, type IncSave } from '../incrementalV02/extension';
import { CONVERGENCE_SCALE } from '../livePractice/sportingSetup';
import { MemoryAuthority } from './authority';
import { CandidateCareer } from './candidateCareer';
import { CANDIDATE_SLOT, encodeCandidate } from './candidateSave';
import { careerFiles } from './careerFile';
import { preparedLiveSetup } from './deltaAdapter';
import { LiveMatchRecorder } from './record';
const make = (a: MemoryAuthority, weekly: boolean, living=false, streak=false, adopt=false) => new CandidateCareer(a,true,true,
  incExtension('phase2-200',2,'rpg3',true,true,true,living,weekly,streak,adopt),true,false,{
    ...careerOptions,economyPilot:true,incremental3:true,upgradeTarget:2,
    a633Career:2,clubRevisit:true,premiumJourney:3,controlJourney:true,visionLongTerm:7,rankedRosterPolicy:2,partnerGrowthV1:1,
    unifiedPremiumTestV1:1,unifiedCareerWorldV1:1,club4ChangeoverV1:1,racketRolesV1:1,rarityOverlapV1:1,worldDrawV1:1,regionalRotationV1:1,manualServiceCareer:6,
    ...(!living ? {clubSeasonV1:1 as const} : {}),
  });
const start = new Date(2026,11,28,12).getTime(), d=86_400_000;
const world=(s:IncSave)=>s.inc!.world!;
const empty=()=>({length:0,key:()=>null,getItem:()=>null,setItem:()=>{},removeItem:()=>{}});
async function play(career:CandidateCareer,at:number) {
 const current=await career.open();
 const ready=await career.writeSnapshot(current,{type:'prepare',args:[false,'balanced',undefined,false]},at);
 expect(ready.status).toBe('applied'); if(ready.status!=='applied') throw Error('prepare');
 expect(world(ready.snapshot.save).weeklyActivityV1).toEqual(world(current.save).weeklyActivityV1);
 const recorder=new LiveMatchRecorder(preparedLiveSetup(ready.snapshot.save.delta,ready.snapshot.save.rpg)!,CONVERGENCE_SCALE);
 while(!recorder.finished){const p=recorder.newPoint();while(!p.result&&recorder.withinBudget(p))p.step(null,null);recorder.complete(p);}
 const record=recorder.build(),reservation=ready.snapshot.save.reservation!;
 expect(await career.write(ready.snapshot,{type:'checkpoint',checkpoint:recorder.checkpoint(),finished:record})).toBe('applied');
 expect((await career.settle(record,reservation,at)).status).toBe('applied');
 const settled=await career.open();
 expect((await career.settle(record,reservation,at)).status).not.toBe('applied');
 expect((await career.open()).save).toEqual(settled.save);
 return settled;
}
it('starts fresh ordinary tally once per verified real day; no retroactive or quick credit',async()=>{
 const a=new MemoryAuthority(),career=make(a,true);let snap=await career.open(start);
 expect(world(snap.save).weeklyActivityV1).toEqual({v:1,lastSeq:0,days:[],best:0});
 const dates=[start,start,start+2*d,start+d,start+7*d];
 for(const at of dates){snap=await play(career,at);expect(world(snap.save).weeklyActivityV1!.lastSeq).toBe(snap.save.delta.matchSeq);expect(world(snap.save).daily).toBeUndefined();}
 expect(weeklyDays(world(snap.save).weeklyActivityV1!,dailyDay(start+7*d))).toBe(1);
 expect(world(snap.save).weeklyActivityV1!.best).toBe(2);
 const before=world(snap.save).weeklyActivityV1;
 const advanced=await career.writeSnapshot(snap,{type:'advance',now:start+8*d});
 expect(advanced.status).toBe('applied');if(advanced.status==='applied')expect(world(advanced.snapshot.save).weeklyActivityV1).toEqual(before);
});
it('opens old ordinary career byte for byte and starts from only its first future verified set; old and new ordinary files stay compatible',async()=>{
 const a=new MemoryAuthority(),old=make(a,false);await old.open(start);const prior=await play(old,start);
 expect(world(prior.save).weeklyActivityV1).toBeUndefined();
 const oldRow=await a.read(CANDIDATE_SLOT), oldFiles=careerFiles(old,'normal','old',()=>{},empty),oldCopy=await oldFiles.save();
 const adopt=make(a,true);const opened=await adopt.open();
 expect(await a.read(CANDIDATE_SLOT)).toEqual(oldRow);expect(world(opened.save).weeklyActivityV1).toBeUndefined();
 const next=await play(adopt,start+4*d);
 expect(world(next.save).weeklyActivityV1).toEqual({v:1,lastSeq:2,days:[dailyDay(start+4*d)],best:1});
 const adoptedFiles=careerFiles(adopt,'normal','new',()=>{},empty); const newCopy=await adoptedFiles.save();
 expect(newCopy.name).toMatch(/^padel-career-/);
 expect(adoptedFiles.read(oldCopy.text)).not.toHaveProperty('problem');
 expect(oldFiles.read(newCopy.text)).not.toHaveProperty('problem');
 const legacy=old.readForeign((await a.read(CANDIDATE_SLOT))!.payload);
 expect(legacy).not.toBeNull();
 expect(world(legacy!).weeklyActivityV1).toEqual(world(next.save).weeklyActivityV1);
 // A separately generated TEST marker must not enter ordinary authority or files.
 const s=next.save as IncSave; const test=encodeCandidate({...s,inc:{...s.inc!,world:{...world(s),weeklyReturnV1:{v:1,lastSeq:2,days:[dailyDay(start)],best:1}}}} as IncSave);
 expect(adopt.readForeign(test)).toBeNull();
 expect(adoptedFiles.read(JSON.stringify({...JSON.parse(newCopy.text),career:test}))).toHaveProperty('problem');
});
it('leaves Living and other isolated profiles without the normal marker',async()=>{
 const living=make(new MemoryAuthority(),false,true);await living.open(start);
 expect(world((await play(living,start)).save).weeklyActivityV1).toBeUndefined();
 expect(()=>make(new MemoryAuthority(),true,true)).toThrow();
 const other=make(new MemoryAuthority(),false);await other.open(start);
 expect(world((await play(other,start)).save).weeklyActivityV1).toBeUndefined();
});

it('keeps identical sport, payout, quest and economic state for the same actual first set',async()=>{
 const a=make(new MemoryAuthority(),true),b=make(new MemoryAuthority(),false);
 await a.open(start);await b.open(start);
 const x=(await play(a,start)).save as IncSave,y=(await play(b,start)).save as IncSave;
 expect(x.delta).toEqual(y.delta);expect(x.rpg).toEqual(y.rpg);expect(x.result).toEqual(y.result);
 const {weeklyActivityV1:activity,...rest}=world(x);
 expect(activity?.days).toHaveLength(1);
 expect({...x.inc,world:rest}).toEqual(y.inc);
});

it('restores actual old/new ordinary files both ways without changing identity or inventing activity',async()=>{
 const old=make(new MemoryAuthority(),false);await old.open(start);const oldPlayed=await play(old,start);
 const oldFiles=careerFiles(old,'normal','old',()=>{},empty), oldCopy=await oldFiles.save();
 const target=make(new MemoryAuthority(),true);await target.open(start+10*d);
 const f=careerFiles(target,'normal','new',()=>{},empty), found=f.read(oldCopy.text);
 expect(found).not.toHaveProperty('problem');if('problem' in found)throw Error(found.problem);
 expect(await f.restore(found)).toBe(true);
 const restored=await target.open();expect(restored.save).toEqual(oldPlayed.save);
 const next=await play(target,start+3*d);const newCopy=await f.save(), back=oldFiles.read(newCopy.text);
 expect(back).not.toHaveProperty('problem');if('problem' in back)throw Error(back.problem);
 expect(await oldFiles.restore(back)).toBe(true);
 expect((await old.open()).save).toEqual(next.save);
});

it('isolates the fresh return-streak TEST, credits actual completed sets and never changes sports or economy',async()=>{
 const a=new MemoryAuthority(),b=new MemoryAuthority(),test=make(a,true,false,true),normal=make(b,true);
 const opened=await test.open(start);await normal.open(start);
 expect(world(opened.save).returnStreakV1).toEqual({v:1,lastSeq:0,streak:0,best:0});
 const x=await play(test,start),y=await play(normal,start);
 expect(x.save.delta).toEqual(y.save.delta);expect(x.save.rpg).toEqual(y.save.rpg);expect(x.save.result).toEqual(y.save.result);
 const {returnStreakV1,...rest}=world(x.save);
 expect(returnStreakV1).toMatchObject({lastSeq:1,streak:1,best:1});
 expect({...(x.save as IncSave).inc,world:rest}).toEqual((y.save as IncSave).inc);
 const xRow=await a.read(CANDIDATE_SLOT),yRow=await b.read(CANDIDATE_SLOT);
 expect(normal.readForeign(xRow!.payload)).toBeNull();
 expect(test.readForeign(yRow!.payload)).toBeNull();
 const testFiles=careerFiles(test,'isolated_return_streak_test_v1','test',()=>{},empty),normalFiles=careerFiles(normal,'normal','test',()=>{},empty);
 const testCopy=await testFiles.save(),normalCopy=await normalFiles.save();
 expect(testCopy.name).toMatch(/^padel-return-test-/);
 expect(JSON.parse(testCopy.text).kind).toBe('padel-return-test-career');
 expect(JSON.parse(normalCopy.text).kind).toBe('padel-career');
 expect(normalFiles.read(testCopy.text)).toHaveProperty('problem');expect(testFiles.read(normalCopy.text)).toHaveProperty('problem');
 expect(testFiles.read(testCopy.text)).not.toHaveProperty('problem');
 const sameDay=await play(test,start);expect(world(sameDay.save).returnStreakV1).toMatchObject({streak:1,best:1,lastSeq:2});
 const oneMiss=await play(test,start+2*d);expect(world(oneMiss.save).returnStreakV1).toMatchObject({streak:2,best:2,lastSeq:3});
 const twoMiss=await play(test,start+5*d);expect(world(twoMiss.save).returnStreakV1).toMatchObject({streak:1,best:2,lastSeq:4});
 expect(world(twoMiss.save).weeklyActivityV1?.days).toHaveLength(3);
 const advanced=await test.writeSnapshot(twoMiss,{type:'advance',now:start+6*d});
 expect(advanced.status).toBe('applied');if(advanced.status==='applied')expect(world(advanced.snapshot.save).returnStreakV1).toEqual(world(twoMiss.save).returnStreakV1);
});

it('enrolls only genuinely newly created ordinary careers; opening and playing an older career never migrates it',async()=>{
 const a=new MemoryAuthority(), old=make(a,true);
 await old.open(start);const before=await play(old,start);
 const oldRaw=await a.read(CANDIDATE_SLOT),adopt=make(a,true,false,false,true);
 const opened=await adopt.open();
 expect(opened.save).toEqual(before.save);
 expect(await a.read(CANDIDATE_SLOT)).toEqual(oldRaw);
 expect(world(opened.save).returnStreakV1).toBeUndefined();
 expect(world(opened.save).returnStreakEnrolledV1).toBeUndefined();
 const oldNext=await play(adopt,start+d);
 expect(world(oldNext.save).returnStreakV1).toBeUndefined();
 expect(world(oldNext.save).returnStreakEnrolledV1).toBeUndefined();
 expect(world(oldNext.save).weeklyActivityV1?.days).toHaveLength(2);
 const fresh=make(new MemoryAuthority(),true,false,false,true);
 const created=await fresh.open(start);
 expect(world(created.save).returnStreakEnrolledV1).toBe(1);
 expect(world(created.save).returnStreakV1).toEqual({v:1,lastSeq:0,streak:0,best:0});
 const comparison=make(new MemoryAuthority(),true);await comparison.open(start);
 const x=await play(fresh,start),y=await play(comparison,start);
 expect(x.save.delta).toEqual(y.save.delta);expect(x.save.rpg).toEqual(y.save.rpg);expect(x.save.result).toEqual(y.save.result);
 const {returnStreakV1,returnStreakEnrolledV1,...rest}=world(x.save);
 expect(returnStreakEnrolledV1).toBe(1);expect(returnStreakV1).toMatchObject({lastSeq:1,streak:1,best:1});
 expect({...(x.save as IncSave).inc,world:rest}).toEqual((y.save as IncSave).inc);
 expect(world((await fresh.open()).save).returnStreakV1).toEqual(returnStreakV1);
});

it('ordinary backup preserves the enrolled identity only when that actual new career is restored; old copies remain old',async()=>{
 const enrolled=make(new MemoryAuthority(),true,false,false,true),old=make(new MemoryAuthority(),true),test=make(new MemoryAuthority(),true,false,true);
 const created=await enrolled.open(start),prior=await old.open(start-d),testing=await test.open(start-2*d);
 const newFiles=careerFiles(enrolled,'normal','new',()=>{},empty),oldFiles=careerFiles(old,'normal','old',()=>{},empty),testFiles=careerFiles(test,'isolated_return_streak_test_v1','test',()=>{},empty);
 const newCopy=await newFiles.save(),oldCopy=await oldFiles.save(),testCopy=await testFiles.save();
 expect(JSON.parse(newCopy.text).kind).toBe('padel-career');
 expect(newFiles.read(testCopy.text)).toHaveProperty('problem');expect(testFiles.read(newCopy.text)).toHaveProperty('problem');
 const newRaw=JSON.parse(newCopy.text).career, testRaw=JSON.parse(testCopy.text).career;
 // Distinction lives inside the canonical payload, not just the export wrapper.
 expect(enrolled.readForeign(testRaw)).toBeNull();expect(test.readForeign(newRaw)).toBeNull();
 expect(newFiles.read(JSON.stringify({...JSON.parse(testCopy.text),kind:'padel-career'}))).toHaveProperty('problem');
 expect(testFiles.read(JSON.stringify({...JSON.parse(newCopy.text),kind:'padel-return-test-career'}))).toHaveProperty('problem');
 const living=make(new MemoryAuthority(),false,true);await living.open(start);
 expect(careerFiles(living,'normal_living_home_v1','living',()=>{},empty).read(newCopy.text)).toHaveProperty('problem');
 expect(living.readForeign(newRaw)).toBeNull();expect(old.readForeign(newRaw)).toBeNull();
 // Restore an old backup into an enrolled-capable runtime: it cannot add enrollment.
 const older=newFiles.read(oldCopy.text);if('problem'in older)throw Error(older.problem);
 expect(await newFiles.restore(older)).toBe(true);
 expect((await enrolled.open()).save).toEqual(prior.save);
 expect(world((await play(enrolled,start)).save).returnStreakV1).toBeUndefined();
 const newer=newFiles.read(newCopy.text);if('problem'in newer)throw Error(newer.problem);
 expect(await newFiles.restore(newer)).toBe(true);
 expect((await enrolled.open()).save).toEqual(created.save);
 expect(world((await play(enrolled,start+d)).save).returnStreakV1).toMatchObject({lastSeq:1,streak:1,best:1});
 expect(world(testing.save).returnStreakEnrolledV1).toBeUndefined();
});
