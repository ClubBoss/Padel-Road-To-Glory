import { assessBackGlass } from './glassAcademy';
import { DEFAULT_SEED, RACKET_COORDINATION_V1, type PracticePoint } from './simulation';

export type GlassMasteryStar = 0 | 1;
/** A single, fixed, disposable feed. Only a completed legal, explicit return
 * can earn the session-local star. Repeats never accumulate mastery. */
export function advanceGlassMastery(previous:GlassMasteryStar, point:Pick<PracticePoint,'scenario'|'seed'|'receiver'|'serve'|'racketVersion'|'events'|'result'>):GlassMasteryStar {
  if(previous || point.scenario!=='glass' || point.seed!==DEFAULT_SEED || point.receiver!=='near' || point.serve ||
      point.racketVersion!==RACKET_COORDINATION_V1 || !point.result) return previous;
  return assessBackGlass(point.events)==='command' ? 1 : 0;
}
