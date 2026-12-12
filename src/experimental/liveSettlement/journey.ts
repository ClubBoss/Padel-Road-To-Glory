import { createArchiveCareer } from '../v10g/sportFirst';
import { serializeDelta } from '../w19/deltaStorage';
import type { DeltaState } from '../w19/deltaEngine';
import { setupBuilds, sportingSetupFromCareer, type SportingSetup } from '../livePractice/sportingSetup';
import type { Aim, Direction, PracticePoint } from '../livePractice/simulation';
import type { MatchPlan } from '../../core/match/rallyTrace';
import { careerIdentityOf, type CareerSave } from './career';
import { LiveMatchRecorder, type LiveMatchRecord } from './record';

/**
 * Disposable career-to-live-match journey fixtures (tests and browser proofs only; nothing here writes a real save).
 *
 * The career is a REAL synthetic B+ `DeltaState` (`createArchiveCareer`), the setup is the real read-only projection
 * (`sportingSetupFromCareer`), and the points are played by the real kernel through the recorder-owned serve. The only model
 * part is the settlement target (`CareerSave`), exactly as in the PR82 proofs, because the production migration is on HOLD.
 */
export interface SyntheticCareer {
  readonly createdAtMs: number;
  readonly delta: DeltaState;
  /** Byte-exact serialised real career: must be unchanged by the whole journey (no payouts, no migration). */
  readonly rawDelta: string;
  readonly setup: SportingSetup;
  readonly identity: string;
  /** Model settlement save aligned with the real career: `matchSeq` equals the real career's, so the slot is `matchSeq + 1`. */
  readonly model: CareerSave;
}

export function syntheticCareer(createdAtMs: number, opts: { plan?: MatchPlan; rival?: string } = {}): SyntheticCareer {
  const delta = createArchiveCareer(createdAtMs, 'sport-stable');
  const setup = sportingSetupFromCareer(delta, opts.plan ?? 'balanced', opts.rival ? { ordinaryName: opts.rival } : undefined);
  if (!setup) throw new Error('synthetic B+ career has no setup');
  const identity = careerIdentityOf(setup.seed);
  return { createdAtMs, delta, rawDelta: serializeDelta(delta), setup, identity, model: { identity, revision: 0, matchSeq: delta.matchSeq, ledger: [] } };
}

/**
 * Deterministic synthetic players. They read only public point state, as a human watching the court would.
 * - `auto`: no input at all (the kernel's competent Auto plays Alex).
 * - `assisted`: holds a move toward the incoming ball and a placed pressure aim, releases between rallies (authority flips manual → auto).
 * - `wander`: pseudo-random movement (the existing PR82 driver), kept as a stress input.
 */
export type PlayStyle = 'auto' | 'assisted' | 'wander';

export function inputFor(style: PlayStyle, point: PracticePoint, salt: number): { move: Direction | null; aim: Aim | null } {
  if (style === 'auto') return { move: null, aim: null };
  if (style === 'wander') {
    const t = point.tick;
    let s = (point.seed ^ salt) >>> 0;
    s = (Math.imul(s + (t - t % 18), 1664525) + 1013904223) >>> 0;
    const a = (s >>> 8) % 9;
    return { move: a === 8 ? null : { x: Math.cos(a * Math.PI / 4), z: Math.sin(a * Math.PI / 4) }, aim: null };
  }
  // Assist: Auto keeps running Alex; the player only takes over briefly on the final approach and places the shot.
  const alex = point.athletes[0]!;
  const ball = point.ball;
  const side = (point.seed & 1 ? 1 : -1) * 0.6;
  const incoming = ball.hitter === 'far' && ball.z > -1 && point.tick >= 30;
  if (!incoming) return { move: null, aim: null };
  const dx = ball.x - alex.x, dz = ball.z - alex.z, len = Math.hypot(dx, dz);
  return { move: len < 1.4 && len > 0.25 ? { x: dx / len, z: dz / len } : null, aim: { x: side, y: -0.7 } };
}

export interface PlayHooks { afterPoint?: (recorder: LiveMatchRecorder, pointIndex: number) => void }

/** Play a recorder to the end (or `stopAfter` completed points) using the recorder-owned serve for every point. */
export function playRecorder(recorder: LiveMatchRecorder, style: PlayStyle, salt = 0, stopAfter = Infinity, hooks: PlayHooks = {}): LiveMatchRecorder {
  let played = 0;
  while (!recorder.finished && played < stopAfter && played < 500) {
    const point = recorder.newPoint();
    for (let t = 0; t < 6000 && !point.result; t += 1) { const { move, aim } = inputFor(style, point, salt); point.step(move, aim); }
    recorder.complete(point);
    hooks.afterPoint?.(recorder, played);
    played += 1;
  }
  return recorder;
}

export function playJourneySet(setup: SportingSetup, style: PlayStyle, salt = 0): LiveMatchRecord {
  return playRecorder(new LiveMatchRecorder(setup), style, salt).build();
}

export { setupBuilds };
