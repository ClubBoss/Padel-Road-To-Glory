// V0.2 incremental career opt-in (Atlas §47.370: isolated flag, off by default). No dependencies,
// so routing code can import it cheaply.
/** The isolated PEX outcomes route chain (same flags its Cup round trip carries). */
const OUTCOMES_CHAIN = ['finish', 'beta', 'living', 'integrity', 'legacies', 'convergence', 'closure', 'experience', 'quickwins',
  'premium2', 'complete', 'grand', 'floors', 'wave1', 'continuous', 'next', 'follow', 'journeys', 'outcomes'] as const;

/** Disposable experimental save, never the production or any accepted challenger database. */
export const INC2_CAREER_DB = 'padel_v02_incremental_disposable_v1';
/** Its own Cup progress, so the slice never shares Cup state with an accepted challenger. */
export const INC2_CUP_DB = 'padel_v02_incremental_cup_disposable_v1';

/** Opt-in query: inc2=1 on the full isolated outcomes chain only. `inc2ladder=160` selects the 8 x 20 control ladder. */
export function inc2Query(search: string): boolean {
  const q = new URLSearchParams(search);
  return q.get('inc2') === '1' && OUTCOMES_CHAIN.every(k => q.get(k) === '1');
}

export function inc2Enabled(
  search: string = typeof location === 'undefined' ? '' : location.search,
  pathname: string = typeof location === 'undefined' ? '' : location.pathname,
): boolean {
  return /^\/playtest\/?$/.test(pathname) && inc2Query(search);
}

export function inc2Ladder(search: string = typeof location === 'undefined' ? '' : location.search): 'phase2-200' | 'control-160' {
  return new URLSearchParams(search).get('inc2ladder') === '160' ? 'control-160' : 'phase2-200';
}

/** Query suffix that keeps the opt-in through the Cup round trip (career -> Cup -> career). */
export function inc2Carry(search: string): string {
  if (!inc2Query(search)) return '';
  return '&inc2=1' + (new URLSearchParams(search).get('inc2ladder') === '160' ? '&inc2ladder=160' : '');
}
