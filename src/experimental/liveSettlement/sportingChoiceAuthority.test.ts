import {expect,it} from 'vitest';
import {writeFileSync} from 'node:fs';
import {incExtension} from '../incrementalV02/extension';
import {MemoryAuthority} from './authority';
import {CandidateCareer,type CandidateAction} from './candidateCareer';
import {preparedLiveSetup,settleWithLiveOutcome} from './deltaAdapter';
import {LiveMatchRecorder,verifyLiveRecord,D23_MANUAL_CATALOGUE_CAREER_KERNEL,D23_SPORTING_CHOICE_CAREER_KERNEL} from './record';
import {CONVERGENCE_SCALE,executionForSetup} from '../livePractice/sportingSetup';
import {RACKET_MANUAL_CATALOGUE_CAREER_V1,RACKET_SPORTING_CHOICE_CAREER_V1} from '../livePractice/simulation';
import {restoreCheckpoint} from './isolation';
const make=(a:MemoryAuthority,v:5|6,roles=true,rotation=true)=>new CandidateCareer(a,true,true,incExtension('phase2-200',2,'rpg3'),true,false,{
 integratedRpgV1:true,integratedDepthPilot:true,staminaCareer:true,crownMastery:true,equipmentMastery:true,outfitStyles:true,outfitPacing:true,
 techniqueMastery:true,athleteDevelopment:3,clubRevisit:true,economyPilot:true,incremental3:true,a633Career:2,premiumJourney:3,controlJourney:true,
 visionLongTerm:7,rankedRosterPolicy:2,partnerGrowthV1:1,upgradeTarget:2,manualServiceCareer:v,racketRolesV1:roles?1:undefined,regionalRotationV1:rotation?1:undefined});
it('separates Sporting Choice before opening a save, freezes the same earned setup and leaves direct Auto unchanged',async()=>{
 const aa=new MemoryAuthority(),bb=new MemoryAuthority(),g=make(aa,6),ctl=make(bb,5),seed=1796800400000;
 expect(()=>make(aa,6,false,true)).toThrow(/Sporting Choice/);expect(()=>make(aa,6,true,false)).toThrow(/Sporting Choice/);
 const x=await g.open(seed),y=await ctl.open(seed);
 expect(await g.importCanonical(y.row.payload,x.row.rev)).toBe('rejected');
 expect(x.save).toMatchObject({manualServiceCareerV1:6,regionalRotationV1:1,racketRolesV1:1});
 expect(x.save.delta).toEqual(y.save.delta);expect(x.save.rpg).toEqual(y.save.rpg);
 await expect(make(aa,5).open()).rejects.toThrow();await expect(make(bb,6).open()).rejects.toThrow();
 expect(await make(aa,5).reset(x.row.rev)).toBe('rejected');expect(await make(bb,6).reset(y.row.rev)).toBe('rejected');
 const prep:CandidateAction={type:'prepare',args:[false,'balanced',undefined,false,'Mia & Leo']};
 expect(await g.write(x,prep)).toBe('applied');expect(await ctl.write(y,prep)).toBe('applied');
 const a=(await g.open()).save,b=(await ctl.open()).save;
 const s=preparedLiveSetup(a.delta,a.rpg!)!,base=preparedLiveSetup(b.delta,b.rpg!)!;
 expect(s).toEqual({...base,manualServiceCareerV1:6});
 expect(executionForSetup(s,CONVERGENCE_SCALE)).toBe(RACKET_SPORTING_CHOICE_CAREER_V1);
 expect(executionForSetup(base,CONVERGENCE_SCALE)).toBe(RACKET_MANUAL_CATALOGUE_CAREER_V1);
 const p=new LiveMatchRecorder(s,CONVERGENCE_SCALE).newPoint(),q=new LiveMatchRecorder(base,CONVERGENCE_SCALE).newPoint();
 for(const pt of [p,q])while(!pt.result&&pt.tick<15000)pt.step(null);
 expect(p.result).toBeDefined();expect(p.events).toEqual(q.events);expect(p.result).toEqual(q.result);
});
it('settles the actual first ordinary set once, resumes and preserves the original reward and frozen setup',async()=>{
 const a=new MemoryAuthority(),g=make(a,6),fresh=await g.open(1796800400000);
 expect(await g.write(fresh,{type:'prepare',args:[false,'balanced',undefined,false,'Mia & Leo']})).toBe('applied');
 const reservation=await g.open(),setup=preparedLiveSetup(reservation.save.delta,reservation.save.rpg!)!;
 let rec=new LiveMatchRecorder(setup,CONVERGENCE_SCALE),row=reservation;
 while(!rec.finished){
   const p=rec.newPoint();
   while(!p.result&&rec.withinBudget(p))p.step(null);
   expect(p.result).toBeDefined();rec.complete(p);
   if(rec.attempts.length===1){
     const cp=rec.checkpoint();expect(await g.write(row,{type:'checkpoint',checkpoint:cp})).toBe('applied');
     row=await make(a,6).open();rec=restoreCheckpoint(row.save.interrupted!.checkpoint,setup,CONVERGENCE_SCALE)!;expect(rec.checkpoint()).toEqual(cp);
   }
 }
 const signed=rec.build();
 expect(signed.kernelVersion).toBe(D23_SPORTING_CHOICE_CAREER_KERNEL);expect(verifyLiveRecord(signed).ok).toBe(true);
 expect(verifyLiveRecord({...signed,kernelVersion:D23_MANUAL_CATALOGUE_CAREER_KERNEL}).ok).toBe(false);
 expect(verifyLiveRecord({...signed,setup:{...setup,manualServiceCareerV1:5}}).ok).toBe(false);
 expect(await g.write(row,{type:'checkpoint',checkpoint:rec.checkpoint(),finished:signed})).toBe('applied');
 const expected=settleWithLiveOutcome(reservation.save.delta,signed,signed.outcome,reservation.save.rpg)!;
 expect((await g.settle(signed,reservation.save.reservation!)).status).toBe('applied');
 expect((await g.settle(signed,reservation.save.reservation!)).status).toBe('duplicate');
 const after=await make(a,6).open();expect(after.save.delta.matchSeq).toBe(1);
 expect(after.save.delta.athlete.economy.cashCents).toBe(expected.athlete.economy.cashCents);
 expect(after.save.result?.source==='live'&&after.save.result.record).toEqual(signed);expect((await a.claim(signed.slot))?.matchId).toBe(signed.matchId);
 if(process.env.PADEL_SPORTING_CHOICE_FRESH_CARRIER)writeFileSync(process.env.PADEL_SPORTING_CHOICE_FRESH_CARRIER,JSON.stringify({qaOnly:true,row:after.row,claims:[await a.claim(signed.slot)]}));
 if(process.env.PADEL_SPORTING_CHOICE_FRESH_EVIDENCE)writeFileSync(process.env.PADEL_SPORTING_CHOICE_FRESH_EVIDENCE,JSON.stringify({
   fresh:true,seed:setup.seed,opponent:setup.rivalName,flags:[after.save.manualServiceCareerV1,after.save.racketRolesV1,after.save.regionalRotationV1],
   retainedControlKernel:D23_MANUAL_CATALOGUE_CAREER_KERNEL,kernel:signed.kernelVersion,matchId:signed.matchId,score:signed.outcome.finalScore,attempts:rec.attempts.length,
   earnedLoadout:setup.techniqueLoadoutV1?.active,kit:setup.unifiedKitV1,initialMatchSeq:fresh.save.delta.matchSeq,afterMatchSeq:after.save.delta.matchSeq,
   cashCentsBefore:reservation.save.delta.athlete.economy.cashCents,cashCentsAfter:after.save.delta.athlete.economy.cashCents,expectedCashCents:expected.athlete.economy.cashCents,
   interruptedAfterOne:true,reloaded:true,duplicateRejected:true,changedKernelRejected:true,controlImportRejected:true
 },null,2));
},120000);
