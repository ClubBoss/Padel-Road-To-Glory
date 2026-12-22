import {expect,it} from 'vitest';
import {MemoryAuthority} from '../liveSettlement/authority';
import {CandidateCareer} from '../liveSettlement/candidateCareer';
import {CANDIDATE_SLOT} from '../liveSettlement/candidateSave';
import {incExtension} from '../incrementalV02/extension';
const now=1796800400000;
const base={integratedRpgV1:true,integratedDepthPilot:true,staminaCareer:true,crownMastery:true,equipmentMastery:true,outfitStyles:true,outfitPacing:true,techniqueMastery:true,athleteDevelopment:3 as const};
type Mode='combined'|'premium'|'commission'|'focus'|'ordinary';
const make=(a:MemoryAuthority,mode:Mode)=>{
  const economy=mode!=='ordinary';
  return new CandidateCareer(a,true,true,incExtension('phase2-200',2,economy?'rpg3':false),true,false,{
    ...base,economyPilot:economy,incremental3:economy,cashCommission:['combined','premium','commission'].includes(mode),
    duplicateFocus:mode==='combined'||mode==='focus',clubRevisit:mode==='combined'||mode==='premium',
    premiumJourney:mode==='combined'||mode==='premium',equipmentJourney:mode==='combined'});
};
it('keeps every existing TEST and ordinary save isolated from the new exact profile',async()=>{
  const a=new MemoryAuthority(),g=make(a,'combined'),fresh=await g.open(now);
  expect(fresh.save).toMatchObject({equipmentJourneyV1:1,premiumJourneyV1:1,clubRevisitV1:1,cashCommissionV1:1,duplicateFocusV1:1});
  expect(fresh.save.delta.archive).toMatchObject({equipmentJourneyV1:1,cashCommissionV1:1,duplicateFocusV1:1,incremental3V1:1});
  for(const mode of ['premium','commission','focus','ordinary'] as const){
    await expect(make(a,mode).open(now)).rejects.toThrow();
    const other=new MemoryAuthority(),prior=await make(other,mode).open(now);
    await expect(make(other,'combined').open(now)).rejects.toThrow();
    expect((await other.read(CANDIDATE_SLOT))?.payload).toBe(prior.row.payload);
  }
  expect((await g.open(now)).row.payload).toBe(fresh.row.payload);
});
it('fails closed on absent, incomplete, old or incompatible combination',()=>{
  const both={...base,economyPilot:true,incremental3:true,cashCommission:true,duplicateFocus:true,clubRevisit:true,premiumJourney:true,equipmentJourney:true};
  const a=new MemoryAuthority(),ext=incExtension('phase2-200',2,'rpg3');
  for(const change of [{equipmentJourney:false},{premiumJourney:false},{duplicateFocus:false},{cashCommission:false},{a633Career:true}]){
    expect(()=>new CandidateCareer(a,true,true,ext,true,false,{...both,...change})).toThrow();
  }
});
