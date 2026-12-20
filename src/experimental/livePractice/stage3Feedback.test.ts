import { ordinaryCourtVenue } from './ordinaryCourtVenue';
import { stageSetup } from './careerSetup';
import { describe, expect, it } from 'vitest';
import { practiceFrame } from './practiceFrame';
import { LocomotionTracker, resolveAll } from './locomotion';
import { PracticePoint } from './simulation';
import type { PadelSpritePack } from '../integratedMatch/spriteAtlas';

const stubBank = new Proxy({}, {
  get: () => ({ frames: [], status: 'registered', contactProgress: 0.46, wristArcRad: 0.1 }),
});
const stubPack = {
  ready: true,
  alexByJersey: { starter: { navy: stubBank } },
  mateo: stubBank,
  mia: stubBank,
  leo: stubBank,
  nora: stubBank,
  sam: stubBank,
} as unknown as PadelSpritePack;

describe('Stage 3 settled-point athletic celebration & defeat poses', () => {
  it('assigns celebrate to winning pair and defeat to losing pair after a real scored rally point', () => {
    const point = new PracticePoint('reach');
    for (let i = 0; i < 600 && !point.result; i++) point.step(null);
    expect(point.result).toBeDefined();
    expect(point.result!.reason).not.toBe('service_fault');
    for (const a of point.athletes) a.stroke = null;
    const tracker = new LocomotionTracker(true, true, true);

    const frame = practiceFrame(point, 1, stubPack, [], 'en', resolveAll(tracker, point), [], 'landing', undefined, 'premium-v1');
    expect(frame.actors.every(a => a.action !== 'celebrate' && a.action !== 'defeat')).toBe(true);
    const scoped = practiceFrame(point, 1, stubPack, [], 'en', resolveAll(tracker, point), [], 'landing', undefined, 'premium-v1', false, false, false, false, false, true);
    const winner = point.result!.winner;
    for (const actor of scoped.actors) {
      expect(actor.action).toBe(actor.team === winner ? 'celebrate' : 'defeat');
    }
  });

  it('does not trigger celebration poses on a service fault', () => {
    const point = new PracticePoint('reach');
    for (let i = 0; i < 90 && point.ready; i++) point.step(null);
    for (const a of point.athletes) a.stroke = null;
    point.result = { winner: 'far', reason: 'service_fault' };
    const tracker = new LocomotionTracker(true, true, true);

    const frame = practiceFrame(point, 1, stubPack, [], 'en', resolveAll(tracker, point), [], 'landing', undefined, 'premium-v1', false, false, false, false, false, true);
    expect(frame.actors.every((a) => a.action !== 'celebrate' && a.action !== 'defeat')).toBe(true);
  });
});

it('admits only a literal ordinary Clubhouse pair for new per-frame court effects', () => {
  const setup = {...stageSetup('early').setup, frontierIndex:0, rivalName:'Mia & Leo', champion:false};
  expect(ordinaryCourtVenue(true,setup)).toEqual({frontierIndex:0});
  expect(ordinaryCourtVenue(false,setup)).toBeUndefined();
  expect(ordinaryCourtVenue(true,{...setup,champion:true})).toBeUndefined();
  expect(ordinaryCourtVenue(true,{...setup,rivalName:'Inez & Dani'})).toBeUndefined();
  expect(ordinaryCourtVenue(true,{...setup,frontierIndex:1})).toBeUndefined();
});

it('projects a chosen name and tint to the original hero on Court without changing motion, gear or game data', () => {
  const point = new PracticePoint('reach');
  const motion = resolveAll(new LocomotionTracker(true,true,true), point);
  const frame = (identity?:{name?:string;kitColor?:'tide'|'original'}) => practiceFrame(point, 1, stubPack, [], 'en',
    motion, [], 'landing', undefined, 'premium-v1', false, false, false, false, false, true, identity);
  const replay = JSON.stringify(point.replayData());
  const base = frame(), chosen=frame({name:'Nina',kitColor:'tide'});
  const [hero,...other] = chosen.actors;
  expect(hero).toEqual({...base.actors[0],displayName:'Nina',customizedHeroName:true,heroKitColor:'tide'});
  expect(other).toEqual(base.actors.slice(1));
  expect(frame({kitColor:'original'})).toEqual(base);
  expect(JSON.stringify(point.replayData())).toBe(replay);
});
