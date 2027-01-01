/** Unified career rating, isolated TEST (docs/unified-rating-test.md). A new career of its own, in its own storage. */
export const RATING_TEST_MARK = 'ratingTest';
export const RATING_TEST_DB_SUFFIX = '_unified_rating_test_v1';
export function ratingTest(query?: URLSearchParams): boolean {
  try { const q = query ?? new URLSearchParams(location.search); return q.getAll(RATING_TEST_MARK).length === 1 && q.get(RATING_TEST_MARK) === '1'; } catch { return false; }
}
