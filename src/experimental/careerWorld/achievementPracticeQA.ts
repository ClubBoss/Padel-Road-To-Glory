import type { LivePoint } from '../livePractice/liveObjectives';
import type { PracticeEvent } from '../livePractice/simulation';
import type { VerifyResult } from '../liveSettlement/record';

// QA-only contract. Never import into runtime, persistence or settlement.
// The caller must supply already accepted/verified events; this is not a verifier.
export const PROPOSED_THRESHOLDS = {
  glass: [10, 50, 100, 250], lob: [10, 50, 100, 250], volley: [10, 50, 100, 250],
  bandeja: [5, 20, 50, 100], smashWinner: [3, 10, 25, 50],
  forehandWinner: [5, 20, 50, 100], backhandWinner: [5, 20, 50, 100],
  rallyWinner: [5, 25, 75, 150], servePoint: [10, 50, 100, 250],
  returnPoint: [10, 50, 100, 250], longRally: [3, 10, 30, 75],
  cleanWin: [1, 5, 15, 40], techniquePoint: [5, 25, 75, 150],
} as const;
export type Family = keyof typeof PROPOSED_THRESHOLDS;
export type Counters = Readonly<Record<Family, number>>;
const families = Object.keys(PROPOSED_THRESHOLDS) as Family[];
export const emptyCounters = (): Record<Family, number> =>
  Object.fromEntries(families.map(family => [family, 0])) as Record<Family, number>;
type Stroke = Extract<PracticeEvent, { kind: 'stroke' }>;
const rallyStrokes = (events: readonly PracticeEvent[]): Stroke[] =>
  events.filter((e): e is Stroke => e.kind === 'stroke' && e.incoming > 0);
const ownStrokes = (strokes: readonly Stroke[]) => strokes.filter(e => e.actor === 'alex');
const terminalOf = (point: LivePoint) =>
  point.events.find((e): e is Extract<PracticeEvent, { kind: 'point' }> => e.kind === 'point')?.terminal;
const volley = (e: Stroke) => e.action === 'volley_fh' || e.action === 'volley_bh';
const opponent = (actor: string) => actor === 'mia' || actor === 'leo';

export function tallyPoints(points: readonly LivePoint[], setWon: boolean): Counters {
  const counts = emptyCounters();
  let contacts = 0, errors = 0;
  for (const point of points) {
    const strokes = rallyStrokes(point.events), own = ownStrokes(strokes);
    const terminal = terminalOf(point);
    contacts += own.length;
    if (terminal?.actor === 'alex' && (terminal.kind === 'forced_error' || terminal.kind === 'unforced_error')) errors++;
    if (point.result.winner !== 'near') continue;
    // An own error cannot provide a qualifying stroke, even if supplied malformed positive evidence.
    if (terminal?.actor === 'alex' && terminal.kind !== 'winner') continue;
    if (own.some(e => e.offGlass)) counts.glass++;
    if (own.some(e => e.action === 'lob')) counts.lob++;
    if (own.some(volley)) counts.volley++;
    if (own.some(e => e.action === 'bandeja')) counts.bandeja++;
    if (own.some(e => e.technique !== undefined)) counts.techniquePoint++;
    const last = strokes.at(-1);
    if (last?.actor === 'alex' && terminal?.kind === 'winner' &&
        terminal.actor === 'alex' && terminal.team === 'near' && terminal.action === last.action) {
      counts.rallyWinner++;
      if (last.action === 'smash') counts.smashWinner++;
      if (last.action === 'forehand') counts.forehandWinner++;
      if (last.action === 'backhand') counts.backhandWinner++;
    }
    const serve = point.events.find((e): e is Extract<PracticeEvent, { kind: 'serve' }> => e.kind === 'serve');
    if (serve?.actor === 'alex') counts.servePoint++;
    if (serve && opponent(serve.actor) && strokes[0]?.actor === 'alex') counts.returnPoint++;
    if (strokes.length >= 14 && own.length > 0) counts.longRally++;
  }
  // This specific feat is a clean WIN, not a general gate on positive point recognition.
  if (setWon && errors === 0 && contacts >= 3) counts.cleanWin = 1;
  return counts;
}

// Pick matches the transient verified replay shape (not persisted record inputs).
export type VerifiedEvidence = Pick<Extract<VerifyResult, { ok: true }>, 'ok'> & {
  readonly outcome: Pick<Extract<VerifyResult, { ok: true }>['outcome'], 'winner' | 'scoredPoints'>;
  readonly points: readonly LivePoint[];
};
export type Settlement = Readonly<{ seq: number; matchId: string }> &
  ({ kind: 'verified-competitive'; proof: VerifiedEvidence } | { kind: 'forfeit' | 'excluded' });
export type QACursor = Readonly<{
  seq: number; counters: Counters;
  // QA stand-in for authoritative consumed match IDs; NOT a production save schema.
  seen: readonly string[];
}>;
export type Milestone = Readonly<{ family: Family; threshold: number }>;
export type Advance = Readonly<{ state: QACursor; milestones: readonly Milestone[]; accepted: boolean }>;
export const initialCursor = (seq = 0): QACursor => ({ seq, counters: emptyCounters(), seen: [] });

export function advanceQA(old: QACursor, settled: Settlement): Advance {
  const reject = (): Advance => ({ state: old, milestones: [], accepted: false });
  if (!Number.isSafeInteger(settled.seq) || settled.seq !== old.seq + 1 ||
      !settled.matchId || old.seen.includes(settled.matchId)) return reject();
  let increment: Counters = emptyCounters();
  if (settled.kind === 'verified-competitive') {
    const proof = settled.proof;
    if (proof.ok !== true || proof.points.length === 0 || proof.outcome.scoredPoints !== proof.points.length) return reject();
    increment = tallyPoints(proof.points, proof.outcome.winner === 'near');
  }
  const counters = emptyCounters(), milestones: Milestone[] = [];
  for (const family of families) {
    const tiers = PROPOSED_THRESHOLDS[family];
    counters[family] = Math.min(tiers[tiers.length - 1], old.counters[family] + increment[family]);
    for (const threshold of tiers) {
      if (old.counters[family] < threshold && counters[family] >= threshold) milestones.push({ family, threshold });
    }
  }
  return { state: { seq: settled.seq, counters, seen: [...old.seen, settled.matchId] }, milestones, accepted: true };
}

// Advanced Practice objectives: judge the completed exercise, not the set result.
// No claimed landing quality/target hit, vibora or speed objective is available from this projection.
export type Challenge = 'glass' | 'highBall' | 'volleyAim' | 'longRally' | 'placement' | 'vibora';
export type ChallengeReadout = Readonly<{ status: 'pass' | 'not-yet' | 'unavailable'; achieved: number }>;
export function readChallenge(challenge: Challenge, completed: readonly LivePoint[], target: number): ChallengeReadout {
  if (challenge === 'placement' || challenge === 'vibora' || !Number.isSafeInteger(target) || target < 1)
    return { status: 'unavailable', achieved: 0 };
  let achieved = 0;
  for (const point of completed) {
    // Practice supplies finished point events; unfinished attempts do not qualify.
    const terminalEvent = point.events.find(e => e.kind === 'point');
    if (!terminalEvent) continue;
    const strokes = rallyStrokes(point.events), own = ownStrokes(strokes);
    const terminal = terminalOf(point);
    const last = strokes.at(-1);
    const usable = own.filter(e => !(e === last && terminal?.actor === 'alex' && terminal.kind !== 'winner'));
    const first = usable[0];
    // First real contact only for aimed feed: later hits cannot erase a failed first attempt.
    const success = challenge === 'glass' ? usable.some(e => e.offGlass)
      : challenge === 'highBall' ? usable.some(e => e.action === 'lob' || e.action === 'bandeja')
      : challenge === 'volleyAim' ? first !== undefined && first === own[0] && volley(first) && first.requested !== undefined && first.requested === first.resolved
      : strokes.length >= 14 && usable.length > 0;
    if (success) achieved++;
  }
  return { status: achieved >= target ? 'pass' : 'not-yet', achieved };
}
