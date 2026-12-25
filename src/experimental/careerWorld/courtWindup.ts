import type { PresentationActorState } from '../integratedMatch/contract';
import { advanceBall, type Ball } from '../livePractice/ball';
import { reachOf, STEP, type Athlete, type PracticePoint } from '../livePractice/simulation';

/**
 * A painted stroke lasts 5 ticks before contact, too short to see a body turn. Players therefore start to turn while the ball
 * is still on its way. Read-only: looks ahead along the flight that everybody sees. The stroke itself, its moment and its kind
 * stay the recorded ones.
 */
const AHEAD = 24, REACT = 8, KEEP_MS = 330, DOUBT_MS = 90;
const SPEED = 5.5;

export type Coming = NonNullable<NonNullable<PresentationActorState['kinematics']>['coming']>;
type Seen = Pick<PracticePoint, 'tick' | 'ready' | 'result' | 'hits' | 'ball' | 'athletes' | 'events'>;

/** The next player to hit and the side of the body the ball comes to, from the flight of the ball. */
export function nextStroke(point: Readonly<Seen>): { id: string; side: -1 | 1; ticks: number; coming: Coming } | undefined {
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
    return { id: a.id, side: probe.x < a.x + a.vx * t * STEP ? -1 : 1, ticks: t,
      coming: { x: probe.x, y: probe.y, z: probe.z, ticksToImpact: t, fromX: a.x + a.vx * t * STEP, fromZ: a.z + a.vz * t * STEP } };
  }
  return undefined;
}

/** Who has turned to hit, and to which side of the screen. A turn outlasts a short doubt about the flight, so that nobody twitches. */
export class CourtWindup {
  private readonly turns = new Map<string, { lost: number; side: -1 | 1; doubt: number; coming?: Coming }>();

  reset(): void { this.turns.clear(); }

  advance(point: Readonly<Seen>): void {
    const next = nextStroke(point);
    for (const [id, turn] of this.turns) if (id !== next?.id) {
      turn.coming = undefined;
      if (++turn.lost * STEP * 1000 > KEEP_MS) this.turns.delete(id);
    }
    if (next) {
      const turn = this.turns.get(next.id);
      if (!turn) this.turns.set(next.id, { lost: 0, side: next.side, doubt: 0, coming: next.coming });
      else {
        turn.lost = 0; turn.coming = next.coming; turn.doubt = next.side === turn.side ? 0 : turn.doubt + 1;
        if (turn.doubt * STEP * 1000 > DOUBT_MS) { turn.side = next.side; turn.doubt = 0; }
      }
    }
    for (const a of point.athletes) if (a.stroke) this.turns.delete(a.id);
  }

  coming(id: string): Coming | undefined { return this.turns.get(id)?.coming; }

  side(id: string): -1 | 1 | undefined { return this.turns.get(id)?.side; }
}
