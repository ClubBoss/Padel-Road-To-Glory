import { describe, expect, it } from 'vitest';
import { CONTROL_RACKET_V2, POWER_RACKET_V2, POWER_RACKET_V1, racketVariantDelta, type LiveRacketVariantV1 } from '../bplus/racketChoiceV1';
import { advanceBall } from './ball';
import { stageSetup } from './careerSetup';
import { PracticePoint, RACKET_D23_RPG_V4, RACKET_D23_RPG_V5, STEP, type Aim } from './simulation';
import { CONVERGENCE_SCALE, setupBuilds, validHeroMasterySetup, validLiveRacketVariantSetup } from './sportingSetup';

const policy = { version: 1, far: ['all_rounder','all_rounder'] } as const;
const compare = (scenario: 'prep_attack' | 'glass', model: LiveRacketVariantV1,
  aim?: Aim, legacy = false) => {
  const setup = stageSetup('early').setup;
  const [hero, partner, first, second] = setup.athletes;
  const d = racketVariantDelta(model);
  const ordinary = {
    ...setup, heroMasteryV1: legacy ? 5 as const : 6 as const, racketVariantV1: model,
    opponentPolicyV1:policy, progression:{angle:false,endurance:0},
    athletes: [{...hero,effective:{...hero.effective,power:hero.effective.power+d.power/100,
      control:hero.effective.control+d.control/100}}, partner, first, second] as const
  };
  expect(validHeroMasterySetup(ordinary,CONVERGENCE_SCALE)).toBe(true);
  expect(validLiveRacketVariantSetup(ordinary,CONVERGENCE_SCALE)).toBe(!legacy || model === POWER_RACKET_V1);
  const builds = setupBuilds(ordinary,CONVERGENCE_SCALE);
  const p = new PracticePoint(scenario,16,setup.styles,builds,'near',undefined,
    legacy ? RACKET_D23_RPG_V4 : RACKET_D23_RPG_V5,undefined,policy);
  for (let i=0; i<600 && !p.result; i++) {
    const start = p.events.length;
    p.step(null,aim,aim ? {held:true} : undefined);
    const contact = p.events.slice(start).find(e=>e.kind==='stroke'&&e.actor==='alex');
    if (contact?.kind !== 'stroke' || !contact.target) continue;
    // Continue this actual emitted flight without a simulated receiver intercepting it.
    const flight = {...p.ball};
    let floor: {x:number;z:number} | undefined;
    for (let ticks=1; ticks<=300; ticks++) {
      const result = advanceBall(flight,STEP,c=>{ if(c.surface==='floor'&&c.team==='far') floor={x:c.x,z:c.z}; });
      if (floor) return {contact,ticks,error:Math.hypot(floor.x-contact.target.x,floor.z-contact.target.z)};
      if (result) break;
    }
    throw new Error('No legal far-side first bounce');
  }
  throw new Error('No Alex contact');
};
describe('C2 one fixed local racket contrast',()=>{
  it('Power produces a materially quicker prepared overhead, without replacing the stroke',()=>{
    const power = compare('prep_attack',POWER_RACKET_V2), control = compare('prep_attack',CONTROL_RACKET_V2);
    expect(power.contact).toMatchObject({action:'smash', tick:control.contact.tick, preparation:1});
    expect(control.contact.action).toBe('smash');
    expect(power.contact.speed-control.contact.speed).toBeGreaterThanOrEqual(0.8);
    expect(power.ticks).toBeLessThan(control.ticks);
    if (process.env.PADEL_PILOT_READOUT) console.info('C2 overhead', {power:power.contact.speed, control:control.contact.speed, powerTicks:power.ticks, controlTicks:control.ticks});
  });
  it('Control lands meaningfully closer to the same held aim after glass, preserving Manual finesse',()=>{
    const held = {x:0.15,y:0.70};
    const power = compare('glass',POWER_RACKET_V2,held), control = compare('glass',CONTROL_RACKET_V2,held);
    expect(control.contact).toMatchObject({action:'glass_recover_fh',offGlass:true,requested:'finesse',resolved:'finesse',
      target:power.contact.target,tick:power.contact.tick});
    expect(power.contact).toMatchObject({requested:'finesse',resolved:'finesse'});
    expect(power.error-control.error).toBeGreaterThanOrEqual(0.12);
    if (process.env.PADEL_PILOT_READOUT) console.info('C2 glass', {control:control.error,power:power.error});
  });
  it('keeps an already issued Power v1 racket unchanged under v5',()=>{
    expect(compare('prep_attack',POWER_RACKET_V1)).toEqual(compare('prep_attack',POWER_RACKET_V1,undefined,true));
    expect(compare('glass',POWER_RACKET_V1,{x:0.15,y:0.70})).toEqual(compare('glass',POWER_RACKET_V1,{x:0.15,y:0.70},true));
  });
  it('does not add the model-specific execution property to v4',()=>{
    const held = {x:0.15,y:0.70};
    expect(compare('glass',POWER_RACKET_V2,held,true).error-compare('glass',CONTROL_RACKET_V2,held,true).error).toBeLessThan(0.05);
  });
});
