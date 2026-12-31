import { describe, expect, it } from 'vitest';
import { firstPracticeContact, heldAimLane, manualContactReadout, observedCourtRival, partnerLandingReadout, practiceTechniqueContact } from './courtContactReadout';
import { flatDriveContact, playAuthoredContact } from './ordinaryTechniqueContactFixture';
import { academyShotFeed, advanceAcademyShot } from './academyShotMastery';
import { shotDrillSetup } from './shotDrillSetup';
import { PracticePoint, RACKET_COORDINATION_V1, RACKET_D23_STAMINA_A633_TECHNIQUES, type PracticeEvent } from './simulation';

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
