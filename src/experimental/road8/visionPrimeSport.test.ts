import {it,expect} from 'vitest';
import {MemoryAuthority} from '../liveSettlement/authority';
import {CandidateCareer} from '../liveSettlement/candidateCareer';
import {incExtension} from '../incrementalV02/extension';
import {preparedLiveSetup} from '../liveSettlement/deltaAdapter';
import {D23_VISION_PRIME_KERNEL, D23_VISION_PRIME_PHYSICAL_KERNEL, D23_VISION_JOURNEY_KERNEL, LiveMatchRecorder,verifyLiveRecord} from '../liveSettlement/record';
import {CONVERGENCE_SCALE,setupBuilds} from '../livePractice/sportingSetup';
import {primeProjection,primeThreshold} from '../longTerm/athletePrime';
import {freshRpg} from '../../lib/legacies/progression';
import {longTermEnabled} from '../longTerm/flag';
const base={integratedRpgV1:true,integratedDepthPilot:true,staminaCareer:true,crownMastery:true,equipmentMastery:true,outfitStyles:true,outfitPacing:true,
 techniqueMastery:true,athleteDevelopment:3 as const,clubRevisit:true,economyPilot:true,incremental3:true,a633Career:2 as const,premiumJourney:3 as const,controlJourney:true};
const make=(a:MemoryAuthority,version:boolean|2|3)=>new CandidateCareer(a,true,true,incExtension('phase2-200',2,'rpg3'),true,false,{...base,visionLongTerm:version});
it.each([2,3] as const)('separates Prime profile %i and signs/reloads ordinary Live with original no-Prime early strength',async version=>{
 const a=new MemoryAuthority(),g=make(a,version);
 const initial=await g.open(1796800400000);
 expect(initial.save.visionLongTermV1).toBe(version);
 await expect(make(a,version===2?3:2).open()).rejects.toThrow();
 await expect(make(a,true).open()).rejects.toThrow();
 expect(await make(a,true).reset(initial.row.rev,1796800400000)).toBe('rejected');
 expect(await g.write(initial,{type:'prepare',args:[false,'balanced',undefined,false,'Mia & Leo']})).toBe('applied');
 const reserved=await g.open(),setup=preparedLiveSetup(reserved.save.delta,reserved.save.rpg)!;
 expect(setup.primeSportV1).toBe(version===3?2:1);
 expect(setup.primeFormV1).toEqual({power:0,agility:0,control:0});
 const {primeSportV1:_,...draft}=reserved.save.delta.draft!;
 const control=preparedLiveSetup({...reserved.save.delta,draft},reserved.save.rpg)!;
 expect(setupBuilds(setup,CONVERGENCE_SCALE)).toEqual(setupBuilds(control,CONVERGENCE_SCALE));
 const rec=new LiveMatchRecorder(setup,CONVERGENCE_SCALE);
 while(!rec.finished){const p=rec.newPoint();while(!p.result&&rec.withinBudget(p))p.step(null);rec.complete(p);}
 const signed=rec.build();
 expect(signed.kernelVersion).toBe(version===3?D23_VISION_PRIME_PHYSICAL_KERNEL:D23_VISION_PRIME_KERNEL);
 expect(verifyLiveRecord(signed).ok).toBe(true);
 expect(verifyLiveRecord({...signed,kernelVersion:D23_VISION_JOURNEY_KERNEL}).ok).toBe(false);
 expect(verifyLiveRecord({...signed,kernelVersion:version===3?D23_VISION_PRIME_KERNEL:D23_VISION_PRIME_PHYSICAL_KERNEL}).ok).toBe(false);
 expect(await g.write(reserved,{type:'checkpoint',checkpoint:rec.checkpoint(),finished:signed})).toBe('applied');
 expect((await g.settle(signed,reserved.save.reservation!)).status).toBe('applied');
 expect((await make(a,version).open()).save.delta.matchSeq).toBe(1);
 await expect(make(a,true).open()).rejects.toThrow();
});
it('uses bounded earned XP form only; never modifies ranks, points, or E',()=>{
 const rpg={...freshRpg(),athleteDevelopmentV1:3 as const,xp:primeThreshold(40),ranks:{power:4,agility:3,control:4,endurance:0}};
 const p=primeProjection(rpg,{power:30,agility:30,control:30});
 expect(p.level).toBe(40);
 expect(p.form.power).toBeGreaterThan(p.form.agility);
 expect(p.total).toEqual(p.form);
 expect(p.training).toEqual({power:0,agility:0,control:0});
 expect(Object.values(p.form).every(v=>v<2)).toBe(true);
 expect(longTermEnabled(new URLSearchParams('visionLongTerm1=2&premiumJourney1=3&premiumVisionControl1=1&assistedManual1=1'))).toBe(true);
});
