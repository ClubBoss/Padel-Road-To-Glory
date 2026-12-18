import {describe,expect,it} from 'vitest';
import {appliedSoftAngle} from './clubhouseLiveCue';
import {stageSetup} from './careerSetup';
import {physicalBuildsV1} from './physicalV1';
import {PracticePoint,RACKET_CONVERGENCE_V1,RACKET_D23_HERO_SOFT_ANGLE_V1,replayPoint} from './simulation';

// Deterministic court-engine feeds from the verified historical A1 comparison.
// Not a diary of career attempts; no save, settlement or reward is involved.
const contact = (seed: number, tick: number, angle: boolean, input: 'auto'|'movement'|'pressure'|'lob'|'racket-tap' = 'auto',
  version = RACKET_D23_HERO_SOFT_ANGLE_V1 as typeof RACKET_D23_HERO_SOFT_ANGLE_V1 | typeof RACKET_CONVERGENCE_V1) => {
  const setup = stageSetup('intermediate').setup;
  const b = physicalBuildsV1(setup);
  const point = new PracticePoint('coverage',seed,setup.styles,{...b,alex:{...b.alex!,progression:{angle,endurance:0}}},'near',undefined,version);
  while (!point.result && point.tick < tick+40) {
    if (point.tick >= 501 && point.tick <= 530 && (input === 'pressure' || input === 'lob')) {
      point.step(null,{ x:.76, y:input === 'pressure' ? -.24 : .8 },{held:true});
    } else if (input === 'racket-tap' && point.tick === tick-6) {
      point.step(null,null,{held:false,swing:null});
      expect(point.athletes[0]?.stroke).toMatchObject({explicit:true, impact:tick});
    } else {
      point.step(input === 'movement' && point.tick === tick-1 ? {x:0,z:0} : null);
    }
  }
  return point;
};

describe('D23 ordinary-first contact in the actual 2×2 court engine',()=>{
  it('applies a real useful Auto volley and preserves the same shared prefix',()=>{
    const current = contact(65,520,true);
    const base = contact(65,520,false);
    const pick = current.events.find(appliedSoftAngle);
    expect(pick).toMatchObject({actor:'alex',tick:520,target:{x:expect.any(Number)},softAngle:{fromDepth:3.7}});
    expect(current.events.filter(e=>e.tick<520)).toEqual(base.events.filter(e=>e.tick<520));
    expect(current.events.some(e=>e.kind==='stroke' && e.actor==='leo' && e.tick>520)).toBe(true); // not a guaranteed winner
    expect(replayPoint(current.replayData()).replayData()).toEqual(current.replayData());
  });

  it('refuses a shorter volley with no better return envelope',()=>{
    const current = contact(128,639,true), ordinary=contact(128,639,false);
    expect(current.events).toEqual(ordinary.events);
    expect(current.events.some(appliedSoftAngle)).toBe(false);
    expect(contact(128,639,true,'auto',RACKET_CONVERGENCE_V1).events.some(appliedSoftAngle)).toBe(true);
  });

  it.each(['movement','pressure','lob','racket-tap'] as const)('does not replace %s Manual intent',input=>{
    const current=contact(65,520,true,input), ordinary=contact(65,520,false,input);
    expect(current.events).toEqual(ordinary.events);
    expect(current.events.some(appliedSoftAngle)).toBe(false);
    expect(current.inputs).toEqual(ordinary.inputs);
    if(input==='racket-tap') expect(current.inputs.some(i=>i.racket?.swing===null)).toBe(true);
    if(input==='pressure') expect(current.events.some(e=>e.kind==='stroke' && e.actor==='alex' && e.requested==='pressure' && e.resolved==='pressure')).toBe(true);
    if(input==='lob') expect(current.events.some(e=>e.kind==='stroke' && e.actor==='alex' && e.action==='lob')).toBe(true);
  });
});
