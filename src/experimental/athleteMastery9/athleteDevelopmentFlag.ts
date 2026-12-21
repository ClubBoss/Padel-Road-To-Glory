import { techniqueMasteryEnabled } from './techniqueMasteryFlag';

/** Athlete Development challenger: the ordinary technique pilot plus bounded, earned post-cap element training. */
export const ATHLETE_DEVELOPMENT_FLAG = 'athleteDevelopment1';
export const LONG_ATHLETE_FLAG = 'longAthlete1';
export const LONG_ATHLETE_DB_SUFFIX = '_long_athlete_v1';
export function longAthleteEnabled(path:string,host:string,q:URLSearchParams) {
  return athleteDevelopmentEnabled(path,host,q) && q.getAll(LONG_ATHLETE_FLAG).length===1 && q.get(LONG_ATHLETE_FLAG)==='1';
}
export const ATHLETE_DEVELOPMENT_DB_SUFFIX = '_athlete_development_v1';

export function athleteDevelopmentEnabled(path: string, host: string, q: URLSearchParams): boolean {
  return techniqueMasteryEnabled(path, host, q) &&
    q.getAll(ATHLETE_DEVELOPMENT_FLAG).length === 1 && q.get(ATHLETE_DEVELOPMENT_FLAG) === '1';
}
