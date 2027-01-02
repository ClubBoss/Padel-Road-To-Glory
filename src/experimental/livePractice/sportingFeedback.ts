import { COURT_WORLD } from '../integratedMatch/courtProjection';
import type { CourtImpact } from '../../adapters/audio/courtImpacts';
import type { SoundKind } from '../../adapters/audio/soundFx';
import type { RacketContactAccent } from '../integratedMatch/observedCourtGlyph';
import { appliedSoftAngle } from './clubhouseLiveCue';
import type { Athlete, PracticeEvent } from './simulation';

export function baselineTone(event: PracticeEvent, attempt?: number): SoundKind | undefined {
  // PracticePoint ends on either fault; LiveSet awards only on the second.
  if (event.kind === 'point' && event.reason === 'service_fault' && attempt === 1) return;
  if (event.kind === 'stroke') return event.action === 'lob' ? 'lob' : strongContact(event) ? 'smash' : 'racket';
  if (event.kind === 'surface' && event.surface === 'glass') return 'glass';
  if (event.kind === 'point') return event.winner === 'near' ? 'point_win' : 'point_loss';
}

function strongContact(event: Extract<PracticeEvent, { kind: 'stroke' }>): boolean {
  return event.resolved === 'pressure' || event.speed > 21;
}

/** One palette for the visual and material response to a recorded racket hit. */
export function racketContactAccent(event: PracticeEvent): RacketContactAccent | undefined {
  if (event.kind !== 'stroke' || event.incoming <= 0) return;
  if (event.speed > 24) return 'drive';
  if (event.offGlass) return 'recovery';
  if (appliedSoftAngle(event) || event.action === 'lob' || event.resolved === 'finesse') return 'touch';
}

export function racketHaptic(event: PracticeEvent): number | number[] | undefined {
  if (event.kind === 'stroke' && event.actor === 'alex') return strongContact(event) ? [18, 30, 12] : 10;
}

/** The Alpha player's vibration preference is independent of sound. Never
 * reproduce an accelerated contact as a physical jolt. */
export function alphaRacketHaptic(event: PracticeEvent, state: {
  enabled: boolean; speed: number; rushing: boolean; hidden: boolean;
}): number | number[] | undefined {
  if (state.enabled && state.speed === 1 && !state.rushing && !state.hidden) return racketHaptic(event);
}

export function courtImpact(event: PracticeEvent): CourtImpact | undefined {
  if (event.kind === 'stroke') {
    const kind = strongContact(event) ? 'hard_racket' : event.action === 'lob' || event.speed < 12 ? 'soft_racket' : 'racket';
    return { kind, strength: Math.max(0, Math.min(1, (event.speed - 6) / 26)) };
  }
  if (event.kind === 'surface') {
    if (event.surface === 'glass') return { kind: 'glass', strength: event.wall?.startsWith('rear') ? 0.85 : 0.6 };
    if (event.surface === 'floor') return { kind: 'turf', strength: 0.65 };
    if (event.surface === 'net') return { kind: 'net', strength: 0.55 };
  }
}

/** Place only an actual ball contact in the stereo field. Footsteps and
 * point/fault semantics keep their existing centre/mute path. A serve and
 * its paired stroke are one physical contact, never two voices. */
export function spatialCourtImpact(event: PracticeEvent, previous?: PracticeEvent, useDistance = false, expressive = false,
  meshContacts = false): CourtImpact | undefined {
  // Only the swept physics event can identify wire vs crystal. Do not use
  // terminal reason: an actual fence contact can also leave the ball live.
  const impact: CourtImpact | undefined = meshContacts && event.kind === 'surface' && event.surface === 'mesh'
    ? { kind: 'mesh', strength: 0.6 } : courtImpact(event);
  const isServiceContact = event.kind === 'stroke' && previous?.kind === 'serve' &&
    event.tick === previous.tick && event.actor === previous.actor;
  const accent = expressive ? racketContactAccent(event) : undefined;
  const kind = isServiceContact || accent === 'touch' ? 'soft_racket'
    : accent === 'drive' ? 'hard_racket' : accent === 'recovery' ? 'racket' : undefined;
  const material: CourtImpact | undefined = kind && impact ? { ...impact, kind } : impact;
  if (!material || (event.kind !== 'stroke' && event.kind !== 'surface') || !Number.isFinite(event.x)) return material;
  return placeCourtSound(material, event.x, event.z, useDistance);
}

/** Near-baseline listening position, matching the live court camera. */
export function placeCourtSound(sound: CourtImpact, x: number, z: number, useDistance: boolean): CourtImpact {
  const pan = Math.min(1, Math.max(-1, x / COURT_WORLD.HALF_W)) * 0.44;
  if (!useDistance || !Number.isFinite(z)) return { ...sound, pan };
  const depth = Math.min(1, Math.max(0, (z + COURT_WORLD.HALF_L) / COURT_WORLD.LENGTH));
  return { ...sound, pan, distanceGain: 0.72 + depth * 0.28 };
}

/** Presentation cue for Alex's real court displacement, sampled once per kernel tick. */
export class FootstepTracker {
  private last?: { x: number; z: number };
  private travel = 0;

  reset(): void {
    this.last = undefined;
    this.travel = 0;
  }

  step(athlete: Pick<Athlete, 'x' | 'z' | 'vx' | 'vz'>): CourtImpact | undefined {
    const last = this.last;
    this.last = { x: athlete.x, z: athlete.z };
    const speed = Math.hypot(athlete.vx, athlete.vz);
    if (!last || speed < 0.8) {
      this.travel = 0;
      return;
    }
    this.travel += Math.hypot(athlete.x - last.x, athlete.z - last.z);
    if (this.travel < 0.62) return;
    this.travel -= 0.62;
    return { kind: 'step', strength: Math.min(1, speed / 5.5) };
  }
}
