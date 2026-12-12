import { replayPoint, RULES_VERSION, type ServeSpec, type TickInput } from '../livePractice/simulation';
import { LiveSet } from '../livePractice/liveSet';
import type { Team } from '../livePractice/ball';
import { setupBuilds, SPORTING_SETUP_VERSION, type ScaleId, type SportingSetup } from '../livePractice/sportingSetup';
import type { MatchScoreState } from '../../core/match/contracts';
import { digestOf, liveSeed } from './digest';
import { pointFacts, type PointFacts } from './objectives';

/**
 * Versioned live match record. It carries its own truthful engine identity and is NEVER a `PracticeMatch`:
 * no `causalExchange`, no illustrative rally strokes, no `causal_v4` tag. It stores the minimum needed to REPLAY the set
 * (setup, deterministic seeds, sparse input logs) plus a derived outcome that replay must reproduce.
 */
export const LIVE_RECORD_SCHEMA = 'padel.live-match' as const;
export const LIVE_RECORD_VERSION = 1 as const;
export const LIVE_ENGINE = 'live_kernel_v1' as const;

export const LIMITS = {
  /** A short set is at most ~25 scored points plus faults; the kernel test harness itself caps at 400 attempts. */
  maxAttempts: 400,
  maxTicksPerAttempt: 60 * 90,
  maxInputsPerAttempt: 6000,
  maxInputsTotal: 80000,
} as const;

export interface AttemptRecord { readonly spec: ServeSpec; readonly ticks: number; readonly inputs: readonly TickInput[] }
export interface LiveOutcome { readonly winner: Team; readonly finalScore: MatchScoreState; readonly scoredPoints: number }
export interface LiveMatchRecord {
  readonly schema: typeof LIVE_RECORD_SCHEMA;
  readonly version: typeof LIVE_RECORD_VERSION;
  readonly engine: typeof LIVE_ENGINE;
  readonly rulesVersion: number;
  readonly setupVersion: number;
  readonly scale: ScaleId;
  readonly setup: SportingSetup;
  readonly setupDigest: string;
  /** One match per career slot (`setup.seed` already holds career id and match sequence). */
  readonly slot: string;
  readonly matchId: string;
  readonly attempts: readonly AttemptRecord[];
  readonly outcome: LiveOutcome;
  readonly outcomeDigest: string;
}

const strip = (spec: ServeSpec): ServeSpec => ({ server: spec.server, attempt: spec.attempt, deuce: spec.deuce });
export const setupDigestOf = (setup: SportingSetup, scale: ScaleId) => digestOf({ setup, scale });
const matchIdOf = (setupDigest: string, attempts: readonly AttemptRecord[], outcome: LiveOutcome) => digestOf({ setupDigest, attempts, outcome });

export interface RecorderCheckpoint { readonly slot: string; readonly setupDigest: string; readonly attempts: readonly AttemptRecord[] }

/**
 * What the UI (or a test driver) calls. It does not play points; it hands out the next serve, accepts the finished
 * kernel point, and builds the record. Seeds are derived, so the record cannot be built from chosen seeds.
 */
export class LiveMatchRecorder {
  readonly set = new LiveSet('near');
  readonly attempts: AttemptRecord[] = [];
  constructor(readonly setup: SportingSetup, readonly scale: ScaleId = 'field-relative') {}

  get finished(): boolean { return this.set.winner !== undefined; }
  get slot(): string { return this.setup.seed; }

  /** Parameters for the next kernel point. */
  next() {
    const spec = strip(this.set.next());
    const index = this.attempts.length;
    return { spec, seed: liveSeed(this.setup.seed, index), styles: this.setup.styles, builds: setupBuilds(this.setup, this.scale), receiver: 'near' as Team };
  }

  /** Accept the finished point (result must exist). Returns true when the set is over. */
  complete(point: { result: { winner: Team; reason: string } | undefined; tick: number; inputs: readonly TickInput[]; hits: number }): boolean {
    if (!point.result) throw new Error('point not finished');
    if (this.finished) throw new Error('set already finished');
    const spec = strip(this.set.next());
    this.attempts.push({ spec, ticks: point.tick, inputs: point.inputs.map(i => ({ ...i })) });
    this.set.record(point.result as Parameters<LiveSet['record']>[0], point.hits);
    return this.finished;
  }

  checkpoint(): RecorderCheckpoint { return { slot: this.slot, setupDigest: setupDigestOf(this.setup, this.scale), attempts: this.attempts.map(a => ({ ...a })) }; }

  build(): LiveMatchRecord {
    if (!this.finished) throw new Error('set not finished');
    const outcome: LiveOutcome = { winner: this.set.winner!, finalScore: this.set.scoreAfter(), scoredPoints: this.set.history.length };
    const setupDigest = setupDigestOf(this.setup, this.scale);
    return { schema: LIVE_RECORD_SCHEMA, version: LIVE_RECORD_VERSION, engine: LIVE_ENGINE, rulesVersion: RULES_VERSION, setupVersion: SPORTING_SETUP_VERSION,
      scale: this.scale, setup: this.setup, setupDigest, slot: this.slot, matchId: matchIdOf(setupDigest, this.attempts, outcome),
      attempts: this.attempts, outcome, outcomeDigest: digestOf(outcome) };
  }
}

export type RejectReason = 'not_an_object' | 'schema' | 'unsupported_version' | 'engine_mismatch' | 'limits' | 'setup_digest' | 'slot' | 'match_id'
  | 'schedule' | 'replay_unfinished' | 'tick_mismatch' | 'not_finished' | 'extra_attempts' | 'outcome_mismatch' | 'outcome_digest';
export type VerifyResult =
  | { readonly ok: true; readonly outcome: LiveOutcome; readonly facts: readonly PointFacts[]; readonly replayMs: number }
  | { readonly ok: false; readonly reason: RejectReason; readonly attempt?: number; readonly recoverable: boolean };

const reject = (reason: RejectReason, attempt?: number, recoverable = false): VerifyResult => ({ ok: false, reason, ...(attempt === undefined ? {} : { attempt }), recoverable });
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/** Cheap structural and integrity checks only: no replay. Safe for every application launch (O(size of record)). */
export function checkRecordShape(raw: unknown): VerifyResult | LiveMatchRecord {
  if (!isObj(raw)) return reject('not_an_object');
  const r = raw as unknown as LiveMatchRecord;
  if (r.schema !== LIVE_RECORD_SCHEMA || !Array.isArray(r.attempts) || !isObj(r.setup) || !isObj(r.outcome)) return reject('schema');
  if (r.engine !== LIVE_ENGINE) return reject('engine_mismatch');
  // An unknown or older rules/record version is kept (recoverable) rather than reinterpreted with current rules.
  if (r.version !== LIVE_RECORD_VERSION || r.rulesVersion !== RULES_VERSION || r.setupVersion !== SPORTING_SETUP_VERSION) return reject('unsupported_version', undefined, true);
  if (r.attempts.length === 0 || r.attempts.length > LIMITS.maxAttempts) return reject('limits');
  let inputs = 0;
  for (const a of r.attempts as readonly unknown[]) {
    const x = a as Partial<AttemptRecord>;
    if (!isObj(a) || !Array.isArray(x.inputs) || !Number.isInteger(x.ticks) || x.ticks! < 1 || x.ticks! > LIMITS.maxTicksPerAttempt || x.inputs.length > LIMITS.maxInputsPerAttempt) return reject('limits');
    inputs += x.inputs.length;
  }
  if (inputs > LIMITS.maxInputsTotal) return reject('limits');
  if (setupDigestOf(r.setup, r.scale) !== r.setupDigest) return reject('setup_digest');
  if (r.slot !== r.setup.seed) return reject('slot');
  if (matchIdOf(r.setupDigest, r.attempts, r.outcome) !== r.matchId) return reject('match_id');
  if (digestOf(r.outcome) !== r.outcomeDigest) return reject('outcome_digest');
  return r;
}

/**
 * Full verification by deterministic replay. Compares OUTCOMES, never event-level floats: JSC and V8 produce different
 * float event logs for the same point but identical outcomes, so event hashes are not a valid cross-engine check.
 * What this proves: the record is a legal, internally consistent set under the kernel rules for this setup and seeds.
 * What it cannot prove: that inputs came from a human rather than a bot (local single-player save).
 */
export function verifyLiveRecord(raw: unknown, now: () => number = () => Date.now()): VerifyResult {
  const shaped = checkRecordShape(raw);
  if ('ok' in shaped) return shaped;
  const r = shaped;
  const t0 = now();
  const set = new LiveSet('near');
  const builds = setupBuilds(r.setup, r.scale);
  const facts: PointFacts[] = [];
  for (let i = 0; i < r.attempts.length; i += 1) {
    const a = r.attempts[i]!;
    if (set.winner) return reject('extra_attempts', i);
    const expected = strip(set.next());
    if (expected.server !== a.spec.server || expected.attempt !== a.spec.attempt || expected.deuce !== a.spec.deuce) return reject('schedule', i);
    const point = replayPoint({ version: RULES_VERSION, scenario: 'serve', seed: liveSeed(r.setup.seed, i), ticks: a.ticks, inputs: a.inputs as TickInput[],
      styles: r.setup.styles, builds, receiver: 'near', serve: expected });
    if (!point.result) return reject('replay_unfinished', i);
    if (point.tick !== a.ticks) return reject('tick_mismatch', i);
    const scored = set.record(point.result, point.hits);
    if (scored) { const f = pointFacts(point.events); if (f) facts.push(f); }
  }
  if (!set.winner) return reject('not_finished');
  const outcome: LiveOutcome = { winner: set.winner, finalScore: set.scoreAfter(), scoredPoints: set.history.length };
  if (digestOf(outcome) !== r.outcomeDigest || digestOf(outcome) !== digestOf(r.outcome)) return reject('outcome_mismatch');
  return { ok: true, outcome, facts, replayMs: now() - t0 };
}

/** The only fields an existing reward path needs: nothing else about a live record may influence rewards. */
export function rewardInput(outcome: LiveOutcome): { winner: 'player_pair' | 'opponent_pair'; finalScore: MatchScoreState } {
  return { winner: outcome.winner === 'near' ? 'player_pair' : 'opponent_pair', finalScore: outcome.finalScore };
}
