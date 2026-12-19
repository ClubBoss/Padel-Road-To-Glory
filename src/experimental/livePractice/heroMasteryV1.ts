import { FRONTIERS } from '../w181/idleBattlerEngine';

export const HERO_MASTERY_FIELD = 'heroMasteryV1' as const;
/** 1: d23 hero Soft Angle (frozen). 2: D23 Integrated Sporting RPG v1 (any admitted ordinary Live). */
export type HeroMasteryV1 = 1 | 2 | 3;
export const INTEGRATED_RPG_V1 = 2 as const;
export const INTEGRATED_RPG_V2 = 3 as const;
export const isIntegratedRpgMark = (value: unknown): value is 2 | 3 => value === 2 || value === 3;
export const isHeroMasteryValue = (value: unknown): value is HeroMasteryV1 => value === 1 || isIntegratedRpgMark(value);

/** Local Integrated Sporting RPG candidate; its own save namespace. Never selected by replay. */
export function clubhouseLiveIntegratedRpgEnabled(path: string, host: string, query: URLSearchParams): boolean {
  return /^\/playtest\/?$/.test(path) && (host === '127.0.0.1' || host === 'localhost' || host === '[::1]') &&
    query.getAll('rpgLive1').length === 1 && query.get('rpgLive1') === '1';
}

/** New preparation only; the replay version is never selected by a query. */
export function clubhouseLiveHeroMasteryEnabled(path: string, host: string, query: URLSearchParams): boolean {
  return /^\/playtest\/?$/.test(path) && (host === '127.0.0.1' || host === 'localhost' || host === '[::1]') &&
    query.getAll('heroMastery1').length === 1 && query.get('heroMastery1') === '1';
}
export const hasHeroMasteryMark = (value: unknown): boolean =>
  Boolean(value && typeof value === 'object' && Object.hasOwn(value,HERO_MASTERY_FIELD));

export const isNamedOrdinaryPair = (frontier: number, rival: string): boolean =>
  Number.isInteger(frontier) && Boolean(FRONTIERS[frontier]?.ordinaryRivals.some(pair => pair.name === rival));

/** Marker values other than exact numeric 1, 2 or 3 are preserved as unsupported. */
export function matchesHeroMasteryMark(
  setup: { readonly heroMasteryV1?: HeroMasteryV1 }, other: { readonly heroMasteryV1?: HeroMasteryV1 },
): boolean {
  return hasHeroMasteryMark(setup)
    ? isHeroMasteryValue(setup.heroMasteryV1) && other.heroMasteryV1 === setup.heroMasteryV1 && hasHeroMasteryMark(other)
    : !hasHeroMasteryMark(other);
}
