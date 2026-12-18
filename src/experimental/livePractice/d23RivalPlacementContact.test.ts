import { describe, expect, it } from 'vitest';
import { stageSetup } from './careerSetup';
import { physicalBuildsV1 } from './physicalV1';
import type { OpponentProfileId } from './opponentPolicyV1';
import {
  PracticePoint, RACKET_CONVERGENCE_V1, RACKET_D23_RIVAL_PLACEMENT_V1, replayPoint, type PracticeEvent,
} from './simulation';

function coverage(profile?: OpponentProfileId) {
  const point = new PracticePoint('coverage',3,{near:'balanced',far:'balanced'},{},'far',undefined,
    profile ? RACKET_D23_RIVAL_PLACEMENT_V1 : RACKET_CONVERGENCE_V1,undefined,
    profile ? {version:1,far:[profile,profile]} : undefined);
  while (!point.result && point.tick < 740) point.step(null);
  return point;
}

describe('D23 rival-only placement in the actual 2×2 engine', () => {
  it('uses the same far volley and reach with distinct lawful landings and near responders', () => {
    const front = coverage('net_attacker'), deep = coverage('power_finisher');
    const before = (p: PracticePoint) => p.events.filter(e => e.tick < 630);
    expect(before(front)).toEqual(before(deep));
    expect(before(front)).toEqual(before(coverage()));
    const strike = (p: PracticePoint) => p.events.find(
      (e): e is Extract<PracticeEvent,{kind:'stroke'}> => e.kind === 'stroke' && e.tick === 630)!;
    const a = strike(front), b = strike(deep);
    expect(a).toMatchObject({actor:'mia',action:'volley_bh',target:{z:3.7}});
    expect(b).toMatchObject({actor:'mia',action:'volley_bh',target:{z:8.72}});
    for (const key of ['tick','x','y','z','reach','incoming','stretch','preparation','recoveryTicks','offGlass'] as const)
      expect(a[key]).toBe(b[key]);

    // The first event of either kind must be the actual first bounce, not a later rally's bounce.
    const next = (p: PracticePoint) => p.events.filter(
      e => e.tick > 630 && (e.kind === 'surface' || e.kind === 'stroke'));
    const short = next(front)[0]!, longer = next(deep)[0]!;
    expect(short).toMatchObject({kind:'surface',tick:663,surface:'floor',team:'near'});
    expect(longer).toMatchObject({kind:'surface',tick:663,surface:'floor',team:'near'});
    if (short.kind !== 'surface' || longer.kind !== 'surface') throw Error('expected actual first bounces');
    expect(longer.z - short.z).toBeGreaterThan(4.5);
    expect(next(front).find(e => e.kind === 'stroke')).toMatchObject({actor:'alex'});
    expect(next(deep).find(e => e.kind === 'stroke')).toMatchObject({actor:'mateo'});
    expect(replayPoint(front.replayData()).replayData()).toEqual(front.replayData());
    expect(replayPoint(deep.replayData()).replayData()).toEqual(deep.replayData());
  });

  it('keeps the all-rounder identical to unmarked convergence and refuses the wrong point identity', () => {
    const base = coverage(), passive = coverage('all_rounder');
    expect(passive.events).toEqual(base.events);
    expect(passive.inputs).toEqual(base.inputs);
    expect(passive.ball).toEqual(base.ball);
    expect(passive.result).toEqual(base.result);
    expect(Object.hasOwn(base.replayData(),'opponentPolicyV1')).toBe(false);
    const replay = passive.replayData();
    expect(() => replayPoint({...replay,racketVersion:RACKET_CONVERGENCE_V1})).toThrow('Opponent policy kernel mismatch');
    expect(() => replayPoint({...replay,opponentPolicyV1:undefined})).toThrow('Unsupported opponent policy point');
  });

  it('preserves near Manual contact and the old legacy learned-angle behavior without implicit hero-only policy', () => {
    const setup = stageSetup('intermediate').setup;
    const b = physicalBuildsV1(setup);
    const run = (newKernel: boolean, pressure: boolean) => {
      const p = new PracticePoint('coverage',65,setup.styles,{...b,alex:{...b.alex!,progression:{angle:true,endurance:0}}},'near',
        undefined,newKernel ? RACKET_D23_RIVAL_PLACEMENT_V1 : RACKET_CONVERGENCE_V1,undefined,
        newKernel ? {version:1,far:['all_rounder','all_rounder']} : undefined);
      while (!p.result && p.tick < 560) {
        if (pressure && p.tick >= 501 && p.tick <= 530) p.step(null,{x:.76,y:-.24},{held:true});
        else p.step(null);
      }
      return p;
    };
    for (const manual of [true,false]) {
      const base = run(false,manual), variant = run(true,manual);
      expect(variant.events).toEqual(base.events);
      expect(variant.inputs).toEqual(base.inputs);
      expect(variant.events).toContainEqual(expect.objectContaining(manual ?
        {kind:'stroke',actor:'alex',requested:'pressure',resolved:'pressure'} :
        {kind:'stroke',actor:'alex',softAngle:expect.any(Object)}));
    }
  });
});
