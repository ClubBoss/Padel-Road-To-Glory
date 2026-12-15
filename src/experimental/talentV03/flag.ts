// V0.3 Talent & Specialization UX opt-in (default off; isolated preview layer).
// Works on top of the /playtest convergence route without changing saves, physics, or settlement.

const CONVERGENCE_CHAIN = ['finish', 'beta', 'living', 'integrity', 'legacies', 'convergence'] as const;

/** Opt-in query: talent3=1 on the isolated convergence playtest chain. Default off. */
export function talent3Query(search: string): boolean {
  const q = new URLSearchParams(search);
  return q.get('talent3') === '1' && CONVERGENCE_CHAIN.every(k => q.get(k) === '1');
}

export function talent3Enabled(
  search: string = typeof location === 'undefined' ? '' : location.search,
  pathname: string = typeof location === 'undefined' ? '' : location.pathname,
): boolean {
  return /^\/playtest\/?$/.test(pathname) && talent3Query(search);
}

/** Query suffix that carries the opt-in across the Cup round trip (career -> Cup -> career). */
export function talent3Carry(search: string): string {
  return talent3Query(search) ? '&talent3=1' : '';
}
