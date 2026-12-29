import { pairsOf } from '../liveSettlement/threePairRoster';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { CLUB_RATING, type DeltaState } from '../w19/deltaEngine';
import { sponsorCentsH } from '../incrementalV02/state';
import { titleProgress, venueName, type ClubRating } from '../waveX2/waveX2Model';
import type { RivalMemory, SetFact, SetScore, WorldBlock } from './model';

/**
 * The road to the title of the club the career stands at: the two won sets that open the title set, the trophy and the pair that
 * holds it. It is read from the saved career after a set, so a defeat visibly takes nothing away. It pays, unlocks and saves nothing.
 */
export type ClubRoad = Readonly<{
  club: number; wins: number; needed: number; /** The title set can be played now. */ open: boolean; champion: string;
  /** This very set has filled the last filled place. */ fresh: boolean; lost: boolean; /** The lost set was the title set itself. */ title: boolean;
  /** Several losses in a row to the same pair, first and last, when the last one was closer; or the closest of them. */ tries?: Tries;
  /** New careers: the points on the way to the title set, and what this set moved. */ rating?: ClubRating; moved?: string;
}>;
export type Tries = Readonly<{ n: number; from: readonly [number, number]; to: readonly [number, number]; closer: boolean }>;
const margin = (s: SetScore) => s[2] - s[3], games = (s: SetScore) => [s[2], s[3]] as const;

/** What the losing run against a pair looks like so far. Nothing is said about a single loss. */
export function triesOf(memory: RivalMemory | undefined): Tries | undefined {
  if (!memory || memory.run > -2) return undefined;
  // `first` is the first set ever with this pair, so it opens the run only when every set since was lost.
  const opened = memory.first[1] === 0 && !memory.best, closer = opened && margin(memory.last) > margin(memory.first);
  if (closer) return { n: -memory.run, from: games(memory.first), to: games(memory.last), closer };
  return memory.near && memory.near[2] > 0 ? { n: -memory.run, from: games(memory.last), to: games(memory.near), closer: false } : undefined;
}

/** The road after an ordinary or a title set of the present club. Nothing for tours, cups, returns to earlier clubs and after the Crown. */
export function clubRoad(state: DeltaState, world: WorldBlock, fact: SetFact | undefined): ClubRoad | undefined {
  if (!fact || fact.seq !== state.matchSeq || world.seq !== state.matchSeq || fact.event || fact.call || fact.ranked || fact.veteran || state.tour?.active || state.cleared >= FRONTIERS.length) return undefined;
  const here = FRONTIERS[state.cleared]!, regular = pairsOf(state, state.cleared).some(r => r.name === fact.rival), title = fact.champion && fact.rival === here.champion.name;
  if (title ? fact.won : !regular || fact.champion) return undefined;
  const { wins, needed, ready, rating } = titleProgress(state), tries = fact.won ? undefined : triesOf(Object.hasOwn(world.rivals, fact.rival) ? world.rivals[fact.rival] : undefined);
  return { club: state.cleared, wins, needed, open: ready, champion: here.champion.name, fresh: fact.won && state.localWins <= needed, lost: !fact.won, title, ...(tries ? { tries } : {}),
    ...(rating ? { rating, ...(rating.open || (!fact.won && !rating.points) ? {} : { moved: fact.won ? `+${CLUB_RATING.win}` : `−${CLUB_RATING.loss}` }) } : {}) };
}

/** The club a title has just opened: its place on the road, the pairs that play there and what the title changed at home. */
export type NextClub = Readonly<{ club: number; name: string; pairs: readonly string[]; champion: string; sponsor?: readonly [was: number, now: number] }>;
export function nextClub(state: DeltaState, fact: SetFact | undefined): NextClub | undefined {
  const at = state.cleared, club = FRONTIERS[at], won = FRONTIERS[at - 1];
  if (!club || !won || !fact?.won || !fact.champion || fact.event || fact.call || fact.ranked || fact.veteran || state.tour?.active || fact.seq !== state.matchSeq || fact.rival !== won.champion.name) return undefined;
  const was = sponsorCentsH({ ...state, cleared: at - 1 }), now = sponsorCentsH(state);
  return { club: at, name: venueName(club.name, false), pairs: pairsOf(state, at).map(r => r.name), champion: club.champion.name, ...(now > was ? { sponsor: [was, now] as const } : {}) };
}
