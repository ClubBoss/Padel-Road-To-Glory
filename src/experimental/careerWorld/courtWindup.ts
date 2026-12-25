import type { AthleteActionKind } from '../integratedMatch/contract';
import { advanceBall, type Ball } from '../livePractice/ball';
import { reachOf, sideSign, STEP, type Athlete, type PracticePoint } from '../livePractice/simulation';

/**
 * A painted stroke lasts 5 ticks before contact, too short to see a body turn. Players therefore start to turn while the ball
 * is still on its way. Read-only: looks ahead along the flight that everybody sees. The stroke itself, its moment and its kind
 * stay the recorded ones.
 */
const AHEAD = 24, REACT = 8, KEEP_MS = 330;
const SPEED = 5.5;

type Seen = Pick<PracticePoint, 'tick' | 'ready' | 'result' | 'hits' | 'ball' | 'athletes' | 'events'>;

/** The next player to hit and the likely stroke, from the flight of the ball. */
export function nextStroke(point: Readonly<Seen>): { id: string; action: AthleteActionKind; ticks: number } | undefined {
  if (point.ready || point.result || !point.hits) return undefined;
  let i = point.events.length - 1;
  while (i >= 0 && point.events[i]!.kind !== 'stroke') i--;
  if (i < 0 || point.tick - point.events[i]!.tick < REACT) return undefined;
  const probe: Ball = { ...point.ball }, pair = point.athletes.filter(a => a.team !== probe.hitter && !a.stroke);
  if (pair.length < 2) return undefined;
  for (let t = 1; t <= AHEAD; t++) {
    if (advanceBall(probe, STEP)) return undefined;
    if (t < 3 || probe.y > 2.75 || (pair[0]!.team === 'near' ? probe.z < .3 : probe.z > -.3)) continue;
    const gap = (a: Athlete) => {
      const s = Math.hypot(a.vx, a.vz), k = (s > SPEED ? SPEED / s : 1) * t * STEP;
      return Math.hypot(a.x + a.vx * k - probe.x, a.z + a.vz * k - probe.z);
    };
    const a = gap(pair[0]!) <= gap(pair[1]!) ? pair[0]! : pair[1]!;
    if (gap(a) > reachOf(a)) continue;
    const right = (probe.x - (a.x + a.vx * t * STEP)) * sideSign(a.team) < 0;
    const action: AthleteActionKind = probe.offGlass ? (right ? 'glass_recover_fh' : 'glass_recover_bh')
      : probe.y > 1.65 ? (probe.y >= 2 && Math.abs(a.z) < 5.8 ? 'smash' : 'bandeja')
        : !probe.bounced && Math.abs(a.z) < 4 ? (right ? 'volley_fh' : 'volley_bh') : right ? 'forehand' : 'backhand';
    return { id: a.id, action, ticks: t };
  }
  return undefined;
}

/** Who has turned to hit. A turn outlasts a short doubt about the flight, so that nobody twitches. */
export class CourtWindup {
  private readonly lost = new Map<string, number>();

  reset(): void { this.lost.clear(); }

  advance(point: Readonly<Seen>): void {
    const next = nextStroke(point)?.id;
    for (const [id, ticks] of this.lost) if (id !== next) { if ((ticks + 1) * STEP * 1000 > KEEP_MS) this.lost.delete(id); else this.lost.set(id, ticks + 1); }
    if (next) this.lost.set(next, 0);
    for (const a of point.athletes) if (a.stroke) this.lost.delete(a.id);
  }

  has(id: string): boolean { return this.lost.has(id); }
}
