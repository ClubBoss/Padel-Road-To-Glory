import { FRONTIERS } from '../w181/idleBattlerEngine';
import { DELTA_ARENA_EVENTS, DELTA_ARENA_RIVALS } from '../w19/deltaEngine';
import { DUET_CUP_MEDALS } from '../duetVisualExcellence/careerArt';
import { tourCupArt, visualWorldClubTrophy } from '../visualWorld/visualWorldAssets';

/**
 * Which new title a set on court would bring, known before the last point, so that the hall can celebrate it at once. Picture and
 * sound only: the title itself is settled from the saved record as before. The career brings what it already owns, the court reads it.
 */
export type OwnedTitles = Readonly<{ cleared: number; /** Ids in the cabinet. */ ids: readonly string[]; /** One more win closes the title series, or there is no series. */ last: boolean;
  /** The division of the World League that one more set wins. */ league?: 1 | 2 | 3 }>;
export type StakeSetup = Readonly<{ champion: boolean; frontierIndex: number; rivalName: string; bo3Leg?: unknown; clubRevisitV1?: unknown; rankedEventV1?: Readonly<{ div?: number }>;
  rankedCupEventV1?: Readonly<{ format: string; leg: number }> }>;
let owned: OwnedTitles | undefined;
export const bringTitles = (next: OwnedTitles | undefined) => { owned = next; };
export const ownedTitles = () => owned;

const TIER: Readonly<Record<string, string>> = { 'cup-v1': 'open', 'cup-regional-v1': 'regional', 'cup-national-v1': 'national', 'cup-world-v1': 'world' };
/** The id of the title in the cabinet (`club-0`, `medal-glass`, `cup-open`), or nothing when a win brings no new one. */
export function titleAtStake(setup: StakeSetup | undefined, own: OwnedTitles | undefined): string | undefined {
  if (!setup || !own || setup.clubRevisitV1) return undefined;
  const cup = setup.rankedCupEventV1, div = setup.rankedEventV1?.div;
  if (div) return own.league === div && !own.ids.includes(`league-${div}`) ? `league-${div}` : undefined;
  if (cup) { const tier = TIER[cup.format]; return tier && cup.leg === 1 && !own.ids.includes(`cup-${tier}`) ? `cup-${tier}` : undefined; }
  if (!setup.champion || setup.rankedEventV1) return undefined;
  if (own.cleared < FRONTIERS.length) return setup.frontierIndex === own.cleared && own.last && FRONTIERS[own.cleared]!.champion.name === setup.rivalName ? `club-${own.cleared}` : undefined;
  const event = DELTA_ARENA_EVENTS.find(e => DELTA_ARENA_RIVALS[e].name === setup.rivalName);
  return event && !own.ids.includes(`medal-${event}`) ? `medal-${event}` : undefined;
}
/** The picture of a title: the club's own trophy, the Arena medal or a cup in its metal. */
export function titleArt(id: string): string | undefined {
  const [kind, which = ''] = id.split('-');
  return kind === 'club' ? visualWorldClubTrophy(Number(which)) : kind === 'medal' ? DUET_CUP_MEDALS[which as keyof typeof DUET_CUP_MEDALS] : tourCupArt(kind === 'league' ? id : which);
}
