import { alphaStorageSuffix, alphaTest, worldRatingProfile } from './alphaTest';
import { RATING_TEST_DB_SUFFIX, ratingTest, roadTest } from './ratingTest';
/** Owner-approved isolated law-wave experiment. Only release bootstrap can
 * expose this exact opt-in on a real loopback origin; no ordinary career opts in. */
export const ARENA_WIN_TOUR_TEST_PARAM='arenaWinTourTest';
export const ARENA_WIN_TOUR_TEST_DB_SUFFIX='_arena_win_tour_test_v1';
export const ARENA_WIN_TOUR_TEST_BACKUP_KIND='padel-arena-win-tour-test-career-v1';
export const ARENA_WIN_TOUR_TEST_FILE='padel-arena-win-tour-test-v1';
export function arenaWinTourTestRoute(query?:URLSearchParams,origin?:string):boolean {
  try {
    const q=query??new URLSearchParams(location.search),url=new URL(origin??location.origin);
    return ['localhost','127.0.0.1','[::1]'].includes(url.hostname)&&q.getAll(ARENA_WIN_TOUR_TEST_PARAM).length===1&&q.get(ARENA_WIN_TOUR_TEST_PARAM)==='1';
  } catch {return false;}
}
export const arenaWinTourTestDb=(db:string)=>db.endsWith(ARENA_WIN_TOUR_TEST_DB_SUFFIX);
/** Read the nested mark as-is, not a truthy or URL-derived value. The whole
 * career checksum and domain validation are still checked by the decoder. */
export function arenaWinTourPayloadMatches(raw:string,test:boolean):boolean {
  try {
    const saved=JSON.parse(JSON.parse(raw).payload),archive=JSON.parse(JSON.parse(saved.delta).payload).archive;
    return test?archive?.arenaWinTourTestV1===1:!Object.hasOwn(archive??{},'arenaWinTourTestV1');
  }catch{return false;}
}

export const mantelSeenKey=(id:string|number,test=arenaWinTourTestRoute(),rated=ratingTest(),road=roadTest(),alpha=alphaTest(),world=worldRatingProfile())=>`padel.cm.mantel-seen.v2.${id}${alpha?alphaStorageSuffix(world):test?ARENA_WIN_TOUR_TEST_DB_SUFFIX:road?'_pre_crown_road_v2':rated?RATING_TEST_DB_SUFFIX:''}`;
