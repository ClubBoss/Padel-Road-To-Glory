import type { PresentationActorState } from '../integratedMatch/contract';
import type { A633ReachVisual } from '../livePractice/a633Presentation';
import { advanceBall, type Ball } from '../livePractice/ball';
import { reachOf, STEP, type Athlete, type PracticePoint } from '../livePractice/simulation';

/**
 * A painted stroke lasts 5 ticks before contact, too short to see a body turn. Players therefore start to turn while the ball
 * is still on its way. Read-only: looks ahead along the flight that everybody sees. The stroke itself, its moment and its kind
 * stay the recorded ones.
 */
const AHEAD = 24, REACT = 8, KEEP_MS = 330, DOUBT_MS = 90, FLASH = 18;
const SPEED = 5.5;

export type Coming = NonNullable<NonNullable<PresentationActorState['kinematics']>['coming']>;
type Seen = Pick<PracticePoint, 'tick' | 'ready' | 'result' | 'hits' | 'ball' | 'athletes' | 'events'> & Partial<Pick<PracticePoint, 'aimCommand'>>;

/** The side of the hero the ball will pass on, long before it is known who takes it. */
export function passingSide(point: Readonly<Seen>): -1 | 1 | undefined {
  const hero = point.athletes[0]!, probe: Ball = { ...point.ball };
  if (point.ready || point.result || probe.hitter !== 'far') return undefined;
  for (let t = 0; t < 120; t++) {
    if (probe.z > hero.z - .4 || advanceBall(probe, STEP)) break;
  }
  const off = probe.x - hero.x;
  // A ball further to the left is run to first, and where the player stops is not known yet.
  return Math.abs(off) < .25 || off < -1.3 ? undefined : off < 0 ? -1 : 1;
}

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

  private lifted = 0; private liftSide: -1 | 1 = 1; private liftDoubt = 0; private fullFor = 0;
  private seen?: Omit<A633ReachVisual, 'preparation' | 'flash'>;

  reset(): void { this.turns.clear(); this.lifted = 0; this.liftSide = 1; this.liftDoubt = 0; this.fullFor = 0; this.seen = undefined; }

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
    // The hero's arm follows the charge up at once and comes down gently when the stroke is given up.
    const hero = point.athletes[0]!, phase = point.aimCommand?.phase;
    const charge = phase === 'holding' ? hero.preparation ?? 0 : phase === 'committed' ? hero.stroke?.preparation ?? 0 : 0;
    this.lifted = charge > 0 ? Math.min(charge, this.lifted + .12) : hero.stroke ? 0 : Math.max(0, this.lifted - .08);
    this.fullFor = this.lifted > .99 ? this.fullFor + 1 : 0;
    if (phase === 'holding' || phase === 'committed') { const y = point.aimCommand?.aim?.y; this.seen = { groundReach: reachOf(hero), phase: phase === 'holding' ? 'preparing' : 'committed', intent: y ? y > 0 ? 'lob' : 'pressure' : 'placed' }; }
    const side = passingSide(point);
    this.liftDoubt = side && side !== this.liftSide ? this.liftDoubt + 1 : 0;
    if (side && (this.lifted < .1 || this.liftDoubt * STEP * 1000 > DOUBT_MS)) this.liftSide = side;
  }

  /** How far the hero's arm is up, and on which side. */
  lift(id: string): { readonly raise: number; readonly side: -1 | 1 } | undefined { return id === 'alex' && this.lifted > 0 ? { raise: this.lifted, side: this.liftSide } : undefined; }

  /** The arc on the court, from the same strength as the arm, so that both always tell the same. */
  arc(): A633ReachVisual | undefined { return this.lifted > 0 && this.seen ? { ...this.seen, preparation: this.lifted, ...(this.fullFor ? { flash: Math.max(0, 1 - (this.fullFor - 1) / FLASH) } : {}) } : undefined; }

  coming(id: string): Coming | undefined { return this.turns.get(id)?.coming; }

  side(id: string): -1 | 1 | undefined { return this.turns.get(id)?.side; }
}
