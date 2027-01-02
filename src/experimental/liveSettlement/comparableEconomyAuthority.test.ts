import {careerFiles} from './careerFile';
import {expect,it} from 'vitest';
import {newGame,type TestMarks} from '../../../scripts/economy-pilot/playable';
import {MemoryAuthority} from './authority';
import {type CandidateCareer,type CandidateSnapshot,type CandidateAction} from './candidateCareer';
import {CANDIDATE_SLOT,encodeCandidate} from './candidateSave';
import {CONVERGENCE_SCALE} from '../livePractice/sportingSetup';
import {preparedLiveSetup} from './deltaAdapter';
import {LiveMatchRecorder} from './record';
import {smoothCount,smoothProof} from '../economyPilot/comparableEconomy';
import {alphaStorageSuffix,worldRatingProfile,worldRatingDbProfile} from '../careerWorld/alphaTest';
import {ratedWorldChoices} from '../longTerm/ratedWorldChoices';
import {returnSnapshotKey} from '../waveX2/returnSummary';
import {taskPPForSet} from '../careerWorld/taskPPTest';
import type {IncSave} from '../incrementalV02/extension';
import {validArchive} from '../bplus/archive';
import {pilotRewardForSet,pilotQualifiedXp} from '../economyPilot/rewards';
import {ppSetProgress,setOutcome} from '../waveX2/economyCopy';

const born=1798444800000;
const marks:TestMarks={sportMasteryFreshV1:1,arenaWinTourTestV1:1,ratingTestV1:1,preCrownTestV1:1,rarityPoolV1:7,equipmentBalanceV1:1,skillWeb:2,unifiedAlphaTestV1:1,ratingLaw:'world-comparable-elo',roadField:'ladder'};
const game=(a:MemoryAuthority,smooth:boolean|2|3)=>newGame(a,'rpg3',false,false,2,true,true,true,true,false,true,false,false,false,true,{...marks,...(smooth?{comparableEconomy:smooth===3?3:smooth===2?2:1}:{})});
async function act(c:CandidateCareer,s:CandidateSnapshot,action:CandidateAction){
 const result=await c.writeSnapshot(s,action,born);if(result.status!=='applied')throw Error(action.type+': '+result.status);return result.snapshot;
}
async function play(c:CandidateCareer,pairId:string){
 const before=await c.open(born);
 const ready=await act(c,before,{type:'prepare-rated-world',pairId,plan:'balanced'});
 const reservation=ready.save.reservation!,started=await act(c,ready,{type:'rated-start',reservation});
 const recorder=new LiveMatchRecorder(preparedLiveSetup(started.save.delta,started.save.rpg)!,CONVERGENCE_SCALE);
 while(!recorder.finished){const point=recorder.newPoint();while(!point.result&&recorder.withinBudget(point))point.step(null,null);recorder.complete(point);}
 const record=recorder.build();
 expect(await c.write(started,{type:'checkpoint',checkpoint:recorder.checkpoint(),finished:record})).toBe('applied');
 expect((await c.settle(record,reservation,born)).status).toBe('applied');
 try { return {before,record,reservation,settled:await c.open(born)}; }
 catch(error){ if(process.env.SMOOTH_FAILED_CARRIER){const row=await c.readStored();if(row)await import('node:fs').then(fs=>fs.writeFileSync(process.env.SMOOTH_FAILED_CARRIER!,JSON.stringify(row)));}throw error;}
}
it('fresh smooth profile: actual two same-pair rated wins, unchanged separate cases and XP, no reuse/cross restore',async()=>{
 const a=new MemoryAuthority(),c=game(a,true),fresh=await c.open(born);
 expect(fresh.save.delta.archive!.comparableEconomyV1).toEqual({v:1,receipts:[],carryQuarter:0});
 expect(game(new MemoryAuthority(),false).readForeign(encodeCandidate(fresh.save))).toBeNull();
 const oldAuthority=new MemoryAuthority(),oldCareer=game(oldAuthority,false),old=await oldCareer.open(born);
 expect(c.readForeign(encodeCandidate(old.save))).toBeNull();
 const empty=()=>({length:0,key:()=>null,getItem:()=>null,setItem:()=>{},removeItem:()=>{}});
 const sameFile=careerFiles(c,'career'+alphaStorageSuffix('comparable-smooth'),'test',()=>{},empty);
 const oldFile=careerFiles(oldCareer,'career'+alphaStorageSuffix('comparable'),'test',()=>{},empty);
 const newCopy=await sameFile.save(),oldCopy=await oldFile.save();
 expect(JSON.parse(newCopy.text).kind).not.toBe(JSON.parse(oldCopy.text).kind);
 expect('problem' in sameFile.read(newCopy.text)).toBe(false);
 expect('problem' in oldFile.read(oldCopy.text)).toBe(false);
 expect('problem' in sameFile.read(oldCopy.text)).toBe(true);
 expect('problem' in oldFile.read(newCopy.text)).toBe(true);
 expect('problem' in sameFile.read(JSON.stringify({...JSON.parse(oldCopy.text),kind:JSON.parse(newCopy.text).kind}))).toBe(true);
 expect('problem' in oldFile.read(JSON.stringify({...JSON.parse(newCopy.text),kind:JSON.parse(oldCopy.text).kind}))).toBe(true);
 if(process.env.SMOOTH_OLD_FIXTURE_DIR){
   const fs=await import('node:fs');
   for(const file of ['comparable-first-signed.json','comparable-second-signed.json']){
     const row=JSON.parse(fs.readFileSync(process.env.SMOOTH_OLD_FIXTURE_DIR+'/'+file,'utf8'));
     expect(oldCareer.readForeign(row.payload),file).not.toBeNull();
     expect(c.readForeign(row.payload),file).toBeNull();
   }
 }

 const one=await play(c,'n80'),two=await play(c,'n80');
 for(const w of [one,two]){
   expect(w.record.setup.comparableEconomyV1).toBe(1);
   expect(w.record.setup.comparableRankedV1).toBe(1);
   expect(w.record.outcome.winner).toBe('near');
   const save=w.settled.save,receipt=save.delta.archive!.comparableEconomyV1!.receipts.at(-1)!;
   expect(receipt.mark).toBe('rated');expect(receipt.matchId).toBe(w.record.matchId);
   expect(save.ratingV1!.log.at(-1)).toMatchObject({kind:'world',opponentId:'n80',rewardProof:smoothProof(receipt)});
   expect(save.rpg!.xp-w.before.save.rpg!.xp).toBe(12);
   const earned=save.delta.archive!.cases.slice(w.before.save.delta.archive!.cases.length).filter(x=>x.kind==='earned');
   expect(earned).toHaveLength(1);
   expect(save.result!.source).toBe('live');if(save.result?.source==='live')expect(save.result.receipt.cashCents-earned.reduce((n,x)=>n+x.cashCents,0)).toBe(1600);
 }
 expect(two.settled.save.delta.archive!.eligibility).toBe('10');
 expect(smoothCount(two.settled.save.delta.archive!.comparableEconomyV1!.receipts)).toBe(2);
 expect(two.settled.save.delta.archive!.comparableEconomyV1!.carryQuarter).toBe(4);
 const payload=(await a.read(CANDIDATE_SLOT))!.payload;
 expect(c.readForeign(payload)).not.toBeNull();
 expect((await c.settle(two.record,two.reservation,born)).status).not.toBe('applied');
 expect((await a.read(CANDIDATE_SLOT))!.payload).toBe(payload);
 const bad=structuredClone(two.settled.save);bad.delta.archive!.comparableEconomyV1={...bad.delta.archive!.comparableEconomyV1!,receipts:bad.delta.archive!.comparableEconomyV1!.receipts.map((r,i)=>i===0?{...r,gamesFor:r.gamesFor-1}:r)};
 expect(c.readForeign(encodeCandidate(bad))).toBeNull();
 // A genuinely open rated set forfeited cannot credit the PP, Cash, cases or athlete XP.
 const ready=await act(c,two.settled,{type:'prepare-rated-world',pairId:'n80',plan:'balanced'});
 const started=await act(c,ready,{type:'rated-start',reservation:ready.save.reservation!});
 const opened=started.save.ratingV1!.open!;
 const after=await act(c,started,{type:'rated-forfeit',reservation:opened.reservation,setup:opened.setup});
 expect(after.save.delta.archive!.comparableEconomyV1).toEqual(two.settled.save.delta.archive!.comparableEconomyV1);
 expect(after.save.delta.archive!.ppHalf).toBe(two.settled.save.delta.archive!.ppHalf);
 expect(after.save.delta.athlete.economy.cashCents).toBe(two.settled.save.delta.athlete.economy.cashCents);
 expect(after.save.rpg!.xp).toBe(24);
 // A separately legal out-of-band court is not an eligible rated PP receipt.
 const outside=ratedWorldChoices(after.save)?.pairs.find(p=>'comparable' in p&&!p.comparable);
 expect(outside).toBeDefined();
 const unranked=await play(c,outside!.id);
 expect(unranked.record.setup.comparableRankedV1).toBeUndefined();
 expect(unranked.settled.save.delta.archive!.comparableEconomyV1!.receipts.at(-1)!.mark).toBe('none');
 expect(smoothCount(unranked.settled.save.delta.archive!.comparableEconomyV1!.receipts)).toBe(2);
 if(process.env.SMOOTH_PROOF_DIR){
   const fs=await import('node:fs');fs.mkdirSync(process.env.SMOOTH_PROOF_DIR,{recursive:true});
   for(const [name,snapshot] of [['first',one.settled],['repeat',two.settled],['forfeit',after],['outside-band',unranked.settled]] as const)
     fs.writeFileSync(process.env.SMOOTH_PROOF_DIR+'/'+name+'.json',JSON.stringify(snapshot.row));
 }

},30000);
it('separate local launcher/storage profile only; previous query remains unchanged',()=>{
 const q1=new URLSearchParams('unifiedAlphaTest=1&worldComparableRatingTest=1'),q2=new URLSearchParams('unifiedAlphaTest=1&worldComparableRatingTest=2');
 expect(worldRatingProfile(q1)).toBe('comparable');expect(worldRatingProfile(q2)).toBe('comparable-smooth');
 expect(alphaStorageSuffix(worldRatingProfile(q1))).not.toBe(alphaStorageSuffix(worldRatingProfile(q2)));
 expect(worldRatingDbProfile(alphaStorageSuffix(worldRatingProfile(q2)))).toBe('comparable-smooth');
});

it('smooth return notes distinguish the same career id in both slots without changing prior keys',()=>{
 const prefix='padel:return-summary-v1:';
 for(const slot of ['seen','session'] as const){
  const key=(world:Parameters<typeof returnSnapshotKey>[6],alpha=true)=>returnSnapshotKey('7',slot,false,true,true,alpha,world);
  const ending=slot+':7';
  expect(key('comparable-smooth')).toBe(prefix+'world-comparable-rating-test-v2:'+ending);
  expect(key('comparable')).toBe(prefix+'world-comparable-rating-test:'+ending);
  expect(key(true)).toBe(prefix+'world-rating-test:'+ending);
  expect(key('long')).toBe(prefix+'world-rating-test:'+ending);
  expect(key(false)).toBe(prefix+'unified-alpha-test:'+ending);
  expect(key(false,false)).toBe(prefix+'pre-crown-test:'+ending);
  expect(new Set([key('comparable-smooth'),key('comparable'),key(true),key(false),key(false,false)]).size).toBe(5);
 }
});

it('explicit v3: actual rated repeats, lawful cases, no hidden recurring PP and exact reload',async()=>{
 const a=new MemoryAuthority(),c=game(a,2),fresh=await c.open(born);
 expect(fresh.save.delta.archive!.comparableEconomyV1).toEqual({v:2,receipts:[],carryQuarter:0});
 const old=game(new MemoryAuthority(),false),previous=game(new MemoryAuthority(),true);
 await old.open(born);await previous.open(born);
 const empty=()=>({length:0,key:()=>null,getItem:()=>null,setItem:()=>{},removeItem:()=>{}});
 const profiles=[['comparable',old],['comparable-smooth',previous],['comparable-explicit',c]] as const;
 const files=profiles.map(([profile,g])=>careerFiles(g,'career'+alphaStorageSuffix(profile),'test',()=>{},empty));
 const backups=await Promise.all(files.map(f=>f.save()));
 for(let i=0;i<files.length;i++)for(let j=0;j<files.length;j++){
   const own=files[i]!,other=backups[j]!.text;
   expect('problem' in own.read(other)).toBe(i!==j);
   if(i!==j)expect('problem' in own.read(JSON.stringify({...JSON.parse(other),kind:JSON.parse(backups[i]!.text).kind}))).toBe(true);
 }
 if(process.env.EXPLICIT_PRIOR_FIXTURE_DIR){
   const fs=await import('node:fs');
   for(const [name,ppHalf,carry] of [['first',6,2],['repeat',20,4],['forfeit',20,4],['outside-band',22,4]] as const){
     const row=JSON.parse(fs.readFileSync(process.env.EXPLICIT_PRIOR_FIXTURE_DIR+'/'+name+'.json','utf8'));
     const historic=previous.readForeign(row.payload);
     expect(historic,name).not.toBeNull();expect(historic!.delta.archive!.ppHalf).toBe(ppHalf);
     expect(historic!.delta.archive!.comparableEconomyV1!.carryQuarter).toBe(carry);
     expect(c.readForeign(row.payload),name).toBeNull();
   }
 }
 if(process.env.SMOOTH_OLD_FIXTURE_DIR){
   const fs=await import('node:fs');
   for(const file of ['comparable-first-signed.json','comparable-second-signed.json']){
     const row=JSON.parse(fs.readFileSync(process.env.SMOOTH_OLD_FIXTURE_DIR+'/'+file,'utf8'));
     expect(old.readForeign(row.payload),file).not.toBeNull();expect(c.readForeign(row.payload),file).toBeNull();
   }
 }
 const one=await play(c,'n80'),two=await play(c,'n80');
 function verifiedPrizes(w:Awaited<ReturnType<typeof play>>,rated:boolean){
   const before=w.before.save,save=w.settled.save,p=save.delta.archive!;
   expect(w.record.setup.comparableEconomyV1).toBe(2);
   expect(w.record.setup.comparableRankedV1).toBe(rated?1:undefined);
   expect(w.record.outcome.winner).toBe('near');
   const receipt=p.comparableEconomyV1!.receipts.at(-1)!;
   expect(receipt.mark).toBe(rated?'rated':'none');
   expect(receipt.matchId).toBe(w.record.matchId);
   expect(save.ratingV1!.log.at(-1)).toMatchObject({kind:'world',rewardProof:smoothProof(receipt)});
   expect(save.rpg!.xp-before.rpg!.xp).toBe(12);
   expect(p.comparableEconomyV1!.carryQuarter).toBe(0);
   expect(p.carryHalf).toBe(0);
   const cases=p.cases.slice(before.delta.archive!.cases.length);
   const task=taskPPForSet(save.delta,save.delta.matchSeq),pilot=pilotRewardForSet(save.delta,save.delta.matchSeq);
   expect(pilot.latePP).toBe(0);expect(pilotQualifiedXp(save.delta)).toBe(0);
   expect(p.ppHalf-before.delta.archive!.ppHalf).toBe(cases.reduce((n,x)=>n+x.ppHalf,0)+2*(task+pilot.elitePP));
   expect(ppSetProgress(save.delta)).toBeUndefined();expect(setOutcome(save.delta)).toBeUndefined();
   expect(save.result?.source).toBe('live');
   if(save.result?.source==='live')expect(save.result.receipt.cashCents-cases.reduce((n,x)=>n+x.cashCents,0)).toBe(rated?1600:120);
 }
 for(const w of [one,two])verifiedPrizes(w,true);
 expect(two.settled.save.delta.archive!.eligibility).toBe('10');
 expect(two.settled.save.delta.archive!.ppHalf).toBe(20);
 expect(smoothCount(two.settled.save.delta.archive!.comparableEconomyV1!.receipts)).toBe(2);
 const payload=(await a.read(CANDIDATE_SLOT))!.payload;
 expect(c.readForeign(payload)).not.toBeNull();
 expect(old.readForeign(payload)).toBeNull();expect(previous.readForeign(payload)).toBeNull();
 expect((await c.settle(two.record,two.reservation,born)).status).not.toBe('applied');
 expect((await a.read(CANDIDATE_SLOT))!.payload).toBe(payload);
 const tampered=structuredClone(two.settled.save);
 tampered.delta.archive!.comparableEconomyV1={...tampered.delta.archive!.comparableEconomyV1!,carryQuarter:1};
 expect(c.readForeign(encodeCandidate(tampered))).toBeNull();
 const ready=await act(c,two.settled,{type:'prepare-rated-world',pairId:'n80',plan:'balanced'});
 const started=await act(c,ready,{type:'rated-start',reservation:ready.save.reservation!});
 const opened=started.save.ratingV1!.open!;
 const after=await act(c,started,{type:'rated-forfeit',reservation:opened.reservation,setup:opened.setup});
 expect(after.save.delta.archive).toEqual(two.settled.save.delta.archive);
 expect(after.save.delta.athlete.economy.cashCents).toBe(two.settled.save.delta.athlete.economy.cashCents);
 expect(after.save.rpg!.xp).toBe(24);
 const outside=ratedWorldChoices(after.save)?.pairs.find(p=>'comparable' in p&&!p.comparable);
 expect(outside).toBeDefined();
 const unranked=await play(c,outside!.id);verifiedPrizes(unranked,false);
 expect(unranked.settled.save.delta.archive!.ppHalf).toBe(22);
 expect(smoothCount(unranked.settled.save.delta.archive!.comparableEconomyV1!.receipts)).toBe(2);
 const final=await files[2]!.save();expect('problem' in files[2]!.read(final.text)).toBe(false);
 expect('problem' in files[1]!.read(final.text)).toBe(true);
 if(process.env.EXPLICIT_PROOF_DIR){
   const fs=await import('node:fs');fs.mkdirSync(process.env.EXPLICIT_PROOF_DIR,{recursive:true});
   for(const [name,snapshot] of [['first',one.settled],['repeat',two.settled],['forfeit',after],['outside-band',unranked.settled]] as const)
     fs.writeFileSync(process.env.EXPLICIT_PROOF_DIR+'/'+name+'.json',JSON.stringify(snapshot.row));
 }
},30000);
it('explicit profile v3 isolates route, storage and same-id return notes',()=>{
 const q=new URLSearchParams('unifiedAlphaTest=1&worldComparableRatingTest=3');
 expect(worldRatingProfile(q)).toBe('comparable-explicit');
 expect(worldRatingDbProfile(alphaStorageSuffix(worldRatingProfile(q)))).toBe('comparable-explicit');
 for(const slot of ['seen','session'] as const){
  const key=(world:Parameters<typeof returnSnapshotKey>[6])=>returnSnapshotKey('7',slot,false,true,true,true,world);
  expect(key('comparable-explicit')).toBe('padel:return-summary-v1:world-comparable-rating-test-v3:'+slot+':7');
  expect(new Set([key('comparable-explicit'),key('comparable-smooth'),key('comparable'),key(true),key(false)]).size).toBe(5);
 }
});

it('fair v4 actual same-pair task completion pays once; genuine home task on signed alternate, daily recovery case stays',async()=>{
 const a=new MemoryAuthority(),c=game(a,3),fresh=await c.open(born);
 expect(fresh.save.delta.archive!.taskPPV1).toEqual({v:2,receipts:[],home:[]});
 expect(fresh.save.delta.archive!.comparableEconomyV1!.v).toBe(3);
 const old=game(new MemoryAuthority(),2);await old.open(born);
 const empty=()=>({length:0,key:()=>null,getItem:()=>null,setItem:()=>{},removeItem:()=>{}});
 const currentFile=careerFiles(c,'career'+alphaStorageSuffix('comparable-fair'),'test',()=>{},empty);
 const oldFile=careerFiles(old,'career'+alphaStorageSuffix('comparable-explicit'),'test',()=>{},empty);
 const previousCopy=await oldFile.save(),currentCopy=await currentFile.save();
 expect('problem' in currentFile.read(previousCopy.text)).toBe(true);
 expect('problem' in oldFile.read(currentCopy.text)).toBe(true);
 expect('problem' in currentFile.read(JSON.stringify({...JSON.parse(previousCopy.text),kind:JSON.parse(currentCopy.text).kind}))).toBe(true);
 if(process.env.FAIR_PRIOR_FIXTURE_DIR){
  const fs=await import('node:fs');
  for(const name of ['first','repeat','forfeit','outside-band']){
    const row=JSON.parse(fs.readFileSync(process.env.FAIR_PRIOR_FIXTURE_DIR+'/'+name+'.json','utf8'));
    expect(old.readForeign(row.payload),name).not.toBeNull();expect(c.readForeign(row.payload),name).toBeNull();
  }
 }
 const played:CandidateSnapshot[]=[];
 // Exact known audit trajectory, fresh v4 law. No seed/score hunt.
 for(let n=0;n<7;n++){const w=await play(c,'n80');played.push(w.settled);}
 const seven=played[6]!,two=played[1]!;
 const board=(seven.save as IncSave).inc?.world?.daily;
 expect(board?.open.find(r=>r.k==='streak')).toMatchObject({have:0,n:3});
 expect(board?.open.find(r=>r.k==='drills')).toMatchObject({have:0,n:2});
 expect(seven.save.delta.archive!.taskPPV1!.receipts).toHaveLength(0);
 const eight=await play(c,'n80'),s=eight.settled.save,p=s.delta.archive!;
 expect(eight.record.setup.comparableEconomyV1).toBe(3);
 expect(eight.record.setup.comparableRankedV1).toBe(1);
 expect(p.eligibility?.at(-1)).toBe('0');
 expect((s as IncSave).inc?.world?.daily?.last?.done.some(r=>r.k==='streak')).toBe(true);
 expect(p.taskPPV1!.receipts.at(-1)).toMatchObject({seq:8,matchId:eight.record.matchId,daily:'streak',marks:0,big:false,streaks:0});
 expect(taskPPForSet(s.delta,8)).toBe(1);
 const caseCredit=p.cases.slice(seven.save.delta.archive!.cases.length).reduce((n,r)=>n+r.ppHalf,0);
 expect(p.ppHalf-seven.save.delta.archive!.ppHalf).toBe(caseCredit+2);
 expect(p.comparableEconomyV1!.carryQuarter).toBe(0);
 expect(p.taskPPV1!.pending).toBeUndefined();
 const raw=eight.settled.row.payload;
 expect((await c.open(born)).row.payload).toBe(raw);
 expect((await c.settle(eight.record,eight.reservation,born)).status).not.toBe('applied');
 expect((await a.read(CANDIDATE_SLOT))!.payload).toBe(raw);
 expect(old.readForeign(raw)).toBeNull();
 // Alternate legal choice from the identical signed #7, never a fabricated grant.
 const ha=new MemoryAuthority();await ha.adopt(CANDIDATE_SLOT,seven.row.payload);const hc=game(ha,3);
 let hs=await hc.open(born);const homeStart=hs;
 const advance=async(at:number)=>{const x=await hc.writeSnapshot(hs,{type:'advance',now:at});if(x.status!=='applied')throw Error('home advance '+x.status);hs=x.snapshot;};
 for(let i=0;i<2;i++){
   hs=await act(hc,hs,{type:'ext',op:{op:'home-train',drill:'pushups'}});
   await advance(hs.save.delta.clockMs+61_000);
   if(i===0)expect(hs.save.delta.archive!.ppHalf).toBe(homeStart.save.delta.archive!.ppHalf);
   hs=await act(hc,hs,{type:'ext',op:{op:'home-stop'}});
 }
 const home=hs.save.delta.archive!,receipt=home.taskPPV1!.home?.at(-1);
 expect(receipt).toMatchObject({seq:7,caseIndex:homeStart.save.delta.archive!.cases.length,drill:1,daily:'drills',marks:0});
 expect(home.ppHalf-homeStart.save.delta.archive!.ppHalf).toBe(2);
 expect(home.taskPPV1!.receipts).toHaveLength(0);expect(home.taskPPV1!.pending).toBeUndefined();
 expect((hs.save as IncSave).inc?.world?.daily?.open.some(r=>r.k==='drills')).toBe(false);
 expect(hs.save.delta.matchSeq).toBe(7);
 expect(validArchive(hs.save.delta)).toBe(true);
 expect((await hc.open(hs.save.delta.clockMs)).row.payload).toBe(hs.row.payload);
 const oldWallet=home.ppHalf;await advance(hs.save.delta.clockMs+61_000);
 expect(hs.save.delta.archive!.ppHalf).toBe(oldWallet);
 expect(hs.save.delta.archive!.taskPPV1!.home).toHaveLength(1);
 const tampered=structuredClone(hs.save);tampered.delta.archive!.taskPPV1={...tampered.delta.archive!.taskPPV1!,home:[{...receipt!,caseIndex:home.cases.length+1}]};
 expect(hc.readForeign(encodeCandidate(tampered))).toBeNull();
 // Same genuine early #2 carrier, outside-band ordinary recovery victory still pays its independent daily case.
 const oa=new MemoryAuthority();await oa.adopt(CANDIDATE_SLOT,two.row.payload);const oc=game(oa,3);const os=await oc.open(born);
 const outside=ratedWorldChoices(os.save)?.pairs.find(pair=>'comparable' in pair&&!pair.comparable);
 expect(outside).toBeDefined();
 const recovery=await play(oc,outside!.id);
 expect(recovery.record.setup.comparableRankedV1).toBeUndefined();
 expect(recovery.record.outcome.winner).toBe('near');
 expect(recovery.settled.save.ratingV1!.rating).toBe(os.save.ratingV1!.rating);
 expect(recovery.settled.save.delta.archive!.cases.at(-1)).toMatchObject({kind:'daily',seq:3});
 expect(recovery.settled.save.delta.archive!.ppHalf-os.save.delta.archive!.ppHalf).toBe(recovery.settled.save.delta.archive!.cases.at(-1)!.ppHalf);
 expect(taskPPForSet(recovery.settled.save.delta,3)).toBe(0);
 if(process.env.FAIR_PROOF_DIR){
  const fs=await import('node:fs');fs.mkdirSync(process.env.FAIR_PROOF_DIR,{recursive:true});
  for(const [name,snapshot] of [['before-task-7',seven],['after-task-8',eight.settled],['home-task',hs],['outside-recovery',recovery.settled]] as const)
    fs.writeFileSync(process.env.FAIR_PROOF_DIR+'/'+name+'.json',JSON.stringify(snapshot.row));
 }
},60000);
it('fair v4 route, storage and return-note isolation',()=>{
 const q=new URLSearchParams('unifiedAlphaTest=1&worldComparableRatingTest=4');
 expect(worldRatingProfile(q)).toBe('comparable-fair');
 expect(worldRatingDbProfile(alphaStorageSuffix(worldRatingProfile(q)))).toBe('comparable-fair');
 expect(alphaStorageSuffix('comparable-fair')).not.toBe(alphaStorageSuffix('comparable-explicit'));
 expect(returnSnapshotKey('7','seen',false,true,true,true,'comparable-fair')).toBe('padel:return-summary-v1:world-comparable-rating-test-v4:seen:7');
});

it('fair v4 optional favorite after actual signed court does not spend, equip, merge, issue a copy or retarget old cases',async()=>{
 const c=game(new MemoryAuthority(),3);await c.open(born);
 const first=await play(c,'n80');
 const archive=first.settled.save.delta.archive!;
 expect(archive.comparableEconomyV1!.v).toBe(3);
 const target=archive.owned[0];expect(target).toBeDefined();
 if(!target)throw Error('Actual first win did not produce owned gear');
 const equipped=await act(c,first.settled,{type:'equip',model:target});
 const before=equipped.save,prior=before.delta.archive!;
 const selected=await act(c,equipped,{type:'rarity-target',id:target,revision:prior.revision});
 const next=selected.save.delta.archive!;
 expect(next.rarityTargetV1?.target).toBe(target);
 expect(next.rarityTargetV1?.changes.at(-1)).toMatchObject({id:target,caseCount:prior.cases.length,matchSeq:before.delta.matchSeq,revision:prior.revision+1});
 // Whole saved game apart from precisely the two fields the existing action owns.
 const expected={...before,delta:{...before.delta,archive:{...prior,revision:next.revision,rarityTargetV1:next.rarityTargetV1}}};
 expect(selected.save).toEqual(expected);
 expect((await c.open(born)).row.payload).toBe(selected.row.payload);
 expect((await c.writeSnapshot(selected,{type:'rarity-target',id:target,revision:next.revision},born)).status).not.toBe('applied');
 expect((await c.open(born)).row.payload).toBe(selected.row.payload);
},15000);
