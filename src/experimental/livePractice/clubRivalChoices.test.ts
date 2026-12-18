import { describe, expect, it } from 'vitest';
import { stageSetup } from './careerSetup';
import { LiveMatchRecorder } from '../liveSettlement/record';
import { CONVERGENCE_SCALE, setupBuilds } from './sportingSetup';
import { DEFAULT_SEED, PracticePoint, RACKET_CONVERGENCE_V1, type ScenarioId, type PracticeEvent } from './simulation';

const setup = stageSetup('early').setup;
const builds = setupBuilds(setup, CONVERGENCE_SCALE);
const styles = {near:'balanced',far:'balanced'} as const;
type Stroke = Extract<PracticeEvent, {kind:'stroke'}>;
function run(scenario: ScenarioId, choice?: 'lift', held = false) {
  const p = new PracticePoint(scenario, DEFAULT_SEED, styles, builds, 'far', undefined, RACKET_CONVERGENCE_V1, choice);
  const first = (near: boolean) => p.events.find((e): e is Stroke => e.kind === 'stroke' &&
    ((e.actor === 'alex' || e.actor === 'mateo') === near));
  while (!p.result && p.tick < 1200 && !first(true)) {
    const aim = held && first(false) ? {x:.38,y:-.68} : null;
    p.step(null, aim, aim ? {held:true} : undefined);
  }
  return {p,far:first(false),near:first(true)};
}
describe('detached remembered rival choices', () => {
  it('requires a different actual legal response: low stretched return vs overhead from the same initial far contact', () => {
    const usual = run('wide'), lift = run('wide','lift');
    const same = ({actor, tick, x, y, z, incoming, reach}: Stroke) => ({actor, tick, x, y, z, incoming, reach});
    expect(same(usual.far!)).toEqual(same(lift.far!));
    expect(usual.far).toMatchObject({tick:93,action:'backhand'});
    expect(lift.far).toMatchObject({tick:93,action:'lob'});
    expect(usual.near).toMatchObject({actor:'mateo',action:'forehand'});
    expect(lift.near).toMatchObject({actor:'mateo',action:'bandeja'});
    expect(lift.near!.tick - usual.near!.tick).toBeGreaterThanOrEqual(24);
    expect(lift.near!.y - usual.near!.y).toBeGreaterThan(1);
    expect(lift.near!.z - usual.near!.z).toBeGreaterThan(1);
  });

  it.each(['glass','high'] as const)('leaves the mandatory %s response and next contact identical', scenario => {
    const usual = run(scenario), lift = run(scenario,'lift');
    expect(lift.p.events).toEqual(usual.p.events);
    expect(lift.p.result).toEqual(usual.p.result);
    if (scenario === 'glass') expect(lift.far?.offGlass).toBe(true);
    else expect(lift.far?.action).toBe('smash');
  });

  it('preserves the actual Alex held aim when mandatory glass recovery brings the next ball to Alex', () => {
    const usual = run('glass',undefined,true), lift = run('glass','lift',true);
    expect(lift.near).toMatchObject({actor:'alex',requested:'pressure',resolved:'pressure'});
    expect(lift.near).toEqual(usual.near);
  });

  it('cannot be used by the official recorder or an existing standard replay', () => {
    const rec = new LiveMatchRecorder(setup, CONVERGENCE_SCALE);
    const ordinary = rec.newPoint();
    const foreign = new PracticePoint(ordinary.scenario, ordinary.seed, ordinary.styles, ordinary.builds,
      ordinary.receiver, ordinary.serve, ordinary.racketVersion, 'lift');
    expect(rec.owns(ordinary)).toBe(true);
    expect(rec.owns(foreign)).toBe(false);
    expect(() => foreign.replayData()).toThrow(/no standard replay/);
    expect(ordinary.replayData()).not.toHaveProperty('clubRivalReply');
  });
});
