import { FRONTIERS } from '../w181/idleBattlerEngine';

export const HERO_MASTERY_FIELD = 'heroMasteryV1' as const;
export type HeroMasteryV1 = 1;

/** New preparation only; the replay version is never selected by a query. */
export function clubhouseLiveHeroMasteryEnabled(path: string, host: string, query: URLSearchParams): boolean {
  return /^\/playtest\/?$/.test(path) && (host === '127.0.0.1' || host === 'localhost' || host === '[::1]') &&
    query.getAll('heroMastery1').length === 1 && query.get('heroMastery1') === '1';
}
export const hasHeroMasteryMark = (value: unknown): boolean =>
  Boolean(value && typeof value === 'object' && Object.hasOwn(value,HERO_MASTERY_FIELD));

export const isNamedOrdinaryPair = (frontier: number, rival: string): boolean =>
  Number.isInteger(frontier) && Boolean(FRONTIERS[frontier]?.ordinaryRivals.some(pair => pair.name === rival));

/** Marker values other than exact numeric 1 are preserved as unsupported. */
export function matchesHeroMasteryMark(
  setup: { readonly heroMasteryV1?: HeroMasteryV1 }, other: { readonly heroMasteryV1?: HeroMasteryV1 },
): boolean {
  return hasHeroMasteryMark(setup)
    ? setup.heroMasteryV1 === 1 && other.heroMasteryV1 === 1 && hasHeroMasteryMark(other)
    : !hasHeroMasteryMark(other);
}
