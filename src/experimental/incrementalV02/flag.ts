// V0.2 incremental career opt-in (Atlas §47.370 / §47.380: isolated flags, off by default).
// No dependencies, so routing code can import it cheaply.
/** The isolated PEX outcomes route chain (same flags its Cup round trip carries). */
const OUTCOMES_CHAIN = ['finish', 'beta', 'living', 'integrity', 'legacies', 'convergence', 'closure', 'experience', 'quickwins',
  'premium2', 'complete', 'grand', 'floors', 'wave1', 'continuous', 'next', 'follow', 'journeys', 'outcomes'] as const;

/** Disposable experimental v1 save, never the production or any accepted challenger database. */
export const INC2_CAREER_DB = 'padel_int02_lead_career_v1';
/** Its own v1 Cup progress, so the slice never shares Cup state with an accepted challenger. */
export const INC2_CUP_DB = 'padel_int02_lead_cup_v1';

/** Isolated disposable v2 ledger + F1_fame_reach database namespace (Atlas §47.380, default off). */
export const INC2_V2_CAREER_DB = 'padel_antigravity_ledger_eco_v2';
/** Isolated v2 Cup progress database namespace. */
export const INC2_V2_CUP_DB = 'padel_antigravity_ledger_eco_cup_v2';

/** Opt-in query: inc2=1 on the full isolated outcomes chain only. `inc2ladder=160` selects the 8 x 20 control ladder. */
export function inc2Query(search: string): boolean {
  const q = new URLSearchParams(search);
  return q.get('inc2') === '1' && OUTCOMES_CHAIN.every(k => q.get(k) === '1');
}

/** Opt-in query for isolated v2 expanded ledger + F1_fame_reach audience economy (`inc2eco=v2`). Default off. */
export function inc2EcoV2Query(search: string): boolean {
  return inc2Query(search) && new URLSearchParams(search).get('inc2eco') === 'v2';
}

export function inc2Enabled(
  search: string = typeof location === 'undefined' ? '' : location.search,
  pathname: string = typeof location === 'undefined' ? '' : location.pathname,
): boolean {
  return /^\/playtest\/?$/.test(pathname) && inc2Query(search);
}

export function inc2EcoV2Enabled(
  search: string = typeof location === 'undefined' ? '' : location.search,
  pathname: string = typeof location === 'undefined' ? '' : location.pathname,
): boolean {
  return /^\/playtest\/?$/.test(pathname) && inc2EcoV2Query(search);
}

export function inc2Ladder(search: string = typeof location === 'undefined' ? '' : location.search): 'phase2-200' | 'control-160' {
  return new URLSearchParams(search).get('inc2ladder') === '160' ? 'control-160' : 'phase2-200';
}

export function inc2CareerDb(search: string = typeof location === 'undefined' ? '' : location.search): string {
  return inc2EcoV2Query(search) ? INC2_V2_CAREER_DB : INC2_CAREER_DB;
}

export function inc2CupDb(search: string = typeof location === 'undefined' ? '' : location.search): string {
  return inc2EcoV2Query(search) ? INC2_V2_CUP_DB : INC2_CUP_DB;
}

/** Query suffix that keeps the opt-in through the Cup round trip (career -> Cup -> career). */
export function inc2Carry(search: string): string {
  if (!inc2Query(search)) return '';
  const q = new URLSearchParams(search);
  return (
    '&inc2=1' +
    (q.get('inc2ladder') === '160' ? '&inc2ladder=160' : '') +
    (q.get('inc2eco') === 'v2' ? '&inc2eco=v2' : '')
  );
}
