import {expect,it} from 'vitest';
import {MemoryAuthority} from './authority';
import {CandidateCareer,type CandidateAction} from './candidateCareer';
import {incExtension} from '../incrementalV02/extension';
import {preparedLiveSetup, settleWithLiveOutcome} from './deltaAdapter';
import {LiveMatchRecorder,verifyLiveRecord,D23_SERVICE_RULES_CAREER_KERNEL,D23_SERVICE_FENCE_CAREER_KERNEL,D23_MANUAL_SERVICE_CAREER_KERNEL,D23_VISION_PRIME_ENDURANCE_KERNEL} from './record';
import {CONVERGENCE_SCALE,executionForSetup, validStaminaCareerSetup} from '../livePractice/sportingSetup';
import {RACKET_MANUAL_SERVICE_CAREER_V1,RACKET_SERVICE_RULES_CAREER_V3,RACKET_SERVICE_FENCE_CAREER_V2,replayPoint} from '../livePractice/simulation';
import {CANDIDATE_SLOT,encodeCandidate} from './candidateSave';
import {restoreCheckpoint} from './isolation';
import {writeFileSync,readFileSync} from 'node:fs';
const make=(a:MemoryAuthority,pilot:boolean|2|3)=>new CandidateCareer(a,true,true,incExtension('phase2-200',2,'rpg3'),true,false,{
 integratedRpgV1:true,integratedDepthPilot:true,staminaCareer:true,crownMastery:true,equipmentMastery:true,outfitStyles:true,outfitPacing:true,
 techniqueMastery:true,athleteDevelopment:3,clubRevisit:true,economyPilot:true,incremental3:true,a633Career:2,premiumJourney:3,controlJourney:true,
 visionLongTerm:7,rankedRosterPolicy:2,partnerGrowthV1:1,upgradeTarget:2,manualServiceCareer:pilot});
it('isolates Manual Service V1 career and signs the actual match, preserves the Auto control and exact settlement',async()=>{
 const a=new MemoryAuthority(), b=new MemoryAuthority(), g=make(a,true), control=make(b,false);
 const initial=await g.open(1796800400000), old=await control.open(1796800400000);
 expect(initial.save.manualServiceCareerV1).toBe(1);expect(old.save.manualServiceCareerV1).toBeUndefined();
 await expect(make(a,false).open()).rejects.toThrow();await expect(make(b,true).open()).rejects.toThrow();
 expect(await make(a,false).reset(initial.row.rev)).toBe('rejected');expect(await make(b,true).reset(old.row.rev)).toBe('rejected');
 const action:CandidateAction={type:'prepare',args:[false,'balanced',undefined,false,'Mia & Leo']};
 expect(await g.write(initial,action)).toBe('applied');expect(await control.write(old,action)).toBe('applied');
 const reserved=await g.open(), reservedOld=await control.open();
 const setup=preparedLiveSetup(reserved.save.delta,reserved.save.rpg!)!, setupOld=preparedLiveSetup(reservedOld.save.delta,reservedOld.save.rpg!)!;
 expect(setup.manualServiceCareerV1).toBe(1);
 expect(executionForSetup(setup,CONVERGENCE_SCALE)).toBe(RACKET_MANUAL_SERVICE_CAREER_V1);
 const {manualServiceCareerV1:mark,...same}=setup;expect(mark).toBe(1);expect(same).toEqual(setupOld);
 expect(validStaminaCareerSetup({...setup,champion:true},CONVERGENCE_SCALE)).toBe(false);
 expect(validStaminaCareerSetup({...setup,manualServiceCareerV1:0 as 1},CONVERGENCE_SCALE)).toBe(false);
 const rec=new LiveMatchRecorder(setup,CONVERGENCE_SCALE), prior=new LiveMatchRecorder(setupOld,CONVERGENCE_SCALE);
 while(!rec.finished&&!prior.finished){
  const p=rec.newPoint(), q=prior.newPoint();
  while(!p.result&&rec.withinBudget(p))p.step(null);
  while(!q.result&&prior.withinBudget(q))q.step(null);
  expect(p.result).toBeDefined();expect(p.result).toEqual(q.result);expect(p.events).toEqual(q.events);expect(p.athletes).toEqual(q.athletes);expect(p.ball).toEqual(q.ball);
  rec.complete(p);prior.complete(q);
 }
 const auto=rec.build(), baseline=prior.build();
 expect(auto.kernelVersion).toBe(D23_MANUAL_SERVICE_CAREER_KERNEL);expect(baseline.kernelVersion).toBe(D23_VISION_PRIME_ENDURANCE_KERNEL);
 expect(auto.outcome).toEqual(baseline.outcome);expect(auto.attempts).toEqual(baseline.attempts);
 expect(verifyLiveRecord(auto).ok).toBe(true);expect(verifyLiveRecord(baseline).ok).toBe(true);
 expect(verifyLiveRecord({...auto,kernelVersion:D23_VISION_PRIME_ENDURANCE_KERNEL}).ok).toBe(false);
 expect(verifyLiveRecord({...baseline,kernelVersion:D23_MANUAL_SERVICE_CAREER_KERNEL}).ok).toBe(false);
 expect(await g.write(reserved,{type:'checkpoint',checkpoint:prior.checkpoint(),finished:baseline})).toBe('rejected');
 let live=new LiveMatchRecorder(setup,CONVERGENCE_SCALE),active=g,current=reserved;let manual=0;const serves:unknown[]=[];
 while(!live.finished){
   const p=live.newPoint();
   if(p.serve?.server==='alex'){
    while(!p.result&&!p.hits&&live.withinBudget(p))p.step(null,{x:manual%2===0?-.9:.9,y:manual%2===0?-1:1},{held:true});
    manual++;const contact=p.events.find(e=>e.kind==='serve');
    expect(contact).toMatchObject({actor:'alex',requested:manual%2===1?'pressure':'finesse'});
    serves.push(contact);
   }
   while(!p.result&&live.withinBudget(p))p.step(null);
   expect(p.result).toBeDefined();
   expect(replayPoint(p.replayData()).replayData()).toEqual(p.replayData());
   live.complete(p);
   if(live.attempts.length===1){
     const checkpoint=live.checkpoint();
     expect(await active.write(current,{type:'checkpoint',checkpoint})).toBe('applied');
     active=make(a,true);current=await active.open();
     expect(current.save.interrupted?.checkpoint).toEqual(checkpoint);
     const exact=preparedLiveSetup(current.save.delta,current.save.rpg!)!;
     expect(exact).toEqual(setup);
     live=restoreCheckpoint(checkpoint,exact,CONVERGENCE_SCALE)!;
     expect(live.checkpoint()).toEqual(checkpoint);
   }
 }
 expect(manual).toBeGreaterThan(0);
 const signed=live.build();expect(verifyLiveRecord(signed).ok).toBe(true);
 const reward=settleWithLiveOutcome(reserved.save.delta,signed,signed.outcome,reserved.save.rpg)!;
 expect(await active.write(current,{type:'checkpoint',checkpoint:live.checkpoint(),finished:signed})).toBe('applied');
 expect((await g.settle(signed,reserved.save.reservation!)).status).toBe('applied');
 expect((await g.settle(signed,reserved.save.reservation!)).status).toBe('duplicate');
 const after=await make(a,true).open();
 expect(after.save.identity).toBe(initial.save.identity);expect(after.save.delta.matchSeq).toBe(1);
 expect(after.save.delta.athlete.economy.cashCents).toBe(reward.athlete.economy.cashCents);
 expect(after.save.rpg?.earnedSets).toEqual([signed.matchId]);expect(after.save.result?.source).toBe('live');
 expect((await a.claim(signed.slot))?.matchId).toBe(signed.matchId);
 await expect(make(a,false).open()).rejects.toThrow();
 expect(await b.read(CANDIDATE_SLOT)).toEqual(reservedOld.row);
 if(process.env.PADEL_MANUAL_SERVICE_EVIDENCE)writeFileSync(process.env.PADEL_MANUAL_SERVICE_EVIDENCE,JSON.stringify({kernel:signed.kernelVersion,setup:setup.seed,manual,serves,auto:auto.outcome,manualOutcome:signed.outcome,restoredFirstAttempt:true,cashBefore:reserved.save.delta.athlete.economy.cashCents,cashAfter:after.save.delta.athlete.economy.cashCents,matchId:signed.matchId,seq:after.save.delta.matchSeq},null,2));
},120_000);

// Optional retained authentic carrier: a TEST-only in-memory projection with the new
// save marker, not a migration or qualification claim. No matches/claims awarded.
it.skipIf(!process.env.PADEL_MANUAL_SERVICE_RANKED_CARRIER).each([true,2,3] as const)('retains the exact prior ranked preparation law (service TEST %s)',async(version)=>{
 const source=JSON.parse(readFileSync(process.env.PADEL_MANUAL_SERVICE_RANKED_CARRIER!,'utf8'));
 const a=new MemoryAuthority(),b=new MemoryAuthority(),old=make(b,false),pilot=make(a,version);
 await b.adopt(CANDIDATE_SLOT,source.row.payload);
 const before=await old.open();
 await a.adopt(CANDIDATE_SLOT,encodeCandidate({...before.save,manualServiceCareerV1:version===true?1:version}));
 const init=await pilot.open();
 expect(init.save.identity).toBe(before.save.identity);
 expect(await pilot.write(init,{type:'ranked-world-start'})).toBe('applied');
 expect(await old.write(before,{type:'ranked-world-start'})).toBe('applied');
 const p=await pilot.open(),c=await old.open(),ordinal=p.save.rankedWorldV1!.active!.ordinal;
 const action:CandidateAction={type:'prepare-ranked-world',ordinal,leg:0,plan:'balanced',courtSideV1:'right'};
 expect(await pilot.write(p,action)).toBe('applied');expect(await old.write(c,action)).toBe('applied');
 const pr=await pilot.open(),cr=await old.open();
 const ps=preparedLiveSetup(pr.save.delta,pr.save.rpg!)!,cs=preparedLiveSetup(cr.save.delta,cr.save.rpg!)!;
 expect(ps.manualServiceCareerV1).toBeUndefined();expect(ps).toEqual(cs);
 expect(executionForSetup(ps,CONVERGENCE_SCALE)).toBe(executionForSetup(cs,CONVERGENCE_SCALE));
 expect(validStaminaCareerSetup({...ps,manualServiceCareerV1:1},CONVERGENCE_SCALE)).toBe(false);
 expect(pr.save.delta.matchSeq).toBe(init.save.delta.matchSeq);
});


it.each([2,3] as const)('plays, resumes and settles a fresh isolated service-law career v%s once without reading or rewriting the old profiles',async(version)=>{
 const authority=new MemoryAuthority(), oldAuthority=new MemoryAuthority();
 const g=make(authority,version), legacy=make(oldAuthority,true);
 const start=await g.open(1796800400000), oldStart=await legacy.open(1796800400000);
 expect(start.save.manualServiceCareerV1).toBe(version);
 await expect(make(authority,true).open()).rejects.toThrow();
 await expect(make(oldAuthority,version).open()).rejects.toThrow();
 await expect(make(authority,version===2?3:2).open()).rejects.toThrow();
 expect(await make(authority,true).reset(start.row.rev)).toBe('rejected');
 const action:CandidateAction={type:'prepare',args:[false,'balanced',undefined,false,'Mia & Leo']};
 expect(await g.write(start,action)).toBe('applied');
 const reserved=await g.open(), setup=preparedLiveSetup(reserved.save.delta,reserved.save.rpg!)!;
 expect(setup.manualServiceCareerV1).toBe(version);
 expect(executionForSetup(setup,CONVERGENCE_SCALE)).toBe(version===3?RACKET_SERVICE_RULES_CAREER_V3:RACKET_SERVICE_FENCE_CAREER_V2);
 expect(validStaminaCareerSetup({...setup,champion:true},CONVERGENCE_SCALE)).toBe(false);
 let rec=new LiveMatchRecorder(setup,CONVERGENCE_SCALE), current=reserved;
 let faults=0, fence=0, manual=0;
 while(!rec.finished){
   const p=rec.newPoint(), holds=p.serve?.server==='alex'&&manual===0;
   if(holds){while(!p.result&&!p.hits&&rec.withinBudget(p))p.step(null,{x:.85,y:1},{held:true});manual++;}
   while(!p.result&&rec.withinBudget(p))p.step(null);
   expect(p.result).toBeDefined(); if(p.result?.reason==='service_fault')faults++;
   if(p.result?.serviceFence)fence++;
   rec.complete(p);
   if(rec.attempts.length===1){
     const cp=rec.checkpoint();
     expect(await g.write(current,{type:'checkpoint',checkpoint:cp})).toBe('applied');
     current=await make(authority,version).open();
     rec=restoreCheckpoint(current.save.interrupted!.checkpoint,setup,CONVERGENCE_SCALE)!;
     expect(rec.checkpoint()).toEqual(cp);
   }
 }
 const signed=rec.build(),verify=verifyLiveRecord(signed);
 expect(signed.kernelVersion).toBe(version===3?D23_SERVICE_RULES_CAREER_KERNEL:D23_SERVICE_FENCE_CAREER_KERNEL);
 expect(verify.ok).toBe(true);expect(manual).toBe(1);
 expect(verifyLiveRecord({...signed,kernelVersion:version===3?D23_SERVICE_FENCE_CAREER_KERNEL:D23_SERVICE_RULES_CAREER_KERNEL}).ok).toBe(false);
 expect(verifyLiveRecord({...signed,kernelVersion:D23_MANUAL_SERVICE_CAREER_KERNEL}).ok).toBe(false);
 expect(verifyLiveRecord({...signed,setup:{...setup,manualServiceCareerV1:1}}).ok).toBe(false);
 expect(await g.write(current,{type:'checkpoint',checkpoint:rec.checkpoint(),finished:signed})).toBe('applied');
 const reward=settleWithLiveOutcome(reserved.save.delta,signed,signed.outcome,reserved.save.rpg)!;
 expect((await g.settle(signed,reserved.save.reservation!)).status).toBe('applied');
 expect((await g.settle(signed,reserved.save.reservation!)).status).toBe('duplicate');
 const again=await make(authority,version).open();
 expect(again.save.delta.athlete.economy.cashCents).toBe(reward.athlete.economy.cashCents);
 expect(again.save.rpg?.earnedSets).toEqual([signed.matchId]);
 expect(again.save.manualServiceCareerV1).toBe(version);expect(again.save.delta.matchSeq).toBe(1);
 // The B clock takes an asynchronous history-verification route. It must keep the
 // exact V2/V3 profile and signed result across that write just as normal open does.
 const clock=await g.writeSnapshot(again,{type:'advance',now:again.save.delta.clockMs+2000});
 expect(clock.status).toBe('applied');
 const resumed=await make(authority,version).open();
 expect(resumed.row.rev).toBe(again.row.rev+1);
 expect(resumed.save.manualServiceCareerV1).toBe(version);
 expect(resumed.save.result).toEqual(again.save.result);
 expect(resumed.save.rpg?.earnedSets).toEqual([signed.matchId]);
 expect((await authority.claim(signed.slot))?.matchId).toBe(signed.matchId);
 await expect(make(authority,version===2?3:2).open()).rejects.toThrow();
 expect(await oldAuthority.read(CANDIDATE_SLOT)).toEqual(oldStart.row);
 expect(await make(authority,false).reset(resumed.row.rev)).toBe('rejected');
 const evidence=version===3?process.env.PADEL_SERVICE_RULES_EVIDENCE:process.env.PADEL_SERVICE_FENCE_EVIDENCE;
 if(evidence)writeFileSync(evidence,
   JSON.stringify({kernel:signed.kernelVersion,seq:again.save.delta.matchSeq,matchId:signed.matchId,attempts:rec.attempts.length,
   faults,fence,manual,score:signed.outcome.finalScore,cashBefore:reserved.save.delta.athlete.economy.cashCents,cashAfter:again.save.delta.athlete.economy.cashCents,
   checkpointReload:true,secondSettle:'duplicate',legacySaveUntouched:true},null,2));
},120_000);
