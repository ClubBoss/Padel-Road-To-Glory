import { ordinaryRoster } from '../liveSettlement/threePairRoster';
import type { PrimaryAxes } from '../../core/types';
import { DELTA_ARENA_RIVALS } from '../w19/deltaEngine';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { ratingOf, strengthOf, TYPES, type Player } from './playerFormula';
import { typeOfPair } from './playerTypes';

/** Every named pair of the career with the strength its own card gives. The card stays the only source of a pair's stats. */
export const LEAGUE: Readonly<Record<string, PrimaryAxes>> = Object.fromEntries([
  ...FRONTIERS.flatMap(f => [...ordinaryRoster(f.index, true), f.champion]), ...Object.values(DELTA_ARENA_RIVALS)].map(p => [p.name, p.axes]));
export function leaguePair(name: string): Player | undefined {
  const axes = Object.hasOwn(LEAGUE, name) ? LEAGUE[name]! : undefined; if (!axes) return undefined;
  const type = typeOfPair(name), row = TYPES[type];
  return { name, rating: ratingOf(strengthOf(axes)), type, axes, style: row.style, perk: row.perk };
}
