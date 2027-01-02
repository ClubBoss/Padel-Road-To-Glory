import { describe, expect, it } from 'vitest';
import { firstPracticeContact, heldAimLane, manualContactReadout, manualPressureResolutionReadout, observedCourtRival, partnerLandingReadout, practiceTechniqueContact } from './courtContactReadout';
import { flatDriveContact, playAuthoredContact } from './ordinaryTechniqueContactFixture';
import { academyShotFeed, advanceAcademyShot } from './academyShotMastery';
import { shotDrillSetup } from './shotDrillSetup';
import { PracticePoint, replayPoint, RACKET_COORDINATION_V1, RACKET_D23_STAMINA_A633_TECHNIQUES, type PracticeEvent } from './simulation';

const shot = {
  kind: 'stroke', actor: 'alex', tick: 10, action: 'volley_fh', x: 0, y: 1, z: 2,
  reach: 1, stretch: .5, offGlass: false, speed: 20, incoming: 12,
  requested: 'pressure', resolved: 'placed', target: { x: 2, z: -4 },
} as const satisfies PracticeEvent;
const aimedShot = { ...shot, resolved: 'pressure' } as const;
const bounce = { kind: 'surface', surface: 'floor', team: 'far', tick: 22, x: 2.3, y: 0, z: -4.4 } as const satisfies PracticeEvent;
const net = { ...bounce, surface: 'net', tick: 15 } as const satisfies PracticeEvent;
const reply = { ...shot, actor: 'leo', z: -2, tick: 20, requested: undefined, resolved: undefined } as const satisfies PracticeEvent;
const serve = { kind: 'serve', actor: 'alex', tick: 9, attempt: 1, deuce: true, x: 0, y: 1, z: 8, speed: 12 } as const satisfies PracticeEvent;
const miss = { kind: 'whiff', actor: 'alex', tick: 8, reason: 'unreachable' } as const satisfies PracticeEvent;

describe('Court contact readout', () => {
  it('names the requested side during a held aim without claiming a landed shot', () => {
    expect(heldAimLane(-.8)).toBe('left');
    expect(heldAimLane(.8)).toBe('right');
    expect(heldAimLane(0)).toBe('middle');
  });

  it('reads the shot that came out, including a downgrade and measured pace', () => {
    expect(manualContactReadout(shot, true)).toBe('Placed volley · 72 km/h');
    expect(manualContactReadout({ ...shot, action: 'bandeja', resolved: 'pressure' }, true)).toBe('Bandeja · 72 km/h');
    expect(manualContactReadout(shot, false)).toBeUndefined();
    expect(manualContactReadout({ ...shot, incoming: 0 }, true)).toBeUndefined();
    expect(manualContactReadout({ ...shot, actor: 'mateo' }, true)).toBeUndefined();
  });

  it('uses the frozen court style and identifies an actual tactical example', () => {
    expect(observedCourtRival(reply, 'attacking')).toBe('Net volley · Try a deep lob');
    expect(observedCourtRival({ ...reply, action: 'lob', z: -7 }, 'defensive')).toBe('Lob · Give yourself depth');
    expect(observedCourtRival({ ...reply, action: 'lob' }, 'attacking')).toBeUndefined();
    expect(observedCourtRival({ ...reply, z: -7 }, 'attacking')).toBeUndefined();
    expect(observedCourtRival({ ...reply, incoming: 0 }, 'attacking')).toBeUndefined();
    expect(observedCourtRival({ ...reply, actor: 'mateo' }, 'attacking')).toBeUndefined();
  });

  it('credits the partner for an actual return or glass recovery only after an observed far-side bounce', () => {
    const partner = { ...shot, actor: 'mateo', offGlass: true } as const;
    expect(partnerLandingReadout([partner, bounce], 1)).toBe('Glass return landed');
    expect(partnerLandingReadout([{ ...partner, offGlass: false }, bounce], 1)).toBe('Volley landed');
    expect(partnerLandingReadout([partner, net, bounce], 2)).toBeUndefined();
    expect(partnerLandingReadout([partner, reply, bounce], 2)).toBeUndefined();
    expect(partnerLandingReadout([{ ...partner, incoming: 0 }, bounce], 1)).toBeUndefined();
  });

  it('ties pace and aim error to the first own return and skips the serve', () => {
    expect(firstPracticeContact([serve, { ...shot, incoming: 0 }, aimedShot, { ...bounce, x: 2, z: -4.5 }, { ...shot, tick: 30, speed: 10 }]))
      .toEqual({ shot: 'Volley', kph: 72, aimError: .5 });
    expect(firstPracticeContact([aimedShot, reply, bounce])).toEqual({ shot: 'Volley', kph: 72 });
    expect(firstPracticeContact([aimedShot, net, bounce])).toEqual({ shot: 'Volley', kph: 72 });
    expect(firstPracticeContact([shot, bounce])).toEqual({ shot: 'Volley', kph: 72 });
    expect(firstPracticeContact([{ ...shot, requested: undefined }, bounce])).toEqual({ shot: 'Volley', kph: 72 });
  });

  it('distinguishes an observed missed swing from a rally with no own contact', () => {
    expect(firstPracticeContact([miss, reply, bounce])).toEqual({ miss: 'Ball out of reach' });
    expect(firstPracticeContact([{ ...miss, reason: 'illegal_contact' }])).toEqual({ miss: 'Ball not playable' });
    expect(firstPracticeContact([reply, bounce])).toBeUndefined();
  });
});

it('reads the measured pace of the actual equipped technique, with the same-contact build control', () => {
  const play = (enabled: boolean) => playAuthoredContact(flatDriveContact, RACKET_D23_STAMINA_A633_TECHNIQUES, {
    progression: { endurance: 0, angle: false },
    techniqueLoadoutV1: { profile: 'ordinary-techniques-v1', active: enabled ? [{ id: 'flat_drive', tier: 1 }] : [] },
  });
  const base = play(false);
  const equipped = play(true);
  expect(practiceTechniqueContact([base.own], 'flat_drive')).toBeUndefined();
  expect(practiceTechniqueContact([equipped.own], 'net_rush')).toBeUndefined();
  expect(practiceTechniqueContact([equipped.own], 'flat_drive')).toBe(Math.round(equipped.own.speed * 3.6));
  expect(equipped.own.speed).toBeGreaterThan(base.own.speed);
});

it('reads the finished drill from actual play without changing its event record or mastery decision', () => {
  const { setup, builds } = shotDrillSetup();
  const point = new PracticePoint(academyShotFeed('smash'), undefined, setup.styles, builds, 'near',
    undefined, RACKET_COORDINATION_V1);
  const aim = { x: .38, y: -.68 };
  while (!point.result && point.tick < 1800) {
    if (point.tick < 240) point.step(null, aim, { held: true });
    else point.step(null);
  }
  expect(point.result).toBeDefined();
  expect(advanceAcademyShot('smash', 0, point)).toBe(1);
  const events = JSON.stringify(point.events);
  expect(firstPracticeContact(point.events)).toMatchObject({ shot: 'Smash', kph: expect.any(Number) });
  expect(JSON.stringify(point.events)).toBe(events);
  expect(advanceAcademyShot('smash', 0, point)).toBe(1);
});

describe('Recorded placement and tactical examples', () => {
  it('maps aim and actual first bounce only when the recorded manual intent was executed', async () => {
    const { firstPracticePlacement } = await import('./courtContactReadout');
    expect(firstPracticePlacement([aimedShot, bounce])).toEqual({
      target: aimedShot.target, observed: { kind: 'bounce', point: { x: bounce.x, z: bounce.z } },
    });
    expect(firstPracticePlacement([shot, bounce])).toBeUndefined();
    expect(firstPracticePlacement([{ ...aimedShot, requested: undefined }, bounce])).toBeUndefined();
    expect(firstPracticePlacement([aimedShot, net, bounce])).toBeUndefined();
    expect(firstPracticePlacement([aimedShot, { ...bounce, team: 'near', z: 3 }])).toBeUndefined();
  });

  it('never labels a rival interception as a landing or attributes another stroke to the first own aim', async () => {
    const { firstPracticePlacement } = await import('./courtContactReadout');
    expect(firstPracticePlacement([aimedShot, reply, bounce])).toEqual({
      target: aimedShot.target, observed: { kind: 'reply', point: { x: reply.x, z: reply.z } },
    });
    expect(firstPracticePlacement([aimedShot, { ...shot, actor: 'mateo' }, bounce])).toBeUndefined();
    expect(firstPracticePlacement([miss, reply, bounce])).toBeUndefined();
  });

  it('reads rival tactical variants from executed policy events rather than inferring a move from the broad style', async () => {
    const { observedProfileAction } = await import('./courtContactReadout');
    expect(observedProfileAction({ ...reply, rivalDecision: 'front_corner' })).toBe('Short corner · Guard the front');
    expect(observedProfileAction({ ...reply, action: 'lob', rivalDecision: 'pressure_lob' })).toBe('Pressure lob · Watch your depth');
    expect(observedProfileAction({ ...reply, rivalDecision: 'deep_corner' })).toBe('Deep corner · Use the glass');
    expect(observedProfileAction({ ...reply, action: 'bandeja', rivalDecision: 'bandeja' })).toBe('Bandeja · Recover your position');
    expect(observedProfileAction({ ...reply, action: 'smash', rivalDecision: 'smash' })).toBe('Smash · Cover the next ball');
    expect(observedProfileAction(reply)).toBeUndefined();
    expect(observedProfileAction({ ...reply, rivalDecision: 'ordinary' })).toBeUndefined();
    expect(observedProfileAction({ ...reply, actor: 'mateo', rivalDecision: 'front_corner' })).toBeUndefined();
    expect(observedProfileAction({ ...reply, incoming: 0, rivalDecision: 'front_corner' })).toBeUndefined();
  });
});

it('same legal feed, opposite aim: measures different landing and point result without mutating the record', async () => {
  const { firstPracticePlacement } = await import('./courtContactReadout');
  const { setup, builds } = shotDrillSetup();
  const run = (x:number) => {
    const point = new PracticePoint(academyShotFeed('smash'), undefined, setup.styles, builds, 'near', undefined, RACKET_COORDINATION_V1);
    while (!point.result && point.tick < 1800) {
      if (point.tick < 240) point.step(null, { x, y: -.8 }, { held: true });
      else point.step(null);
    }
    const own = point.events.find((event): event is Extract<PracticeEvent,{ kind:'stroke' }> => event.kind === 'stroke' && event.actor === 'alex')!;
    const before = JSON.stringify(point.replayData());
    const placement = firstPracticePlacement(point.events)!;
    expect(placement.observed.kind).toBe('bounce');
    expect(advanceAcademyShot('smash', 0, point)).toBe(1);
    expect(JSON.stringify(point.replayData())).toBe(before);
    expect(replayPoint(point.replayData()).events).toEqual(point.events);
    return { own, placement, result: point.result, seed: point.seed };
  };
  const left = run(-.6), right = run(.6);
  expect(left.seed).toBe(right.seed);
  expect([left.own.tick, left.own.x, left.own.y, left.own.z, left.own.incoming])
    .toEqual([right.own.tick, right.own.x, right.own.y, right.own.z, right.own.incoming]);
  expect(left.placement.target.x).toBeLessThan(0);
  expect(left.placement.observed.point.x).toBeLessThan(-2);
  expect(right.placement.target.x).toBeGreaterThan(0);
  expect(right.placement.observed.point.x).toBeGreaterThan(1);
  expect(left.result?.winner).toBe('far');
  expect(right.result?.winner).toBe('near');
});

it('labels only confirmed downgraded own return, distinguishing request from real measured contact',()=>{
  expect(manualPressureResolutionReadout(shot,true)).toBe('Pressure → placed volley · 72 km/h');
  expect(manualPressureResolutionReadout(aimedShot,true)).toBeUndefined();
  expect(manualPressureResolutionReadout(shot,false)).toBeUndefined();
  expect(manualPressureResolutionReadout({...shot,actor:'mateo'},true)).toBeUndefined();
  expect(manualPressureResolutionReadout({...shot,incoming:0},true)).toBeUndefined();
});

it('reads a real recorded pressure downgrade without changing its replay',()=>{
  const point=new PracticePoint('reach',1);
  while(!point.result&&point.tick<102)point.step(null,{x:0,y:-1});
  const actual=point.events.find(e=>e.kind==='stroke'&&e.actor==='alex'&&e.requested==='pressure'&&e.resolved==='placed');
  expect(actual?.kind).toBe('stroke');if(actual?.kind!=='stroke')throw Error('missing real contact');
  const before=JSON.stringify(point.replayData());
  expect(manualPressureResolutionReadout(actual,true)).toBe('Pressure → placed forehand · 63 km/h');
  expect(JSON.stringify(point.replayData())).toBe(before);
});
