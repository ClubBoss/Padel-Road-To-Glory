/**
 * PROPOSED contract (scratch, not in any branch). Types and pure functions only; no storage, no settlement writes.
 * One frozen setup in, one versioned record out, one adapter into the EXISTING PracticeMatch settlement path.
 */
import type { MatchPlan } from '../../core/match/rallyTrace';
import type { PracticeMatch } from '../../core/match/practiceMatch';
import type { MatchScoreEvent, MatchScoreState } from '../../core/match/contracts';
import type { PrimaryAxes } from '../../core/types';
import type { ArchiveLoadout } from '../bplus/archive';
import type { RpgMatchInput } from '../../core/match/rpgEffects';
import { oppositePair, tiebreakServer } from '../../core/match/rallyTrace';

export const SPORTING_CONTRACT_VERSION = 1 as const;
/** short-set-v1 == the rules enforced by core scoreValidation.validShortSet today (4 games, win by 2, tie-break at 4-4 to 7 win by 2, 4th point wins a game). */
export type RulesetId = 'short-set-v1';
export type EngineId = 'precomputed-auto' | 'live-kernel';

export interface AthleteSetup {
  readonly id: 'hero' | 'partner' | 'rival_a' | 'rival_b';
  readonly name: string;
  /** Permanent athlete axes only. Alone decide talent eligibility. */
  readonly permanent: Readonly<PrimaryAxes>;
  /** Effective match axes = permanent + additive gear (one triple; never re-add slot bonuses). */
  readonly effective: Readonly<PrimaryAxes>;
  /** Presentation only. Never read by the sporting runtime. */
  readonly loadout?: Readonly<ArchiveLoadout>;
}

/** Frozen from a read-only projection of the draft that prepareDeltaMatch already builds (encounterSnapshot is private). */
export interface SportingSetup {
  readonly version: typeof SPORTING_CONTRACT_VERSION;
  readonly seq: number;                 // matchSeq + 1: the exactly-once key
  readonly seed: string;                // createdAtMs + ':delta:' + seq, same as Auto
  readonly ruleset: RulesetId;
  readonly plan: MatchPlan;
  readonly champion: boolean;
  readonly arenaEvent?: 'glass' | 'overhead' | 'precision';
  readonly elite?: boolean;
  readonly frontierIndex: number;
  readonly rivalName: string;
  readonly rivalStyle: 'net_crushers' | 'glass_retrievers' | string;
  readonly partnerId: string;
  readonly chemistry: number;
  readonly playerSide: 'left' | 'right';
  readonly athletes: readonly [AthleteSetup, AthleteSetup, AthleteSetup, AthleteSetup];
  readonly sportingEngine: string | undefined; // state.sportingEngine, must be echoed by the adapter
  readonly rpg?: RpgMatchInput;                // talent eligibility and active mask, frozen
}

export type PointCause = 'winner' | 'second_bounce' | 'net' | 'out' | 'own_floor' | 'own_mesh' | 'direct_wall' | 'service_fault' | 'double_fault' | 'timeout';
export interface PointRecord {
  readonly index: number;
  readonly server: 'player_pair' | 'opponent_pair';
  readonly winner: 'player_pair' | 'opponent_pair';
  readonly cause: PointCause;
  readonly shot: MatchScoreEvent['shotType'];
  readonly hits: number;
  readonly ticks: number;
}
export interface SportingMatchRecord {
  readonly version: typeof SPORTING_CONTRACT_VERSION;
  readonly kind: 'sporting-match-record';
  readonly engine: EngineId;
  readonly rulesVersion: number;        // kernel RULES_VERSION
  readonly setup: SportingSetup;
  readonly inputLog: readonly { readonly point: number; readonly tick: number; readonly move: { x: number; z: number } | null; readonly aim?: { x: number; y: number } | null }[];
  readonly points: readonly PointRecord[];
  readonly winner: 'player_pair' | 'opponent_pair';
  readonly provenance: 'live-local' | 'auto';
}

const labels = ['0', '15', '30', '40'];
/** Adapter: record -> PracticeMatch, recomputing score with the core short-set rules (no second scoring system). */
export function toPracticeMatch(record: SportingMatchRecord): PracticeMatch {
  const s = record.setup;
  let p = 0, o = 0, gp = 0, go = 0, server: 'player_pair' | 'opponent_pair' = 'player_pair', winner: 'player_pair' | 'opponent_pair' | undefined;
  const events: MatchScoreEvent[] = [];
  for (const pt of record.points) {
    if (winner) throw new Error('points after set end');
    const tie = gp === 4 && go === 4;
    const sv = tie ? tiebreakServer(server, p + o) : server;
    let finished = false;
    if (pt.winner === 'player_pair') p++; else o++;
    if (tie) { if (Math.max(p, o) >= 7 && Math.abs(p - o) >= 2) { if (p > o) gp++; else go++; finished = true; } }
    else if (p === 4 || o === 4) { if (p === 4) gp++; else go++; p = 0; o = 0; server = oppositePair(server); finished = Math.max(gp, go) >= 4 && Math.abs(gp - go) >= 2; }
    const sc: MatchScoreState = { setsWonPlayer: Number(finished && gp > go), setsWonOpponent: Number(finished && go > gp), gamesPlayer: gp, gamesOpponent: go,
      pointDisplayPlayer: tie ? String(p) : labels[p]!, pointDisplayOpponent: tie ? String(o) : labels[o]!, isTieBreak: !finished && gp === 4 && go === 4, servingPair: sv };
    events.push({ eventIndex: events.length, pointNumber: events.length + 1, rallyLength: Math.max(1, pt.hits), winningPair: pt.winner, shotType: pt.shot, scoreAfter: sc, commentary: 'live' });
    if (finished) winner = pt.winner;
  }
  if (!winner) throw new Error('incomplete set');
  if (winner !== record.winner) throw new Error('record winner disagrees with core scoring');
  return { seed: s.seed, playerName: s.athletes[0].name, partnerName: s.athletes[1].name, playerSide: s.playerSide, opponentName: s.rivalName,
    plan: s.plan, tacticalShift: s.plan, events, winner, finalScore: events.at(-1)!.scoreAfter,
    ...(s.sportingEngine ? { sportingEngine: s.sportingEngine as never } : {}), ...(s.rpg ? { rpg: s.rpg } : {}) } as PracticeMatch;
}

/** Outcome-level digest: no floats, so it is stable across JS engines (proof B). */
export const outcomeDigest = (pts: readonly PointRecord[]) => pts.map(x => `${x.winner[0]}${x.cause}:${x.hits}:${x.ticks}`).join('|');

/** Trust boundary: structural validators accept forged-but-consistent records, so re-simulate from setup + inputLog. */
export function verifyOutcome(record: SportingMatchRecord, replay: (r: SportingMatchRecord) => readonly PointRecord[]): { ok: boolean; firstMismatch?: number } {
  const again = replay(record);
  if (again.length !== record.points.length) return { ok: false, firstMismatch: Math.min(again.length, record.points.length) };
  for (let i = 0; i < again.length; i++) {
    const a = again[i]!, b = record.points[i]!;
    if (a.winner !== b.winner || a.cause !== b.cause || a.hits !== b.hits || a.ticks !== b.ticks) return { ok: false, firstMismatch: i };
  }
  return { ok: true };
}
