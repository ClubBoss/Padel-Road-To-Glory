import { pairsOf } from '../liveSettlement/threePairRoster';
import type { PrimaryAxisId } from '../../core/types';
import { kitLawOf } from '../liveSettlement/deltaAdapter';
import { configOf, sponsorCentsH, uniqueMilestones, type IncState } from '../incrementalV02/state';
import { famePermille } from '../incrementalV02/economy';
import type { RpgState } from '../../lib/legacies/progression';
import { recordedSets } from '../livingWorld7/worldModel';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import type { DeltaState } from '../w19/deltaEngine';
import { selectable } from '../waveX2/careerLegacy';
import { titleProgress, venueName, type ClubRating, type MatchChoice } from '../waveX2/waveX2Model';
import type { RivalMemory, WorldBlock } from './model';
import { starsOf, type StarId } from './rivalStars';

/**
 * The draw of the club the career stands at: the pairs that play there, what each of them has already been to this career, the pair
 * that holds the title and the club that comes after. Everything is read from the save. A row only carries a choice Matchday
 * already accepts, so the draw opens nothing earlier, asks for nothing and pays nothing.
 */
export type DrawPair = Readonly<{
  name: string; holder: boolean; met: boolean; won: number; lost: number;
  /** Games of the closest lost set of the losing run that is still open. */ closest?: readonly [number, number];
  stars: readonly StarId[]; /** Sets played since the last one with them, from three on. */ waited?: number; /** Absent while the set cannot be played now. */ choice?: MatchChoice;
}>;
export type DrawClub = Readonly<{ club: number; name: string; state: 'won' | 'now' | 'ahead'; /** Games of the title set, when it was recorded. */ score?: readonly [number, number] }>;
export type ClubDraw = Readonly<{
  club: number; name: string; wins: number; needed: number; open: boolean; rating?: ClubRating; pairs: readonly DrawPair[]; clubs: readonly DrawClub[];
  /** What the title brings an hour from the sponsor. */ sponsor?: readonly [was: number, now: number]; /** Existing clip-reach multiplier (permille) before and after this unique title. */ fame?: readonly [was: number, now: number]; next?: string;
}>;
type Memory = Pick<WorldBlock, 'rivals'>;
const own = (world: Memory, name: string): RivalMemory | undefined => Object.hasOwn(world.rivals, name) ? world.rivals[name] : undefined;

/** Head-to-head and the closest open loss. Nothing is said about a pair that was never met. */
export function pairSoFar(state: DeltaState, world: Memory, name: string): Pick<DrawPair, 'met' | 'won' | 'lost' | 'closest'> {
  const record = recordedSets(state, name), memory = own(world, name), near = memory && memory.run < 0 ? memory.near : undefined;
  return { met: Boolean(record || memory), won: record?.won ?? 0, lost: record?.lost ?? 0, ...(near && near[2] > 0 ? { closest: [near[2], near[3]] as const } : {}) };
}
/** Only on the way to the Crown: after it the World road and the season board are the draw. */
export function clubDraw(state: DeltaState, world: WorldBlock, inc?: IncState): ClubDraw | undefined {
  const here = FRONTIERS[state.cleared];
  if (!here || state.draft || state.tour?.active || state.matchSeq < 1) return undefined;
  const row = (name: string, choice: MatchChoice, holder = false): DrawPair => {
    const memory = own(world, name), waited = memory ? state.matchSeq - memory.last[0] : 0;
    return { name, holder, ...pairSoFar(state, world, name), stars: starsOf(memory), ...(!holder && waited >= 3 ? { waited } : {}), ...(selectable(state, choice) ? { choice } : {}) };
  };
  const { wins, needed, ready, rating } = titleProgress(state), was = sponsorCentsH(state), now = sponsorCentsH({ ...state, cleared: state.cleared + 1 });
  const config = inc && configOf(inc), milestones = uniqueMilestones(state);
  const fame = config ? [famePermille(config, milestones), famePermille(config, milestones + 1)] as const : undefined;
  return {
    club: state.cleared, name: venueName(here.name, false), wins, needed, open: ready, ...(rating ? { rating } : {}),
    pairs: [...pairsOf(state, state.cleared).map(r => row(r.name, { kind: 'ordinary', name: r.name })), row(here.champion.name, { kind: 'title' }, true)],
    clubs: FRONTIERS.map((f, club) => {
      const title = world.titles.find(t => t[0] === `club-${club}`);
      return { club, name: venueName(f.name, false), state: club < state.cleared ? 'won' : club === state.cleared ? 'now' : 'ahead', ...(club < state.cleared && title ? { score: [title[3], title[4]] as const } : {}) };
    }),
    ...(now > was ? { sponsor: [was, now] as const } : {}), ...(fame && fame[1] > fame[0] ? { fame } : {}),
    next: FRONTIERS[state.cleared + 1] ? venueName(FRONTIERS[state.cleared + 1]!.name, false) : 'World Circuit',
  };
}

/** What is different in the player since the last set lost to the title holders: points of each attribute and points of worn gear. */
export type SinceTry = Readonly<{ axes: readonly (readonly [PrimaryAxisId, number])[]; gear: number }>;
const AXES = ['power', 'agility', 'control'] as const;
/**
 * Undefined when the last title set was won, never played, or is too old for the athlete of that day to be remembered. Undefined too when
 * nothing here differs: endurance and techniques of that day are not in the save, so "the same player" cannot be said.
 */
export function sinceLastTry(state: DeltaState, world: WorldBlock, rpg: RpgState | undefined): SinceTry | undefined {
  const holder = FRONTIERS[state.cleared]?.champion.name, memory = holder ? own(world, holder) : undefined;
  if (!memory || memory.run >= 0 || !state.archive || !titleProgress(state).ready) return undefined;
  const then = world.grown?.find(r => r[0] === memory.last[0]);
  if (!then) return undefined;
  const law = kitLawOf(state, rpg, state.archive.equipped, state.athlete.selectedPartnerId), [, bare, kit] = then, round = (n: number) => Math.round(n * 10) / 10;
  const axes = AXES.flatMap((axis, i) => { const by = round(law.bare[axis] - bare[i]!); return by ? [[axis, by] as const] : []; });
  const gear = round(AXES.reduce((sum, axis, i) => sum + law.points[axis] - kit[i]!, 0));
  return axes.length || gear ? { axes, gear } : undefined;
}
