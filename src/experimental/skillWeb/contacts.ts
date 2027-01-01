/**
 * Developer TEST (docs/skill-web): one authored ball for each effect. The engine makes the real reach, contact and
 * flight; only the moment before the contact is set by hand. Not a measure of how often a node fires in a match.
 */
import { playAuthoredContact, flatDriveContact, type AuthoredContact } from '../livePractice/ordinaryTechniqueContactFixture';
import { PracticePoint, RACKET_SPORTING_CHOICE_CAREER_V1, type Build } from '../livePractice/simulation';
import { fullStamina } from '../livePractice/unifiedStamina';
import { heroBuild, type CourtAxes } from './courtHooks';
import type { Plan } from './progression';

const moved = (dx: number) => [{ x: -1.9 - dx, z: 7.44 }, { x: 2, z: 4.9 }, { x: -2.5, z: -5 }, { x: 1.3, z: -3.2 }] as const;
const bandeja: AuthoredContact = {
  seed: 16, action: 'bandeja', ball: { x: -.76, y: 2.19, z: 3.45, vx: -.8, vy: -1.25, vz: 9, hitter: 'far', bounced: false, offGlass: false },
  places: [{ x: -.85, z: 3.76 }, { x: 2.3, z: 4.7 }, { x: -2.8, z: -5 }, { x: -.95, z: -5.2 }],
};
const volley: AuthoredContact = {
  seed: 16, action: 'volley_fh', ball: { x: -1, y: 1.35, z: 3, vx: -.4, vy: .6, vz: 9, hitter: 'far', bounced: false, offGlass: false },
  places: [{ x: -1.3, z: 3.3 }, { x: 2.2, z: 3.2 }, { x: -2.4, z: -6 }, { x: 1.6, z: -6 }],
};
export const CONTACTS = {
  /** Comfortable prepared drive, waist height or just under. */ drive: flatDriveContact,
  /** A comfortable volley at the net. */ volley,
  /** A comfortable bandeja. */ bandeja,
  /** The same bandeja while still moving. */ movingBandeja: { ...bandeja, velocity: { x: -2.6, z: 0 } },
  /** The same bandeja, tired. */ tiredBandeja: { ...bandeja, stamina: .5 },
  /** A comfortable smash. */ smash: { ...bandeja, action: 'smash' },
  /** A little stretched: just outside what Net Rush rank 1 accepts. */ wideDrive: { ...flatDriveContact, places: moved(.6) },
  /** Stretched and tired in the back court. */ stretched: { ...flatDriveContact, places: moved(.9), stamina: .5 },
  /** The same ball with the rivals waiting at the net: the Reset Lob moment. */ lobMoment: { ...flatDriveContact, places: [{ x: -2.8, z: 7.44 }, { x: 2, z: 4.9 }, { x: -2.5, z: -2 }, { x: 1.3, z: -2 }], stamina: .5 },
  /** Tired but comfortable. */ tiredDrive: { ...flatDriveContact, stamina: .5 },
} satisfies Record<string, AuthoredContact>;
export type ContactId = keyof typeof CONTACTS;

export function contact(id: ContactId, plan: Plan, own: CourtAxes, seed?: number) {
  const build = heroBuild(plan, own), fixture: AuthoredContact = CONTACTS[id];
  return playAuthoredContact({ ...fixture, ...(seed === undefined ? {} : { seed }), power: build.power, agility: build.agility, control: build.control },
    RACKET_SPORTING_CHOICE_CAREER_V1, build);
}

/** Share of misses and the spread of where the ball would land, over the same seeds for any build. */
export function accuracy(id: ContactId, plan: Plan, own: CourtAxes, seeds = 400) {
  let misses = 0;
  const xs: number[] = [], zs: number[] = [];
  for (let seed = 1; seed <= seeds; seed++) {
    const e = contact(id, plan, own, seed);
    if (e.missed) { misses++; continue; }
    const { vx, vy, vz } = e.launch, t = (vy + Math.sqrt(vy * vy + 2 * 9.81 * e.own.y)) / 9.81;
    xs.push(e.own.x + vx * t); zs.push(e.own.z + vz * t);
  }
  const sd = (v: number[]) => { const m = v.reduce((a, b) => a + b, 0) / v.length; return Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / v.length); };
  return { missRate: misses / seeds, spreadX: sd(xs), spreadZ: sd(zs) };
}

/** Energy one tick of hard running takes, with no contact. */
export function runningCost(plan: Plan, own: CourtAxes, stamina: number): number {
  const build: Build = heroBuild(plan, own);
  const point = new PracticePoint('serve', 16, { near: 'balanced', far: 'balanced' }, { alex: build }, 'near',
    { server: 'mia', deuce: true, attempt: 1 }, RACKET_SPORTING_CHOICE_CAREER_V1, undefined,
    { version: 1, far: ['all_rounder', 'defensive_retriever'] }, fullStamina());
  const hero = point.athletes[0]!;
  Object.assign(hero, { x: -2, z: 7, vx: 6, vz: 0, staminaV1: stamina });
  point.step({ x: 1, z: 0 });
  return stamina - hero.staminaV1!;
}
