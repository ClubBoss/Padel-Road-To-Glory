import { expect,it } from 'vitest';
import { readFileSync,writeFileSync } from 'node:fs';
import { MemoryAuthority } from './authority';
import { CandidateCareer,type CandidateAction } from './candidateCareer';
import { incExtension } from '../incrementalV02/extension';
import { preparedLiveSetup,settleWithLiveOutcome } from './deltaAdapter';
import { LiveMatchRecorder,verifyLiveRecord,D23_MANUAL_CATALOGUE_CAREER_KERNEL,D23_MANUAL_GLASS_CAREER_KERNEL } from './record';
import { CONVERGENCE_SCALE,executionForSetup } from '../livePractice/sportingSetup';
import { RACKET_MANUAL_CATALOGUE_CAREER_V1 as V5,RACKET_MANUAL_GLASS_CAREER_V1 as V4,replayPoint,type PracticeEvent } from '../livePractice/simulation';
import { CANDIDATE_SLOT,encodeCandidate } from './candidateSave';
import { restoreCheckpoint } from './isolation';
import { rebuildReviewKey,respecPriceCents } from '../../lib/legacies/specializationRebuild';
import { ordinaryAppliedTechnique } from '../talentV03/ordinaryTechniqueContact';
const make=(a:MemoryAuthority,manualServiceCareer:boolean|2|3|4|5,regionalRotationV1?:1)=>new CandidateCareer(a,true,true,incExtension('phase2-200',2,'rpg3'),true,false,{
 integratedRpgV1:true,integratedDepthPilot:true,staminaCareer:true,crownMastery:true,equipmentMastery:true,outfitStyles:true,outfitPacing:true,
 techniqueMastery:true,athleteDevelopment:3,clubRevisit:true,economyPilot:true,incremental3:true,a633Career:2,premiumJourney:3,controlJourney:true,
 visionLongTerm:7,rankedRosterPolicy:2,partnerGrowthV1:1,upgradeTarget:2,manualServiceCareer,regionalRotationV1});
it('fresh V5 preserves full Auto and service, isolates rotation/save/setup/kernel from V4',async()=>{
 const a=new MemoryAuthority(),b=new MemoryAuthority(),g=make(a,5,1),old=make(b,4,1);
 const prep:CandidateAction={type:'prepare',args:[false,'balanced',undefined,false,'Mia & Leo']};
 const fresh=await g.open(1796800400000);expect(fresh.save).toMatchObject({manualServiceCareerV1:5,regionalRotationV1:1});
 for(const v of [false,true,2,3,4] as const){await expect(make(a,v,1).open()).rejects.toThrow();expect(await make(a,v,1).reset(fresh.row.rev)).toBe('rejected');}
 await expect(make(a,5).open()).rejects.toThrow();expect(await g.write(fresh,prep)).toBe('applied');expect(await old.write(await old.open(1796800400000),prep)).toBe('applied');
 const r=await g.open(),s=await old.open(),setup=preparedLiveSetup(r.save.delta,r.save.rpg!)!,base=preparedLiveSetup(s.save.delta,s.save.rpg!)!;
 expect(setup).toEqual({...base,manualServiceCareerV1:5});expect(executionForSetup(setup,CONVERGENCE_SCALE)).toBe(V5);expect(executionForSetup(base,CONVERGENCE_SCALE)).toBe(V4);
 const p=new LiveMatchRecorder(setup,CONVERGENCE_SCALE).newPoint(),q=new LiveMatchRecorder(base,CONVERGENCE_SCALE).newPoint();
 for(const point of [p,q])while(!point.result&&point.tick<15000)point.step(null);
 expect(p.result).toBeDefined();expect(p.result).toEqual(q.result);expect(p.events).toEqual(q.events);expect(p.ball).toEqual(q.ball);
});
it.skipIf(!process.env.PADEL_MANUAL_CATALOGUE_CARRIER)('retained earned B79 -> V5 legal purchase-free mastery -> signed set, interruption, reload and one claim',async()=>{
 const source=JSON.parse(readFileSync(process.env.PADEL_MANUAL_CATALOGUE_CARRIER!,'utf8'));
 const prior=new MemoryAuthority(),a=new MemoryAuthority();await prior.adopt(CANDIDATE_SLOT,source.row.payload);
 const control=await make(prior,false).open();expect(control.save.delta.matchSeq).toBe(79);
 await a.adopt(CANDIDATE_SLOT,encodeCandidate({...control.save,manualServiceCareerV1:5,regionalRotationV1:1}));
 const g=make(a,5,1);let s=await g.open();
 const step=async(action:CandidateAction)=>{expect(await g.write(s,action)).toBe('applied');s=await g.open();};
 const {rpg:r,delta:d}=s.save;
 await step({type:'respec-v2',after:{power:3,agility:3,control:1,endurance:0},reviewed:rebuildReviewKey(r!,d.athlete.createdAtMs,d.matchSeq),paidCents:respecPriceCents(r!)});
 for(const id of ['flat_drive','overhead_finish'] as const){await step({type:'learn-technique-v1',id});await step({type:'toggle-technique-v1',id});}
 await step({type:'prepare',args:[false,'balanced',undefined,false,'Bruno & Alba'],postCrownLive:true,courtSideV1:'right'});
 const reservation=s,setup=preparedLiveSetup(s.save.delta,s.save.rpg!)!;expect(setup.techniqueLoadoutV1?.active.map(x=>x.id)).toEqual(expect.arrayContaining(['flat_drive','overhead_finish']));
 let rec=new LiveMatchRecorder(setup,CONVERGENCE_SCALE);
 const contacts:Extract<PracticeEvent,{kind:'stroke'}>[]=[],manualInputs:Extract<PracticeEvent,{kind:'stroke'}>[]=[];
 while(!rec.finished){
  const p=rec.newPoint();let held=false;
  while(!p.result&&rec.withinBudget(p)){
   const hero=p.athletes[0]!;
   held=!!(p.hits>0 && !p.ball.offGlass && p.ball.hitter==='far' && !hero.stroke) || !!(held&&hero.stroke?.explicit&&!hero.stroke.madeContact);
   p.step(null,held?{x:hero.x<0?.90:-.90,y:-.83}:null,held?{held:true}:undefined);
  }
  expect(p.result).toBeDefined();
  const mine=p.events.filter((e):e is Extract<PracticeEvent,{kind:'stroke'}> => e.kind==='stroke'&&e.actor==='alex'&&e.requested==='pressure'&&e.incoming>0);
  manualInputs.push(...mine);contacts.push(...mine.filter(e=>ordinaryAppliedTechnique(e,setup)));
  const replay=replayPoint(p.replayData());expect(replay.events).toEqual(p.events);rec.complete(p);
  if(rec.attempts.length===1){const cp=rec.checkpoint();await step({type:'checkpoint',checkpoint:cp});s=await make(a,5,1).open();rec=restoreCheckpoint(s.save.interrupted!.checkpoint,setup,CONVERGENCE_SCALE)!;expect(rec.checkpoint()).toEqual(cp);}
 }
 const signed=rec.build();expect(signed.kernelVersion).toBe(D23_MANUAL_CATALOGUE_CAREER_KERNEL);expect(verifyLiveRecord(signed).ok).toBe(true);
 expect(verifyLiveRecord({...signed,kernelVersion:D23_MANUAL_GLASS_CAREER_KERNEL}).ok).toBe(false);
 expect(verifyLiveRecord({...signed,setup:{...signed.setup,manualServiceCareerV1:4}}).ok).toBe(false);
 await step({type:'checkpoint',checkpoint:rec.checkpoint(),finished:signed});
 const expected=settleWithLiveOutcome(reservation.save.delta,signed,signed.outcome,reservation.save.rpg)!;
 expect((await g.settle(signed,reservation.save.reservation!)).status).toBe('applied');expect((await g.settle(signed,reservation.save.reservation!)).status).toBe('duplicate');
 const after=await make(a,5,1).open();expect(after.save.delta.matchSeq).toBe(80);expect(after.save.delta.athlete.economy.cashCents).toBe(expected.athlete.economy.cashCents);
 const claim=await a.claim(signed.slot);expect(claim?.matchId).toBe(signed.matchId);
 const advance=await g.writeSnapshot(after,{type:'advance',now:after.save.delta.clockMs+2000});expect(advance.status).toBe('applied');
 const reload=await make(a,5,1).open();expect(reload.save.result).toEqual(after.save.result);expect(reload.save.rpg?.earnedSets).toEqual(after.save.rpg?.earnedSets);
 if(process.env.PADEL_MANUAL_CATALOGUE_EVIDENCE)writeFileSync(process.env.PADEL_MANUAL_CATALOGUE_EVIDENCE,JSON.stringify({qaOnly:true,setup,earnedRanks:reservation.save.rpg!.ranks,seq:reload.save.delta.matchSeq,attempts:rec.attempts.length,score:signed.outcome.finalScore,matchId:signed.matchId,kernel:signed.kernelVersion,manualInputs,contacts,priorCashCents:reservation.save.delta.athlete.economy.cashCents,afterCashCents:reload.save.delta.athlete.economy.cashCents,duplicatePrevented:true},null,2));
 if(process.env.PADEL_MANUAL_CATALOGUE_QA)writeFileSync(process.env.PADEL_MANUAL_CATALOGUE_QA,JSON.stringify({row:reload.row,claims:[...source.claims,claim],qaOnly:true}));
 expect(contacts.some(event=>event.technique==='overhead_finish')).toBe(true);
},120_000);
