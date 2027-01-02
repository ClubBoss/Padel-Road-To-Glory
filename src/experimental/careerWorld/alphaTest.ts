/**
 * Unified Alpha TEST (docs/unified-alpha-test.md): one isolated new career with every accepted TEST system at once.
 * Only the release page on a real loopback address can open it. It has its own storage, notes and backup files.
 * v2: the ledger binds the strength of every pair. Careers of the first build (v1) stay in their own storage, untouched and unread.
 */
export const ALPHA_TEST_MARK = 'unifiedAlphaTest';
export const ALPHA_TEST_DB_SUFFIX = '_unified_alpha_test_v2';
export const ALPHA_TEST_BACKUP_KIND = 'padel-unified-alpha-test-career-v2';
export const ALPHA_TEST_FILE = 'padel-unified-alpha-test-v2';
export const WORLD_RATING_TEST_MARK = 'worldRatingTest';
export const WORLD_RATING_TEST_DB_SUFFIX = '_world_rating_test_v1' + ALPHA_TEST_DB_SUFFIX;
export const WORLD_RATING_TEST_BACKUP_KIND = 'padel-world-rating-test-career-v1';
export const WORLD_RATING_TEST_FILE = 'padel-world-rating-test-v1';
export const isWorldRatingTestDb = (db: string) => db.endsWith(WORLD_RATING_TEST_DB_SUFFIX);
export function worldRatingTest(query?: URLSearchParams): boolean {
  try { const q = query ?? new URLSearchParams(location.search); return alphaTest(q) && q.getAll(WORLD_RATING_TEST_MARK).length===1 && q.get(WORLD_RATING_TEST_MARK)==='1'; }
  catch { return false; }
}
export const LONG_WORLD_RATING_TEST_MARK='worldLongRatingTest';
export const LONG_WORLD_RATING_TEST_DB_SUFFIX='_world_long_rating_test_v1'+ALPHA_TEST_DB_SUFFIX;
export const LONG_WORLD_RATING_TEST_BACKUP_KIND='padel-world-long-rating-test-career-v1';
export const LONG_WORLD_RATING_TEST_FILE='padel-world-long-rating-test-v1';
export const isLongWorldRatingTestDb=(db:string)=>db.endsWith(LONG_WORLD_RATING_TEST_DB_SUFFIX);
export function longWorldRatingTest(query?:URLSearchParams):boolean{
  try{const q=query??new URLSearchParams(location.search);return alphaTest(q)&&!q.has(WORLD_RATING_TEST_MARK)&&q.getAll(LONG_WORLD_RATING_TEST_MARK).length===1&&q.get(LONG_WORLD_RATING_TEST_MARK)==='1';}catch{return false;}
}
export const COMPARABLE_WORLD_RATING_TEST_MARK='worldComparableRatingTest';
export const COMPARABLE_WORLD_RATING_TEST_DB_SUFFIX='_world_comparable_rating_test_v1'+ALPHA_TEST_DB_SUFFIX;
export const COMPARABLE_WORLD_RATING_TEST_BACKUP_KIND='padel-world-comparable-rating-test-career-v1';
export const COMPARABLE_WORLD_RATING_TEST_FILE='padel-world-comparable-rating-test-v1';
export const SMOOTH_COMPARABLE_DB_SUFFIX='_world_comparable_rating_test_v2'+ALPHA_TEST_DB_SUFFIX;
export const SMOOTH_COMPARABLE_BACKUP_KIND='padel-world-comparable-rating-test-career-v2';
export const SMOOTH_COMPARABLE_FILE='padel-world-comparable-rating-test-v2';
export const EXPLICIT_COMPARABLE_DB_SUFFIX='_world_comparable_rating_test_v3'+ALPHA_TEST_DB_SUFFIX;
export const EXPLICIT_COMPARABLE_BACKUP_KIND='padel-world-comparable-rating-test-career-v3';
export const EXPLICIT_COMPARABLE_FILE='padel-world-comparable-rating-test-v3';
export const FAIR_COMPARABLE_DB_SUFFIX='_world_comparable_rating_test_v4'+ALPHA_TEST_DB_SUFFIX;
export const FAIR_COMPARABLE_BACKUP_KIND='padel-world-comparable-rating-test-career-v4';
export const FAIR_COMPARABLE_FILE='padel-world-comparable-rating-test-v4';
export const isFairComparableDb=(db:string)=>db.endsWith(FAIR_COMPARABLE_DB_SUFFIX);
export const isExplicitComparableDb=(db:string)=>db.endsWith(EXPLICIT_COMPARABLE_DB_SUFFIX);
export const isSmoothComparableDb=(db:string)=>db.endsWith(SMOOTH_COMPARABLE_DB_SUFFIX);
export const isComparableWorldRatingTestDb=(db:string)=>db.endsWith(COMPARABLE_WORLD_RATING_TEST_DB_SUFFIX)||isSmoothComparableDb(db)||isExplicitComparableDb(db)||isFairComparableDb(db);
export function comparableWorldRatingTest(query?:URLSearchParams):boolean{
  try{const q=query??new URLSearchParams(location.search);return alphaTest(q)&&!q.has(WORLD_RATING_TEST_MARK)&&!q.has(LONG_WORLD_RATING_TEST_MARK)&&q.getAll(COMPARABLE_WORLD_RATING_TEST_MARK).length===1&&['1','2','3','4'].includes(q.get(COMPARABLE_WORLD_RATING_TEST_MARK)??'');}catch{return false;}
}
export function smoothComparableWorldRatingTest(query?:URLSearchParams):boolean{
  try{const q=query??new URLSearchParams(location.search);return comparableWorldRatingTest(q)&&q.get(COMPARABLE_WORLD_RATING_TEST_MARK)==='2';}catch{return false;}
}
export function explicitComparableWorldRatingTest(query?:URLSearchParams):boolean{
  try{const q=query??new URLSearchParams(location.search);return comparableWorldRatingTest(q)&&q.get(COMPARABLE_WORLD_RATING_TEST_MARK)==='3';}catch{return false;}
}
export function fairComparableWorldRatingTest(query?:URLSearchParams):boolean{
  try{const q=query??new URLSearchParams(location.search);return comparableWorldRatingTest(q)&&q.get(COMPARABLE_WORLD_RATING_TEST_MARK)==='4';}catch{return false;}
}
export type WorldRatingProfile=boolean|'long'|'comparable'|'comparable-smooth'|'comparable-explicit'|'comparable-fair';
export const worldRatingProfile=(q?:URLSearchParams):WorldRatingProfile=>fairComparableWorldRatingTest(q)?'comparable-fair':explicitComparableWorldRatingTest(q)?'comparable-explicit':smoothComparableWorldRatingTest(q)?'comparable-smooth':comparableWorldRatingTest(q)?'comparable':longWorldRatingTest(q)?'long':worldRatingTest(q);
export const worldRatingDbProfile=(db:string):WorldRatingProfile=>isFairComparableDb(db)?'comparable-fair':isExplicitComparableDb(db)?'comparable-explicit':isSmoothComparableDb(db)?'comparable-smooth':isComparableWorldRatingTestDb(db)?'comparable':isLongWorldRatingTestDb(db)?'long':isWorldRatingTestDb(db);
export const alphaStorageSuffix = (world=worldRatingProfile()) => world==='comparable-fair'?FAIR_COMPARABLE_DB_SUFFIX:world==='comparable-explicit'?EXPLICIT_COMPARABLE_DB_SUFFIX:world==='comparable-smooth'?SMOOTH_COMPARABLE_DB_SUFFIX:world==='comparable'?COMPARABLE_WORLD_RATING_TEST_DB_SUFFIX:world==='long'?LONG_WORLD_RATING_TEST_DB_SUFFIX:world?WORLD_RATING_TEST_DB_SUFFIX:ALPHA_TEST_DB_SUFFIX;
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
    return alphaTest(q) && ['http:', 'https:'].includes(url.protocol) && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname) && !OTHERS.some(mark => q.has(mark)) && (!q.has(WORLD_RATING_TEST_MARK) || worldRatingTest(q)&&!q.has(LONG_WORLD_RATING_TEST_MARK))&&(!q.has(LONG_WORLD_RATING_TEST_MARK)||longWorldRatingTest(q))&&(!q.has(COMPARABLE_WORLD_RATING_TEST_MARK)||comparableWorldRatingTest(q));
  } catch { return false; }
}
