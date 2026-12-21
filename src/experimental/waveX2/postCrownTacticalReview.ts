import { createKitFitting, kitFittingPreview, kitFittingSlots } from './kitFitting';
import { COURT_WORLD } from '../integratedMatch/courtProjection';
import type { CourtSide } from '../../core/types';
import { crownMentorPreparation, type CrownMentorVisit } from '../livingWorld7/crownMentorPreparation';
import { matchIntent } from './waveX2Model';
import type { MatchPlan } from '../../core/match/rallyTrace';
import { CONTROL_RACKET_V2, POWER_RACKET_V2 } from '../bplus/racketChoiceV1';
import { legalDisciplinePoint } from '../livingWorld7/crownDisciplines';
import { INTEGRATED_RPG_V5 } from '../livePractice/heroMasteryV1';
import { summarizeLivePoints, type LiveSetReadout } from '../livePractice/liveMatchReadout';
import type { LivePoint } from '../livePractice/liveObjectives';
import { styleForPlan, type SportingSetup } from '../livePractice/sportingSetup';
import { isStaminaCareerRecord, type LiveMatchRecord } from '../liveSettlement/record';
import { DELTA_PLANS, type DeltaState } from '../w19/deltaEngine';
import { exactPostCrownLiveResult, preparationChoice, sameOrdinaryLivePreparation, type PreparationTarget } from './rematchPreparation';

export type LateTacticalFocus = 'techniques' | 'training';
export type PostCrownTacticalActions = {
  glassKitAvailable?: boolean;
  openNetRushPreparation?: (keyboard: boolean) => void;
  returnToPreparation: (keyboard: boolean, compareGlassKit?: boolean) => void;
  practiceAvailable?: boolean;
  mentorLessons?: {offers:readonly CrownMentorVisit[]; apply:(offer:CrownMentorVisit,keyboard:boolean)=>void};
  openDevelopment: (focus: LateTacticalFocus, keyboard: boolean) => void;
};
type ReceiptFact = Parameters<typeof exactPostCrownLiveResult>[1];

/** This only checks receipt binding. A useful breakdown still needs explicit replay verification. */
export function canReadPostCrownTacticalReview(state: DeltaState, reward: ReceiptFact, record?: LiveMatchRecord, credit?: string) {
  return Boolean(record && isStaminaCareerRecord(record) && record.setup.staminaCareerV1 === 1 &&
    record.setup.heroMasteryV1 === INTEGRATED_RPG_V5 && exactPostCrownLiveResult(state,reward,record,credit));
}

/** An earned lesson is an alternative for the same settled Live opponent,
 * not a new qualification or a recommendation inferred from the score. */
export function resultMentorLessons(state:DeltaState,reward:ReceiptFact,record:LiveMatchRecord|undefined,credit:string|undefined,
  side: CourtSide|undefined, remembered:PreparationTarget|undefined):CrownMentorVisit[] {
  if (!record || !canReadPostCrownTacticalReview(state,reward,record,credit)) return [];
  const rival=record.setup.rivalName;
  const intent=matchIntent(state,{kind:'ordinary',name:rival},true);
  return ['kiln','bedrock'].flatMap(school=>{
    const visit=crownMentorPreparation(state,school,intent,side,remembered);
    return visit && styleForPlan(visit.target.plan)!==record.setup.styles.near ? [visit] : [];
  });
}

type DetailSetup = Pick<SportingSetup,'styles'|'courtSideV1'|'racketVariantV1'|'athletes'>;

type RivalExchange = {point:number;shot:'pressure_lob'|'front_corner'} &
  ({reply:'rear_glass'|'returned';returner:'alex'|'mateo'} | {reply:'unreturned'});

/** One ordered opponent choice and its immediate consequence in the same scored point. */
function firstRivalExchange(points:readonly LivePoint[]):RivalExchange|undefined {
  for (const [p,{events,result}] of points.entries()) {
    for (const [i,shot] of events.entries()) {
      if (shot.kind!=='stroke' || (shot.actor!=='mia' && shot.actor!=='leo') || shot.incoming<=0) continue;
      const lob = shot.rivalDecision==='pressure_lob' && shot.action==='lob';
      const short = shot.rivalDecision==='front_corner' && (shot.action==='volley_fh' || shot.action==='volley_bh');
      if (!lob && !short) continue;
      const observed = {point:p+1,shot:lob ? 'pressure_lob' as const : 'front_corner' as const};
      let bounces=0, rear=false;
      for (let j=i+1;j<events.length;j++) {
        const event=events[j]!;
        if (event.kind==='surface') {
          // Omit ambiguous tapes and wrong-side or illegal first surfaces.
          if (event.team!=='near') break;
          if (event.surface==='floor') {
            if (bounces===0 && short && event.z>COURT_WORLD.HALF_L/2) break;
            bounces++;
          } else if (event.surface==='glass' && bounces===1) {
            if (event.wall==='rear_near') rear=true;
          } else break;
        } else if (event.kind==='stroke') {
          const returner=event.actor;
          if (bounces===1 && (returner==='alex' || returner==='mateo') && event.incoming>0 &&
              (lob ? rear && event.offGlass : !event.offGlass))
            return {...observed,reply:lob ? 'rear_glass' : 'returned',returner};
          break;
        } else if (event.kind==='point') {
          if (bounces===2 && (!lob || rear) && event.reason==='second_bounce' &&
              result.reason===event.reason && event.winner==='far' && result.winner==='far' &&
              event.terminal?.kind==='winner' && event.terminal.team==='far' &&
              event.terminal.actor===shot.actor && event.terminal.action===shot.action)
            return {...observed,reply:'unreturned'};
          break;
        }
      }
    }
  }
}

/** Describes resolved replay events, never present-day kit or comparative strength. */
export function projectLateTacticalReview(setup: DetailSetup, points: readonly LivePoint[], changeoverPlan?: MatchPlan,
  read: LiveSetReadout = summarizeLivePoints(points)) {
  let ownVolleys = 0, partnerGlassReturns = 0, athleteGlassReturns = 0;
  for (const {events} of points) for (const event of events) {
    if (event.kind !== 'stroke' || event.incoming <= 0 || (event.actor !== 'alex' && event.actor !== 'mateo')) continue;
    if (event.action === 'volley_fh' || event.action === 'volley_bh') ownVolleys++;
    if (event.offGlass && (event.action === 'glass_recover_fh' || event.action === 'glass_recover_bh')) {
      if (event.actor === 'alex') athleteGlassReturns++;
    }
    if (event.actor === 'mateo' && event.offGlass) partnerGlassReturns++;
  }
  const netRushPoint = legalDisciplinePoint(points,'rush');
  const airPlayable = netRushPoint !== undefined;
  const focus: LateTacticalFocus = airPlayable ? 'techniques' : 'training';
  return {
    openingPlan: DELTA_PLANS.find(plan => styleForPlan(plan) === setup.styles.near),
    changeoverPlan, side: setup.courtSideV1, partner: setup.athletes[1].name,
    racketProfile: setup.racketVariantV1 === CONTROL_RACKET_V2 ? 'control' as const
      : setup.racketVariantV1 === POWER_RACKET_V2 ? 'power' as const : undefined,
    ownVolleys, athleteGlassReturns, partnerGlassReturns, ownGlassReturns: read.near.glassReturns,
    rivalLobs: read.far.lobs, rivalShortVolleys: read.far.frontCorners,
    rivalExchange:firstRivalExchange(points),
    netRush: read.near.netRushes, netRushPoint, airPlayable, focus,
  };
}
export type LateTacticalFacts = ReturnType<typeof projectLateTacticalReview>;

/** Compare one already owned non-racket item. Avoid inferring actual shot benefits
 * or projecting a different versioned racket's effects from archive bonuses. */
export function glassContactKitFitting(state: DeltaState) {
  if (!state.development || state.trialPartner || state.sportResearch || state.training ||
      state.development.home || state.development.coach) return;
  let best: ReturnType<typeof createKitFitting>, bestControl = 0;
  for (const { slot, models } of kitFittingSlots(state)) {
    if (slot === 'racket') continue;
    for (const id of models) {
      const fitting = createKitFitting(state, { [slot]: id }, 'ordinary-collection');
      if (!fitting) continue;
      const preview = kitFittingPreview(state, fitting);
      const gain = preview ? preview.projected.control - preview.before.control : 0;
      if (gain > bestControl) { bestControl = gain; best = fitting; }
    }
  }
  return best;
}

/** Don't replace a valid separately selected preparation for an optional comparison. */
export function allowsGlassKitPreparation(state: DeltaState, intended: PreparationTarget,
  explicit: boolean, ...existing: (PreparationTarget | undefined)[]) {
  return !explicit && existing.every(current => !preparationChoice(state, current, true, true) ||
    sameOrdinaryLivePreparation(intended, current));
}
