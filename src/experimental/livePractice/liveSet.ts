import type { MatchScoreState } from '../../core/match/contracts';
import { oppositePair, tiebreakServer, type RallyPair } from '../../core/match/rallyTrace';
import type { ActorId, ServeSpec } from './simulation';
import type { PointResult, Team } from './ball';
import type { MatchFormat } from './courtLaw';

/**
 * Live set scoring. This is a thin driver over the accepted core short-set contract used by `simulatePracticeMatch`
 * and checked by `validShortSet`: a game is four points (so 3-3 is a golden point), a set is first to four games
 * by two, and a 4-4 set goes to a tie-break to seven by two. The server changes every game; in the tie-break the
 * core `tiebreakServer` rule applies. Nothing here is a second scoring system: `scoreAfter()` produces core
 * `MatchScoreState` values, and the tests replay them through `validShortSet`.
 * Court law 1 may shorten the match: first to one, two or three games, or first to three points. Three points are
 * served like a tie-break and are the final score themselves (3–1), because no game is completed.
 */
const PAIR: Record<Team, RallyPair> = { near: 'player_pair', far: 'opponent_pair' };
const TEAM: Record<RallyPair, Team> = { player_pair: 'near', opponent_pair: 'far' };
/** Games that win a shortened match outright; a full set keeps its two-game lead. */
export const GAMES: Partial<Record<MatchFormat, number>> = { games1: 1, games2: 2, games3: 3 };
const LABELS = ['0', '15', '30', '40'] as const;
const ORDER: Record<Team, readonly [ActorId, ActorId]> = { near: ['alex', 'mateo'], far: ['mia', 'leo'] };

export interface SetPointRecord { winner: Team; server: Team; serverId: ActorId; deuce: boolean; faults: number; doubleFault: boolean; rallyHits: number }

export class LiveSet {
  games: Record<Team, number> = { near: 0, far: 0 };
  points: Record<Team, number> = { near: 0, far: 0 };
  /** Server of the current game; flips after every game, as in the core short-set contract. */
  private server: RallyPair;
  private gamesServed: Record<Team, number> = { near: 0, far: 0 };
  private tieTurns: Record<Team, number> = { near: 0, far: 0 };
  private tied = false;
  private lastTieServer: RallyPair | undefined;
  private attempt: 1 | 2 = 1;
  private faults = 0;
  winner: Team | undefined;
  readonly history: SetPointRecord[] = [];

  constructor(firstServer: Team = 'near', readonly format: MatchFormat = 'set') { this.server = PAIR[firstServer]; }

  /** Points are counted one by one and the serve changes inside the game. */
  get tieBreak(): boolean { return !this.winner && (this.format === 'points3' || (this.format === 'set' && this.games.near === 4 && this.games.far === 4)); }
  get pointsInGame(): number { return this.points.near + this.points.far; }

  private servingPair(): RallyPair {
    return this.tieBreak ? tiebreakServer(this.server, this.pointsInGame) : this.server;
  }

  /** What the next serve is: who serves, from which half, and whether it is the first or second serve. */
  next(): ServeSpec & { team: Team } {
    const pair = this.servingPair();
    const team = TEAM[pair];
    if (this.tieBreak && pair !== this.lastTieServer) { this.tieTurns[team] += 1; this.lastTieServer = pair; }
    // Each partner serves a whole game in turn (A1, B1, A2, B2); in the tie-break the partners alternate turns.
    const index = (this.gamesServed[team] + (this.tieBreak ? this.tieTurns[team] - 1 : 0)) % 2;
    return { server: ORDER[team][index]!, attempt: this.attempt, deuce: this.pointsInGame % 2 === 0, team };
  }

  /** Apply the result of one attempt. A first-serve fault only moves to the second serve; every other result scores. */
  record(result: PointResult, hits = 0): SetPointRecord | undefined {
    if (this.winner) return undefined;
    const spec = this.next();
    const fault = result.reason === 'service_fault';
    if (fault && this.attempt === 1) { this.attempt = 2; this.faults += 1; return undefined; }
    const entry: SetPointRecord = { winner: result.winner, server: spec.team, serverId: spec.server, deuce: spec.deuce,
      faults: this.faults + Number(fault), doubleFault: fault, rallyHits: hits };
    this.attempt = 1;
    this.faults = 0;
    this.award(result.winner);
    this.history.push(entry);
    return entry;
  }

  private award(team: Team): void {
    this.points[team] += 1;
    const { near, far } = this.points;
    if (this.format === 'points3') {
      this.tied = true;
      if (this.points[team] === 3) { this.games = { ...this.points }; this.winner = team; }
      return;
    }
    if (this.tieBreak) {
      this.tied = true;
      if (Math.max(near, far) >= 7 && Math.abs(near - far) >= 2) {
        this.games[team] += 1;
        this.winner = team;
      }
      return;
    }
    if (near === 4 || far === 4) {
      this.games[team] += 1;
      this.gamesServed[TEAM[this.server]] += 1;
      this.points = { near: 0, far: 0 };
      this.server = oppositePair(this.server);
      const need = GAMES[this.format];
      if (need ? this.games[team] === need : this.games[team] >= 4 && Math.abs(this.games.near - this.games.far) >= 2) this.winner = team;
    }
  }

  /** Core `MatchScoreState` after the last scored point (the same shape `validShortSet` checks). */
  scoreAfter(): MatchScoreState {
    const tie = this.tied || this.tieBreak;
    const label = (n: number) => tie ? String(n) : LABELS[n]!;
    return {
      setsWonPlayer: this.winner === 'near' ? 1 : 0, setsWonOpponent: this.winner === 'far' ? 1 : 0,
      gamesPlayer: this.games.near, gamesOpponent: this.games.far,
      pointDisplayPlayer: label(this.points.near), pointDisplayOpponent: label(this.points.far),
      isTieBreak: this.tieBreak,
      servingPair: this.servingPair(),
    };
  }
}
