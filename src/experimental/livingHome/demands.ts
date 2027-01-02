import { kitItems, kitPoints } from '../bplus/kitPoints';
import type { DeltaState } from '../w19/deltaEngine';
import { LIVING_AXES, livingLevel, type LivingAxis } from './rules';

/** What a big match asks for: the weakest attribute, and the kit the athlete wears. */
export type Ask = Readonly<{ body: number; gear: number }>;
export const CLUB_ASKS: readonly Ask[] = [{ body: 5, gear: 1 }, { body: 8, gear: 3 }, { body: 10, gear: 6 }, { body: 12, gear: 9 }];
export const CUP_ASKS = { open: { body: 14, gear: 10 }, regional: { body: 16, gear: 12 }, national: { body: 19, gear: 14 }, world: { body: 21, gear: 16 } } as const satisfies Record<string, Ask>;
/** Fair comparable TEST: actual rating and successive sporting titles qualify. Development remains optional. */
export const fairRatingAdmission = (d:DeltaState):boolean => d.roadV1?.comparableV1===1&&d.archive?.comparableEconomyV1?.v===3;
/** Divisions III, II and I of the World League. */
export const LEAGUE_ASKS: readonly Ask[] = [{ body: 22, gear: 17 }, { body: 22, gear: 18 }, { body: 23, gear: 19 }];
export type Readiness = Readonly<{ ask: Ask; body: number; weakest: LivingAxis; gear: number; ready: boolean }>;
/** Strength of the worn kit as one number: the same points the court and the shop use. */
export const gearStrength = (d: DeltaState): number => { if (!d.archive) return 0; const p = kitPoints(kitItems(d.archive)); return Math.floor(p.power + p.agility + p.control); };
export function readiness(d: DeltaState, ask: Ask): Readiness {
  const weakest = LIVING_AXES.reduce((a, b) => livingLevel(d, b) < livingLevel(d, a) ? b : a), body = livingLevel(d, weakest), gear = gearStrength(d);
  return { ask, body, weakest, gear, ready: body >= ask.body && gear >= ask.gear };
}
export const clubReadiness = (d: DeltaState): Readiness | undefined => d.archive?.arenaWinTourTestV1!==1 && d.livingV1 && d.cleared < CLUB_ASKS.length ? readiness(d, CLUB_ASKS[d.cleared]!) : undefined;
/** The same question for the road after the Crown: a cup, or a division of the World League (3, 2, 1). */
export type Stage = keyof typeof CUP_ASKS | 1 | 2 | 3;
export const stageAsk = (stage: Stage): Ask => typeof stage === 'number' ? LEAGUE_ASKS[3 - stage]! : CUP_ASKS[stage];
export const STAGE_NAME = (stage: Stage): string => typeof stage === 'number' ? `World League, Division ${'I'.repeat(stage)}` : `${stage[0]!.toUpperCase()}${stage.slice(1)} Cup`;
/** The next step after the Crown: the first cup not won yet, then the division being played. Nothing once the road is walked. */
export function nextStage(titles: Readonly<Partial<Record<keyof typeof CUP_ASKS, number>>> | undefined, division: number | undefined): Stage | undefined {
  return (['open', 'regional', 'national', 'world'] as const).find(tier => !titles?.[tier]) ?? (division === 1 || division === 2 || division === 3 ? division : undefined);
}
export const stageReady = (d: DeltaState, stage: Stage): boolean => fairRatingAdmission(d) || d.archive?.arenaWinTourTestV1===1 || !d.livingV1 || readiness(d, stageAsk(stage)).ready;
/** A title that has begun is always played out. */
export const titleReady = (d: DeltaState): boolean => !d.livingV1 || Boolean(d.draft?.champion) || (clubReadiness(d)?.ready ?? true);
