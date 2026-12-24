import { PHYSICAL_V1 } from './physicalV1';

export type SoftAngleA1Mode = 'ordinary' | 'adaptive';

/** Only the frozen, unrewarded practice path may exercise A1. */
export function softAngleA1Mode(path: string, query: URLSearchParams, careerEntry: boolean): SoftAngleA1Mode | undefined {
  if (careerEntry || !/^\/practice\/live\/?$/.test(path) || query.get('entry') === 'career' ||
    query.has('savekey') || query.get('wave3') !== PHYSICAL_V1 ||
    !['early', 'intermediate', 'advanced'].includes(query.get('setup') ?? '')) return;
  const mode = query.get('softAngleA1');
  if (mode === 'ordinary' || mode === 'adaptive') return mode;
}

/** Both legal nominal flights need a comparable opponent reach estimate.
 * Prefer the ordinary target if no clear gain or any player shot is in flight. */
export function preferSoftAngleA1(ordinarySlack: number | undefined, angleSlack: number | undefined, committed: boolean) {
  return !committed && harderNominalReturn(ordinarySlack, angleSlack);
}

/** Geometry comparison only. Does not authorize changing a committed aim. */
export function harderNominalReturn(ordinarySlack: number | undefined, angleSlack: number | undefined) {
  return ordinarySlack !== undefined && angleSlack !== undefined &&
    Number.isFinite(ordinarySlack) && Number.isFinite(angleSlack) && angleSlack + 0.08 < ordinarySlack;
}
