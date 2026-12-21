import { writeFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { availableSp, flatDriveAccess } from '../../lib/legacies/progression';
import { flatDrivePilotEnabled } from '../athleteMastery9/flatDriveFlag';
import { CONVERGENCE_SCALE } from '../livePractice/sportingSetup';
import { incExtension } from '../incrementalV02/extension';
import { MemoryAuthority } from './authority';
import { CandidateCareer } from './candidateCareer';
import { decodeCandidate } from './candidateSave';
import { preparedLiveSetup } from './deltaAdapter';
import { LiveMatchRecorder, verifyLiveRecord } from './record';

const ext=incExtension('phase2-200',2);
const career=(store:MemoryAuthority,flatDrivePilot:boolean)=>new CandidateCareer(store,true,true,ext,true,false,{
  integratedRpgV1:true,integratedDepthPilot:true,staminaCareer:true,crownMastery:true,flatDrivePilot,
});
const launch='closedAlpha1=1&career8=1&world7=1&staminaCareer1=1&careerMastery1=1&flatDrive1=1';
const name='flatDrivePilotV1';
it('admits only the exact fresh loopback profile',async()=>{
  const yes=(q:string,host='127.0.0.1')=>flatDrivePilotEnabled('/playtest',host,new URLSearchParams(q));
  expect(yes(launch)).toBe(true);
  for(const x of ['',launch.replace('&flatDrive1=1',''),launch.replace('flatDrive1=1','flatDrive1=0'),
    launch+'&flatDrive1=1',launch+'&a633Career1=1',launch+'&equipment-mastery=1']) expect(yes(x)).toBe(false);
  expect(yes(launch,'padel.example')).toBe(false);
  const store=new MemoryAuthority(), ordinary=career(store,false);
  const opened=await ordinary.open(1796800400000);
  expect(opened.save.rpg?.flatDrivePilotV1).toBeUndefined();
  expect(await ordinary.write(opened,{type:'learn-flat-drive'})).toBe('rejected');
  await expect(career(store,true).open()).rejects.toThrow();
  const marked=await career(new MemoryAuthority(),true).open(1796800400000);
  expect(marked.save.rpg?.flatDrivePilotV1).toBe(1);
  expect(decodeCandidate(marked.row.payload,true,true)).toBeNull();
  expect(decodeCandidate(marked.row.payload,true,true,false,false,false,false,false,true)).not.toBeNull();
});

it('requires a signed ordinary result plus permanent Power, learns free, reserves one real point, and freezes writes',async()=>{
  const game=career(new MemoryAuthority(),true);
  let live=await game.open(1796800400000);
  expect(await game.write(live,{type:'learn-flat-drive'})).toBe('rejected');
  let first:string|undefined;
  for(let i=0;i<4;i++){
    expect(await game.write(live,{type:'prepare',args:[false,'balanced']})).toBe('applied');
    const pending=await game.open();
    expect(await game.write(pending,{type:'learn-flat-drive'})).toBe('rejected');
    const setup=preparedLiveSetup(pending.save.delta,pending.save.rpg)!;
    expect(setup).toMatchObject({[name]:1});
    expect(setup.progression).not.toHaveProperty('flatDrive');
    const recorder=new LiveMatchRecorder(setup,CONVERGENCE_SCALE);
    while(!recorder.finished){
      const point=recorder.newPoint();
      while(!point.result && recorder.withinBudget(point))point.step(null);
      recorder.complete(point);
    }
    const record=recorder.build();
    expect(verifyLiveRecord(record)).toMatchObject({ok:true});
    expect(await game.write(pending,{type:'checkpoint',checkpoint:recorder.checkpoint(),finished:record})).toBe('applied');
    expect(await game.settle(record,pending.save.reservation!)).toMatchObject({status:'applied'});
    first??=record.matchId;
    live=await game.open();
    expect(live.save.rpg?.flatDriveOrdinaryMatch).toBe(first);
  }
  expect(flatDriveAccess(live.save.rpg!)).toBe(false);
  for(let i=0;i<2;i++){
    expect(await game.write(live,{type:'allocate',axis:'power'})).toBe('applied');
    live=await game.open();
  }
  const budget=availableSp(live.save.rpg!);
  expect(budget).toBeGreaterThan(0);
  expect(flatDriveAccess(live.save.rpg!)).toBe(true);
  // Disposable, already settle-verified browser fixture only when a new path was explicitly chosen.
  if(process.env.PADEL_FLAT_DRIVE_QA_ROW) writeFileSync(process.env.PADEL_FLAT_DRIVE_QA_ROW,
    JSON.stringify({row:live.row,claims:[],witness:{flatDriveOrdinaryMatch:first,seq:live.save.delta.matchSeq,budget}}),{flag:'wx'});
  expect(await game.write(live,{type:'toggle-flat-drive'})).toBe('rejected');
  expect(await game.write(live,{type:'learn-flat-drive'})).toBe('applied');
  live=await game.open();
  expect(availableSp(live.save.rpg!)).toBe(budget);
  expect(await game.write(live,{type:'toggle-flat-drive'})).toBe('applied');
  live=await game.open();
  expect(availableSp(live.save.rpg!)).toBe(budget-1);
  expect(await game.write(live,{type:'prepare',args:[false,'balanced']})).toBe('applied');
  const reserved=await game.open();
  expect(preparedLiveSetup(reserved.save.delta,reserved.save.rpg)).toMatchObject({[name]:1,progression:{flatDrive:1}});
  expect(await game.write(reserved,{type:'toggle-flat-drive'})).toBe('rejected');
  expect(await game.write(reserved,{type:'canonical'})).toBe('rejected');
  expect(await game.write(reserved,{type:'discard'})).toBe('applied');
  expect(await game.write(await game.open(),{type:'toggle-flat-drive'})).toBe('applied');
  const refunded=await game.open();
  expect(refunded.save.rpg?.learnedFlatDrive).toBe(true);
  expect(availableSp(refunded.save.rpg!)).toBe(budget);
},15000);
