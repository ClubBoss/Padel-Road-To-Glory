import type { CupProgress } from '../careerReputation/model';
import { LEAGUE_POINTS } from '../longTerm/actualWorldRanking';
import type { LongTermView } from '../longTerm/context';
import type { PersonalRanking } from '../longTerm/personalRank';
import { POINTS } from '../longTerm/worldAscent';
import { CUP_CHAIN } from './season';
import { DIVISION_ROMAN } from './view';

/**
 * Where the player stands in the world and what the next stage of the road brings. The place is the personal one: a pair takes two of them.
 * Before the first cup the player has no points and stands behind everybody. Nothing here is stored; the place after a title is an estimate,
 * because the other pairs go on playing.
 */
export type WorldPlace = Readonly<{ place: number; of: number; points: number; /** The pair in the first place. */ leader: string; next?: Readonly<{ name: string; points: number; place: number }> }>;
export const CUP_TITLE = { open: 'Open Cup', regional: 'Regional Cup', national: 'National Cup', world: 'World Cup' } as const;
export function worldPlace(long: LongTermView | undefined, own: PersonalRanking | undefined, cups: CupProgress | undefined): WorldPlace | undefined {
  const rows = (long?.actualRank ?? long?.startRank)?.ranking.filter(r => r.id !== 'you');
  if (!rows?.length) return undefined;
  const points = own?.you.points ?? 0, after = (gain: number) => 2 * rows.filter(r => r.points >= points + gain).length + 1;
  const cup = cups && CUP_CHAIN.find(tier => !cups.titles[tier]), div = cups?.division?.div;
  const step = cup ? { name: CUP_TITLE[cup], points: POINTS[cup === 'world' ? 'tour' : cup][4]! } : div ? { name: `Division ${DIVISION_ROMAN[div]} win`, points: POINTS[LEAGUE_POINTS[div]][4]! } : undefined;
  return { place: own?.you.place ?? after(0), of: 2 * rows.length + 1, points, leader: rows[0]!.name, ...(step ? { next: { ...step, place: after(step.points) } } : {}) };
}
