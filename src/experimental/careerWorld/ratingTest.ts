/** Unified career rating, isolated TEST (docs/unified-rating-test.md). A new career of its own, in its own storage. */
export const RATING_TEST_MARK = 'ratingTest';
export const RATING_TEST_DB_SUFFIX = '_unified_rating_test_v1';
export function ratingTest(query?: URLSearchParams): boolean {
  try { const q = query ?? new URLSearchParams(location.search); return q.getAll(RATING_TEST_MARK).length === 1 && q.get(RATING_TEST_MARK) === '1'; } catch { return false; }
}
/** Other isolated TESTs and profiles that an address must not ask for together with this one. */
const OTHERS = ['arenaWinTourTest', 'career', 'equipmentBalanceTest', 'livingHomeV1', 'rarityPoolTest', 'returnStreakTest', 'rivalIdentityTest', 'skillWebTest'];
/** The one address that opens the rating TEST: asked exactly once, alone, on a loopback origin. Anything else fails closed. */
export function ratingTestRoute(query?: URLSearchParams, origin?: string): boolean {
  try {
    const q = query ?? new URLSearchParams(location.search), url = new URL(origin ?? location.origin);
    return ratingTest(q) && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname) && !OTHERS.some(mark => q.has(mark));
  } catch { return false; }
}
