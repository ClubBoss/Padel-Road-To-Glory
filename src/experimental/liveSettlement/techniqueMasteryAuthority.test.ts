import { writeFileSync } from 'node:fs';
import { expect,it } from 'vitest';
import { availableSp, creditSet, freshRpg, learnTechniqueV1, techniqueEquippedCountV1,
  toggleTechniqueV1, type RpgState } from '../../lib/legacies/progression';
import { TECHNIQUE_PROFILE_V1 } from '../athleteMastery9/techniqueRegistryV1';
import { techniqueMasteryEnabled } from '../athleteMastery9/techniqueMasteryFlag';
import { incExtension } from '../incrementalV02/extension';
import { CONVERGENCE_SCALE } from '../livePractice/sportingSetup';
import { MemoryAuthority } from './authority';
import type { ClaimRow } from './claims';
import { CandidateCareer, type CandidateSnapshot } from './candidateCareer';
import { CANDIDATE_SLOT, decodeCandidate, encodeCandidate, validRpg } from './candidateSave';
import { preparedLiveSetup } from './deltaAdapter';
import { LiveMatchRecorder, verifyLiveRecord } from './record';

const ext=incExtension('phase2-200',2);
const career=(authority:MemoryAuthority,enabled:boolean)=>new CandidateCareer(authority,true,true,ext,true,false,{
  integratedRpgV1:true,integratedDepthPilot:true,staminaCareer:true,crownMastery:true,techniqueMastery:enabled,
});
const decode=(payload:string,on:boolean)=>decodeCandidate(payload,true,true,false,false,false,false,false,false,on);

it('keeps the new exact route fresh-only, loopback and mutually exclusive',async()=>{
  const search='closedAlpha1=1&career8=1&world7=1&staminaCareer1=1&careerMastery1=1&techniqueMastery1=1';
  const enabled=(q:string,host='127.0.0.1')=>techniqueMasteryEnabled('/playtest',host,new URLSearchParams(q));
  expect(enabled(search)).toBe(true);
  for(const q of [search+'&flatDrive1=1',search+'&equipment-mastery=1',search+'&techniqueMastery1=1',
    search.replace('techniqueMastery1=1','techniqueMastery1=0'),search.replace('&techniqueMastery1=1','')])expect(enabled(q)).toBe(false);
  expect(enabled(search,'padel.example')).toBe(false);
  const normalStore=new MemoryAuthority(), normal=career(normalStore,false);
  const before=await normal.open(1796800400000);
  expect(await normal.write(before,{type:'learn-technique-v1',id:'flat_drive'})).toBe('rejected');
  expect(decode(before.row.payload,true)).toBeNull();
  await expect(career(normalStore,true).open()).rejects.toThrow();
  const pilotStore=new MemoryAuthority(), opened=await career(pilotStore,true).open(1796800400000);
  expect(opened.save.rpg?.techniqueProfileV1).toBe(TECHNIQUE_PROFILE_V1);
  expect(decode(opened.row.payload,true)).not.toBeNull();
  expect(decode(opened.row.payload,false)).toBeNull();
  expect(decodeCandidate(opened.row.payload,true,true,false,false,false,false,false,true)).toBeNull();
  const changed={...opened.save,rpg:{...opened.save.rpg!,learnedTechniqueIdsV1:['flat_drive'] as const}};
  expect(decode(encodeCandidate(changed),true)).toBeNull();
});

it('one capped point budget includes both legacy and versioned techniques without losing knowledge',()=>{
  // Controlled accounting only; the signed fixture below proves actual acquisition.
  let r:RpgState=Array.from({length:16},(_,i)=>i).reduce((x,i)=>creditSet(x,{id:i.toString(16).padStart(14,'0'),won:true}),freshRpg());
  r={...r,techniqueProfileV1:TECHNIQUE_PROFILE_V1,techniqueOrdinaryMatch:r.earnedSets[0],effort:{power:90,control:90,agility:90,endurance:90}};
  const total=availableSp(r);
  for (const id of ['soft_angle','net_rush','flat_drive'] as const)r=toggleTechniqueV1(learnTechniqueV1(r,id),id);
  expect(techniqueEquippedCountV1(r)).toBe(3);
  expect(availableSp(r)).toBe(total-3);
  expect(validRpg(r)).toBe(true);
  expect(learnTechniqueV1(r,'reset_lob')).toBe(r);
  expect(toggleTechniqueV1(r,'patient_bandeja')).toBe(r);
  const learned=learnTechniqueV1(r,'glass_counter');
  expect(toggleTechniqueV1(learned,'glass_counter')).toBe(learned);
  const changed=toggleTechniqueV1(toggleTechniqueV1(learned,'net_rush'),'glass_counter');
  expect(changed.learnedNetRush).toBe(true);
  expect(availableSp(changed)).toBe(total-3);
  expect(validRpg(changed)).toBe(true);
});

it('binds a real ordinary witness and one earned point into a frozen named Live setup',async()=>{
  const store=new MemoryAuthority(), game=career(store,true),claims:ClaimRow[]=[];
  let current=await game.open(1796800400000);
  expect(await game.write(current,{type:'learn-technique-v1',id:'flat_drive'})).toBe('rejected');
  const settle=async (before:CandidateSnapshot, expectedActive:unknown[])=>{
    expect(await game.write(before,{type:'prepare',args:[false,'balanced']})).toBe('applied');
    const reserved=await game.open();
    const setup=preparedLiveSetup(reserved.save.delta,reserved.save.rpg)!;
    expect(setup).toMatchObject({techniqueLoadoutV1:{profile:TECHNIQUE_PROFILE_V1,active:expectedActive}});
    expect(await game.write(reserved,{type:'toggle-technique-v1',id:'flat_drive'})).toBe('rejected');
    expect(await game.write(reserved,{type:'canonical'})).toBe('rejected');
    const recorder=new LiveMatchRecorder(setup,CONVERGENCE_SCALE);
    while(!recorder.finished){
      const point=recorder.newPoint();
      while(!point.result&&recorder.withinBudget(point))point.step(null);
      recorder.complete(point);
    }
    const record=recorder.build();
    expect(verifyLiveRecord(record)).toMatchObject({ok:true});
    expect(await game.write(reserved,{type:'checkpoint',checkpoint:recorder.checkpoint(),finished:record})).toBe('applied');
    expect(await game.settle(record,reserved.save.reservation!)).toMatchObject({status:'applied'});
    expect(await game.settle(record,reserved.save.reservation!)).toMatchObject({status:'duplicate'});
    const claim=await store.claim(record.slot);
    if(claim)claims.push(claim);
    return {after:await game.open(),id:record.matchId};
  };
  let first:string|undefined;
  for(let i=0;i<4;i++){
    const settled=await settle(current,[]);
    first??=settled.id;
    current=settled.after;
    expect(current.save.rpg?.techniqueOrdinaryMatch).toBe(first);
  }
  // One earned career; keep gear, rival and side constant. An equally
  // priced Air route reaches an actual frozen ordinary setup, not just labels.
  const airStore=new MemoryAuthority();
  await airStore.adopt(CANDIDATE_SLOT,current.row.payload);
  const air=career(airStore,true);
  for(const action of [{type:'allocate',axis:'agility'},{type:'allocate',axis:'agility'},
    {type:'learn-technique-v1',id:'net_rush'},{type:'toggle-technique-v1',id:'net_rush'}] as const)
    expect(await air.write(await air.open(),action)).toBe('applied');
  const equippedAir=await air.open();
  expect(await air.write(equippedAir,{type:'prepare',args:[false,'balanced']})).toBe('applied');
  const airPrepared=await air.open();
  const airSetup=preparedLiveSetup(airPrepared.save.delta,airPrepared.save.rpg)!;
  expect(airSetup.techniqueLoadoutV1?.active).toEqual([{id:'net_rush',tier:1}]);

  for(let i=0;i<2;i++){
    expect(await game.write(current,{type:'allocate',axis:'power'})).toBe('applied');
    current=await game.open();
  }
  const before=availableSp(current.save.rpg!);
  if(process.env.PADEL_TECHNIQUE_QA_ROW)writeFileSync(process.env.PADEL_TECHNIQUE_QA_ROW,
    JSON.stringify({row:current.row,claims,witness:{ordinaryMatch:first,seq:current.save.delta.matchSeq,availableSp:before}}),{flag:'wx'});
  expect(await game.write(current,{type:'learn-technique-v1',id:'flat_drive'})).toBe('applied');
  current=await game.open();
  expect(availableSp(current.save.rpg!)).toBe(before);
  expect(await game.write(current,{type:'toggle-technique-v1',id:'flat_drive'})).toBe('applied');
  current=await game.open();
  expect(availableSp(current.save.rpg!)).toBe(before-1);
  expect(availableSp(current.save.rpg!)).toBe(availableSp(equippedAir.save.rpg!));
  expect(current.save.delta.archive?.equipped).toEqual(equippedAir.save.delta.archive?.equipped);
  const settled=await settle(current,[{id:'flat_drive',tier:1}]);
  const fireSetup=settled.after.save.result?.source==='live'?settled.after.save.result.record.setup:undefined;
  expect(fireSetup?.rivalName).toBe(airSetup.rivalName);
  expect(fireSetup?.courtSideV1).toBe(airSetup.courtSideV1);
  expect(fireSetup!.athletes[0]!.effective.power).toBeGreaterThan(airSetup.athletes[0]!.effective.power);
  expect(fireSetup!.athletes[0]!.effective.agility).toBeLessThan(airSetup.athletes[0]!.effective.agility);
  expect(settled.after.save.rpg?.techniqueOrdinaryMatch).toBe(first);
  expect(await game.write(settled.after,{type:'toggle-technique-v1',id:'flat_drive'})).toBe('applied');
  const refunded=await game.open();
  expect(refunded.save.rpg?.learnedTechniqueIdsV1).toEqual(['flat_drive']);
  expect(availableSp(refunded.save.rpg!)).toBe(availableSp(settled.after.save.rpg!)+1);
  expect(refunded.save.rpg?.ranks).toEqual(settled.after.save.rpg?.ranks);
},25000);
