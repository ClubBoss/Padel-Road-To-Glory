import {it,expect} from 'vitest';
import {MemoryAuthority} from '../liveSettlement/authority';
import {CandidateCareer} from '../liveSettlement/candidateCareer';
import {incExtension} from '../incrementalV02/extension';
import {CANDIDATE_SLOT} from '../liveSettlement/candidateSave';
import {preparedLiveSetup} from '../liveSettlement/deltaAdapter';
import {validStaminaCareerSetup,executionForSetup,CONVERGENCE_SCALE} from '../livePractice/sportingSetup';
const now=1796800400000;
const common={integratedRpgV1:true,integratedDepthPilot:true,staminaCareer:true,crownMastery:true,equipmentMastery:true,outfitStyles:true,outfitPacing:true,techniqueMastery:true,athleteDevelopment:3 as const,clubRevisit:true,economyPilot:true,incremental3:true,cashCommission:true};
const all={...common,premiumJourney:2 as const,a633Career:2 as const,duplicateFocus:true,equipmentJourney:true,specializationRebuild:true,masteryJourney:true};
const make=(a:MemoryAuthority,options=all)=>new CandidateCareer(a,true,true,incExtension('phase2-200',2,'rpg3'),true,false,options);
it('fences all-in state from each standalone control and freezes ordinary v2 with both equipment and mastery markers',async()=>{
 const a=new MemoryAuthority(),g=make(a),fresh=await g.open(now);
 expect(fresh.save).toMatchObject({premiumJourneyV1:2,unifiedA633V1:2,equipmentJourneyV1:1,specializationRebuildV1:1,premiumMasteryJourneyV1:1});
 for(const options of [
 {...common,premiumJourney:true,specializationRebuild:true},
 {...common,premiumJourney:true,duplicateFocus:true,equipmentJourney:true},
 {...common,premiumJourney:2 as const,a633Career:2 as const},
 {...common,premiumJourney:true}]) {
 const b=new MemoryAuthority(),prior=new CandidateCareer(b,true,true,incExtension('phase2-200',2,'rpg3'),true,false,options);
 const old=await prior.open(now);
 await expect(make(b).open(now)).rejects.toThrow();
 expect((await b.read(CANDIDATE_SLOT))?.payload).toBe(old.row.payload);
 await expect(new CandidateCareer(a,true,true,incExtension('phase2-200',2,'rpg3'),true,false,options).open(now)).rejects.toThrow();
 }
 expect(()=>make(a,{...all,masteryJourney:false})).toThrow();
 expect(()=>make(a,{...all,equipmentJourney:false})).toThrow();
 expect(()=>make(a,{...all,specializationRebuild:false})).toThrow();
 expect(await g.write(fresh,{type:'prepare',args:[false,'balanced']})).toBe('applied');
 const reserved=await g.open(now),setup=preparedLiveSetup(reserved.save.delta,reserved.save.rpg!)!;
 expect(setup).toMatchObject({premiumMasteryJourneyV1:1,premiumJourneyV1:2,a633CareerV1:2,equipmentJourneyV1:1});
 expect(executionForSetup(setup,CONVERGENCE_SCALE)).toBe('racket-d23-rpg-stamina-a633-techniques-2');
 for(const patch of [{premiumMasteryJourneyV1:undefined},{equipmentJourneyV1:undefined},{a633CareerV1:1 as const},{champion:true},{premiumJourneyV1:1 as const}]){
 expect(validStaminaCareerSetup({...setup,...patch},CONVERGENCE_SCALE)).toBe(false);
 }
 expect(await g.write(reserved,{type:'canonical'})).toBe('rejected');
});

it('isolates Premium Control from direct Mastery but freezes the identical legal sporting setup',async()=>{
 const a=new MemoryAuthority(),b=new MemoryAuthority();
 const direct=make(a),assisted=new CandidateCareer(b,true,true,incExtension('phase2-200',2,'rpg3'),true,false,{...all,controlJourney:true});
 const start=await direct.open(now),help=await assisted.open(now);
 expect(help.save.premiumControlJourneyV1).toBe(1);
 await expect(make(b).open(now)).rejects.toThrow();
 const other=new CandidateCareer(a,true,true,incExtension('phase2-200',2,'rpg3'),true,false,{...all,controlJourney:true});
 await expect(other.open(now)).rejects.toThrow();
 expect(await direct.write(start,{type:'prepare',args:[false,'balanced']})).toBe('applied');
 expect(await assisted.write(help,{type:'prepare',args:[false,'balanced']})).toBe('applied');
 const d=await direct.open(now),s=await assisted.open(now);
 expect(preparedLiveSetup(d.save.delta,d.save.rpg!)).toEqual(preparedLiveSetup(s.save.delta,s.save.rpg!));
 expect(()=>new CandidateCareer(a,true,true,incExtension('phase2-200',2,'rpg3'),true,false,{...all,masteryJourney:false,controlJourney:true})).toThrow();
});

it('isolates no-Focus Sporting Control from direct Sporting and all-in Control without changing match setup',async()=>{
 const directOptions={...common,premiumJourney:2 as const,a633Career:2 as const};
 const options={...directOptions,controlJourney:true};
 const a=new MemoryAuthority(),b=new MemoryAuthority(),c=new MemoryAuthority();
 const make=(db:MemoryAuthority,o:ConstructorParameters<typeof CandidateCareer>[6])=>new CandidateCareer(db,true,true,incExtension('phase2-200',2,'rpg3'),true,false,o);
 const direct=make(a,directOptions),help=make(b,options),old=make(c,{...all,controlJourney:true});
 const first=await direct.open(now),fresh=await help.open(now),oldRow=await old.open(now);
 expect(fresh.save).toMatchObject({premiumControlJourneyV1:1,premiumJourneyV1:2,clubRevisitV1:1});
 for(const k of ['equipmentJourneyV1','specializationRebuildV1','premiumMasteryJourneyV1'])expect(fresh.save).not.toHaveProperty(k);
 expect(fresh.save.delta.archive?.duplicateFocusV1).toBeUndefined();
 expect(fresh.save.delta.archive?.cashCommissionV1).toBe(1);
 for(const [db,o,row] of [[a,options,first.row],[b,directOptions,fresh.row],[c,options,oldRow.row],[b,{...all,controlJourney:true},fresh.row]] as const){
   await expect(make(db,o).open(now)).rejects.toThrow();
   expect((await db.read(CANDIDATE_SLOT))?.payload).toBe(row.payload);
 }
 for(const patch of [{premiumJourney:false},{cashCommission:false},{duplicateFocus:true},{equipmentJourney:true},{specializationRebuild:true}])
  expect(()=>make(b,{...options,...patch})).toThrow();
 expect(await direct.write(first,{type:'prepare',args:[false,'balanced']})).toBe('applied');
 expect(await help.write(fresh,{type:'prepare',args:[false,'balanced']})).toBe('applied');
 const d=await direct.open(now),s=await help.open(now);
 const setup=preparedLiveSetup(s.save.delta,s.save.rpg!)!;
 expect(setup).toEqual(preparedLiveSetup(d.save.delta,d.save.rpg!));
 expect(setup).toMatchObject({premiumJourneyV1:2,a633CareerV1:2});
 expect(setup).not.toHaveProperty('premiumMasteryJourneyV1');
 expect(validStaminaCareerSetup(setup,CONVERGENCE_SCALE)).toBe(true);
 expect(await help.write(s,{type:'canonical'})).toBe('rejected');
});
