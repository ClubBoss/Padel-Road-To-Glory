import { expect, it } from 'vitest';
import { stageSetup } from '../livePractice/careerSetup';
import { INTEGRATED_RPG_V5 } from '../livePractice/heroMasteryV1';
import { CONVERGENCE_SCALE, validStaminaCareerSetup } from '../livePractice/sportingSetup';
import { PracticePoint, RACKET_D23_STAMINA_CAREER } from '../livePractice/simulation';
import { D23_FLAT_DRIVE_CAREER_KERNEL, D23_STAMINA_CAREER_KERNEL, isStaminaCareerRecord, LiveMatchRecorder, verifyLiveRecord } from './record';

const base = { ...stageSetup('early').setup, staminaCareerV1: 1 as const, heroMasteryV1: INTEGRATED_RPG_V5,
  opponentPolicyV1: { version: 1 as const, far: ['all_rounder', 'all_rounder'] as const },
  progression: { endurance: 0, angle: false } };
const pilot = { ...base, flatDrivePilotV1: 1 as const };
const equipped = { ...pilot, progression: { ...pilot.progression, flatDrive: 1 as const } };

it('fails closed on Flat Drive without an exact ordinary Unified Stamina pilot marker', () => {
  expect(validStaminaCareerSetup(pilot,CONVERGENCE_SCALE)).toBe(true);
  expect(validStaminaCareerSetup(equipped,CONVERGENCE_SCALE)).toBe(true);
  const { flatDrivePilotV1: _, ...markerless } = equipped;
  for (const setup of [markerless, {...equipped,flatDrivePilotV1:undefined},
    {...equipped,progression:{...equipped.progression,flatDrive:undefined}},
    {...equipped,a633CareerV1:1 as const},{...equipped,a633CareerV1:undefined},
    {...equipped,staminaCareerV1:undefined},{...equipped,champion:true},{...equipped,opponentPolicyV1:undefined}]) {
    expect(validStaminaCareerSetup(setup,CONVERGENCE_SCALE)).toBe(false);
    expect(()=>new LiveMatchRecorder(setup,CONVERGENCE_SCALE)).toThrow();
  }
  const p = new LiveMatchRecorder(equipped,CONVERGENCE_SCALE).newPoint();
  expect(()=>new PracticePoint('serve',p.seed,p.styles,p.builds,'near',p.serve,
    RACKET_D23_STAMINA_CAREER,undefined,p.opponentPolicyV1,p.unifiedStaminaV1)).toThrow();
});

it('binds the new replay version both ways and preserves ordinary replay events when off', () => {
  const run = (setup:typeof base) => {
    const recorder = new LiveMatchRecorder(setup,CONVERGENCE_SCALE);
    const events: unknown[] = [];
    while (!recorder.finished) {
      const p = recorder.newPoint();
      while(!p.result && recorder.withinBudget(p)) p.step(null);
      recorder.complete(p);
      events.push(p.events);
    }
    return { record:recorder.build(),events };
  };
  const ordinary = run(base), off = run(pilot), on = run(equipped);
  expect(off.events).toEqual(ordinary.events);
  expect(off.record.outcome).toEqual(ordinary.record.outcome);
  expect(ordinary.record.kernelVersion).toBe(D23_STAMINA_CAREER_KERNEL);
  for (const {record} of [on,off]) {
    expect(record.kernelVersion).toBe(D23_FLAT_DRIVE_CAREER_KERNEL);
    expect(isStaminaCareerRecord(record)).toBe(true);
    expect(verifyLiveRecord(record)).toMatchObject({ok:true});
    expect(verifyLiveRecord({...record,kernelVersion:D23_STAMINA_CAREER_KERNEL})).toMatchObject({ok:false,reason:'kernel_mismatch'});
  }
  expect(verifyLiveRecord({...ordinary.record,kernelVersion:D23_FLAT_DRIVE_CAREER_KERNEL})).toMatchObject({ok:false,reason:'kernel_mismatch'});
  expect(verifyLiveRecord(ordinary.record)).toMatchObject({ok:true});
});
