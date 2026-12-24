import {expect,it} from 'vitest';
import {readFileSync,writeFileSync} from 'node:fs';
import {MemoryAuthority} from './authority';
import {CandidateCareer,type CandidateAction} from './candidateCareer';
import {incExtension} from '../incrementalV02/extension';
import {preparedLiveSetup,settleWithLiveOutcome} from './deltaAdapter';
import {LiveMatchRecorder,verifyLiveRecord,D23_MANUAL_GLASS_CAREER_KERNEL,D23_SERVICE_RULES_CAREER_KERNEL} from './record';
import {CONVERGENCE_SCALE,executionForSetup,setupBuilds,validStaminaCareerSetup} from '../livePractice/sportingSetup';
import {RACKET_MANUAL_GLASS_CAREER_V1,RACKET_SERVICE_RULES_CAREER_V3,replayPoint,type PracticeEvent} from '../livePractice/simulation';
import {CANDIDATE_SLOT,encodeCandidate} from './candidateSave';
import {restoreCheckpoint} from './isolation';
import {rebuildReviewKey,respecPriceCents} from '../../lib/legacies/specializationRebuild';
import {techniqueEquippedV1} from '../../lib/legacies/progression';
import {ordinaryAppliedTechnique} from '../talentV03/ordinaryTechniqueContact';
import {playAuthoredContact,glassCounterContact} from '../livePractice/ordinaryTechniqueContactFixture';
const make=(a:MemoryAuthority,pilot:boolean|2|3|4)=>new CandidateCareer(a,true,true,incExtension('phase2-200',2,'rpg3'),true,false,{
 integratedRpgV1:true,integratedDepthPilot:true,staminaCareer:true,crownMastery:true,equipmentMastery:true,outfitStyles:true,outfitPacing:true,
 techniqueMastery:true,athleteDevelopment:3,clubRevisit:true,economyPilot:true,incremental3:true,a633Career:2,premiumJourney:3,controlJourney:true,
 visionLongTerm:7,rankedRosterPolicy:2,partnerGrowthV1:1,upgradeTarget:2,manualServiceCareer:pilot});
it('isolates the exact Manual Glass version, refuses older slots, and freezes ordinary but not protected setup',async()=>{
 const a=new MemoryAuthority(), b=new MemoryAuthority(), g=make(a,4), old=make(b,3);
 const first=await g.open(1796800400000), prior=await old.open(1796800400000);
 expect(first.save.manualServiceCareerV1).toBe(4);expect(prior.save.manualServiceCareerV1).toBe(3);
 for(const v of [false,true,2,3] as const){await expect(make(a,v).open()).rejects.toThrow();expect(await make(a,v).reset(first.row.rev)).toBe('rejected');}
 await expect(make(b,4).open()).rejects.toThrow();
 const action:CandidateAction={type:'prepare',args:[false,'balanced',undefined,false,'Mia & Leo']};
 expect(await g.write(first,action)).toBe('applied');expect(await old.write(prior,action)).toBe('applied');
 const next=await g.open(),previous=await old.open(),setup=preparedLiveSetup(next.save.delta,next.save.rpg!)!,control=preparedLiveSetup(previous.save.delta,previous.save.rpg!)!;
 expect(setup).toEqual({...control,manualServiceCareerV1:4});
 expect(executionForSetup(setup,CONVERGENCE_SCALE)).toBe(RACKET_MANUAL_GLASS_CAREER_V1);
 expect(executionForSetup(control,CONVERGENCE_SCALE)).toBe(RACKET_SERVICE_RULES_CAREER_V3);
 expect(validStaminaCareerSetup({...setup,champion:true},CONVERGENCE_SCALE)).toBe(false);
 expect(validStaminaCareerSetup({...setup,manualServiceCareerV1:5 as 4},CONVERGENCE_SCALE)).toBe(false);
 const live=new LiveMatchRecorder(setup,CONVERGENCE_SCALE),legacy=new LiveMatchRecorder(control,CONVERGENCE_SCALE);
 const p=live.newPoint(),q=legacy.newPoint();
 while(!p.result&&live.withinBudget(p))p.step(null);
 while(!q.result&&legacy.withinBudget(q))q.step(null);
 expect(p.result).toEqual(q.result);expect(p.events).toEqual(q.events);expect(p.ball).toEqual(q.ball);expect(p.athletes).toEqual(q.athletes);
});
it.skipIf(!process.env.PADEL_MANUAL_GLASS_CARRIER)('earned hybrid career: legal matched contact, genuine set, restart and exactly one reward',async()=>{
 const source=JSON.parse(readFileSync(process.env.PADEL_MANUAL_GLASS_CARRIER!,'utf8'));
 const a=new MemoryAuthority(),b=new MemoryAuthority();await b.adopt(CANDIDATE_SLOT,source.row.payload);
 const control=await make(b,false).open();
 // Immutable retained B79 career with genuine earned points and protected
 // ranked result. Clone only into MemoryAuthority, never migrate the old save.
 await a.adopt(CANDIDATE_SLOT,encodeCandidate({...control.save,manualServiceCareerV1:4}));
 const g=make(a,4);let s=await g.open();
 expect(s.save.delta.matchSeq).toBe(79);
 const action=async(action:CandidateAction)=>{expect(await g.write(s,action)).toBe('applied');s=await g.open();};
 const {rpg:r,delta:d}=s.save;
 await action({type:'respec-v2',after:{power:1,agility:3,control:1,endurance:0},reviewed:rebuildReviewKey(r!,d.athlete.createdAtMs,d.matchSeq),paidCents:respecPriceCents(r!)});
 await action({type:'allocate',axis:'agility'});
 for(let i=0;i<4;i++)await action({type:'allocate',axis:'endurance'});
 await action({type:'learn-technique-v1',id:'glass_counter'});
 await action({type:'toggle-technique-v1',id:'glass_counter'});
 expect(techniqueEquippedV1(s.save.rpg!,'glass_counter')).toBe(true);
 await action({type:'prepare',args:[false,'balanced',undefined,false,'Bruno & Alba'],postCrownLive:true,courtSideV1:'right'});
 const reserved=s,setup=preparedLiveSetup(s.save.delta,s.save.rpg!)!;
 const build=setupBuilds(setup,CONVERGENCE_SCALE).alex!;
 expect(setup.techniqueLoadoutV1?.active).toEqual([{id:'glass_counter',tier:3}]);
 const fixture={...glassCounterContact,power:build.power,control:build.control,agility:build.agility};
 const gesture={explicit:true as const,aim:{x:.35,y:-.75}};
 const overrides={progression:build.progression,techniqueLoadoutV1:build.techniqueLoadoutV1};
 const old=playAuthoredContact(fixture,RACKET_SERVICE_RULES_CAREER_V3,overrides,gesture),on=playAuthoredContact(fixture,RACKET_MANUAL_GLASS_CAREER_V1,overrides,gesture);
 expect(on.own).toMatchObject({target:old.own.target,technique:'glass_counter',requested:'pressure',resolved:'pressure'});
 expect(on.own.speed).toBeGreaterThan(old.own.speed);
 expect(ordinaryAppliedTechnique(on.own,setup)).toBe('glass_counter');
 let rec=new LiveMatchRecorder(setup,CONVERGENCE_SCALE),manual:PracticeEvent[]=[];
 let checkpointRestored=false;
 while(!rec.finished){
  const p=rec.newPoint();let held=false;
  while(!p.result&&rec.withinBudget(p)){
   // Scripted player input: wait for the actual ball to come off the glass,
   // then request one deliberate direction. No synthetic contact or point edits.
   const actor=p.athletes[0]!;
   held=Boolean(p.hits>1&&p.ball.offGlass&&p.ball.hitter!=='near'&&!actor.stroke)||
     Boolean(held&&actor.stroke?.explicit&&!actor.stroke.madeContact);
   p.step(null,held?{x:.55,y:-.75}:null,held?{held:true}:undefined);
  }
  expect(p.result).toBeDefined();
  manual.push(...p.events.filter(e=>e.kind==='stroke'&&e.technique==='glass_counter'&&e.requested==='pressure'));
  expect(replayPoint(p.replayData()).replayData()).toEqual(p.replayData());
  rec.complete(p);
  if(rec.attempts.length===1){
   const cp=rec.checkpoint();expect(await g.write(s,{type:'checkpoint',checkpoint:cp})).toBe('applied');s=await make(a,4).open();
   rec=restoreCheckpoint(s.save.interrupted!.checkpoint,setup,CONVERGENCE_SCALE)!;
   expect(rec.checkpoint()).toEqual(cp);checkpointRestored=true;
  }
 }
 const signed=rec.build();expect(signed.kernelVersion).toBe(D23_MANUAL_GLASS_CAREER_KERNEL);expect(verifyLiveRecord(signed).ok).toBe(true);
 expect(verifyLiveRecord({...signed,kernelVersion:D23_SERVICE_RULES_CAREER_KERNEL}).ok).toBe(false);
 expect(verifyLiveRecord({...signed,setup:{...setup,manualServiceCareerV1:3}}).ok).toBe(false);
 expect(await g.write(s,{type:'checkpoint',checkpoint:rec.checkpoint(),finished:signed})).toBe('applied');
 const reward=settleWithLiveOutcome(reserved.save.delta,signed,signed.outcome,reserved.save.rpg)!;
 expect((await g.settle(signed,reserved.save.reservation!)).status).toBe('applied');
 expect((await g.settle(signed,reserved.save.reservation!)).status).toBe('duplicate');
 const after=await make(a,4).open();
 expect(after.save.delta.athlete.economy.cashCents).toBe(reward.athlete.economy.cashCents);
 expect(after.save.delta.matchSeq).toBe(80);expect(after.save.rpg!.earnedSets).toEqual([...reserved.save.rpg!.earnedSets,signed.matchId]);
 const claim=await a.claim(signed.slot);expect(claim?.matchId).toBe(signed.matchId);
 const clock=await g.writeSnapshot(after,{type:'advance',now:after.save.delta.clockMs+2000});expect(clock.status).toBe('applied');
 const again=await make(a,4).open();expect(again.save.result).toEqual(after.save.result);expect(again.save.rpg!.earnedSets).toEqual(after.save.rpg!.earnedSets);
 // Only a synthetic local QA clone of a retained authentic played career.
 // Keep all original historical claims plus precisely the new signed claim.
 const outCarrier=process.env.PADEL_MANUAL_GLASS_OUTPUT_CARRIER;
 if(outCarrier)writeFileSync(outCarrier,JSON.stringify({row:again.row,claims:[...source.claims,claim],qaOnly:'Isolated copied B79 carrier, legal earned hybrid respec and signed B80 result; not a migration or real user save.'}));
 const evidence=process.env.PADEL_MANUAL_GLASS_EVIDENCE;
 if(evidence)writeFileSync(evidence,JSON.stringify({matched:{old,on},earnedRanks:reserved.save.rpg!.ranks,setup,build,seq:again.save.delta.matchSeq,oldEntitlements:source.claims.length,manual,checkpointRestored,score:signed.outcome.finalScore,attempts:rec.attempts.length,kernel:signed.kernelVersion,rewardCashBefore:reserved.save.delta.athlete.economy.cashCents,rewardCashAfter:after.save.delta.athlete.economy.cashCents,matchId:signed.matchId,oneReward:true},null,2));
 // The real set must exercise the admitted intentional technique. Mechanism
 // evidence alone cannot establish that a genuine complete set activates it.
 expect(manual.length).toBeGreaterThan(0);
},120_000);
