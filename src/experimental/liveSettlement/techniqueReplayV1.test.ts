import { expect, it } from 'vitest';
import { stageSetup } from '../livePractice/careerSetup';
import { INTEGRATED_RPG_V5 } from '../livePractice/heroMasteryV1';
import { CONVERGENCE_SCALE, validStaminaCareerSetup, type SportingSetup } from '../livePractice/sportingSetup';
import { PracticePoint, RACKET_D23_STAMINA_CAREER } from '../livePractice/simulation';
import { D23_TECHNIQUES_CAREER_KERNEL, D23_STAMINA_CAREER_KERNEL, isStaminaCareerRecord, LiveMatchRecorder, verifyLiveRecord } from './record';

const base: SportingSetup = { ...stageSetup('early').setup, staminaCareerV1:1,heroMasteryV1:INTEGRATED_RPG_V5,
  opponentPolicyV1:{version:1,far:['all_rounder','all_rounder']},progression:{endurance:0,angle:false} };
const empty: SportingSetup = {...base,techniqueLoadoutV1:{profile:'ordinary-techniques-v1',active:[]}};
const flat: SportingSetup = {...empty,techniqueLoadoutV1:{profile:'ordinary-techniques-v1', active:[{id:'flat_drive',tier:1}]}};

it('rejects copied, malformed, and inconsistent loadouts on sporting boundaries',()=>{
  expect(validStaminaCareerSetup(flat,CONVERGENCE_SCALE)).toBe(true);
  for(const patch of [{a633CareerV1:1},{flatDrivePilotV1:1},{champion:true},{staminaCareerV1:undefined},
    {techniqueLoadoutV1:undefined},{rivalName:'unrecognized'},{progression:{endurance:0,angle:true}},
    {techniqueLoadoutV1:{profile:'ordinary-techniques-v1',active:[{id:'soft_angle',tier:2}]}},
    {techniqueLoadoutV1:{profile:'ordinary-techniques-v1',active:[{id:'bogus',tier:1}]}},
    {techniqueLoadoutV1:{profile:'ordinary-techniques-v1',active:[{id:'net_rush',tier:1},{id:'flat_drive',tier:1}]}},
    {techniqueLoadoutV1:{profile:'ordinary-techniques-v1',active:['flat_drive','glass_counter','overhead_finish','patient_bandeja'].map(id=>({id,tier:1}))}},
  ]) {
    const malformed = {...flat,...patch} as SportingSetup;
    expect(validStaminaCareerSetup(malformed,CONVERGENCE_SCALE)).toBe(false);
    expect(()=>new LiveMatchRecorder(malformed,CONVERGENCE_SCALE)).toThrow();
  }
  const p=new LiveMatchRecorder(flat,CONVERGENCE_SCALE).newPoint();
  expect(()=>new PracticePoint('serve',p.seed,p.styles,p.builds,'near',p.serve,RACKET_D23_STAMINA_CAREER,
    undefined,p.opponentPolicyV1,p.unifiedStaminaV1)).toThrow();
});

it('binds the dedicated replay identity and leaves old events exactly unchanged with no new active techniques',()=>{
  const run=(setup:SportingSetup)=>{
    const rec=new LiveMatchRecorder(setup,CONVERGENCE_SCALE),events: unknown[]=[];
    while(!rec.finished){
      const p=rec.newPoint();
      while(!p.result&&rec.withinBudget(p))p.step(null);
      rec.complete(p);
      events.push(p.events);
    }
    return {r:rec.build(),events};
  };
  const x=run(base),y=run(empty);
  expect(x.events).toEqual(y.events);
  expect(x.r.outcome).toEqual(y.r.outcome);
  expect(y.r.kernelVersion).toBe(D23_TECHNIQUES_CAREER_KERNEL);
  expect(isStaminaCareerRecord(y.r)).toBe(true);
  expect(verifyLiveRecord(y.r)).toMatchObject({ok:true});
  expect(verifyLiveRecord(x.r)).toMatchObject({ok:true});
  expect(verifyLiveRecord({...y.r,kernelVersion:D23_STAMINA_CAREER_KERNEL})).toMatchObject({ok:false,reason:'kernel_mismatch'});
  expect(verifyLiveRecord({...x.r,kernelVersion:D23_TECHNIQUES_CAREER_KERNEL})).toMatchObject({ok:false,reason:'kernel_mismatch'});
  expect(verifyLiveRecord({...x.r,techniqueLoadoutV1:empty.techniqueLoadoutV1})).toMatchObject({ok:false,reason:'unsupported_version'});
});
