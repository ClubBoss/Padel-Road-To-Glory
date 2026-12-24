import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { expect,it } from 'vitest';
import { MemoryAuthority } from '../liveSettlement/authority';
import { CandidateCareer } from '../liveSettlement/candidateCareer';
import { CANDIDATE_SLOT } from '../liveSettlement/candidateSave';
import { incExtension } from '../incrementalV02/extension';
import { preparedLiveSetup } from '../liveSettlement/deltaAdapter';
import { CONVERGENCE_SCALE,executionForSetup,setupBuilds } from '../livePractice/sportingSetup';
import { sportingWarmup,sportingWarmupPoint,sportingWarmupRally,sportingTechniqueDrills } from '../livePractice/sportingWarmup';
import { PracticePoint,RACKET_MANUAL_CATALOGUE_CAREER_V1 as V5,RACKET_SPORTING_CHOICE_CAREER_V1 as V6,RACKET_D23_STAMINA_A633_TECHNIQUES_V2 as OLD } from '../livePractice/simulation';
import { playAuthoredContact,flatDriveContact,type AuthoredContact } from '../livePractice/ordinaryTechniqueContactFixture';
import { fullStamina } from '../livePractice/unifiedStamina';
import { createKitFitting,kitFittingSlots } from '../waveX2/kitFitting';
import { sportingKitWarmup,compareSportingKitContacts } from '../waveX2/kitWarmup';

const make=(authority:MemoryAuthority,roles=false,version:5|6=5)=>new CandidateCareer(authority,true,true,incExtension('phase2-200',2,'rpg3'),true,false,{
 integratedRpgV1:true,integratedDepthPilot:true,staminaCareer:true,crownMastery:true,equipmentMastery:true,outfitStyles:true,outfitPacing:true,
 techniqueMastery:true,athleteDevelopment:3,clubRevisit:true,economyPilot:true,incremental3:true,a633Career:2,premiumJourney:3,controlJourney:true,
 visionLongTerm:7,rankedRosterPolicy:2,partnerGrowthV1:1,upgradeTarget:2,manualServiceCareer:version,regionalRotationV1:1,...(roles?{racketRolesV1:1 as const}:{})});
const target=(rivalName:string)=>({rivalName,ordinaryName:rivalName,champion:false,live:true});
it.each([5,6] as const)('legal serve practice agrees with the actual frozen V%i ordinary match setup, without saving',async(version)=>{
 const versionedKernel=version===6?V6:V5;
 const authority=new MemoryAuthority(),g=make(authority,true,version),fresh=await g.open(1796800400000);
 const {delta,rpg,manualServiceCareerV1}=fresh.save;
 expect(manualServiceCareerV1).toBe(version);
 const t=target('Mia & Leo');
 const old=sportingWarmup(delta,rpg!,t,'balanced','right','a633-v2',3,true)!;
 const load=sportingWarmup(delta,rpg!,t,'balanced','right','a633-v2',3,true,version)!;
 expect(executionForSetup(old.setup,CONVERGENCE_SCALE)).toBe(OLD);
 expect(executionForSetup(load.setup,CONVERGENCE_SCALE)).toBe(versionedKernel);
 expect(sportingWarmup(delta,rpg!,{...t,champion:true},'balanced','right','a633-v2',3,true,version)).toBeUndefined();
 expect(sportingWarmup(delta,rpg!,t,'balanced','right','a633',3,true,version)).toBeUndefined();
 expect((await g.open()).row.payload).toBe(fresh.row.payload);
 expect(await g.write(fresh,{type:'prepare',args:[false,'balanced',undefined,false,t.rivalName],courtSideV1:'right'})).toBe('applied');
 const actual=preparedLiveSetup((await g.open()).save.delta,rpg)!;
 expect(load.setup).toEqual(actual);
 const rally=sportingWarmupRally(load,'reach',0);
 expect(rally.serve).toBeTruthy();
 const practice=sportingWarmupPoint(load,'reach',0);
 const reference=new PracticePoint('serve',rally.seed,actual.styles,setupBuilds(actual,CONVERGENCE_SCALE),'near',rally.serve,versionedKernel,undefined,actual.opponentPolicyV1,fullStamina());
 for(const p of [practice,reference])while(!p.result&&p.tick<1800)p.step(null);
 expect(practice.events).toEqual(reference.events);
 expect(practice.result).toEqual(reference.result);
 expect(()=>sportingWarmupPoint(load,'coverage')).toThrow();
 expect((await g.open()).save.delta.matchSeq).toBe(0);
});

it.skipIf(!process.env.PADEL_V5_WARMUP_B80)('earned II techniques and owned fitting use exact same legal V5 contact behavior; no claims or saves',async()=>{
 const bytes=readFileSync(process.env.PADEL_V5_WARMUP_B80!);
 expect(createHash('sha256').update(bytes).digest('hex')).toBe('5599cf308c3049cbf4170c4736374f82c9516d7709fba1851353731edf4c9a48');
 const source=JSON.parse(bytes.toString('utf8'));
 expect(source.claims).toHaveLength(5);
 const authority=new MemoryAuthority(); await authority.adopt(CANDIDATE_SLOT,source.row.payload);
 const g=make(authority),earned=await g.open();
 const {delta,rpg}=earned.save;
 expect(delta.matchSeq).toBe(80);expect(earned.save.manualServiceCareerV1).toBe(5);
 const rival='Bruno & Alba',t={...target(rival),live:false,postCrownOrdinaryLive:true as const};
 const w=sportingWarmup(delta,rpg!,t,'balanced','right','a633-v2',3,true,5)!;
 expect(w.setup.techniqueLoadoutV1?.active).toEqual([{id:'flat_drive',tier:2},{id:'overhead_finish',tier:2}]);
 const drills=sportingTechniqueDrills(w);expect(drills.map(d=>d.feed)).toEqual(['reach','reach']);
 for(const d of drills)expect(sportingWarmupPoint(d.loaded,d.feed).racketVersion).toBe(V5);
 const alt=kitFittingSlots(delta).find(s=>s.models.length)!;
 const fitting=createKitFitting(delta,{[alt.slot]:alt.models[0]})!;
 const comparison=sportingKitWarmup(delta,rpg!,t,'balanced','right',fitting,'a633-v2',3,true,5)!;
 expect(comparison.worn.setup).toEqual(w.setup);
 expect(comparison.proposed.setup.unifiedKitV1).not.toEqual(w.setup.unifiedKitV1);
 expect(comparison.proposed.setup.manualServiceCareerV1).toBe(5);
 expect(()=>compareSportingKitContacts(comparison)).not.toThrow();
 expect((await g.open()).row.payload).toBe(earned.row.payload);
 expect(await g.write(earned,{type:'prepare',args:[false,'balanced',undefined,false,rival],postCrownLive:true,courtSideV1:'right'})).toBe('applied');
 const actual=preparedLiveSetup((await g.open()).save.delta,rpg)!;
 expect(w.setup).toEqual(actual);
 const deep:AuthoredContact={...flatDriveContact,places:[{x:-2,z:7.67},flatDriveContact.places[1],flatDriveContact.places[2],flatDriveContact.places[3]],ball:{...flatDriveContact.ball,z:7.5}};
 const overhead:AuthoredContact={seed:16,action:'bandeja',ball:{x:-.76,y:1.89,z:3.45,vx:-.8,vy:-1.25,vz:9,hitter:'far',bounced:false,offGlass:false},places:[{x:-.85,z:3.76},{x:2.3,z:4.7},{x:-2.8,z:-5},{x:-.95,z:-5.2}]};
 const manual={explicit:true as const,aim:{x:.82,y:-.82}};
 const lob={explicit:true as const,aim:{x:.82,y:.82}};
 for(const [fixture,id] of [[deep,'flat_drive'],[overhead,'overhead_finish']] as const){
   const run=(load:typeof w,input=manual)=>{const h=load.builds.alex!;return playAuthoredContact({...fixture,power:h.power,agility:h.agility,control:h.control},executionForSetup(load.setup,CONVERGENCE_SCALE)!,{progression:h.progression,techniqueLoadoutV1:h.techniqueLoadoutV1},input)};
   const reference={...w,setup:actual,builds:setupBuilds(actual,CONVERGENCE_SCALE)};
   const matched=run(w);expect(matched).toEqual(run(reference));expect(matched.own.technique).toBe(id);
   const fallback=run(w,lob);expect(fallback).toEqual(run(reference,lob));expect(fallback.own.technique).toBeUndefined();
   process.stdout.write('V5_WARMUP_MATCHED '+JSON.stringify({id,aim:matched.own.target,speed:matched.own.speed,action:matched.own.action,fallback:fallback.own.resolved})+'\n');
 }
 expect((await g.open()).save.delta.matchSeq).toBe(80);
});
