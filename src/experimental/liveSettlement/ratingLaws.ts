/**
 * Candidate laws of the one earned rating, Unified Alpha TEST only (docs/unified-alpha-challenge.md).
 * The TEST plays `hybrid`, which the owner accepted for it; the others exist to be measured on the same careers.
 *
 * Integers in, integers out, and no Math.exp or Math.pow: every engine derives the same ledger from the same bytes.
 * `foe` is the strength of the pair across the net: power + agility + control of its card and what its club gained (roadFields.ts).
 */
import { ROAD_TITLE_AT } from '../longTerm/preCrownRoad';
import { roadPoints, type RoadFieldId } from '../longTerm/roadFields';
import { comparableStakes,comparableStep,COMPARABLE_TITLE_GATES,COMPARABLE_WORLD_GATES } from '../longTerm/comparableRating';
import { FRONTIERS } from '../w181/idleBattlerEngine';

export const RATING_LAWS = ['fixed', 'eased', 'rival', 'hybrid', 'world-ladder', 'world-long-ladder', 'world-comparable-elo'] as const;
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
export const WORLD_RATING_GATE = { open: 460, regional: 520, national: 600, world: 700 } as const;
export type WorldRatingTier = keyof typeof WORLD_RATING_GATE;
export const LONG_ROAD_TITLE_AT=[200,650,1250,2000] as const;
export const LONG_WORLD_RATING_GATE={open:2600,regional:3500,national:4800,world:6500} as const;
export const isWorldRatingLaw=(law:RatingLawId|undefined)=>law==='world-ladder'||law==='world-long-ladder'||law==='world-comparable-elo';
export const worldGates=(law:RatingLawId|undefined)=>law==='world-comparable-elo'?COMPARABLE_WORLD_GATES:law==='world-long-ladder'?LONG_WORLD_RATING_GATE:WORLD_RATING_GATE;
export const titleGates=(law:RatingLawId|undefined)=>law==='world-comparable-elo'?COMPARABLE_TITLE_GATES:law==='world-long-ladder'?LONG_ROAD_TITLE_AT:ROAD_TITLE_AT;
function interpolate(x:number, anchors:readonly (readonly [number,number])[]):number{
  if(x<=anchors[0]![0])return anchors[0]![1];
  const i=anchors.findIndex(([a])=>x<=a),at=i<1?anchors.length-1:i;
  const [a,b]=anchors[at-1]!,[c,d]=anchors[at]!;return b+Math.floor((x-a)*(d-b)/(c-a));
}
/** Long TEST only: generated ordinary cohorts store their positively bound exact reference as a distinct rated kind. */
export const longFoeReference=(strength:number,field:RoadFieldId,postArena:boolean,worldOrdinary=false)=>worldOrdinary?strength:postArena?interpolate(worldFoeRating(strength),[[420,2000],[462,2700],[510,3600],[600,4900],[690,6600],[780,7250],[810,7500]]):interpolate(foeRating(strength,field),[[0,0],[50,200],[150,650],[290,1250],[420,2000]]);
export function longRatingStakes(rating:number,reference:number,postArena:boolean){
  const equal=postArena?22:28,lossBase=postArena?10:8,cutoff=postArena?500:650,d=gap(rating,reference,100),behind=rating-reference;
  let win=clamp(equal+2*d,2,equal+12),loss=clamp(lossBase-2*d,2,lossBase+12);
  if(rating<200)loss=0;else if(rating<350)loss=Math.ceil(loss/2);
  if(behind>0)win=Math.min(win,Math.max(2,Math.ceil((cutoff-behind)*2/25)));
  return {win:behind>=cutoff?0:win,loss};
}
/** Post-Arena only: integer card strength plus the admitted event's reference tier. Not player-scaled physics. */
export const worldFoeRating = (strength: number) => 420 + 6 * (strength - 42);
export function ratingStakes(law: RatingLawId, rating: number, strength: number, field: RoadFieldId, postArena = false, worldOrdinary=false,peak=rating): Readonly<{ win: number; loss: number }> {
  if(law==='world-comparable-elo')return comparableStakes(rating,strength,peak);
  if(law==='world-long-ladder')return longRatingStakes(rating,longFoeReference(strength,field,postArena,worldOrdinary),postArena);
  if (law === 'world-ladder' && postArena) {
    const standing = worldFoeRating(strength), difference = gap(rating, standing, 40);
    // A pair far below the athlete still pays ordinary earned rewards, not farmed rating.
    return { win: rating - standing >= 120 ? 0 : clamp(5 + difference, 1, 10),
      loss: clamp(3 - difference, 1, 6) };
  }
  const foe = foeRating(strength, field);
  // Newcomers lose nothing below 50; then wins pay a little less and losses cost a little more with every hundred points.
  const win = Math.max(3, 8 - Math.floor(rating / 100)), loss = Math.min(3, Math.floor((rating + 50) / 100));
  switch (law) {
    case 'fixed': return { win: 6, loss: 2 };
    case 'eased': return { win, loss };
    // The accepted +6/−2 against an equal pair; more for a stronger one, less for a weaker one.
    case 'rival': return { win: clamp(6 + gap(rating, foe, 30), 2, 10), loss: clamp(2 - gap(rating, foe, 60), 0, 4) };
    // `eased`, moved by at most two points for the pair. A newcomer's loss stays free.
    case 'world-ladder':
    case 'hybrid': return { win: clamp(win + clamp(gap(rating, foe, 60), -2, 2), 2, 10), loss: loss === 0 ? 0 : clamp(loss - clamp(gap(rating, foe, 60), -1, 1), 1, 4) };
  }
}
/** The rating after one more result and the change shown with it. A forfeit is never cheaper than the accepted −2. */
export function ratingStep(law: RatingLawId, rating: number, result: 'won' | 'lost' | 'forfeit', foe: number, field: RoadFieldId, postArena = false,worldOrdinary=false,peak=rating): { rating: number; change: number } {
  if(law==='world-comparable-elo')return comparableStep(rating,foe,peak,result);
  const { win, loss } = ratingStakes(law, rating, foe, field, postArena,worldOrdinary);
  const next = result === 'won' ? rating + win : Math.max(0, rating - (result === 'lost' ? loss : Math.max(2, loss)));
  return { rating: next, change: next - rating };
}
