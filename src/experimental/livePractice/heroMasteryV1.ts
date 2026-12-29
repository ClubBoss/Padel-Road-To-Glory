import {threePairCard} from '../liveSettlement/threePairRoster';
import { FRONTIERS } from '../w181/idleBattlerEngine';

export const HERO_MASTERY_FIELD = 'heroMasteryV1' as const;
/** 1: d23 hero Soft Angle (frozen). 2: D23 Integrated Sporting RPG v1 (any admitted ordinary Live).
 * 3: v2, combined with the six rival profiles and changeover. 4: donor v3 with its provisional Earth coupling; 5: v4, tiers without that coupling; 6: bounded v5 depth pilot. */
export type HeroMasteryV1 = 1 | 2 | 3 | 4 | 5 | 6;
export const INTEGRATED_RPG_V1 = 2 as const;
export const INTEGRATED_RPG_V2 = 3 as const;
export const INTEGRATED_RPG_V3 = 4 as const;
export const INTEGRATED_RPG_V4 = 5 as const;
export const INTEGRATED_RPG_V5 = 6 as const;
export const isMasteredRpgMark = (value: unknown): value is 4 | 5 => value === 4 || value === 5 || value === 6;
export const isIntegratedRpgMark = (value: unknown): value is 2 | 3 | 4 | 5 | 6 => value === 2 || isCombinedRpgMark(value);
/** v2 and v3 share the rival-profile, changeover and record rules; v3 adds mastery tiers. */
export const isCombinedRpgMark = (value: unknown): value is 3 | 4 | 5 | 6 => value === 3 || isMasteredRpgMark(value);
export const isHeroMasteryValue = (value: unknown): value is HeroMasteryV1 => value === 1 || isIntegratedRpgMark(value);

/** Local Integrated Sporting RPG candidate; its own save namespace. Never selected by replay. */
export function clubhouseLiveIntegratedRpgEnabled(path: string, host: string, query: URLSearchParams): boolean {
  return /^\/playtest\/?$/.test(path) && (host === '127.0.0.1' || host === 'localhost' || host === '[::1]') &&
    query.getAll('rpgLive1').length === 1 && query.get('rpgLive1') === '1';
}

/** Explicit loopback-only depth pilot, separate from all existing saved careers. */
export function clubhouseLiveDepthPilotEnabled(path: string, host: string, query: URLSearchParams): boolean {
  return clubhouseLiveIntegratedRpgEnabled(path,host,query) &&
    query.getAll('rpgDepth1').length === 1 && query.get('rpgDepth1') === '1';
}

/** New preparation only; the replay version is never selected by a query. */
export function clubhouseLiveHeroMasteryEnabled(path: string, host: string, query: URLSearchParams): boolean {
  return /^\/playtest\/?$/.test(path) && (host === '127.0.0.1' || host === 'localhost' || host === '[::1]') &&
    query.getAll('heroMastery1').length === 1 && query.get('heroMastery1') === '1';
}
export const hasHeroMasteryMark = (value: unknown): boolean =>
  Boolean(value && typeof value === 'object' && Object.hasOwn(value,HERO_MASTERY_FIELD));

export const isNamedOrdinaryPair = (frontier: number, rival: string, thirdPairV1?:1): boolean =>
  Number.isInteger(frontier) && Boolean(thirdPairV1===1?threePairCard(frontier,rival):FRONTIERS[frontier]?.ordinaryRivals.some(pair => pair.name === rival));

/** Marker values other than exact numeric 1 to 6 are preserved as unsupported. */
export function matchesHeroMasteryMark(
  setup: { readonly heroMasteryV1?: HeroMasteryV1 }, other: { readonly heroMasteryV1?: HeroMasteryV1 },
): boolean {
  return hasHeroMasteryMark(setup)
    ? isHeroMasteryValue(setup.heroMasteryV1) && other.heroMasteryV1 === setup.heroMasteryV1 && hasHeroMasteryMark(other)
    : !hasHeroMasteryMark(other);
}
