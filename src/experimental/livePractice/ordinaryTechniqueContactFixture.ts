import type { Ball } from './ball';
import { PracticePoint, type Aim, type Build, type PracticeEvent, type RacketVersion } from './simulation';
import { fullStamina } from './unifiedStamina';

type Actor = PracticePoint['athletes'][number];
type Strike = NonNullable<Actor['stroke']>;
type Location = Pick<Actor, 'x' | 'z'>;
type StrokeEvent = Extract<PracticeEvent, { kind: 'stroke' }>;

export interface AuthoredContact {
  seed: number;
  ball: Ball;
  places: readonly [Location, Location, Location, Location];
  action: Strike['action'];
  preparation?: number;
  power?: number;
  control?: number;
  agility?: number;
  stamina?: number;
  /** The hero's own speed into the ball. */ velocity?: { x: number; z: number };
}
type Commitment = { explicit: true; aim?: Aim };

/**
 * Controlled engine fixture only. Starts after an ordinary serve and immediately before
 * collision. This drives actual reach, contact and outgoing flight, but is intentionally
 * not a whole-point replay, legitimate athlete unlock, or measure of usage frequency.
 */
export function playAuthoredContact(
  fixture: AuthoredContact,
  version: RacketVersion,
  overrides: Pick<Build, 'progression' | 'techniqueLoadoutV1'>,
  manual?: Commitment,
) {
  const point = new PracticePoint('serve', fixture.seed, { near:'balanced', far:'balanced' },
    { alex:{ power:fixture.power ?? 7, agility:fixture.agility ?? 5, control:fixture.control ?? 5, ...overrides } },
    'near', { server:'mia', deuce:true, attempt:1 }, version,
    undefined, { version:1, far:['all_rounder','defensive_retriever'] }, fullStamina());
  point.tick = 179;
  point['lastHit'] = 141;
  point['serveState']!.phase = 'flight';
  point['serveState']!.settled = true;
  Object.assign(point.ball, fixture.ball);
  point.athletes.forEach((actor,i) => Object.assign(actor, fixture.places[i],
    { vx:0, vz:0, stroke:null, staminaV1:fixture.stamina ?? .88, travel:8 }));
  point.athletes[0]!.stroke = { action:fixture.action, start:175, impact:180, end:195,
    madeContact:false, preparation:fixture.preparation ?? .7, ...(manual ? { explicit:true } : {}) };
  if (fixture.velocity) Object.assign(point.athletes[0]!, { vx:fixture.velocity.x, vz:fixture.velocity.z });
  if (manual?.aim) {
    point['aimIntent'] = manual.aim;
    point['aimUntil'] = 180;
  }
  point.step(null);
  const isContact = (e: PracticeEvent): e is StrokeEvent => e.kind === 'stroke';
  const own = point.events.filter(isContact).find(e => e.actor==='alex');
  if (!own) throw new Error('Authored input did not make a reachable contact through step');
  const launch = { vx:point.ball.vx, vy:point.ball.vy, vz:point.ball.vz };
  const hero = point.athletes[0]!;
  // Read on the contact tick: energy this tick took, and ticks until the hero can act again.
  const spent = (fixture.stamina ?? .88) - hero.staminaV1!, recovery = hero.stroke ? hero.stroke.end - own.tick : 0;
  const missed = point['ownLuck']?.missed, bite = point['bite'];
  const rivalReply = (e: PracticeEvent): e is StrokeEvent =>
    isContact(e) && (e.actor==='mia' || e.actor==='leo') && e.tick>own.tick;
  while(!point.result && point.tick<380 && !point.events.some(rivalReply)) point.step(null);
  return {
    own, launch, spent, recovery, missed, bite, result:point.result, risk:point.lastRehearsalAimRisk(),
    reply:point.events.find(rivalReply),
    bounce:point.events.find(e=>e.kind==='surface' && e.surface==='floor' && e.tick>own.tick),
  };
}

export const flatDriveContact: AuthoredContact = {
  seed:16, action:'forehand',
  ball:{x:-1.9,y:.91,z:7.15,vx:-1.4,vy:1.6,vz:11.4,hitter:'far',bounced:true,offGlass:false},
  places:[{x:-2,z:7.44},{x:2,z:4.9},{x:-2.5,z:-5},{x:1.3,z:-3.2}],
};

export const glassCounterContact: AuthoredContact = {
 seed:16,action:'glass_recover_fh',
 ball:{x:-1.75,y:.94,z:8.35,vx:.9,vy:-.25,vz:-9.9,hitter:'far',bounced:true,offGlass:true},
 places:[{x:-1.82,z:8.2},{x:2.25,z:5.9},{x:-2.1,z:-1.7},{x:1.9,z:-2.1}],
};
