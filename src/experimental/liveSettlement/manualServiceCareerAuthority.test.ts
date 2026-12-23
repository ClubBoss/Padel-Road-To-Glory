import {expect,it} from 'vitest';
import {MemoryAuthority} from './authority';
import {CandidateCareer,type CandidateAction} from './candidateCareer';
import {incExtension} from '../incrementalV02/extension';
import {preparedLiveSetup, settleWithLiveOutcome} from './deltaAdapter';
import {LiveMatchRecorder,verifyLiveRecord,D23_MANUAL_SERVICE_CAREER_KERNEL,D23_VISION_PRIME_ENDURANCE_KERNEL} from './record';
import {CONVERGENCE_SCALE,executionForSetup, validStaminaCareerSetup} from '../livePractice/sportingSetup';
import {RACKET_MANUAL_SERVICE_CAREER_V1,replayPoint} from '../livePractice/simulation';
import {CANDIDATE_SLOT} from './candidateSave';
import {writeFileSync} from 'node:fs';
const make=(a:MemoryAuthority,pilot:boolean)=>new CandidateCareer(a,true,true,incExtension('phase2-200',2,'rpg3'),true,false,{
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
 const live=new LiveMatchRecorder(setup,CONVERGENCE_SCALE);let manual=0;const serves:unknown[]=[];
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
 }
 expect(manual).toBeGreaterThan(0);
 const signed=live.build();expect(verifyLiveRecord(signed).ok).toBe(true);
 const reward=settleWithLiveOutcome(reserved.save.delta,signed,signed.outcome,reserved.save.rpg)!;
 expect(await g.write(reserved,{type:'checkpoint',checkpoint:live.checkpoint(),finished:signed})).toBe('applied');
 expect((await g.settle(signed,reserved.save.reservation!)).status).toBe('applied');
 expect((await g.settle(signed,reserved.save.reservation!)).status).toBe('duplicate');
 const after=await make(a,true).open();
 expect(after.save.identity).toBe(initial.save.identity);expect(after.save.delta.matchSeq).toBe(1);
 expect(after.save.delta.athlete.economy.cashCents).toBe(reward.athlete.economy.cashCents);
 expect(after.save.rpg?.earnedSets).toEqual([signed.matchId]);expect(after.save.result?.source).toBe('live');
 expect((await a.claim(signed.slot))?.matchId).toBe(signed.matchId);
 await expect(make(a,false).open()).rejects.toThrow();
 expect(await b.read(CANDIDATE_SLOT)).toEqual(reservedOld.row);
 if(process.env.PADEL_MANUAL_SERVICE_EVIDENCE)writeFileSync(process.env.PADEL_MANUAL_SERVICE_EVIDENCE,JSON.stringify({kernel:signed.kernelVersion,setup:setup.seed,manual,serves,auto:auto.outcome,manualOutcome:signed.outcome,cashBefore:reserved.save.delta.athlete.economy.cashCents,cashAfter:after.save.delta.athlete.economy.cashCents,matchId:signed.matchId,seq:after.save.delta.matchSeq},null,2));
},120_000);
