import type { MatchPlan } from '../../core/match/rallyTrace';
import { CONTROL_RACKET_V2, POWER_RACKET_V2 } from '../bplus/racketChoiceV1';
import { legalDisciplinePoint } from '../livingWorld7/crownDisciplines';
import { INTEGRATED_RPG_V5 } from '../livePractice/heroMasteryV1';
import { summarizeLivePoints, type LiveSetReadout } from '../livePractice/liveMatchReadout';
import type { LivePoint } from '../livePractice/liveObjectives';
import { styleForPlan, type SportingSetup } from '../livePractice/sportingSetup';
import { D23_STAMINA_CAREER_KERNEL, type LiveMatchRecord } from '../liveSettlement/record';
import { DELTA_PLANS, type DeltaState } from '../w19/deltaEngine';
import { exactPostCrownLiveResult } from './rematchPreparation';

export type LateTacticalFocus = 'techniques' | 'training';
export type PostCrownTacticalActions = {
  returnToPreparation: (keyboard: boolean) => void;
  practiceAvailable?: boolean;
  openDevelopment: (focus: LateTacticalFocus, keyboard: boolean) => void;
};
type ReceiptFact = Parameters<typeof exactPostCrownLiveResult>[1];

/** This only checks receipt binding. A useful breakdown still needs explicit replay verification. */
export function canReadPostCrownTacticalReview(state: DeltaState, reward: ReceiptFact, record?: LiveMatchRecord, credit?: string) {
  return Boolean(record?.kernelVersion === D23_STAMINA_CAREER_KERNEL && record.setup.staminaCareerV1 === 1 &&
    record.setup.heroMasteryV1 === INTEGRATED_RPG_V5 && exactPostCrownLiveResult(state,reward,record,credit));
}

type DetailSetup = Pick<SportingSetup,'styles'|'courtSideV1'|'racketVariantV1'|'athletes'>;

/** Describes resolved replay events, never present-day kit or comparative strength. */
export function projectLateTacticalReview(setup: DetailSetup, points: readonly LivePoint[], changeoverPlan?: MatchPlan,
  read: LiveSetReadout = summarizeLivePoints(points)) {
  let ownVolleys = 0, partnerGlassReturns = 0;
  for (const {events} of points) for (const event of events) {
    if (event.kind !== 'stroke' || event.incoming <= 0 || (event.actor !== 'alex' && event.actor !== 'mateo')) continue;
    if (event.action === 'volley_fh' || event.action === 'volley_bh') ownVolleys++;
    if (event.actor === 'mateo' && event.offGlass) partnerGlassReturns++;
  }
  const airPlayable = legalDisciplinePoint(points,'rush') !== undefined;
  const focus: LateTacticalFocus = airPlayable ? 'techniques' : 'training';
  return {
    openingPlan: DELTA_PLANS.find(plan => styleForPlan(plan) === setup.styles.near),
    changeoverPlan, side: setup.courtSideV1, partner: setup.athletes[1].name,
    racketProfile: setup.racketVariantV1 === CONTROL_RACKET_V2 ? 'control' as const
      : setup.racketVariantV1 === POWER_RACKET_V2 ? 'power' as const : undefined,
    ownVolleys, partnerGlassReturns, ownGlassReturns: read.near.glassReturns,
    rivalLobs: read.far.lobs, rivalShortVolleys: read.far.frontCorners,
    netRush: read.near.netRushes, airPlayable, focus,
  };
}
export type LateTacticalFacts = ReturnType<typeof projectLateTacticalReview>;
