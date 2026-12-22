import { expect,it } from 'vitest';
import { MemoryAuthority } from '../liveSettlement/authority';
import { CandidateCareer } from '../liveSettlement/candidateCareer';
import { incExtension } from '../incrementalV02/extension';
import { preparedLiveSetup } from '../liveSettlement/deltaAdapter';
import { CANDIDATE_SLOT } from '../liveSettlement/candidateSave';
import { D23_VISION_JOURNEY_KERNEL,D23_PREMIUM_SPORTING_JOURNEY_KERNEL, LiveMatchRecorder,verifyLiveRecord } from '../liveSettlement/record';
import { CONVERGENCE_SCALE,validStaminaCareerSetup } from '../livePractice/sportingSetup';
import { sportingWarmup } from '../livePractice/sportingWarmup';
import { commissionAllowed } from '../bplus/archive';

const now=1796800400000;
const base={integratedRpgV1:true,integratedDepthPilot:true,staminaCareer:true,crownMastery:true,equipmentMastery:true,outfitStyles:true,outfitPacing:true,
 techniqueMastery:true,athleteDevelopment:3 as const,clubRevisit:true,economyPilot:true,incremental3:true,a633Career:2 as const,premiumJourney:3 as const};
const make=(a:MemoryAuthority,controlJourney=false)=>new CandidateCareer(a,true,true,incExtension('phase2-200',2,'rpg3'),true,false,{...base,controlJourney});
const old=(a:MemoryAuthority)=>new CandidateCareer(a,true,true,incExtension('phase2-200',2,'rpg3'),true,false,{...base,premiumJourney:2,cashCommission:true});
it('strictly isolates chest-only Vision from old commission and optional control; lawful prepared setup shares current rehearsal',async()=>{
 const a=new MemoryAuthority(),g=make(a),start=await g.open(now);
 expect(start.save).toMatchObject({premiumJourneyV1:3,clubRevisitV1:1,unifiedA633V1:2,economyPilotV1:1});
 expect(start.save.delta.archive).toMatchObject({incremental3V1:1,economyPilotV1:1});
 for(const key of ['cashCommissionV1','duplicateFocusV1','equipmentJourneyV1','specializationRebuildV1','premiumControlJourneyV1']) {
   expect(start.save).not.toHaveProperty(key);expect(start.save.delta.archive).not.toHaveProperty(key);
 }
 expect(commissionAllowed(start.save.delta,'1:racket:common',start.save.delta.archive!.revision)).toBe(false);
 await expect(old(a).open(now)).rejects.toThrow();
 await expect(make(a,true).open(now)).rejects.toThrow();
 const b=new MemoryAuthority(),prior=await old(b).open(now);
 await expect(make(b).open(now)).rejects.toThrow();
 expect((await b.read(CANDIDATE_SLOT))!.payload).toBe(prior.row.payload);
 const c=new MemoryAuthority(),control=await make(c,true).open(now);
 expect(control.save.premiumControlJourneyV1).toBe(1);
 await expect(make(c).open(now)).rejects.toThrow();
 for(const conflict of [{cashCommission:true},{duplicateFocus:true},{specializationRebuild:true},{equipmentJourney:true},{masteryJourney:true},{a633Career:false},{clubRevisit:false}]){
   expect(()=>new CandidateCareer(new MemoryAuthority(),true,true,incExtension('phase2-200',2,'rpg3'),true,false,{...base,...conflict})).toThrow();
 }
 const target={rivalName:'Mia & Leo',ordinaryName:'Mia & Leo',champion:false,live:true};
 const warmup=sportingWarmup(start.save.delta,start.save.rpg!,target,'balanced','right','a633-v2',3)!;
 expect(warmup.setup).toMatchObject({premiumJourneyV1:3,a633CareerV1:2,economyPilotV1:1});
 expect(sportingWarmup(start.save.delta,start.save.rpg!,target,'balanced','right','a633-v2',true)).toBeUndefined();
 expect(await g.write(start,{type:'prepare',args:[false,'balanced',undefined,false,'Mia & Leo'],courtSideV1:'right'})).toBe('applied');
 const reserved=await g.open(now),setup=preparedLiveSetup(reserved.save.delta,reserved.save.rpg!)!;
 expect(setup).toEqual(warmup.setup);
 expect(validStaminaCareerSetup({...setup,equipmentJourneyV1:1},CONVERGENCE_SCALE)).toBe(false);
 expect(await g.write(reserved,{type:'canonical'})).toBe('rejected');
 const rec=new LiveMatchRecorder(setup,CONVERGENCE_SCALE);
 while(!rec.finished){const p=rec.newPoint();while(!p.result&&rec.withinBudget(p))p.step(null);rec.complete(p);}
 const signed=rec.build();
 expect(signed.kernelVersion).toBe(D23_VISION_JOURNEY_KERNEL);
 expect(verifyLiveRecord(signed).ok).toBe(true);
 expect(verifyLiveRecord({...signed,kernelVersion:D23_PREMIUM_SPORTING_JOURNEY_KERNEL}).ok).toBe(false);
 expect(await g.write(reserved,{type:'checkpoint',checkpoint:rec.checkpoint(),finished:signed})).toBe('applied');
 const claims=await Promise.all([g.settle(signed,reserved.save.reservation!),g.settle(signed,reserved.save.reservation!)]);
 expect(claims.map(c=>c.status).sort()).toEqual(['applied','duplicate']);
 const settled=await make(a).open(now);
 expect(settled.save.delta.matchSeq).toBe(1);
 expect(settled.save.result).toMatchObject({source:'live',receipt:{matchId:signed.matchId}});
 expect((await a.claim(signed.slot))?.state).toBe('applied');
 expect(settled.save.delta.archive).not.toHaveProperty('cashCommissionV1');
 await expect(old(a).open(now)).rejects.toThrow();
 await expect(make(a,true).open(now)).rejects.toThrow();
},30000);
