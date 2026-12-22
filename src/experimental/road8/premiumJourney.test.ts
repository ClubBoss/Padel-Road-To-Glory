import {expect,it} from 'vitest';
import { MemoryAuthority } from '../liveSettlement/authority';
import { CandidateCareer } from '../liveSettlement/candidateCareer';
import { incExtension } from '../incrementalV02/extension';
import {preparedLiveSetup} from '../liveSettlement/deltaAdapter';
import {executionForSetup,validStaminaCareerSetup,CONVERGENCE_SCALE} from '../livePractice/sportingSetup';
import { CANDIDATE_SLOT } from '../liveSettlement/candidateSave';
const now=1796800400000;
const base={integratedRpgV1:true,integratedDepthPilot:true,staminaCareer:true,crownMastery:true,equipmentMastery:true,outfitStyles:true,outfitPacing:true,
 techniqueMastery:true,athleteDevelopment:3 as const};
const make=(a:MemoryAuthority,mode:'combined'|'commission'|'revisit'|'ordinary')=>{
 const economy=mode==='combined'||mode==='commission';
 return new CandidateCareer(a,true,true,incExtension('phase2-200',2,economy?'rpg3':false),true,false,{
  ...base,clubRevisit:mode==='combined'||mode==='revisit',economyPilot:economy,incremental3:economy,cashCommission:economy,premiumJourney:mode==='combined'
 });
};
it('requires the explicit combined profile, fresh rows and standalone saves are mutually isolated',async()=>{
 const a=new MemoryAuthority(),g=make(a,'combined'),fresh=await g.open(now);
 expect(fresh.save).toMatchObject({clubRevisitV1:1,premiumJourneyV1:1,economyPilotV1:1,cashCommissionV1:1});
 expect(fresh.save.delta.archive).toMatchObject({cashCommissionV1:1,incremental3V1:1,economyPilotV1:1});
 for(const mode of ['commission','revisit','ordinary'] as const){
  await expect(make(a,mode).open(now)).rejects.toThrow();
  const b=new MemoryAuthority(),prior=await make(b,mode).open(now);
  await expect(make(b,'combined').open(now)).rejects.toThrow();
  expect((await b.read(CANDIDATE_SLOT))?.payload).toBe(prior.row.payload);
 }
 expect((await g.open(now)).row.payload).toBe(fresh.row.payload);
});
it('rejects implicit combined construction and conflicting experimental authority',()=>{
 const a=new MemoryAuthority(),ext=incExtension('phase2-200',2,'rpg3');
 const both={...base,economyPilot:true,incremental3:true,cashCommission:true,clubRevisit:true};
 expect(()=>new CandidateCareer(a,true,true,ext,true,false,both)).toThrow();
 for(const change of [{cashCommission:false},{clubRevisit:false},{duplicateFocus:true},{a633Career:true},{economyChallenger:true}]){
  expect(()=>new CandidateCareer(a,true,true,ext,true,false,{...both,premiumJourney:true,...change})).toThrow();
 }
});

it('isolates Sporting Journey v2 from Premium Journey, A633 and ordinary controls and admits fresh ordinary Live',async()=>{
 const a=new MemoryAuthority();
 const g=new CandidateCareer(a,true,true,incExtension('phase2-200',2,'rpg3'),true,false,{
 ...base,clubRevisit:true,economyPilot:true,incremental3:true,cashCommission:true,premiumJourney:2,a633Career:2
 });
 const fresh=await g.open(now);
 expect(fresh.save).toMatchObject({premiumJourneyV1:2,clubRevisitV1:1,unifiedA633V1:2,cashCommissionV1:1});
 for(const mode of ['combined','commission','revisit','ordinary'] as const)await expect(make(a,mode).open(now)).rejects.toThrow();
 const standalone=new CandidateCareer(a,true,true,incExtension('phase2-200',2),true,false,{...base,a633Career:2});
 await expect(standalone.open(now)).rejects.toThrow();
 expect(await g.write(fresh,{type:'prepare',args:[false,'balanced']})).toBe('applied');
 const reserved=await g.open(now);
 expect(reserved.save.delta.draft).toMatchObject({premiumJourneyV1:2,a633CareerV1:2,staminaCareerV1:1});
 expect(reserved.save.delta.draft?.clubRevisitV1).toBeUndefined();
 const setup=preparedLiveSetup(reserved.save.delta,reserved.save.rpg!)!;
 expect(executionForSetup(setup,CONVERGENCE_SCALE)).toBe('racket-d23-rpg-stamina-a633-techniques-2');
 for(const patch of [{premiumJourneyV1:undefined},{premiumJourneyV1:1 as const},{economyPilotV1:undefined},{a633CareerV1:1 as const},{champion:true},{staminaCareerV1:undefined}]){
  expect(validStaminaCareerSetup({...setup,...patch},CONVERGENCE_SCALE)).toBe(false);
 }
 const old=new MemoryAuthority(),control=await make(old,'combined').open(now);
 const mixed=new CandidateCareer(old,true,true,incExtension('phase2-200',2,'rpg3'),true,false,{...base,clubRevisit:true,economyPilot:true,incremental3:true,cashCommission:true,premiumJourney:2,a633Career:2});
 await expect(mixed.open(now)).rejects.toThrow();
 expect((await old.read(CANDIDATE_SLOT))?.payload).toBe(control.row.payload);
 expect(await g.write(reserved,{type:'canonical'})).toBe('rejected');
});
