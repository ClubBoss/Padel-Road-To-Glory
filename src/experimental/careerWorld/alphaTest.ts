/**
 * Unified Alpha TEST (docs/unified-alpha-test.md): one isolated new career with every accepted TEST system at once.
 * Only the release page on a real loopback address can open it. It has its own storage, notes and backup files.
 * v2: the ledger binds the strength of every pair. Careers of the first build (v1) stay in their own storage, untouched and unread.
 */
export const ALPHA_TEST_MARK = 'unifiedAlphaTest';
export const ALPHA_TEST_DB_SUFFIX = '_unified_alpha_test_v2';
export const ALPHA_TEST_BACKUP_KIND = 'padel-unified-alpha-test-career-v2';
export const ALPHA_TEST_FILE = 'padel-unified-alpha-test-v2';
export const isAlphaTest = (db: string): boolean => db.endsWith(ALPHA_TEST_DB_SUFFIX);
/** Asked exactly once. The release page has already refused every mixed, repeated, wrong or remote request. */
export function alphaTest(query?: URLSearchParams): boolean {
  try { const q = query ?? new URLSearchParams(location.search); return q.getAll(ALPHA_TEST_MARK).length === 1 && q.get(ALPHA_TEST_MARK) === '1'; }
  catch { return false; }
}
/** Every other isolated TEST or career that an address must not ask for together with this one. */
const OTHERS = ['arenaWinTourTest', 'athleteIntegrationTest', 'career', 'equipmentBalanceTest', 'livingHomeV1', 'preCrownTest', 'rarityPoolTest', 'ratingTest', 'returnStreakTest', 'rivalIdentityTest', 'skillWebTest'];
export function alphaTestRoute(query?: URLSearchParams, origin?: string): boolean {
  try {
    const q = query ?? new URLSearchParams(location.search), url = new URL(origin ?? location.origin);
    return alphaTest(q) && ['http:', 'https:'].includes(url.protocol) && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname) && !OTHERS.some(mark => q.has(mark));
  } catch { return false; }
}
