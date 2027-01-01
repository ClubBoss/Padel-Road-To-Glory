/**
 * Candidate laws of the one earned rating, Unified Alpha TEST only (docs/unified-alpha-challenge.md).
 * The TEST plays `hybrid`, which the owner accepted for it; the others exist to be measured on the same careers.
 *
 * Integers in, integers out, and no Math.exp or Math.pow: every engine derives the same ledger from the same bytes.
 * `foe` is the strength of the pair across the net: power + agility + control of its card and what its club gained (roadFields.ts).
 */
import { ROAD_TITLE_AT } from '../longTerm/preCrownRoad';
import { roadPoints, type RoadFieldId } from '../longTerm/roadFields';
import { FRONTIERS } from '../w181/idleBattlerEngine';

export const RATING_LAWS = ['fixed', 'eased', 'rival', 'hybrid'] as const;
export type RatingLawId = typeof RATING_LAWS[number];
/** What the Unified Alpha TEST plays: the owner's choice of 1 January 2027, for this TEST only. */
export const ALPHA_RATING_LAW: RatingLawId = 'hybrid';

/** Strength to rating: a club's champion, as strong as the field makes them, stands at the rating that opens that club's Championship. */
export const foeScale = (field: RoadFieldId): readonly (readonly [strength: number, rating: number])[] =>
  [[15, 0], ...FRONTIERS.map((f, club) => [f.champion.axes.power + f.champion.axes.agility + f.champion.axes.control + roadPoints(field, club, 'champion'), ROAD_TITLE_AT[club]!] as const)];
export function foeRating(foe: number, field: RoadFieldId): number {
  const scale = foeScale(field);
  if (foe <= scale[0]![0]) return 0;
  const at = scale.findIndex(([s]) => foe <= s), i = at < 1 ? scale.length - 1 : at;
  const [s0, r0] = scale[i - 1]!, [s1, r1] = scale[i]!;
  return r0 + Math.floor((foe - s0) * (r1 - r0) / (s1 - s0));
}
const clamp = (n: number, low: number, high: number) => Math.max(low, Math.min(high, n));
/** Steps of `size` rating points between the pair and the player, rounded to zero. */
const gap = (rating: number, standing: number, size: number) => Math.trunc((standing - rating) / size);

/** What a win adds and a loss takes, before the floor. Both are never negative. */
export function ratingStakes(law: RatingLawId, rating: number, strength: number, field: RoadFieldId): Readonly<{ win: number; loss: number }> {
  const foe = foeRating(strength, field);
  // Newcomers lose nothing below 50; then wins pay a little less and losses cost a little more with every hundred points.
  const win = Math.max(3, 8 - Math.floor(rating / 100)), loss = Math.min(3, Math.floor((rating + 50) / 100));
  switch (law) {
    case 'fixed': return { win: 6, loss: 2 };
    case 'eased': return { win, loss };
    // The accepted +6/−2 against an equal pair; more for a stronger one, less for a weaker one.
    case 'rival': return { win: clamp(6 + gap(rating, foe, 30), 2, 10), loss: clamp(2 - gap(rating, foe, 60), 0, 4) };
    // `eased`, moved by at most two points for the pair. A newcomer's loss stays free.
    case 'hybrid': return { win: clamp(win + clamp(gap(rating, foe, 60), -2, 2), 2, 10), loss: loss === 0 ? 0 : clamp(loss - clamp(gap(rating, foe, 60), -1, 1), 1, 4) };
  }
}
/** The rating after one more result and the change shown with it. A forfeit is never cheaper than the accepted −2. */
export function ratingStep(law: RatingLawId, rating: number, result: 'won' | 'lost' | 'forfeit', foe: number, field: RoadFieldId): { rating: number; change: number } {
  const { win, loss } = ratingStakes(law, rating, foe, field);
  const next = result === 'won' ? rating + win : Math.max(0, rating - (result === 'lost' ? loss : Math.max(2, loss)));
  return { rating: next, change: next - rating };
}
