/** Unified career rating, isolated TEST (docs/unified-rating-test.md). A new career of its own, in its own storage. */
import { ROAD_MARK } from '../longTerm/preCrownRoad';

export const RATING_TEST_MARK = 'ratingTest';
export const RATING_TEST_DB_SUFFIX = '_unified_rating_test_v1';
/** A rated career: the rating TEST, or the road to the Crown TEST that is built on it. Never both marks at once. */
export function ratingTest(query?: URLSearchParams): boolean {
  try {
    const q = query ?? new URLSearchParams(location.search), marks = [RATING_TEST_MARK, ROAD_MARK].filter(mark => q.has(mark));
    return marks.length === 1 && q.getAll(marks[0]!).length === 1 && q.get(marks[0]!) === '1';
  } catch { return false; }
}
/** Other isolated TESTs and profiles that an address must not ask for together with this one. */
const OTHERS = ['arenaWinTourTest', 'career', 'equipmentBalanceTest', 'livingHomeV1', 'rarityPoolTest', 'returnStreakTest', 'rivalIdentityTest', 'skillWebTest', 'athleteIntegrationTest', 'unifiedAlphaTest'];
/** The one address that opens the rating TEST: asked exactly once, alone, on a loopback origin. Anything else fails closed. */
export function ratingTestRoute(query?: URLSearchParams, origin?: string): boolean {
  try {
    const q = query ?? new URLSearchParams(location.search), url = new URL(origin ?? location.origin);
    return ratingTest(q) && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname) && !OTHERS.some(mark => q.has(mark));
  } catch { return false; }
}

export function roadTest(query?: URLSearchParams): boolean { try {const q=query??new URLSearchParams(location.search);return ratingTest(q)&&q.has(ROAD_MARK);}catch{return false;} }
