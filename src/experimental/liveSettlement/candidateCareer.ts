import {freshSmoothEconomy} from '../economyPilot/comparableEconomy';
import {comparablePairOf} from '../longTerm/comparableRating';
import {buySkillRank,freshSkillWeb,resetSkillWeb} from '../skillWeb/careerPlan';
import {livingLevel} from '../livingHome/rules';
import { stageReady } from '../livingHome/demands';
import { freshRoad, roadEnter, roadEntryBlock, roadNext, type RoadKind } from '../longTerm/preCrownRoad';
import { groundOfDraft } from '../careerWorld/grounds';
import { isEventSet } from '../livePractice/wholeCourt';
import {exchangeKnownTechnique} from '../athleteMastery9/techniqueExchange';
import { eligiblePartnerGrowthDraft, veteranPartnerGrowth, validPartnerMatchHistoryAdvance } from '../longTerm/partnerVeteranGrowth';
import {worldCourtPolicy} from '../longTerm/worldCourtProfile';
import { defended } from '../careerWorld/crown';
import type { WorldBlock } from '../careerWorld/model';
import {ratedWorldChoices,LONG_WORLD_COHORT_WEEK} from '../longTerm/ratedWorldChoices';
import {worldCourtProfile} from '../longTerm/worldCourtProfile';
import {admittedWorldCourtPair} from '../longTerm/worldCourtAdmission';
import {rankedCupAccess,rankedRegionalCupAccess,rankedNationalCupAccess,rankedWorldCupAccess,startRankedCup,type CupRoad,type RankedCupTier,cancelRankedCup,rankedCupBinding} from '../longTerm/rankedCup';
import {hasRankedCupMark,rankedCupMatchesBinding} from '../longTerm/rankedCupMark';
import type {CallPairV1} from '../longTerm/callPair';
import { courtPair } from '../careerWorld/ladder';
import {startRankedEvent,cancelRankedEvent,rankedEventBinding,leagueRoad} from '../longTerm/rankedWorld';
import {hasRankedEventMark,rankedEventMatchesBinding} from '../longTerm/rankedEventMark';
import {worldEvidence} from '../longTerm/worldLedger';
import {primeQuickForm} from '../longTerm/primeQuick';
import { debitCash } from '../../core/economy/ledger';
import {arenaWinTourPayloadMatches} from '../careerWorld/arenaWinTourTest';
import {emptyTaskPP,FREE_RESPEC_MS} from '../careerWorld/taskPPTest';
import {rebuildRanks,rebuildReviewKey,placeRanks,respecRanks,previewDailyRespec,freeDailyRespec} from '../../lib/legacies/specializationRebuild';
import type {AxisRanks} from '../../lib/legacies/progression';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { TECHNIQUE_PROFILE_V1, isSecondCatalogue, techniqueAdmittedV1, type TechniqueIdV1 } from '../athleteMastery9/techniqueRegistryV1';
import { learnTechniqueV1, toggleTechniqueV1 } from '../../lib/legacies/progression';
import { learnFlatDrive, toggleFlatDrive } from '../../lib/legacies/progression';
import { hasStaminaCareerMark } from '../livePractice/unifiedStamina';
import { chooseRacketV1, hasLiveRacketVariantV1, type RacketModelChoiceV1, type RacketReviewV1 } from '../bplus/racketChoiceV1';
import { canPrepareClubRevisit, hasClubRevisitMark } from '../road8/clubRevisit';
import { decodeClockCandidate,rawBindsClubRevisit,hasRawVisionLongTerm,hasRawSkillWeb } from './candidateSave';
import { hasHeroMasteryMark, INTEGRATED_RPG_V4, INTEGRATED_RPG_V5, isCombinedRpgMark, isNamedOrdinaryPair, matchesHeroMasteryMark } from '../livePractice/heroMasteryV1';
import { d23RivalPolicyForOrdinaryLive, rivalPolicyForChampion } from '../livePractice/d23RivalAdapter';
import { hasOpponentPolicyMark, matchesOpponentPolicyMark } from '../livePractice/opponentPolicyV1';
import { appliedTrialClaim, signVerifiedTrial, type VerifiedTrialPartner } from './verifiedTrialPartner';
import { earnedCrownDisciplines } from '../livingWorld7/crownDisciplines';
import { applyLiveSpecialization } from '../talentV03/liveSpecialization';
import { advanceCrownMastery, beginCrownMastery, canOpenCrownMastery } from '../livingWorld7/crownMastery';
import { projectMatchRecipe, type MatchRecipe } from '../waveX2/careerBuild';
import { CROWN_SERIES_RIVALS, cancelCrownSeries, playCrownSeriesRound, startCrownSeries } from '../livingWorld7/postCrownSeries';
import type { MatchPlan } from '../../core/match/rallyTrace';
import { validChangeover } from './liveChangeover';
import { buildPointPlan, pointPlanReviewKey, POINT_PLAN_COST, type PointPlanId } from '../../lib/legacies/pointPlans';
import { bindsAthleteDevelopment, developmentBlock,allocate,canTrainElementAtCap,elementSessionAxis,ELEMENT_TRAINING_AXES,ELEMENT_TRAINING_EFFORT_CAP,type ElementTrainingAxis, creditSet, creditTraining, freshRpg, learnAngle, learnNetRush, toggleAngle, toggleNetRush, type Axis, type TechniqueId } from '../../lib/legacies/progression';
import { computeChecksum } from '../../adapters/storage/saveStorage';
import { bindsEconomyPilotMark, matchesEconomyPilotMark, type EconomyProfile } from '../economyPilot/profileMarker';
import { freshRarityTarget, selectRarityTarget } from '../bplus/rarityTarget';
import { dayOfClock, grantDailyCase, initEconomyPilot, initUpgradeTarget, initRacketRoles, initRarityOverlap, archiveTier, buyArchiveCase, equipArchiveModel, initEquipmentMastery, validArchive } from '../bplus/archive';
import { createArchiveCareer } from '../v10g/sportFirst';
import { startHomeProgram } from '../v10c/development';
import { reconcileWorldJournal } from '../longTerm/worldLedger';
import { freshAlphaRating, freshRating, worldRatingPeak } from './ratingLedger';
import { ALPHA_ROAD_FIELD, isRoadField, type RoadFieldId } from '../longTerm/roadFields';
import { earnedRatingPeak } from './ratingLedger';
import { ALPHA_RATING_LAW, RATING_LAWS, isWorldRatingLaw, titleGates, type RatingLawId } from './ratingLaws';
import { cancellable, forfeitRatedSet, ratedSetStarted, ratingHolds, savedRoadHolds, startRatedSet } from './ratedSave';
import { claimManualMerge, validManualMerge } from '../bplus/manualMerge';
import { lostSetMeter, startClubSeason, arenaLiveReady, besideTour, advanceDelta, type DeltaAdvanceOptions, DELTA_PLANS, lockDeltaTactic, postCrownOrdinaryLivePair, prepareDeltaMatch, settleDeltaMatch, startDeltaTour, cancelDeltaTour, type DeltaState, type DeltaTourFormat } from '../w19/deltaEngine';
import { deserializeDelta,serializeDelta } from '../w19/deltaStorage';
import { applyCandidateLive, candidateTrialPartner, CANDIDATE_SLOT, decodeCandidate, encodeCandidate, hasRawOpponentPolicy, hasRawOpponentDraft, hasRawHeroDraft, hasRawHeroMastery, hasRawRacketChoice, hasRawStaminaCareer, hasRawCrownMastery, hasRawElementTraining, hasRawEquipmentMastery, hasRawFlatDrivePilot, hasRawTechniqueMastery, hasRawAthleteDevelopment, storedCareerProfileMatches, hasRawEconomyPilot, rawBindsEconomyPilot, wrapCandidate } from './candidateSave';
import type { CandidateSave } from './candidateSave';
import type { CareerAuthority, CareerRow } from './authority';
import { setupForHistoricalDigest } from './setupCompatibility';
import { boundLiveSetup, preparedLiveSetup } from './deltaAdapter';
import { settleLiveAtomic } from './settle';
import { readLiveObjectives, type LivePoint } from '../livePractice/liveObjectives';
import { LiveMatchRecorder, verifyLiveRecord, type LiveMatchRecord, type RecorderCheckpoint } from './record';
import { careerIdentityOf } from './career';
import { canonicalJson } from './digest';
import { extendCheckpoint } from './isolation';
import { checkpointScale } from './finishCareer';

export type LiveMatchRecipeAction = {
  type: 'apply-live-match-recipe';
  recipe: MatchRecipe;
  rival: string;
  career: string;
  seq: number;
  archiveRevision: number;
};

export type CandidateAction =
  | {type:'skill-web-buy';id:string;rank:number}
  | {type:'skill-web-reset'}
  | {type:'specialization-rebuild-v1'; after:AxisRanks; reviewed:string}
  | {type:'respec-v2'; after:AxisRanks; /** Final ranks: the returned points are placed again in the same write. */ place?:AxisRanks; reviewed:string; paidCents:number}
  | {type:'rated-start';reservation:number}
  | {type:'rated-forfeit';reservation:number;setup:string}
  | {type:'ranked-cup-start';tier?:RankedCupTier}
  | {type:'ranked-cup-cancel';ordinal:number}
  | {type:'prepare-rated-world';pairId:string;plan:MatchPlan;courtSideV1?:'left'|'right'}
  | {type:'prepare-ranked-cup';ordinal:number;leg:0|1;plan:MatchPlan;courtSideV1?:'left'|'right'}
  | {type:'ranked-world-start'}
  | {type:'ranked-world-cancel';ordinal:number}
  | {type:'prepare-ranked-world';ordinal:number;leg:0|1;plan:MatchPlan;courtSideV1?:'left'|'right'}
  | {type:'learn-technique-v1'|'toggle-technique-v1'; id:TechniqueIdV1}
  | {type:'exchange-known-technique'; from:TechniqueIdV1; to:TechniqueIdV1}
  | {type:'learn-flat-drive' | 'toggle-flat-drive'}
  | LiveMatchRecipeAction
  | {type:'crown-mastery-start'}
  | {type:'apply-live-specialization'; technique:TechniqueId}
  | {type:'choose-racket-v1'; reviewed:RacketReviewV1; model:RacketModelChoiceV1; revision:number}
  | {type:'sign-trial-partner'; matchId:string; partner:string}
  | {type:'crown-series-start'; first:string}
  | {type:'crown-series-round'; id:number; rival:string; plan:MatchPlan}
  | {type:'crown-series-cancel'; id:number}
  | { type: 'prepare'; /** Road to the Crown TEST: the set of the open bracket; the draw names the pair. */ road?: true; courtSideV1?: 'left' | 'right'; postCrownLive?: true; /** Career World TEST: an Arena cup, or an ordinary set while a tour is open, on court. */ lateLive?: true; revisitClub?:number; /** Career World TEST: the pair that came for the Crown. The save itself says who it is. */ crownCall?: true; args: Parameters<typeof prepareDeltaMatch> extends [unknown, ...infer Args] ? Args : never }
  | { type: 'road-enter'; /** Road to the Crown TEST: open the next bracket event of the current club. */ event: RoadKind }
  | { type: 'canonical'; captureTour?: true }
  | { type: 'rarity-target'; id: Parameters<typeof selectRarityTarget>[1]; revision:number }
  | { type: 'manual-merge-upgrade'; id: Parameters<typeof claimManualMerge>[1]; level: number; revision: number }
  | { type: 'develop'; change: (state: DeltaState) => DeltaState }
  | { type: 'buy' }
  | { type: 'equip'; model: Parameters<typeof equipArchiveModel>[1] }
  | { type: 'train'; axis: Parameters<typeof startHomeProgram>[1] }
  | { type: 'advance'; now: number }
  | { type: 'checkpoint'; checkpoint: RecorderCheckpoint; finished?: LiveMatchRecord }
  | { type: 'startTour'; format: DeltaTourFormat }
  | { type: 'cancelTour' }
  | { type: 'allocate'; axis: Axis }
  | { type: 'learn-net-rush' }
  | { type: 'toggle-net-rush' }
  | { type: 'apply-point-plan'; id: PointPlanId; cost: typeof POINT_PLAN_COST; reviewed: string }
  | { type: 'learn-angle' | 'toggle-angle' | 'train-earth' | 'cancel-earth' }
  | { type: 'train-element'; axis: ElementTrainingAxis }
  | { type: 'discard' }
  /** Flag-gated extension command (V0.2 incremental); rejected when no extension is installed. */
  | { type: 'ext'; op: unknown };

/** Optional, flag-gated layer over the same authority row. Without it every path is unchanged. */
export interface CandidateExtension {
  readonly careerReputationV1?:1;
  readonly unifiedCareerWorldV1?:1;
  /** Optional initializer hook when creating a brand-new disposable save under this extension. */
  prepareInitial?(save: CandidateSave): CandidateSave;
  /** Unknown policies must not silently write legacy effects into a newer save. */
  incompatible?(save: CandidateSave): boolean;
  /** Runs after time advanced (drill completions). */
  advanced(before: CandidateSave, after: CandidateSave): CandidateSave;
  /** Idempotent derived settlement, applied to every save this authority writes. */
  reconcile(save: CandidateSave): CandidateSave;
  /** The verified record of the Live set about to be settled, with the point events its replay proved. */
  verified?(record: LiveMatchRecord, points: readonly LivePoint[]): void;
  /** Extension commands; null rejects. */
  act(save: CandidateSave, op: unknown): CandidateSave | null;
  /** Optional progression policy for time advancement (effort curve, trainer bonus, sponsor auto-collect). */
  progression?(save: CandidateSave): CandidateProgression;
}
/** One credit per finished program or Endurance session: base and bonus together, through the existing rules. */
export interface CandidateProgression { advance: DeltaAdvanceOptions; enduranceBonus(base: number): number }
export const EARTH_EFFORT = 15;

export interface CandidateSnapshot { row: CareerRow; save: CandidateSave }
/** A full device is the one storage failure the player can fix. */
export const deviceFull = (error: unknown): boolean => error instanceof DOMException && error.name === 'QuotaExceededError';
export type CandidateWrite = 'applied' | 'rejected' | 'stale' | 'unavailable';

function advance(save: CandidateSave, now: number, progression?: CandidateProgression, elementTraining = false): CandidateSave {
  const before = save.delta;
  const delta = advanceDelta(before, now, 1, Boolean(before.draft), progression?.advance);
  if (!save.earth || !save.rpg || delta === before || before.draft) return delta === before ? save : { ...save, delta };
  const remaining = save.earth.remaining - (delta.clockMs - before.clockMs);
  if (remaining > 0) return { ...save, delta, earth: { ...save.earth, remaining } };
  const element=elementTraining ? elementSessionAxis(save.earth.id) : undefined;
  const effort=element ? Math.min(EARTH_EFFORT,ELEMENT_TRAINING_EFFORT_CAP-save.rpg.effort[element])
    : EARTH_EFFORT + Math.max(0, Math.floor(progression?.enduranceBonus(EARTH_EFFORT) ?? 0));
  return { ...save, delta, earth: undefined, rpg: creditTraining(save.rpg,{id:save.earth.id,axis:element ?? 'endurance',effort}) };
}
/** The single time-advance step (exported for tests and engine-only pacing fixtures). */
export const advanceCandidate = (save:CandidateSave,now:number,progression?:CandidateProgression) => advance(save,now,progression);

function techniqueWriteLocked(save:CandidateSave):boolean {
  const s=save.delta;
  return Boolean(s.draft || save.reservation!==null || save.interrupted ||
    s.tour?.active || s.trialPartner || s.sportResearch || save.crownSeries?.active);
}
/** An upgrade by hand waits for the same quiet moments as every other career write. The screen asks it too, so a ready item is shown and not pressed. */
export function canClaimManualMerge(save:CandidateSave):boolean {
  return Boolean(save.delta.archive?.manualMergeV1&&!techniqueWriteLocked(save)&&!save.rankedCupV1?.active&&!save.rankedWorldV1?.active);
}
/** Career World opens the cups by sets won for the Crown and the World League by the World Cup. Every other profile keeps the League first. */
export function cupRoad(save:CandidateSave):CupRoad|undefined{
 const world=(save as {inc?:{world?:WorldBlock}}).inc?.world;
 return world?{defended:defended(world),...(isWorldRatingLaw(save.ratingV1?.law)&&save.ratingV1?{rating:worldRatingPeak(save.ratingV1.log),...(save.ratingV1.law==='world-long-ladder'?{long:1 as const}:save.ratingV1.law==='world-comparable-elo'?{comparable:1 as const,...(save.delta.archive?.comparableEconomyV1?.v===3?{fairRegionalLog:save.ratingV1.log}:{})}:{})}:{})}:undefined;
}
/** The World League is the last stage of the road. A career that has entered it before may always come back. */
export const leagueOpen=(save:CandidateSave):boolean=>!cupRoad(save)||Boolean(save.rankedWorldV1)||Boolean(save.rankedCupV1?.completed.some(e=>e.tier==='world'&&e.legs.length===2&&e.legs.every(l=>l.won)));
/** Same exact predicate used for voluntary UI entry and durable authority. */
export function canStartRankedWorld(save:CandidateSave):boolean {
 const s=save.delta;
 if(!stageReady(s,leagueRoad(save.rankedWorldV1).div||1))return false;
 return Boolean((save.visionLongTermV1===5||save.visionLongTermV1===6||save.visionLongTermV1===7)&&save.rpg&&!save.rankedWorldV1?.active&&!save.rankedCupV1?.active&&worldEvidence(save)&&s.titles>=FRONTIERS.length&&leagueOpen(save)&&
   !techniqueWriteLocked(save)&&!save.earth&&!s.training&&!s.development?.home&&!s.development?.coach&&
   ['Bruno & Alba','Santi & Clara'].every(name=>postCrownOrdinaryLivePair(s,name)));
}
export function canCancelRankedWorld(save:CandidateSave):boolean{
 const binding=save.rankedWorldV1&&rankedEventBinding(save.rankedWorldV1);
 return Boolean((save.visionLongTermV1===5||save.visionLongTermV1===6||save.visionLongTermV1===7)&&binding&&!save.interrupted?.finished&&!ratedSetStarted(save)&&
   (!save.delta.draft||rankedEventMatchesBinding(save.delta.draft.rankedEventV1,binding,save.delta.draft)));
}
export function canStartRankedCup(save:CandidateSave,tier:RankedCupTier='open',rosterPolicy?:2):boolean {
 const s=save.delta,generatedPolicy=save.worldDrawV1===1?3:rosterPolicy;
 if(!stageReady(s,tier))return false;
 return Boolean((save.visionLongTermV1===6||save.visionLongTermV1===7)&&save.rpg&&!save.rankedWorldV1?.active&&!save.rankedCupV1?.active&&
   worldEvidence(save)&&s.titles>=FRONTIERS.length&&!techniqueWriteLocked(save)&&!save.earth&&!s.training&&!s.development?.home&&!s.development?.coach&&
   (tier==='open'?rankedCupAccess(s,save.rankedWorldV1,cupRoad(save)).ready:tier==='regional'?rankedRegionalCupAccess(s,save.rankedWorldV1,save.rankedCupV1,save.regionalRotationV1,cupRoad(save)).ready:save.visionLongTermV1===7&&(tier==='national'?rankedNationalCupAccess(s,save.rankedWorldV1,save.rankedCupV1,generatedPolicy,cupRoad(save)).ready:tier==='world'&&rankedWorldCupAccess(s,save.rankedWorldV1,save.rankedCupV1,generatedPolicy,cupRoad(save)).ready)));
}
export function canCancelRankedCup(save:CandidateSave):boolean{
 const binding=rankedCupBinding(save.rankedCupV1);
 return Boolean((save.visionLongTermV1===6||save.visionLongTermV1===7)&&binding&&!save.interrupted?.finished&&!ratedSetStarted(save)&&
   (!save.delta.draft||rankedCupMatchesBinding(save.delta.draft.rankedCupEventV1,binding,save.delta.draft,save.rankedCupV1?.active?.tier??'open')));
}
function nextSave(save: CandidateSave, action: CandidateAction, nextRevision: number, heroMasteryEnabled = false, rivalPlacementEnabled = false, integratedRpg = false, integratedDepthPilot = false, staminaCareer = false, a633Career: boolean|2 = false, elementTraining = false, development = false, rosterPolicy?:2, /** The pair a division of the World League has drawn. Only the League itself passes it. */ drawn?:CallPairV1): CandidateSave | null {
  const s = save.delta;
  const integratedMark = integratedDepthPilot ? INTEGRATED_RPG_V5 : INTEGRATED_RPG_V4;
  let delta = s;
  let crownSeries = save.crownSeries;
  switch (action.type) {
    case 'rated-start': return startRatedSet(save,action.reservation);
    case 'rated-forfeit': return forfeitRatedSet(save,action.reservation,action.setup);
    case 'ranked-cup-start': {
      const tier=action.tier??'open';
      if(!canStartRankedCup(save,tier,rosterPolicy))return null;
      const cup=startRankedCup(save.rankedCupV1,save.identity,s,save.rankedWorldV1,tier,(tier==='national'||tier==='world')?(save.worldDrawV1===1?3:rosterPolicy):undefined,tier==='regional'?save.regionalRotationV1:undefined,cupRoad(save));
      return cup?{...save,rankedCupV1:cup}:null;
    }
    case 'prepare-rated-world': {
      const choices=ratedWorldChoices(save);
      if(!choices?.available||!choices.pairs.some(p=>p.id===action.pairId)||!save.rpg||!integratedRpg||!staminaCareer||a633Career!==2||!DELTA_PLANS.includes(action.plan)||action.courtSideV1!==undefined&&action.courtSideV1!=='left'&&action.courtSideV1!=='right')return null;
      const profile=worldCourtProfile(save.identity,action.pairId,LONG_WORLD_COHORT_WEEK);
      if(!profile)return null;
      const prepared=prepareDeltaMatch(s,false,action.plan,undefined,false,profile.name,undefined,undefined,profile);
      if(prepared===s||!prepared.draft)return null;
      const locked=lockDeltaTactic(prepared,action.plan);if(!locked.draft)return null;
      const delta={...locked,draft:{...locked.draft,worldLadderV1:1 as const,...(save.ratingV1?.law==='world-comparable-elo'?{comparableRatingV1:1 as const}:{worldLadderSportV1:1 as const}),premiumJourneyV1:3 as const,primeSportV1:3 as const,heroMasteryV1:INTEGRATED_RPG_V5,staminaCareerV1:1 as const,a633CareerV1:2 as const,opponentPolicyV1:worldCourtPolicy(profile),...(action.courtSideV1===undefined?{}:{courtSideV1:action.courtSideV1})}};
      return admittedWorldCourtPair(delta.draft,save.identity)&&preparedLiveSetup(delta,save.rpg)?{...save,delta,reservation:nextRevision}:null;
    }
    case 'prepare-ranked-cup': {
      const binding=rankedCupBinding(save.rankedCupV1);
      if(save.visionLongTermV1!==6&&save.visionLongTermV1!==7||!binding||action.ordinal!==binding.ordinal||action.leg!==binding.leg||
        binding.expectedSeq!==s.matchSeq+1||techniqueWriteLocked(save)||!DELTA_PLANS.includes(action.plan))return null;
      const tier=save.rankedCupV1?.active?.tier??'open';
      const rankedCupEventV1={format:tier==='world'?'cup-world-v1' as const:tier==='national'?'cup-national-v1' as const:tier==='regional'?'cup-regional-v1' as const:'cup-v1' as const,ordinal:binding.ordinal,leg:binding.leg,rivalId:binding.rivalId};
      if(binding.worldProfile){
        if(save.visionLongTermV1!==7||!save.rpg||!integratedRpg||!staminaCareer||a633Career!==2||
          tier!=='national'&&tier!=='world'&&!((tier==='regional'&&save.rankedCupV1?.active?.tier==='regional'&&save.rankedCupV1.active.regionalComparableV1===1||tier==='open'&&save.rankedCupV1?.active?.tier===undefined&&save.rankedCupV1?.active?.openComparableV1===1)&&save.ratingV1?.law==='world-comparable-elo'&&s.archive?.comparableEconomyV1?.v===3)||action.courtSideV1!==undefined&&action.courtSideV1!=='left'&&action.courtSideV1!=='right')return null;
        const prepared=prepareDeltaMatch(s,false,action.plan,undefined,false,binding.rivalName,undefined,undefined,binding.worldProfile);
        if(prepared===s||!prepared.draft)return null;
        const locked=lockDeltaTactic(prepared,action.plan);
        if(!locked.draft)return null;
        const delta={...locked,draft:{...locked.draft,rankedCupEventV1,...(save.ratingV1?.law==='world-long-ladder'?{worldLadderSportV1:1 as const}:{}),premiumJourneyV1:3 as const,primeSportV1:3 as const,
          heroMasteryV1:INTEGRATED_RPG_V5,staminaCareerV1:1 as const,a633CareerV1:2 as const,opponentPolicyV1:worldCourtPolicy(binding.worldProfile),
          ...(action.courtSideV1===undefined?{}:{courtSideV1:action.courtSideV1})}};
        return admittedWorldCourtPair(delta.draft,save.identity)&&rankedCupMatchesBinding(rankedCupEventV1,binding,delta.draft,tier)&&preparedLiveSetup(delta,save.rpg)?{...save,delta,reservation:nextRevision}:null;
      }
      if(tier==='national'||tier==='world')return null;
      const next=nextSave(save,{type:'prepare',args:[false,action.plan,undefined,false,binding.rivalName],postCrownLive:true,
        courtSideV1:action.courtSideV1,...(binding.revisitClub===undefined?{}:{revisitClub:binding.revisitClub})},nextRevision,
        heroMasteryEnabled,rivalPlacementEnabled,integratedRpg,integratedDepthPilot,staminaCareer,a633Career,elementTraining,development);
      if(!next?.delta.draft)return null;
      const delta={...next.delta,draft:{...next.delta.draft,rankedCupEventV1}};
      return rankedCupMatchesBinding(rankedCupEventV1,binding,delta.draft,tier)&&preparedLiveSetup(delta,save.rpg)?{...next,delta}:null;
    }
    case 'ranked-cup-cancel': {
      const state=save.rankedCupV1,binding=rankedCupBinding(state);
      if(!state||!binding||action.ordinal!==binding.ordinal||!canCancelRankedCup(save))return null;
      const cup=cancelRankedCup(state);
      return cup?{...save,rankedCupV1:cup,delta:{...s,draft:null},reservation:null,interrupted:null}:null;
    }
    case 'ranked-world-start': {
      if(!canStartRankedWorld(save))return null;
      const ranked=startRankedEvent(save.rankedWorldV1,save.identity,s.matchSeq,cupRoad(save)?leagueRoad(save.rankedWorldV1).div||1:undefined);
      return ranked?{...save,rankedWorldV1:ranked}:null;
    }
    case 'prepare-ranked-world': {
      const binding=save.rankedWorldV1&&rankedEventBinding(save.rankedWorldV1);
      if(save.visionLongTermV1!==5&&save.visionLongTermV1!==6&&save.visionLongTermV1!==7||!binding||action.ordinal!==binding.ordinal||action.leg!==binding.leg||
        binding.expectedSeq!==s.matchSeq+1||techniqueWriteLocked(save)||!DELTA_PLANS.includes(action.plan))return null;
      const next=nextSave(save,{type:'prepare',args:[false,action.plan,undefined,false,binding.rivalName],
        postCrownLive:true,courtSideV1:action.courtSideV1},nextRevision,heroMasteryEnabled,rivalPlacementEnabled,integratedRpg,
        integratedDepthPilot,staminaCareer,a633Career,elementTraining,development,undefined,binding.call);
      if(!next?.delta.draft)return null;
      const rankedEventV1={ordinal:binding.ordinal,leg:binding.leg,rivalId:binding.rivalId,...(binding.div?{div:binding.div}:{})};
      const delta={...next.delta,draft:{...next.delta.draft,rankedEventV1}};
      return rankedEventMatchesBinding(rankedEventV1,binding,delta.draft)&&preparedLiveSetup(delta,save.rpg)?{...next,delta}:null;
    }
    case 'ranked-world-cancel': {
      const state=save.rankedWorldV1,binding=state&&rankedEventBinding(state);
      if(!state||!binding||action.ordinal!==binding.ordinal||!canCancelRankedWorld(save))return null;
      const ranked=cancelRankedEvent(state);
      return ranked?{...save,rankedWorldV1:ranked,delta:{...s,draft:null},reservation:null,interrupted:null}:null;
    }
    case 'skill-web-buy':
    case 'skill-web-reset': {
      if(!save.rpg?.skillWebV1||!s.livingV1||techniqueWriteLocked(save)||save.rankedCupV1?.active||save.rankedWorldV1?.active||save.earth||s.training||s.development?.home||s.development?.coach||s.livingV1.now)return null;
      const own={power:livingLevel(s,'power'),agility:livingLevel(s,'agility'),control:livingLevel(s,'control'),endurance:livingLevel(s,'endurance')};
      const next=action.type==='skill-web-buy'?buySkillRank(save.rpg.skillWebV1,save.rpg.xp,own,action.id,action.rank):resetSkillWeb(save.rpg.skillWebV1,s.clockMs,s.cleared);
      return next?{...save,rpg:{...save.rpg,skillWebV1:next}}:null;
    }
    case 'respec-v2': {
      if(s.archive?.taskPPV1){
        if(!save.visionLongTermV1||!save.rpg||s.cleared<1||action.paidCents!==0||!action.place||techniqueWriteLocked(save)||save.earth||s.training||s.development?.home||s.development?.coach||s.livingV1?.now||save.rankedCupV1?.active||save.rankedWorldV1?.active||
          action.reviewed!==rebuildReviewKey(save.rpg,s.athlete.createdAtMs,s.matchSeq)||s.archive.freeRespecAtV1!==undefined&&s.clockMs-s.archive.freeRespecAtV1<FREE_RESPEC_MS)return null;
        const preview=previewDailyRespec(save.rpg,action.place),rpg=freeDailyRespec(save.rpg,action.place);
        if(!preview||!rpg||canonicalJson(preview.after)!==canonicalJson(action.after))return null;
        return {...save,rpg,delta:{...s,archive:{...s.archive,freeRespecAtV1:s.clockMs}}};
      }
      if(!save.visionLongTermV1||!Number.isSafeInteger(action.paidCents)||!save.rpg||s.cleared<FRONTIERS.length||techniqueWriteLocked(save)||save.earth||s.training||s.development?.home||s.development?.coach||
        action.reviewed!==rebuildReviewKey(save.rpg,s.athlete.createdAtMs,s.matchSeq))return null;
      const returned=respecRanks(save.rpg,action.after,action.paidCents),rpg=returned&&action.place?placeRanks(returned,action.place):returned;
      if(!rpg)return null;
      if(!action.paidCents)return {...save,rpg};
      const txSeq=s.txSeq+1,debit=debitCash(s.athlete.economy,action.paidCents,'delta:'+txSeq+':respec:'+s.matchSeq+':'+action.paidCents);
      return debit.applied?{...save,rpg,delta:{...s,txSeq,athlete:{...s.athlete,economy:debit.ledger}}}:null;
    }
    case 'specialization-rebuild-v1': {
      if(s.archive?.taskPPV1)return null;
      if(save.specializationRebuildV1!==1||!save.rpg||s.cleared<FRONTIERS.length||techniqueWriteLocked(save)||save.earth||s.training||s.development?.home||s.development?.coach||
        action.reviewed!==rebuildReviewKey(save.rpg,s.athlete.createdAtMs,s.matchSeq))return null;
      const rpg=rebuildRanks(save.rpg,action.after);return rpg?{...save,rpg}:null;
    }
    case 'choose-racket-v1': {
      if (!save.rpg || !s.archive || s.athlete.economy.ledgerVersion !== 2 || s.draft || s.tour?.active ||
          s.trialPartner || save.interrupted || save.crownSeries?.active) return null;
      const archive = chooseRacketV1(s.archive,action.reviewed,action,integratedRpg,integratedDepthPilot);
      return archive === s.archive ? null : {...save,delta:{...s,archive}};
    }
    case 'apply-point-plan': {
      if (!save.rpg || s.athlete.economy.ledgerVersion !== 2 || s.draft || save.interrupted || s.tour?.active ||
          action.cost !== POINT_PLAN_COST || action.reviewed !== pointPlanReviewKey(save.rpg, s.athlete.createdAtMs, s.matchSeq)) return null;
      const rpg = buildPointPlan(save.rpg, action.id);
      return rpg ? { ...save, rpg } : null;
    }
    case 'allocate':
    case 'learn-angle':
    case 'toggle-angle': {
      if (!save.rpg || s.draft) return null;
      if (action.type!=='allocate' && save.rpg.techniqueProfileV1===TECHNIQUE_PROFILE_V1 && techniqueWriteLocked(save)) return null;
      const rpg = action.type === 'allocate' ? allocate(save.rpg, action.axis) :
        action.type === 'learn-angle' ? learnAngle(save.rpg) : toggleAngle(save.rpg);
      return rpg === save.rpg ? null : { ...save, rpg };
    }
    case 'learn-net-rush':
    case 'toggle-net-rush': {
      if (!integratedRpg || !save.rpg || s.draft) return null;
      if (save.rpg.techniqueProfileV1===TECHNIQUE_PROFILE_V1 && techniqueWriteLocked(save)) return null;
      const rpg = action.type === 'learn-net-rush' ? learnNetRush(save.rpg) : toggleNetRush(save.rpg);
      return rpg === save.rpg ? null : { ...save, rpg };
    }
    case 'exchange-known-technique': {
      if(s.archive?.upgradeTargetV1!==2 || !save.rpg || techniqueWriteLocked(save) ||
        save.rankedWorldV1?.active || save.rankedCupV1?.active) return null;
      const rpg=exchangeKnownTechnique(save.rpg,action.from,action.to);
      return rpg===save.rpg ? null : {...save,rpg};
    }
    case 'learn-technique-v1':
    case 'toggle-technique-v1': {
      if (save.rpg?.techniqueProfileV1!==TECHNIQUE_PROFILE_V1 || techniqueWriteLocked(save)) return null;
      // Career World TEST: the first lesson from the second catalogue marks this athlete; nobody else's save changes.
      const own:NonNullable<typeof save.rpg>=action.type==='learn-technique-v1' && save.unifiedCareerWorldV1===1 && isSecondCatalogue(action.id) ? {...save.rpg,techniqueCatalogueV2:1} : save.rpg;
      if (!techniqueAdmittedV1(action.id,own)) return null;
      const rpg=action.type==='learn-technique-v1'?learnTechniqueV1(own,action.id):toggleTechniqueV1(own,action.id);
      return rpg===own?null:{...save,rpg};
    }
    case 'learn-flat-drive':
    case 'toggle-flat-drive': {
      if (save.rpg?.flatDrivePilotV1!==1 || s.draft || save.reservation!==null || save.interrupted ||
          s.tour?.active || s.trialPartner || s.sportResearch || save.crownSeries?.active) return null;
      const rpg=action.type==='learn-flat-drive'?learnFlatDrive(save.rpg):toggleFlatDrive(save.rpg);
      return rpg===save.rpg?null:{...save,rpg};
    }
    case 'train-element': {
      if ((!elementTraining && !development) || !save.rpg || !canTrainElementAtCap(save.rpg) || !ELEMENT_TRAINING_AXES.includes(action.axis) ||
          save.rpg.effort[action.axis] >= ELEMENT_TRAINING_EFFORT_CAP || save.earth || s.draft ||
          save.reservation !== null || save.interrupted || save.crownSeries?.active || s.tour?.active || s.trialPartner ||
          s.sportResearch || !s.development || s.development.home || s.development.coach || s.training) return null;
      if (development && developmentBlock(save.rpg, action.axis, s.cleared >= FRONTIERS.length)) return null;
      return {...save,earth:{remaining:60_000,id:`${save.identity}:earth:${nextRevision}:${action.axis}`}};
    }
    case 'train-earth':
      return save.rpg && !s.livingV1 && !save.earth && !s.draft && !s.development?.home && !s.development?.coach && !s.training
        ? { ...save, earth: { remaining: 60000, id: save.identity + ':earth:' + nextRevision } } : null;
    case 'cancel-earth':
      return save.earth && !s.draft ? { ...save, earth: undefined } : null;
    case 'road-enter': {
      if (!save.ratingV1 || s.draft || save.reservation !== null || save.interrupted || !s.roadV1 ||
          (action.event !== 'open' && action.event !== 'title') || roadEntryBlock(s, action.event, save.ratingV1.law==='world-comparable-elo'?earnedRatingPeak(save.ratingV1.log):save.ratingV1.rating,titleGates(save.ratingV1.law))) return null;
      return { ...save, delta: { ...s, roadV1: roadEnter(s.roadV1, action.event, s.cleared) } };
    }
    case 'prepare': {
      // A bracket set: nothing of it is chosen by the caller but the tactic and the side.
      const round = action.road ? roadNext(s) : undefined;
      if (action.road && (!round || action.postCrownLive || action.lateLive || action.crownCall || action.revisitClub !== undefined || action.args.some((x, i) => i !== 1 && x !== undefined && x !== false))) return null;
      const revisit=action.revisitClub;
      if(action.args.slice(5).some(x=>x!==undefined)||revisit!==undefined&&(!save.clubRevisitV1||!action.postCrownLive||a633Career&&save.premiumJourneyV1!==2&&save.premiumJourneyV1!==3||
          !canPrepareClubRevisit(s,revisit,action.args[4])))return null;
      if (action.lateLive && (revisit!==undefined || action.args[2]!==undefined ? revisit!==undefined || action.postCrownLive || !action.args[0] : !action.postCrownLive || !s.tour?.active)) return null;
      if (action.lateLive && !action.postCrownLive) {
        // The same preparation as Quick, frozen for the court. No other option may ride along.
        if (!integratedRpg || !save.rpg || save.crownSeries?.active || save.interrupted || action.courtSideV1!==undefined || !arenaLiveReady(s)) return null;
        const cup = lockDeltaTactic(prepareDeltaMatch(s, true, action.args[1], action.args[2], action.args[3]), action.args[1]);
        if (!cup.draft) return null;
        const delta = {...cup, draft: {...cup.draft, lateLiveV1: 1 as const}};
        return preparedLiveSetup(delta, save.rpg) ? {...save, delta, reservation: nextRevision} : null;
      }
      // A pair of the world: the one that has come for the Crown, or the next of the list.
      const pair = drawn ?? (action.crownCall ? courtPair(s, (save as { inc?: { world?: WorldBlock } }).inc?.world, action.args[4]) : undefined), call = pair && { pair };
      if (!drawn && action.crownCall && (!action.postCrownLive || revisit !== undefined || !call)) return null;
      const late = action.lateLive === true, asked = late ? besideTour(s) : s;
      if (action.postCrownLive && (!integratedRpg || !save.rpg || save.crownSeries?.active || save.interrupted ||
          action.args[0] !== false || action.args[2] !== undefined || action.args[3] ||
          !(revisit!==undefined?canPrepareClubRevisit(s,revisit,action.args[4]):postCrownOrdinaryLivePair(asked, call ? FRONTIERS.at(-1)!.ordinaryRivals[0].name : action.args[4])))) return null;
      const quickPrime=(save.visionLongTermV1===3||save.visionLongTermV1===4||save.visionLongTermV1===5||save.visionLongTermV1===6||save.visionLongTermV1===7)&&save.rpg&&!action.postCrownLive&&action.courtSideV1===undefined&&!action.args[0]&&!action.args[2]&&!action.args[3]&&revisit===undefined&&!save.crownSeries?.active&&postCrownOrdinaryLivePair(s,action.args[4])?primeQuickForm(save.rpg,s.athlete.axes):undefined;
      const prepared = prepareDeltaMatch(s, round ? round.champion : action.args[0],action.args[1],action.args[2],action.args[3],action.args[4],revisit,quickPrime&&Object.values(quickPrime).some(x=>x>0)?quickPrime:undefined,undefined,call?.pair,round ? true : undefined);
      if (prepared === s) return null;
      const locked = lockDeltaTactic(prepared, action.args[1]);
      const side = action.courtSideV1;
      const draft = locked.draft;
      if (action.postCrownLive) {
        if (!draft || (side !== undefined && side !== 'left' && side !== 'right')) return null;
        const policy = d23RivalPolicyForOrdinaryLive(draft, true);
        if (!policy) return null;
        const delta = { ...locked, draft: { ...draft, ...(late ? {lateLiveV1: 1 as const} : {}), ...((save.premiumJourneyV1===2||save.premiumJourneyV1===3)?{premiumJourneyV1:save.premiumJourneyV1}:revisit!==undefined&&save.premiumJourneyV1===1?{premiumJourneyV1:1 as const}:{}), heroMasteryV1: integratedMark, opponentPolicyV1: policy,...((save.visionLongTermV1===4||save.visionLongTermV1===5||save.visionLongTermV1===6||save.visionLongTermV1===7)?{primeSportV1:3 as const}:save.visionLongTermV1===3?{primeSportV1:2 as const}:save.visionLongTermV1===2?{primeSportV1:1 as const}:{}),
          ...(staminaCareer ? { staminaCareerV1: 1 as const, ...(a633Career ? { a633CareerV1: a633Career===2?2 as const:1 as const } : {}) } : {}),
          ...(side === undefined ? {} : { courtSideV1: side }) } };
        return preparedLiveSetup(delta, save.rpg) ? { ...save, delta, reservation: nextRevision } : null;
      }
      const setup = side !== undefined || heroMasteryEnabled || rivalPlacementEnabled || integratedRpg ? preparedLiveSetup(locked, save.rpg) : undefined;
      if (side !== undefined && ((side !== 'left' && side !== 'right') || s.athlete.economy.ledgerVersion !== 2 || !save.rpg || !draft || !setup)) return null;
      const ordinary = Boolean(draft && setup && save.rpg &&
        s.athlete.economy.ledgerVersion === 2 && !draft.champion && !draft.arenaEvent && !s.tour?.active &&
        !s.trialPartner && !save.crownSeries?.active && draft.partnerId === s.athlete.selectedPartnerId &&
        (isNamedOrdinaryPair(s.cleared,draft.rivalName,draft.thirdPairV1) || draft.roadGameV1?.foe));
      // Integrated RPG v1 binds every admitted ordinary Live set to one versioned kernel, with or without options.
      const integrated = integratedRpg && ordinary;
      const hero = !integratedRpg && heroMasteryEnabled && ordinary && setup?.progression?.angle === true;
      const opponent = (integrated || (rivalPlacementEnabled && !heroMasteryEnabled && !integratedRpg))
        ? d23RivalPolicyForOrdinaryLive(setup ?? undefined,ordinary) : undefined;
      const delta = draft && (side !== undefined || hero || opponent || integrated) ? {
        ...locked, draft: { ...draft, ...(side === undefined ? {} : {courtSideV1:side}),
          ...((integrated && opponent) ? {...((save.premiumJourneyV1===2||save.premiumJourneyV1===3)?{premiumJourneyV1:save.premiumJourneyV1}:{}),heroMasteryV1:integratedMark,...((save.visionLongTermV1===4||save.visionLongTermV1===5||save.visionLongTermV1===6||save.visionLongTermV1===7)?{primeSportV1:3 as const}:save.visionLongTermV1===3?{primeSportV1:2 as const}:save.visionLongTermV1===2?{primeSportV1:1 as const}:{}), ...(staminaCareer ? {staminaCareerV1:1 as const, ...(a633Career ? {a633CareerV1:a633Career===2?2 as const:1 as const} : {})} : {})} : hero ? {heroMasteryV1:1 as const} : {}), ...(opponent ? {opponentPolicyV1:opponent} : {}) },
      } : locked;
      return { ...save, delta, reservation: nextRevision };
    }
    case 'sign-trial-partner': {
      const fact=candidateTrialPartner(save);
      if (!fact || fact.matchId!==action.matchId || fact.tried!==action.partner) return null;
      delta=signVerifiedTrial(s,fact);
      break;
    }
    case 'apply-live-specialization': {
      if (!save.rpg || save.reservation !== null || !canOpenCrownMastery(save) ||
          (action.technique !== 'angle' && action.technique !== 'rush')) return null;
      if (save.rpg.techniqueProfileV1===TECHNIQUE_PROFILE_V1 && techniqueWriteLocked(save)) return null;
      const fluent = save.crownMastery?.career === save.identity &&
        Boolean(save.crownMastery.disciplines?.some(proof=>proof.technique===action.technique));
      const rpg = applyLiveSpecialization(save.rpg,action.technique,fluent);
      return rpg !== save.rpg ? {...save,rpg} : null;
    }
    case 'crown-mastery-start': {
      const mastery = beginCrownMastery(save);
      return mastery ? {...save, crownMastery: mastery} : null;
    }
    case 'crown-series-start': {
      const started=startCrownSeries(s,crownSeries,action.first,nextRevision);
      return started ? {...save,crownSeries:started} : null;
    }
    case 'crown-series-round': {
      if (save.interrupted || save.reservation !== null) return null;
      const played=playCrownSeriesRound(s,crownSeries,action.id,action.rival,action.plan);
      if (!played) return null;
      delta=played.delta;
      crownSeries=played.book;
      break; // The same canonical result/RPG credit wrapper below.
    }
    case 'crown-series-cancel': {
      const cancelled=cancelCrownSeries(s,crownSeries,action.id);
      if (!cancelled) return null;
      return {...save,crownSeries:cancelled.active || cancelled.latest ? cancelled : undefined};
    }
    case 'canonical':
      if (hasHeroMasteryMark(s.draft) || hasOpponentPolicyMark(s.draft) ||
          (integratedRpg && s.draft?.champion && !s.draft.arenaEvent && preparedLiveSetup(s, save.rpg)) ||
          (save.rpg && preparedLiveSetup(s, save.rpg))) return null;
      if (!save.interrupted?.finished && s.draft?.selected && DELTA_PLANS.includes(s.draft.selected)) delta = settleDeltaMatch(s, s.draft.selected, action.captureTour === true);
      break;
    case 'rarity-target':
      if (!canClaimManualMerge(save)) return null;
      delta = selectRarityTarget(s, action.id, action.revision);
      break;
    case 'manual-merge-upgrade':
      if (!canClaimManualMerge(save)) return null;
      delta = claimManualMerge(s, action.id, action.level, action.revision);
      break;
    case 'develop':
      if (s.draft) return null;
      delta = action.change(s);
      // Match preparation and settlement always use their explicit authority commands.
      if (save.earth && (delta.training || delta.development?.home || delta.development?.coach)) return null;
      if (delta.draft || delta.matchSeq !== s.matchSeq || delta.last !== s.last) return null;
      break;
    case 'buy':
      delta = buyArchiveCase(s, archiveTier(s.cleared), { kind: 'sport' }, s.archive!.revision);
      break;
    case 'equip':
      delta = equipArchiveModel(s, action.model, s.archive!.revision);
      break;
    case 'train':
      if (save.earth) return null;
      delta = startHomeProgram(s, action.axis);
      break;
    case 'advance': {
      if (s.draft) return null;
      const next = advance(save, action.now,undefined,elementTraining||development);
      return next === save ? null : next;
    }
    case 'checkpoint': {
      const setup = preparedLiveSetup(s, save.rpg);
      if (!setup || action.checkpoint.slot !== setup.seed ||
          !checkpointScale(setup, action.checkpoint) ||
          action.checkpoint.attempts.length < (save.interrupted?.checkpoint.attempts.length ?? 0) ||
          save.interrupted?.finished) return null;
      // A rated career keeps no point of a set that it has not marked as started.
      if (save.ratingV1 && save.ratingV1.open?.reservation !== save.reservation) return null;
      return { ...save, interrupted: { checkpoint: action.checkpoint, ...(action.finished ? { finished: action.finished } : {}) } };
    }
    case 'startTour':
      delta = startDeltaTour(s, action.format);
      break;
    case 'cancelTour':
      delta = cancelDeltaTour(s);
      break;
    case 'ext':
      return null;
    case 'discard': {
      const free=cancellable(save);
      if(!free)return null;
      save=free;
      if(save.rankedCupV1?.active&&s.draft)return nextSave(save,{type:'ranked-cup-cancel',ordinal:save.rankedCupV1.active.ordinal},
        nextRevision,heroMasteryEnabled,rivalPlacementEnabled,integratedRpg,integratedDepthPilot,staminaCareer,a633Career,elementTraining,development);
      if(save.rankedWorldV1?.active&&s.draft)return nextSave(save,{type:'ranked-world-cancel',ordinal:save.rankedWorldV1.active.ordinal},
        nextRevision,heroMasteryEnabled,rivalPlacementEnabled,integratedRpg,integratedDepthPilot,staminaCareer,a633Career,elementTraining,development);
      return s.draft ? { ...save, delta: { ...s, draft: null }, reservation: null, interrupted: null } : null;
    }
  }
  if (delta === s) return null;
  // A set won by Quick or in a series pays the case of the day like one won on court.
  if (delta.matchSeq !== s.matchSeq) delta = grantDailyCase(s, delta, dayOfClock(Date.now()));
  if (delta.matchSeq !== s.matchSeq) return { ...save, delta, ...(crownSeries !== save.crownSeries ? {crownSeries} : {}), ...(save.rpg ? { rpg: creditSet(save.rpg, {id: 'quick:' + delta.matchSeq, won: delta.wins > s.wins}) } : {}), interrupted: null, reservation: null, result: { source: 'canonical',...(s.draft?.primeQuickV1&&save.rpg?{primeQuickPreparation:{delta:serializeDelta({...s,last:null}),rpg:save.rpg}}:{}) } };
  return { ...save, delta };
}

function hasRawBalance(raw: string): boolean {
  try { const payload=JSON.parse(JSON.parse(raw).payload);return Object.hasOwn(JSON.parse(JSON.parse(payload.delta).payload).archive??{},'equipmentBalanceV1'); } catch { return false; }
}
function hasRawRating(raw: string): boolean {
  try { return Object.hasOwn(JSON.parse(JSON.parse(raw).payload), 'ratingV1'); } catch { return false; }
}

// Quarantine ownership even when a marked row fails ordinary decoding;
// neither the fallback reset nor a generic corruption recovery can consume it.
function hasRawLiveChangeover(raw: string): boolean {
  try {
    const payload = JSON.parse(JSON.parse(raw).payload);
    const marked = (value: unknown) => Boolean(value && typeof value === 'object' &&
      (Object.hasOwn(value,'changeover') || ('version' in value && value.version === 2)));
    return marked(payload?.interrupted?.checkpoint) || marked(payload?.interrupted?.finished) ||
      (payload?.result?.source === 'live' && marked(payload.result.record));
  } catch { return false; }
}

/** Every browser writer of the disposable career passes through the same IndexedDB row/revision. */
export class CandidateCareer {
  private replayCursor?: { row: CareerRow; recorder: LiveMatchRecorder };
  constructor(private readonly authority: CareerAuthority, private readonly convergence = false, private readonly strictLive = false,
    private readonly extension?: CandidateExtension, private readonly allowCourtSide = false,
    private readonly allowPointPlans = false,
    private readonly outcomes: Readonly<{ crownSeries?: boolean; liveChangeover?: boolean; signedTrial?: boolean; heroMasteryV1?: boolean; rivalPlacementV1?: boolean; racketChoiceV1?: boolean; integratedRpgV1?: boolean; integratedDepthPilot?: boolean; staminaCareer?: boolean; crownMastery?: boolean; a633Career?: boolean|2; elementTrainingV1?:boolean; equipmentMastery?:boolean; outfitStyles?:boolean; outfitPacing?:boolean; flatDrivePilot?:boolean; techniqueMastery?:boolean; athleteDevelopment?:boolean|2|3; economyPilot?:boolean; economyChallenger?:boolean; incremental3?:boolean; duplicateFocus?:boolean; cashCommission?:boolean; clubRevisit?:boolean; premiumJourney?:boolean|2|3; specializationRebuild?:boolean; equipmentJourney?:boolean; masteryJourney?:boolean; controlJourney?:boolean; visionLongTerm?:boolean|2|3|4|5|6|7; rankedRosterPolicy?:2; regionalRotationV1?:1; racketRolesV1?:1; rarityOverlapV1?:1; worldDrawV1?:1; unifiedPremiumTestV1?:1;club4ChangeoverV1?:1; unifiedCareerWorldV1?:1; clubSeasonV1?:1; rarityPoolV1?:1|2|3|4|5|6|7; rarityPoolFreshV1?:1; equipmentBalanceV1?:1; taskRewardsFreshV1?:1; sportMasteryFreshV1?:1; arenaWinTourTestV1?:1; partnerGrowthV1?:1; ratingTestV1?:1; preCrownTestV1?:1; /** Every accepted TEST system in one new career (docs/unified-alpha-test.md). */ unifiedAlphaTestV1?:1; /** Measurement only: another candidate law for a new Unified Alpha career. */ ratingLaw?:RatingLawId;comparableEconomy?:1|2|3;roadField?:RoadFieldId; upgradeTarget?:1|2; manualServiceCareer?:boolean|2|3|4|5|6; skillWeb?:1|2 }> = {}) {
    const unified=outcomes.unifiedPremiumTestV1===1;
    if((outcomes.unifiedCareerWorldV1!==undefined || extension?.unifiedCareerWorldV1!==undefined) &&
       (outcomes.unifiedCareerWorldV1!==1 || extension?.unifiedCareerWorldV1!==1 || outcomes.club4ChangeoverV1!==1 || !unified))
      throw new Error('Unified Career World requires its fresh single-drill extension and complete Premium TEST');
    if(outcomes.clubSeasonV1!==undefined&&(outcomes.clubSeasonV1!==1||outcomes.unifiedCareerWorldV1!==1))throw new Error('The club season belongs to the unified Career World');
    if(outcomes.equipmentBalanceV1!==undefined&&(outcomes.equipmentBalanceV1!==1||outcomes.rarityPoolV1!==7||outcomes.rarityPoolFreshV1!==undefined||outcomes.clubSeasonV1!==1||outcomes.unifiedCareerWorldV1!==1))throw new Error('Equipment balance requires isolated V7');
    const alpha=outcomes.unifiedAlphaTestV1===1;
    if(outcomes.unifiedAlphaTestV1!==undefined&&(!alpha||outcomes.skillWeb!==2||outcomes.equipmentBalanceV1!==1||outcomes.arenaWinTourTestV1!==1||outcomes.ratingTestV1!==1||outcomes.preCrownTestV1!==1))throw new Error('Unified Alpha TEST requires gear, skill web, win-only tours, rating and road together');
    if(outcomes.comparableEconomy!==undefined&&(outcomes.comparableEconomy!==1&&outcomes.comparableEconomy!==2&&outcomes.comparableEconomy!==3||!alpha||outcomes.ratingLaw!=='world-comparable-elo'))throw new Error('Smooth economy requires a fresh comparable Elo TEST');
    if(outcomes.ratingLaw!==undefined&&(!alpha||!RATING_LAWS.includes(outcomes.ratingLaw)))throw new Error('A rating law is chosen only inside the Unified Alpha TEST');
    if(outcomes.roadField!==undefined&&(!alpha||!isRoadField(outcomes.roadField)))throw new Error('The strength of the clubs is chosen only inside the Unified Alpha TEST');
    if(outcomes.arenaWinTourTestV1!==undefined&&(outcomes.arenaWinTourTestV1!==1||!alpha&&(outcomes.skillWeb!==undefined||outcomes.equipmentBalanceV1!==undefined||outcomes.rarityPoolFreshV1!==1)||outcomes.taskRewardsFreshV1!==1||outcomes.sportMasteryFreshV1!==1||outcomes.visionLongTerm!==7))throw new Error('Arena tournament TEST requires isolated fresh V7');
    if(outcomes.ratingTestV1!==undefined&&(outcomes.ratingTestV1!==1||outcomes.arenaWinTourTestV1!==1||!alpha&&(outcomes.skillWeb!==undefined||outcomes.equipmentBalanceV1!==undefined)))throw new Error('Rating TEST requires the fresh V7 win-only tournament enrollment');
    if(outcomes.preCrownTestV1!==undefined&&(outcomes.preCrownTestV1!==1||outcomes.ratingTestV1!==1))throw new Error('Road TEST requires the fresh rating TEST');
    if(outcomes.sportMasteryFreshV1!==undefined&&(outcomes.sportMasteryFreshV1!==1||outcomes.rarityPoolFreshV1!==1&&outcomes.equipmentBalanceV1!==1||outcomes.visionLongTerm!==7))throw new Error('Sport mastery requires fresh ordinary V7');
    if(outcomes.taskRewardsFreshV1!==undefined&&(outcomes.taskRewardsFreshV1!==1||outcomes.rarityPoolFreshV1!==1&&outcomes.equipmentBalanceV1!==1))throw new Error("Task rewards require fresh ordinary V7");
    if(outcomes.rarityPoolFreshV1!==undefined&&(outcomes.rarityPoolFreshV1!==1||outcomes.rarityPoolV1!==undefined||outcomes.clubSeasonV1!==1||outcomes.unifiedCareerWorldV1!==1))throw new Error('Ordinary rarity adoption requires its fresh club-season authority');
    if(outcomes.club4ChangeoverV1!==undefined&&(!unified||outcomes.club4ChangeoverV1!==1))throw new Error('Club 4 changeover requires Unified Premium TEST');
    if (outcomes.unifiedPremiumTestV1!==undefined && (!unified || outcomes.worldDrawV1!==1 || outcomes.rarityOverlapV1!==1 ||
        outcomes.racketRolesV1!==1 || outcomes.regionalRotationV1!==1 || outcomes.manualServiceCareer!==6 || !convergence || !strictLive ||
        extension?.careerReputationV1!==1)) throw new Error('Unified Premium requires its complete sporting, equipment and reputation authorities');
    if (!unified && ((outcomes.worldDrawV1 && outcomes.rarityOverlapV1)||(extension?.careerReputationV1 && outcomes.racketRolesV1)))
      throw new Error('Independent donor authorities require the dedicated Unified Premium TEST to compose');
    if(outcomes.rarityOverlapV1!==undefined&&(outcomes.rarityOverlapV1!==1||outcomes.racketRolesV1!==1||
       outcomes.regionalRotationV1!==1||outcomes.manualServiceCareer!==(unified?6:5)))throw new Error('Rarity Overlap requires Racket Roles, Regional rotation and Manual V5');
    if(outcomes.worldDrawV1!==undefined&&(outcomes.worldDrawV1!==1||outcomes.racketRolesV1!==1||
      outcomes.regionalRotationV1!==1||outcomes.manualServiceCareer!==(unified?6:5)||outcomes.visionLongTerm!==7||
      outcomes.rankedRosterPolicy!==2||outcomes.partnerGrowthV1!==1||outcomes.upgradeTarget!==2))throw new Error('World draw requires exact Racket Roles + Regional rotation + Manual V5 TEST');
    if(outcomes.racketRolesV1!==undefined&&(outcomes.racketRolesV1!==1||outcomes.visionLongTerm!==7||outcomes.rankedRosterPolicy!==2||
      outcomes.partnerGrowthV1!==1||outcomes.upgradeTarget!==2||outcomes.racketChoiceV1||outcomes.cashCommission||outcomes.duplicateFocus))
      throw new Error('Racket Roles requires fresh case-led Collection B Ranked Pro TEST');
    if(outcomes.regionalRotationV1!==undefined&&(outcomes.regionalRotationV1!==1||outcomes.visionLongTerm!==7||outcomes.rankedRosterPolicy!==2||outcomes.partnerGrowthV1!==1||outcomes.upgradeTarget!==2))throw new Error('Regional roster rotation requires exact Collection B Ranked Pro TEST');
    if(outcomes.rankedRosterPolicy!==undefined && (outcomes.rankedRosterPolicy!==2||outcomes.visionLongTerm!==7))throw new Error('Ranked roster policy requires exact Ranked Pro TEST');
    if(outcomes.skillWeb!==undefined&&((outcomes.skillWeb!==1&&outcomes.skillWeb!==2)|| (outcomes.skillWeb===2?outcomes.equipmentBalanceV1!==1||outcomes.taskRewardsFreshV1!==1||outcomes.sportMasteryFreshV1!==1:outcomes.equipmentBalanceV1!==undefined||outcomes.rarityPoolFreshV1!==1)||outcomes.unifiedCareerWorldV1!==1||outcomes.manualServiceCareer!==6))throw new Error('Skill Web TEST requires fresh ordinary V7 profile');
    if(outcomes.manualServiceCareer!==undefined&&outcomes.manualServiceCareer!==false&&outcomes.manualServiceCareer!==true&&outcomes.manualServiceCareer!==2&&outcomes.manualServiceCareer!==3&&outcomes.manualServiceCareer!==4&&outcomes.manualServiceCareer!==5&&outcomes.manualServiceCareer!==6)throw new Error('Unknown service career TEST');
    if(outcomes.manualServiceCareer===6&&(outcomes.racketRolesV1!==1||outcomes.regionalRotationV1!==1))throw new Error('Sporting Choice requires Racket Roles and Regional rotation TEST');
    if(outcomes.manualServiceCareer&&!(outcomes.visionLongTerm===7&&outcomes.rankedRosterPolicy===2&&outcomes.partnerGrowthV1===1&&outcomes.upgradeTarget===2))throw new Error('Manual service requires exact Collection B ordinary career TEST');
    if(outcomes.partnerGrowthV1!==undefined&&(outcomes.partnerGrowthV1!==1||outcomes.visionLongTerm!==7||outcomes.rankedRosterPolicy!==2))throw new Error('Partner growth requires exact Premium Sporting TEST');
    if(outcomes.visionLongTerm&&!(outcomes.premiumJourney===3&&outcomes.controlJourney&&outcomes.a633Career===2&&!outcomes.masteryJourney&&!outcomes.specializationRebuild&&!outcomes.equipmentJourney&&!outcomes.duplicateFocus&&!outcomes.cashCommission))throw new Error("Long Term requires exact Vision Control TEST");
    if(outcomes.controlJourney&&!outcomes.masteryJourney&&!((outcomes.premiumJourney===2&&outcomes.cashCommission||outcomes.premiumJourney===3&&!outcomes.cashCommission)&&outcomes.a633Career===2&&!outcomes.equipmentJourney&&!outcomes.specializationRebuild&&!outcomes.duplicateFocus&&outcomes.clubRevisit&&outcomes.incremental3&&outcomes.economyPilot&&!outcomes.economyChallenger))throw new Error("Control Journey requires exact Mastery or no-Focus Sporting TEST");
    if(outcomes.masteryJourney&&!(outcomes.premiumJourney===2&&outcomes.a633Career===2&&outcomes.equipmentJourney&&outcomes.specializationRebuild&&outcomes.duplicateFocus&&outcomes.cashCommission))throw new Error("Mastery Journey requires exact TESTs");
    if(outcomes.equipmentJourney&&(!outcomes.premiumJourney||!outcomes.duplicateFocus||!outcomes.cashCommission||!outcomes.masteryJourney&&(outcomes.premiumJourney===2||outcomes.specializationRebuild)))throw new Error("Equipment Journey requires exact profile");
    if(outcomes.specializationRebuild&&outcomes.premiumJourney!==true&&!outcomes.masteryJourney)throw new Error("Specialization rebuild requires isolated Premium Journey TEST");
    if(outcomes.premiumJourney===3&&(outcomes.cashCommission||outcomes.duplicateFocus||outcomes.equipmentJourney||outcomes.specializationRebuild||outcomes.masteryJourney))throw new Error("Vision Journey excludes Commission, Focus and rebuild");
    if((outcomes.premiumJourney===2||outcomes.premiumJourney===3)&&outcomes.a633Career!==2)throw new Error("Sporting Journey requires A633 v2");
    if(outcomes.premiumJourney&&(!outcomes.clubRevisit||(!outcomes.cashCommission&&outcomes.premiumJourney!==3)||!outcomes.incremental3||!outcomes.economyPilot||outcomes.economyChallenger||Boolean(outcomes.duplicateFocus)!==Boolean(outcomes.equipmentJourney)))throw new Error('Premium Journey requires exact RPG3 Cash Commission and Club Revisit TEST');
    if(outcomes.clubRevisit&&(outcomes.athleteDevelopment!==3||outcomes.a633Career&&outcomes.premiumJourney!==2&&outcomes.premiumJourney!==3||Boolean(outcomes.economyPilot)!==Boolean(outcomes.premiumJourney)||!this.strictLive))throw new Error('Club revisit requires isolated ordinary Unified Closed Alpha');
    if (outcomes.a633Career===2 && outcomes.athleteDevelopment!==3) throw new Error('A633 v2 requires Unified Closed Alpha.');
    if (outcomes.athleteDevelopment===3 && (!convergence || !this.techniqueMasteryPilot || !this.outfitPacingPilot))
      throw new Error('Unified Closed Alpha requires the full dedicated authority profile.');
    if (this.economyPilot && (outcomes.athleteDevelopment!==3 || !this.extension?.prepareInitial || !this.extension.incompatible ||
      (this.a633Pilot || outcomes.a633Career) && outcomes.premiumJourney!==2 && outcomes.premiumJourney!==3 || outcomes.elementTrainingV1 || outcomes.flatDrivePilot || !this.strictLive))
      throw new Error('Economy pilot requires standard Unified Closed Alpha with dedicated incremental authority.');
    if (outcomes.economyChallenger && !outcomes.economyPilot) throw new Error('The economy challenger is a variant of the isolated economy pilot.');
    if(outcomes.upgradeTarget&&(outcomes.visionLongTerm&&outcomes.visionLongTerm!==7||!outcomes.incremental3||outcomes.duplicateFocus))throw new Error('Collection Mastery requires its own RPG3 TEST, on Vision Ranked Pro in the app.');
    if(outcomes.cashCommission&&(!outcomes.incremental3||outcomes.duplicateFocus&&!outcomes.equipmentJourney))throw new Error('Cash Commission requires its own isolated RPG3 TEST.');
    if(outcomes.duplicateFocus && !outcomes.incremental3)throw new Error('Duplicate focus requires the isolated RPG3 TEST.');
    if (outcomes.incremental3 && (!outcomes.economyPilot || outcomes.economyChallenger)) throw new Error('RPG & Incremental 3.0 TEST is its own variant of the isolated economy pilot.');
  }

  /** false, the Premium Economy pilot, or its conservative challenger (a pilot career with its own Home config). */
  private get economyPilot(): EconomyProfile {
    return this.outcomes.economyPilot===true ? (this.outcomes.incremental3===true ? 'rpg3' : this.outcomes.economyChallenger===true ? 'challenger' : true) : false;
  }

  private advanced(save: CandidateSave, now: number): CandidateSave {
    const next = advance(save, now, this.extension?.progression?.(save),this.elementTrainingPilot||Boolean(this.developmentPilot));
    return this.extension && next !== save ? this.extension.advanced(save, next) : next;
  }

  /** Closure only. The private cursor is never shared with the court. It is retained
   * only after successful CAS, to avoid replaying the full set on every point. */
  private verifyCheckpoint(snapshot: CandidateSnapshot, action: Extract<CandidateAction, { type: 'checkpoint' }>) {
    const prepared = preparedLiveSetup(snapshot.save.delta, snapshot.save.rpg);
    const { checkpoint, finished } = action;
    const previous = snapshot.save.interrupted?.checkpoint;
    const prior = previous?.attempts ?? [];
    const scale = prepared && checkpointScale(prepared, checkpoint);
    const setup = prepared && scale && setupForHistoricalDigest(prepared,scale,checkpoint.setupDigest);
    if (!setup || !scale || !bindsEconomyPilotMark(setup,Boolean(this.economyPilot)) || !matchesEconomyPilotMark(setup,checkpoint) || !Array.isArray(checkpoint.attempts) ||
        (previous && previous.setupDigest!==checkpoint.setupDigest) ||
        canonicalJson(prior) !== canonicalJson(checkpoint.attempts.slice(0,prior.length))) return null;
    const choosing = !previous?.changeover && Object.hasOwn(checkpoint,'changeover');
    if (Object.hasOwn(checkpoint,'changeover') &&
        (!this.allowsChangeover(setup.heroMasteryV1) || checkpoint.changeover?.version===2&&this.outcomes.club4ChangeoverV1!==1 || snapshot.save.delta.athlete.economy.ledgerVersion !== 2 ||
          !validChangeover(checkpoint.changeover,setup,scale,checkpoint.attempts.length))) return null;
    if (choosing ? !previous || finished || checkpoint.attempts.length !== prior.length ||
          checkpoint.changeover?.afterAttempt !== prior.length
        : checkpoint.attempts.length <= prior.length || canonicalJson(previous?.changeover ?? null) !== canonicalJson(checkpoint.changeover ?? null)) return null;
    if (finished) {
      if (!matchesEconomyPilotMark(setup,finished.setup) || !matchesHeroMasteryMark(setup,finished.setup) || !matchesOpponentPolicyMark(setup,finished.setup) || checkpoint.slot !== finished.slot || checkpoint.setupDigest !== finished.setupDigest ||
          canonicalJson(checkpoint.attempts) !== canonicalJson(finished.attempts) ||
          canonicalJson(checkpoint.changeover ?? null) !== canonicalJson(finished.changeover ?? null) || !verifyLiveRecord(finished).ok) return null;
      return { committed: true } as const;
    }
    const cached = this.replayCursor;
    this.replayCursor = undefined;
    const rec = cached?.row.rev === snapshot.row.rev && cached.row.payload === snapshot.row.payload
      ? cached.recorder : new LiveMatchRecorder(setup, scale, undefined, this.outcomes.club4ChangeoverV1===1);
    const verified = extendCheckpoint(checkpoint, rec);
    return verified ? { committed: false, recorder: verified } as const : null;
  }

  private initial(now: number): CandidateSave {
    const unrated=this.unratedInitial(now);
    const career=this.outcomes.preCrownTestV1===1 ? {...unrated,delta:{...unrated.delta,...(this.outcomes.comparableEconomy!==undefined&&unrated.delta.archive?{archive:{...unrated.delta.archive,comparableEconomyV1:freshSmoothEconomy(this.outcomes.comparableEconomy)}}:{}),roadV1:freshRoad(this.outcomes.unifiedAlphaTestV1===1?this.outcomes.roadField??ALPHA_ROAD_FIELD:undefined,this.outcomes.ratingLaw==='world-comparable-elo')}} : unrated;
    return this.outcomes.unifiedAlphaTestV1===1 ? {...career,ratingV1:freshAlphaRating(career.identity,this.outcomes.ratingLaw??ALPHA_RATING_LAW,this.outcomes.roadField??ALPHA_ROAD_FIELD)}
      : this.outcomes.ratingTestV1===1 ? {...career,ratingV1:freshRating(career.identity)} : career;
  }

  private unratedInitial(now: number): CandidateSave {
    const initial=createArchiveCareer(now, 'sport-stable');
    const equipped = this.equipmentMasteryPilot ? initEquipmentMastery(initial,this.outfitStylePilot,this.outfitPacingPilot) : initial;
    const piloted = this.economyPilot ? initEconomyPilot(equipped,this.economyPilot==='rpg3'?'rpg3':this.economyPilot==='challenger',this.outcomes.duplicateFocus,this.outcomes.cashCommission,this.outcomes.equipmentJourney) : equipped;
    const targeted=this.outcomes.upgradeTarget ? initUpgradeTarget(piloted,this.outcomes.upgradeTarget) : piloted;
    const roleState=this.outcomes.racketRolesV1===1?initRacketRoles(targeted):targeted;
    const save=wrapCandidate(this.outcomes.rarityOverlapV1===1?initRarityOverlap(roleState):roleState);
    const rpg = {...freshRpg(),...(Boolean(this.outcomes.skillWeb)?{skillWebV1:freshSkillWeb()}:{})};
    const base = this.convergence ? { ...save, rpg: this.flatDrivePilot ? {...rpg,flatDrivePilotV1:1 as const} :
      this.techniqueMasteryPilot ? {...rpg,techniqueProfileV1:TECHNIQUE_PROFILE_V1,...(this.developmentPilot?{athleteDevelopmentV1:this.developmentPilot===true?1 as const:this.developmentPilot}:{})} : rpg } : save;
    const isolated = this.economyPilot ? {...base,economyPilotV1:1 as const,...(this.outcomes.duplicateFocus?{duplicateFocusV1:1 as const}:{}),...(this.outcomes.cashCommission?{cashCommissionV1:1 as const}:{}),...(this.outcomes.premiumJourney?{clubRevisitV1:1 as const,premiumJourneyV1:typeof this.outcomes.premiumJourney==="number"?this.outcomes.premiumJourney:1 as const,...((this.outcomes.premiumJourney===2||this.outcomes.premiumJourney===3)?{unifiedA633V1:2 as const}:{})}:{})}: this.a633Pilot && this.developmentPilot===3 ? {...base,unifiedA633V1:this.a633Pilot===2?2 as const:1 as const}:this.outcomes.clubRevisit?{...base,clubRevisitV1:1 as const}:base;
    const marked={...isolated,...(this.outcomes.unifiedCareerWorldV1===1?{unifiedCareerWorldV1:1 as const}:{}),...(this.outcomes.club4ChangeoverV1===1?{club4ChangeoverV1:1 as const}:{}),...(this.outcomes.unifiedPremiumTestV1===1?{version:3 as const,unifiedPremiumTestV1:1 as const}:{}),...(this.outcomes.worldDrawV1===1?{worldDrawV1:1 as const}:{}),...(this.outcomes.rarityOverlapV1===1?{rarityOverlapV1:1 as const}:{}),...(this.outcomes.racketRolesV1===1?{racketRolesV1:1 as const}:{}),...(this.outcomes.regionalRotationV1===1?{regionalRotationV1:1 as const}:{}),...(this.outcomes.manualServiceCareer?{manualServiceCareerV1:this.outcomes.manualServiceCareer===true?1 as const:this.outcomes.manualServiceCareer}:{}),...(this.outcomes.specializationRebuild?{specializationRebuildV1:1 as const}:{}),...(this.outcomes.equipmentJourney?{equipmentJourneyV1:1 as const}:{}),...(this.outcomes.masteryJourney?{premiumMasteryJourneyV1:1 as const}:{}),...(this.outcomes.controlJourney?{premiumControlJourneyV1:1 as const}:{}),...(this.outcomes.visionLongTerm?{visionLongTermV1:this.outcomes.visionLongTerm===7?7 as const:this.outcomes.visionLongTerm===6?6 as const:this.outcomes.visionLongTerm===5?5 as const:this.outcomes.visionLongTerm===4?4 as const:this.outcomes.visionLongTerm===3?3 as const:this.outcomes.visionLongTerm===2?2 as const:1 as const}:{})};
    const ready=this.extension?.prepareInitial ? this.extension.prepareInitial(marked) : marked;
    // Daily cases and the club rating start with a career, so a save made before them never changes its rules.
    const seasonal=this.outcomes.clubSeasonV1===1 ? {...ready,delta:startClubSeason(ready.delta)} : ready;
    const pool=this.outcomes.rarityPoolFreshV1===1?7 as const:this.outcomes.rarityPoolV1;
    if(pool){
      if(!seasonal.delta.archive?.manualMergeV1||seasonal.delta.archive.cases.length||seasonal.delta.matchSeq)throw new Error('Rarity pool needs fresh club season');
      return {...seasonal,...(this.outcomes.rarityPoolFreshV1===1?{rarityPoolEnrolledV1:1 as const}:{}),delta:{...seasonal.delta,archive:{...seasonal.delta.archive,rarityPoolV1:pool,...(this.outcomes.equipmentBalanceV1===1?{equipmentBalanceV1:1 as const}:{}),...(this.outcomes.taskRewardsFreshV1===1?{taskPPV1:emptyTaskPP(this.outcomes.comparableEconomy===3?2:1)}:{}),...(this.outcomes.arenaWinTourTestV1===1?{arenaWinTourTestV1:1 as const}:{}),...(this.outcomes.sportMasteryFreshV1===1?{sportMasteryEnrolledV1:1 as const}:{}),...(pool>=3?{rarityTargetV1:freshRarityTarget()}:{})}}};
    }
    return seasonal;
  }

  async open(now = Date.now()): Promise<CandidateSnapshot> {
    const current=await this.authority.read(CANDIDATE_SLOT);
    if (current) return this.decodeRow(current);
    const fresh=encodeCandidate(this.initial(now));
    const row=this.outcomes.staminaCareer
      ? await this.authority.adopt(CANDIDATE_SLOT,fresh,{rejectIfLedgerExists:true})
      : await this.authority.adopt(CANDIDATE_SLOT,fresh);
    return this.decodeRow(row);
  }

  /** Resume must never create a replacement career when the selected row disappeared. */
  async readExisting(): Promise<CandidateSnapshot | undefined> {
    const row = await this.authority.read(CANDIDATE_SLOT);
    return row ? this.decodeRow(row) : undefined;
  }

  /** The row as it is stored, readable or not. A copy in a file must be the save itself, not a re-encoded one. */
  readStored(careerId = CANDIDATE_SLOT): Promise<CareerRow | undefined> { return this.authority.read(careerId); }

  /** The same strict reading as at start, for a save that did not come from this phone's storage. */
  readForeign(payload: string): CandidateSave | null {
    try { return this.decodeRow({ careerId: CANDIDATE_SLOT, rev: 1, payload }).save; } catch { return null; }
  }

  /**
   * Only for a payload that `readForeign` accepted, after the player confirmed the replacement. The profile fences hold
   * here too, whatever a screen has checked: a rated career and every other one refuse each other's saves. A rated career
   * takes only a save that it can read itself, and never over a set that has started: the replacement is a compare and
   * swap on the very row that was checked.
   */
  async restore(expectedRev: number | null, payload: string, keep?: { careerId: string; payload: string }) {
    const refused = { ok: false, reason: 'stale', currentRev: expectedRev } as const, rated = this.outcomes.ratingTestV1 === 1;
    if(!arenaWinTourPayloadMatches(payload,this.outcomes.arenaWinTourTestV1===1) || hasRawRating(payload) !== rated) return refused;
    // The skill web TEST takes only a save it can read itself, in either direction (docs/skill-web).
    if ((Boolean(this.outcomes.skillWeb) || hasRawSkillWeb(payload) || this.outcomes.equipmentBalanceV1===1 || hasRawBalance(payload)) && !this.readForeign(payload)) return refused;
    if (rated) {
      if (!this.readForeign(payload)) return refused;
      const row = await this.authority.read(CANDIDATE_SLOT);
      if ((row?.rev ?? null) !== expectedRev || row && this.readForeign(row.payload)?.ratingV1?.open) return refused;
    }
    this.replayCursor = undefined;
    return this.authority.restore({ careerId: CANDIDATE_SLOT, expectedRev, payload, keep });
  }

  private allowsChangeover(mark: unknown) {
    return Boolean(this.outcomes.liveChangeover || (this.outcomes.integratedRpgV1 && isCombinedRpgMark(mark)));
  }

  private acceptsChangeover(save: CandidateSave): boolean {
    const interrupted = save.interrupted;
    const result = save.result?.source === 'live' ? save.result.record : undefined;
    return (!interrupted?.checkpoint.changeover || this.allowsChangeover(interrupted.checkpoint.heroMasteryV1)) &&
      (interrupted?.finished?.version !== 2 || this.allowsChangeover(interrupted.finished.setup.heroMasteryV1)) &&
      (result?.version !== 2 || this.allowsChangeover(result.setup.heroMasteryV1));
  }

  private get staminaPilot() { return Boolean(this.strictLive && this.outcomes.integratedRpgV1 && this.outcomes.integratedDepthPilot && this.outcomes.staminaCareer); }

  private get outfitPacingPilot(){return Boolean(this.outfitStylePilot && this.outcomes.outfitPacing);}
  private get outfitStylePilot(){return Boolean(this.equipmentMasteryPilot && this.outcomes.outfitStyles);}
  private get techniqueMasteryPilot(){return Boolean(this.masteryPilot && (!this.a633Pilot || this.outcomes.athleteDevelopment===3) && !this.elementTrainingPilot &&
    !this.outcomes.flatDrivePilot && this.outcomes.techniqueMastery &&
    (this.outcomes.athleteDevelopment===3 ? this.outfitPacingPilot : !this.equipmentMasteryPilot));}
  private get flatDrivePilot(){return Boolean(this.masteryPilot && !this.a633Pilot && !this.elementTrainingPilot &&
    !this.equipmentMasteryPilot && !this.outcomes.techniqueMastery && this.outcomes.flatDrivePilot);}
  private get equipmentMasteryPilot(){return Boolean(this.masteryPilot && (!this.a633Pilot || this.outcomes.athleteDevelopment===3) && !this.elementTrainingPilot && this.outcomes.equipmentMastery);}
  private get masteryPilot() { return Boolean(this.staminaPilot && this.outcomes.crownMastery); }

  private get a633Pilot() { return this.masteryPilot && this.outcomes.a633Career===2 ? 2 as const : Boolean(this.masteryPilot && this.outcomes.a633Career); }

  /** Athlete Development challenger: the technique pilot plus bounded, earned post-cap element training. */
  private get developmentPilot(){return this.techniqueMasteryPilot ? this.outcomes.athleteDevelopment??false : false;}

  private get elementTrainingPilot() { return Boolean(this.masteryPilot && !this.a633Pilot && this.outcomes.elementTrainingV1); }

  private get decodeProfile(): Parameters<typeof decodeCandidate> extends [string,...infer P] ? P : never {
    return [this.staminaPilot,this.masteryPilot,this.a633Pilot,this.elementTrainingPilot||Boolean(this.developmentPilot),this.equipmentMasteryPilot,this.outfitStylePilot,this.outfitPacingPilot,this.flatDrivePilot,this.techniqueMasteryPilot,this.developmentPilot,this.economyPilot,this.outcomes.duplicateFocus,this.outcomes.cashCommission,Boolean(this.outcomes.clubRevisit),this.outcomes.premiumJourney??false,Boolean(this.outcomes.specializationRebuild),Boolean(this.outcomes.masteryJourney),Boolean(this.outcomes.equipmentJourney),Boolean(this.outcomes.controlJourney),this.outcomes.visionLongTerm??false,this.outcomes.partnerGrowthV1===1,this.outcomes.manualServiceCareer??false,this.outcomes.regionalRotationV1,this.outcomes.racketRolesV1,this.outcomes.rarityOverlapV1,this.outcomes.worldDrawV1,this.outcomes.unifiedPremiumTestV1,this.outcomes.club4ChangeoverV1,this.outcomes.unifiedCareerWorldV1,this.outcomes.clubSeasonV1,this.outcomes.equipmentBalanceV1===1?'balance-v1':this.outcomes.rarityPoolFreshV1===1?'ordinary-v7':this.outcomes.rarityPoolV1,this.outcomes.skillWeb,this.outcomes.arenaWinTourTestV1===1?1:undefined,this.outcomes.ratingTestV1,this.outcomes.preCrownTestV1,this.outcomes.unifiedAlphaTestV1,this.outcomes.ratingLaw==='world-comparable-elo'?(this.outcomes.comparableEconomy===3?6:this.outcomes.comparableEconomy===2?5:this.outcomes.comparableEconomy===1?4:3):this.outcomes.ratingLaw==='world-long-ladder'?2:this.outcomes.ratingLaw==='world-ladder'?1:undefined];
  }

  private decodeRow(row:CareerRow):CandidateSnapshot {
    return this.acceptDecoded(row,decodeCandidate(row.payload,...this.decodeProfile));
  }

  private acceptDecoded(row:CareerRow,save:CandidateSave|null):CandidateSnapshot {
    if (!save || Boolean(save.rpg?.skillWebV1)!==(Boolean(this.outcomes.skillWeb)) || !this.acceptsChangeover(save) || this.extension?.incompatible?.(save) || Boolean(save.rpg) !== this.convergence || (save.delta.archive?.upgradeTargetV1 ?? 0) !== (this.outcomes.upgradeTarget ?? 0))
      throw new Error('disposable career could not be verified');
    return { row, save };
  }

  async readAppliedTrial(snapshot:CandidateSnapshot): Promise<VerifiedTrialPartner | undefined> {
    if (!this.outcomes.signedTrial) return;
    const fact=candidateTrialPartner(snapshot.save);
    if (!fact) return;
    const claim=await this.authority.claim(fact.slot);
    return appliedTrialClaim(claim,fact) ? fact : undefined;
  }

  async write(snapshot: CandidateSnapshot, action: CandidateAction): Promise<CandidateWrite> {
    return (await this.writeSnapshot(snapshot, action)).status;
  }

  /**
   * Validate the current durable row, not a projected view snapshot. Unlike generic
   * development actions, reviewing a recipe never advances the clock or reconciles
   * progress: its only permissible write is the existing owned kit + live technique.
   */
  private async applyLiveMatchRecipe(snapshot: CandidateSnapshot, action: LiveMatchRecipeAction): Promise<
    { status: 'applied'; snapshot: CandidateSnapshot } | { status: Exclude<CandidateWrite, 'applied'> }> {
    if (!this.masteryPilot) return { status: 'rejected' };
    try {
      const row = await this.authority.read(CANDIDATE_SLOT);
      if (!row) return { status: 'unavailable' };
      if (row.rev !== snapshot.row.rev || row.payload !== snapshot.row.payload) return { status: 'stale' };
      const current = this.decodeRow(row);
      const { save } = current;
      if (!save.rpg || save.reservation !== null || save.identity !== action.career ||
          save.delta.matchSeq !== action.seq || !save.delta.archive ||
          save.delta.archive.revision !== action.archiveRevision || !canOpenCrownMastery(save) ||
          !CROWN_SERIES_RIVALS.includes(action.rival) || !postCrownOrdinaryLivePair(save.delta, action.rival))
        return { status: 'rejected' };
      const disciplines = save.crownMastery?.career === save.identity ? save.crownMastery.disciplines : undefined;
      const projected = projectMatchRecipe(save.delta, save.rpg, action.recipe, this.allowCourtSide, {
        rush: disciplines?.some(proof => proof.technique === 'rush') ?? false,
      });
      if (!projected) return { status: 'rejected' };
      if (projected.state === save.delta && projected.rpg === save.rpg)
        return { status: 'applied', snapshot: current };
      const next = { ...save, delta: projected.state, rpg: projected.rpg };
      const payload = encodeCandidate(next);
      const committed = await this.authority.commit(CANDIDATE_SLOT, row.rev, payload);
      return committed.ok
        ? { status: 'applied', snapshot: { save: next, row: { ...row, rev: committed.rev, payload } } }
        : { status: 'stale' };
    } catch { return { status: 'unavailable' }; }
  }

  async writeSnapshot(snapshot: CandidateSnapshot, action: CandidateAction, now?: number):
    Promise<{ status: 'applied'; snapshot: CandidateSnapshot } | { status: Exclude<CandidateWrite, 'applied'>; /** The device has no free space. Nothing was written. */ full?: true }> {
    if(!rawBindsClubRevisit(snapshot.row.payload,Boolean(this.outcomes.clubRevisit),this.outcomes.premiumJourney??false,Boolean(this.outcomes.specializationRebuild),Boolean(this.outcomes.masteryJourney),Boolean(this.outcomes.controlJourney),this.outcomes.visionLongTerm??false)||Boolean(snapshot.save.clubRevisitV1)!==Boolean(this.outcomes.clubRevisit)||snapshot.save.premiumJourneyV1!==(typeof this.outcomes.premiumJourney==="number"?this.outcomes.premiumJourney:this.outcomes.premiumJourney?1:undefined)||Boolean(snapshot.save.specializationRebuildV1)!==Boolean(this.outcomes.specializationRebuild)||Boolean(snapshot.save.equipmentJourneyV1)!==Boolean(this.outcomes.equipmentJourney)||Boolean(snapshot.save.premiumMasteryJourneyV1)!==Boolean(this.outcomes.masteryJourney)||Boolean(snapshot.save.premiumControlJourneyV1)!==Boolean(this.outcomes.controlJourney))return {status:'rejected'};
    if(snapshot.save.visionLongTermV1!==(this.outcomes.visionLongTerm===7?7:this.outcomes.visionLongTerm===6?6:this.outcomes.visionLongTerm===5?5:this.outcomes.visionLongTerm===4?4:this.outcomes.visionLongTerm===3?3:this.outcomes.visionLongTerm===2?2:this.outcomes.visionLongTerm?1:undefined))return {status:'rejected'};
    const clockTest=this.outcomes.visionLongTerm===7&&this.outcomes.upgradeTarget===2&&action.type==='advance';
    if(this.outcomes.visionLongTerm===5||this.outcomes.visionLongTerm===6||this.outcomes.visionLongTerm===7){
      try{
        // Pin row revision + immutable payload before any await. Projected save is not authority.
        if(clockTest){const row={...snapshot.row};snapshot=this.acceptDecoded(row,await decodeClockCandidate(row.payload,...this.decodeProfile));}
        else snapshot=this.decodeRow(snapshot.row);
      }catch{return {status:'rejected'};}
      // Taking the bank between two sets of an event changes no kit, plan or rank, so it never waits for the event to end.
      const collects=action.type==='ext'&&(action.op as {op?:unknown}|null)?.op==='collect'&&!snapshot.save.delta.draft;
      if(snapshot.save.rankedWorldV1?.active&&!collects&&!['prepare-ranked-world','ranked-world-cancel','checkpoint','discard','advance','rated-start','rated-forfeit'].includes(action.type))return {status:'rejected'};
      if(snapshot.save.rankedCupV1?.active&&!collects&&!['prepare-ranked-cup','ranked-cup-cancel','checkpoint','discard','advance','rated-start','rated-forfeit'].includes(action.type))return {status:'rejected'};
      if(this.outcomes.visionLongTerm!==6&&this.outcomes.visionLongTerm!==7&&['ranked-cup-start','ranked-cup-cancel','prepare-ranked-cup'].includes(action.type))return {status:'rejected'};
    }else if(['ranked-world-start','ranked-world-cancel','prepare-ranked-world','ranked-cup-start','ranked-cup-cancel','prepare-ranked-cup'].includes(action.type))return {status:'rejected'};
    if(action.type==='prepare'&&action.lateLive!==undefined&&(action.lateLive!==true||this.outcomes.unifiedCareerWorldV1!==1))return {status:'rejected'};
    if(Boolean(this.outcomes.skillWeb) && ['allocate','learn-angle','toggle-angle','learn-net-rush','toggle-net-rush','learn-technique-v1','toggle-technique-v1','learn-flat-drive','toggle-flat-drive','exchange-known-technique','apply-point-plan','apply-live-specialization','respec-v2','specialization-rebuild-v1'].includes(action.type))return {status:'rejected'};
    if(!this.outcomes.skillWeb&&['skill-web-buy','skill-web-reset'].includes(action.type))return {status:'rejected'};
    if(action.type==='respec-v2'&&!this.outcomes.visionLongTerm)return {status:'rejected'};
    if(action.type==='specialization-rebuild-v1'&&!this.outcomes.specializationRebuild)return {status:"rejected"};
    if(action.type==='prepare'&&action.revisitClub!==undefined&&!this.outcomes.clubRevisit)return {status:'rejected'};
    if (!bindsAthleteDevelopment(snapshot.save.rpg,this.developmentPilot) || !bindsEconomyPilotMark(snapshot.save,Boolean(this.economyPilot)) ||
      !rawBindsEconomyPilot(snapshot.row.payload,this.economyPilot,this.outcomes.duplicateFocus,this.outcomes.cashCommission,this.outcomes.equipmentJourney)) return {status:'rejected'};
    if (this.developmentPilot || this.techniqueMasteryPilot || this.economyPilot) {
      const stored = await this.authority.read(CANDIDATE_SLOT).catch(()=>undefined);
      if (!stored) return {status:'unavailable'};
      if (stored.rev!==snapshot.row.rev || stored.payload!==snapshot.row.payload) return {status:'stale'};
      if (!storedCareerProfileMatches(stored.payload,this.developmentPilot,this.economyPilot,this.outcomes.duplicateFocus,this.outcomes.cashCommission,this.outcomes.equipmentJourney)) return {status:'rejected'};
    }
    if(action.type==='exchange-known-technique' && (!this.techniqueMasteryPilot || this.outcomes.upgradeTarget!==2))return {status:'rejected'};
    if ((action.type === 'learn-technique-v1' || action.type === 'toggle-technique-v1') && !this.techniqueMasteryPilot) return {status:'rejected'};
    if ((action.type === 'learn-flat-drive' || action.type === 'toggle-flat-drive') && !this.flatDrivePilot) return {status:'rejected'};
    if (action.type === 'apply-live-match-recipe') return this.applyLiveMatchRecipe(snapshot, action);
    if ((action.type === 'crown-mastery-start' || action.type === 'apply-live-specialization') && !this.masteryPilot) return { status: 'rejected' };
    if (action.type === 'choose-racket-v1' && !this.allowsRacketChoice()) return {status:'rejected'};
    if (action.type === 'prepare' && action.courtSideV1 !== undefined && !this.allowCourtSide) return { status: 'rejected' };
    if (action.type==='sign-trial-partner') {
      try {
        const fact=await this.readAppliedTrial(snapshot);
        if (!fact || fact.matchId!==action.matchId || fact.tried!==action.partner) return {status:'rejected'};
      } catch { return {status:'unavailable'}; }
    }
    if (action.type.startsWith('crown-series-') && !this.outcomes.crownSeries) return { status: 'rejected' };
    if (action.type === 'checkpoint' && (!action.checkpoint || !Array.isArray(action.checkpoint.attempts) ||
        hasOpponentPolicyMark(action.finished) ||
        (!this.strictLive && (action.checkpoint.changeover || action.finished?.changeover || hasHeroMasteryMark(action.checkpoint) ||
          hasHeroMasteryMark(action.finished?.setup) || hasOpponentPolicyMark(action.checkpoint) || hasOpponentPolicyMark(action.finished?.setup)))))
      return { status: 'rejected' };
    if(action.type==='choose-racket-v1' && this.equipmentMasteryPilot) return {status:'rejected'};
    if (action.type === 'apply-point-plan' && !this.allowPointPlans) return { status: 'rejected' };
    // Durable world observations originate only in the stored CAS payload, not a mutable caller snapshot.
    let before = snapshot.save;
    if(!clockTest&&(this.outcomes.visionLongTerm===3||this.outcomes.visionLongTerm===4||this.outcomes.visionLongTerm===5||this.outcomes.visionLongTerm===6||this.outcomes.visionLongTerm===7)) {
      try { before=this.decodeRow(snapshot.row).save; } catch { return {status:'rejected'}; }
    }
    const ext = this.extension;
    if (ext?.incompatible?.(before)) return { status: 'rejected' };
    const progressed = now === undefined || action.type === 'advance' ? before : this.advanced(before, now);
    const integrated = Boolean(this.strictLive && this.outcomes.integratedRpgV1);
    const depthPilot = integrated && this.outcomes.integratedDepthPilot === true;
    const heroMastery = this.strictLive && this.outcomes.heroMasteryV1 && !this.outcomes.liveChangeover && !integrated;
    const opponent = this.strictLive && this.outcomes.rivalPlacementV1 && !this.outcomes.liveChangeover && !heroMastery && !integrated;
    let save = !ext ? nextSave(progressed, action, snapshot.row.rev + 1, heroMastery, opponent, integrated, depthPilot, this.staminaPilot, this.a633Pilot,this.elementTrainingPilot,Boolean(this.developmentPilot),this.outcomes.rankedRosterPolicy)
      : action.type === 'ext' ? ext.act(ext.reconcile(progressed), action.op)
      : action.type === 'advance' ? (before.delta.draft ? null : this.advanced(before, action.now))
      : nextSave(progressed, action, snapshot.row.rev + 1, heroMastery, opponent, integrated, depthPilot, this.staminaPilot, this.a633Pilot,this.elementTrainingPilot,Boolean(this.developmentPilot),this.outcomes.rankedRosterPolicy);
    if (!save || save === before || canonicalJson(save.delta.worldCourtHistoryV1??null)!==canonicalJson(before.delta.worldCourtHistoryV1??null)) return { status: 'rejected' };
    const trustedTaskLedger=action.type==='advance'?save.delta.archive?.taskPPV1:progressed.delta.archive?.taskPPV1;
    if (ext) save = ext.reconcile(save);
    const d=save.delta.draft;
    if(this.outcomes.manualServiceCareer&&action.type==='prepare'&&!before.delta.draft&&d&&d.premiumJourneyV1===3&&d.staminaCareerV1===1&&d.a633CareerV1===2&&
      !d.champion&&!d.arenaEvent&&!d.arenaElite&&!d.clubRevisitV1&&!d.rankedEventV1&&!d.rankedCupEventV1&&!d.worldCourtV1&&!d.primeQuickV1){
      const delta={...save.delta,draft:{...d,manualServiceCareerV1:this.outcomes.manualServiceCareer===true?1 as const:this.outcomes.manualServiceCareer}};
      if(!preparedLiveSetup(delta,save.rpg))return {status:'rejected'};
      save={...save,delta};
    }
    // Career World TEST: every set prepared for the court is frozen under court law 1, an Arena cup under law 2. Quick preparations never carry it.
    if(this.outcomes.unifiedCareerWorldV1===1&&!before.delta.draft&&save.delta.draft&&!save.delta.draft.primeQuickV1&&(!save.delta.draft.arenaEvent||save.delta.draft.lateLiveV1===1)){
      const ground=groundOfDraft(save.delta,save.delta.draft);
      const delta={...save.delta,draft:{...save.delta.draft,courtLawV1:save.delta.draft.arenaEvent?2 as const:1 as const,partnerMannerV1:1 as const,shotSkillV1:1 as const,chargeLawV1:1 as const,placeLawV1:1 as const,stepLawV1:1 as const,titleEaseV1:1 as const,rallyLawV1:1 as const,...(ground===undefined?{}:{groundV1:ground}),...(save.delta.archive?.rarityOverlapV1===1?{kitLawV1:1 as const,depthLawV1:1 as const}:{})}};
      if(preparedLiveSetup(delta,save.rpg))save={...save,delta};
      // Whole court 1: a league, cup or club set, a title final and an Arena cup take the same hand controls as an ordinary one.
      const event=save.delta.draft!,rivals=event.champion?rivalPolicyForChampion(event.rivalName):undefined;
      if(this.outcomes.manualServiceCareer===6&&this.outcomes.visionLongTerm===7&&event.placeLawV1===1&&(rivals?save.premiumJourneyV1===3&&!save.delta.trialPartner&&!save.crownSeries?.active&&event.partnerId===save.delta.athlete.selectedPartnerId
        :isEventSet(event)&&event.premiumJourneyV1===3&&event.a633CareerV1===2&&event.staminaCareerV1===1)){
        const whole={...save.delta,draft:{...event,...(rivals?{premiumJourneyV1:3 as const,heroMasteryV1:INTEGRATED_RPG_V5,opponentPolicyV1:rivals,primeSportV1:3 as const,staminaCareerV1:1 as const,a633CareerV1:2 as const}:{}),
          manualServiceCareerV1:6 as const,wholeCourtV1:1 as const}};
        if(preparedLiveSetup(whole,save.rpg))save={...save,delta:whole};
      }
    }
    if(this.outcomes.partnerGrowthV1===1&&!validPartnerMatchHistoryAdvance(before.delta,save.delta))return {status:'rejected'};
    if(this.outcomes.partnerGrowthV1===1&&!before.delta.draft&&eligiblePartnerGrowthDraft(save.delta)){
      const profile=veteranPartnerGrowth(save.delta,save.delta.draft!.partnerId);
      if(profile){
        const delta={...save.delta,draft:{...save.delta.draft!,partnerGrowthV1:profile}};
        if(!preparedLiveSetup(delta,save.rpg))return {status:'rejected'};
        save={...save,delta,premiumPartnerGrowthV1:1};
      }
    }
    if(save.ratingV1?.law==='world-comparable-elo'&&!before.delta.draft&&save.delta.draft){
      const pair=comparablePairOf(save.identity,save.delta.draft);
      const delta={...save.delta,draft:{...save.delta.draft,...(pair&&Math.abs(pair.reference-save.ratingV1.rating)<=100?{comparableRankedV1:1 as const}:{})}};
      if(!preparedLiveSetup(delta,save.rpg))return {status:'rejected'};
      save={...save,delta};
    }
    // The rating and the cases of the day move only with a set that this very action has settled.
    const settledNow=(action.type==='canonical'||action.type==='crown-series-round')&&save.delta.matchSeq===before.delta.matchSeq+1;
    // A confirmed forfeit costs the title meter exactly what a lost set costs, and nothing else moves it without a set.
    const meter=action.type==='rated-forfeit'&&before.delta.draft?lostSetMeter(before.delta,before.delta.draft):before.delta.clubRatingV1;
    if(!settledNow&&canonicalJson([save.delta.clubRatingV1??null,save.delta.archive?.dailyWinsV1??null])!==canonicalJson([meter??null,before.delta.archive?.dailyWinsV1??null]))return {status:'rejected'};
    if(save.delta.archive?.arenaWinTourTestV1!==before.delta.archive?.arenaWinTourTestV1||Object.hasOwn(save.delta.archive??{},'arenaWinTourTestV1')!==(this.outcomes.arenaWinTourTestV1===1))return {status:'rejected'};
    if(save.delta.archive?.sportMasteryEnrolledV1!==before.delta.archive?.sportMasteryEnrolledV1||Object.hasOwn(save.delta.archive??{},'sportMasteryEnrolledV1')!==Object.hasOwn(before.delta.archive??{},'sportMasteryEnrolledV1'))return {status:'rejected'};
    if(canonicalJson(save.delta.archive?.taskPPV1??null)!==canonicalJson(trustedTaskLedger??null)||action.type!=='respec-v2'&&save.delta.archive?.freeRespecAtV1!==before.delta.archive?.freeRespecAtV1)return {status:'rejected'};
    if(action.type!=='manual-merge-upgrade'&&canonicalJson(save.delta.archive?.manualMergeV1??null)!==canonicalJson(before.delta.archive?.manualMergeV1??null)||!validManualMerge(save.delta))return {status:'rejected'};
    if(action.type!=='rarity-target'&&canonicalJson(save.delta.archive?.rarityTargetV1??null)!==canonicalJson(before.delta.archive?.rarityTargetV1??null))return {status:'rejected'};
    if(save.delta.archive?.equipmentBalanceV1!==before.delta.archive?.equipmentBalanceV1||save.delta.archive?.equipmentBalanceV1!==this.outcomes.equipmentBalanceV1||save.rarityPoolEnrolledV1!==before.rarityPoolEnrolledV1||save.delta.archive?.rarityPoolV1!==before.delta.archive?.rarityPoolV1||save.delta.archive?.rarityPoolV1!==(this.outcomes.rarityPoolFreshV1===1?(before.rarityPoolEnrolledV1===1?7:undefined):this.outcomes.rarityPoolV1)||Boolean(save.delta.archive?.rarityPoolV1)&&!validArchive(save.delta))return {status:'rejected'};
    // The road moves only with an entry, a settled bracket set or its confirmed forfeit.
    if(Object.hasOwn(save.delta,'roadV1')!==(this.outcomes.preCrownTestV1===1)||!settledNow&&action.type!=='road-enter'&&action.type!=='rated-forfeit'&&canonicalJson(save.delta.roadV1??null)!==canonicalJson(before.delta.roadV1??null))return {status:'rejected'};
    try {
      const proof = this.strictLive && action.type === 'checkpoint' ? this.verifyCheckpoint(snapshot, action) : undefined;
      if (proof === null) return { status: 'rejected' };
      if(this.outcomes.visionLongTerm===3||this.outcomes.visionLongTerm===4||this.outcomes.visionLongTerm===5||this.outcomes.visionLongTerm===6||this.outcomes.visionLongTerm===7)save=reconcileWorldJournal(before,save);
      // Never store a ledger that the next opening would refuse.
      if (!ratingHolds(save) || !savedRoadHolds(save)) return { status: 'rejected' };
      const payload = encodeCandidate(save);
      if (!rawBindsClubRevisit(payload,Boolean(this.outcomes.clubRevisit),this.outcomes.premiumJourney??false,Boolean(this.outcomes.specializationRebuild),Boolean(this.outcomes.masteryJourney),Boolean(this.outcomes.controlJourney),this.outcomes.visionLongTerm??false)||!rawBindsEconomyPilot(payload,this.economyPilot,this.outcomes.duplicateFocus,this.outcomes.cashCommission,this.outcomes.equipmentJourney)) return {status:'rejected'};
      // Preserve historical rejection semantics for forbidden overlapping terminal
      // actions; perform the new cross-profile storage fence only for valid writes.
      if (!this.developmentPilot && !this.techniqueMasteryPilot && !this.economyPilot) {
        const stored = await this.authority.read(CANDIDATE_SLOT);
        if (!stored) return {status:'unavailable'};
        if (!rawBindsEconomyPilot(stored.payload,false)) return {status:'rejected'};
      }
      const result = await this.authority.commit(CANDIDATE_SLOT, snapshot.row.rev, payload);
      if (result.ok && proof && !proof.committed) this.replayCursor = { row: { ...snapshot.row, rev: result.rev, payload }, recorder: proof.recorder };
      return result.ok ? {
        status: 'applied', snapshot: { save, row: { ...snapshot.row, rev: result.rev, payload } },
      } : { status: 'stale' };
    } catch (error) { return { status: 'unavailable', ...(deviceFull(error) ? { full: true as const } : {}) }; }
  }

  /** Fixture compatibility is callable only against the explicitly supplied disposable authority. */
  async importCanonical(raw: string, expectedRev: number): Promise<CandidateWrite> {
    if (this.convergence || this.economyPilot) return 'rejected';
    const current=await this.authority.read(CANDIDATE_SLOT).catch(()=>undefined);
    if (!current) return 'unavailable';
    if (current.rev!==expectedRev) return 'stale';
    if (hasRawEconomyPilot(current.payload)) return 'rejected';
    const delta = deserializeDelta(raw);
    if (!delta || delta.archive?.equipmentMastery || delta.archive?.mode !== 'sport-stable' || (delta.matchSeq > 0 && !delta.last)) return Promise.resolve('rejected');
    const payload = encodeCandidate(wrapCandidate(delta, delta.draft ? expectedRev + 1 : null));
    return this.commit(expectedRev, payload);
  }

  private allowsRacketChoice():boolean {
    return Boolean(this.strictLive && !this.outcomes.racketRolesV1 && (this.outcomes.integratedRpgV1 ||
      (!this.outcomes.liveChangeover && this.outcomes.racketChoiceV1 && !this.outcomes.heroMasteryV1 && !this.outcomes.rivalPlacementV1)));
  }

  async reset(expectedRev: number, now = Date.now()): Promise<CandidateWrite> {
    const current = await this.authority.read(CANDIDATE_SLOT).catch(() => undefined);
    if (!current) return 'unavailable';
    if (current.rev !== expectedRev) return 'stale';
    const old = decodeCandidate(current.payload,...this.decodeProfile);
    if((hasRawVisionLongTerm(current.payload)||this.outcomes.visionLongTerm)&&(!old||old.visionLongTermV1!==(this.outcomes.visionLongTerm===7?7:this.outcomes.visionLongTerm===6?6:this.outcomes.visionLongTerm===5?5:this.outcomes.visionLongTerm===4?4:this.outcomes.visionLongTerm===3?3:this.outcomes.visionLongTerm===2?2:this.outcomes.visionLongTerm?1:undefined)))return 'rejected';
    if (!rawBindsEconomyPilot(current.payload,this.economyPilot,this.outcomes.duplicateFocus,this.outcomes.cashCommission,this.outcomes.equipmentJourney)) return 'rejected';
    if (!old && (hasRawLiveChangeover(current.payload) || hasRawOpponentPolicy(current.payload) || hasRawHeroMastery(current.payload) || hasRawRacketChoice(current.payload) || hasRawStaminaCareer(current.payload) || hasRawCrownMastery(current.payload) || hasRawElementTraining(current.payload) || hasRawEquipmentMastery(current.payload) ||
        hasRawFlatDrivePilot(current.payload) || hasRawTechniqueMastery(current.payload) ||
        hasRawAthleteDevelopment(current.payload) || this.developmentPilot)) return 'rejected';
    if (old && (!this.acceptsChangeover(old) || this.extension?.incompatible?.(old))) return 'rejected';
    // Starting over is not a way out of a started rated set either.
    if (old?.ratingV1?.open) return 'rejected';
    const oldIdentity = Number(old?.identity) || 0;
    return this.commit(expectedRev, encodeCandidate(this.initial(Math.max(now, oldIdentity + 1))));
  }

  async recoverCorrupt(now = Date.now()): Promise<CandidateWrite> {
    const row = await this.authority.read(CANDIDATE_SLOT).catch(() => undefined);
    if (!row) return 'unavailable';
    if (this.economyPilot || hasRawVisionLongTerm(row.payload) || hasRawEconomyPilot(row.payload) || hasRawLiveChangeover(row.payload) || hasRawOpponentPolicy(row.payload) || hasRawHeroMastery(row.payload) || hasRawRacketChoice(row.payload) || hasRawStaminaCareer(row.payload) || hasRawCrownMastery(row.payload) || hasRawElementTraining(row.payload) || hasRawEquipmentMastery(row.payload) || hasRawFlatDrivePilot(row.payload) || hasRawTechniqueMastery(row.payload) || hasRawAthleteDevelopment(row.payload) || this.developmentPilot || decodeCandidate(row.payload,...this.decodeProfile)) return 'rejected';
    return this.commit(row.rev, encodeCandidate(this.initial(now)));
  }

  settle(record: LiveMatchRecord, reservation: number, now?: number) {
    if(Object.hasOwn(record.setup,'athleteIntegrationV1')!==(this.outcomes.skillWeb===2)||Object.hasOwn(record.setup,'skillWebV1')!==(Boolean(this.outcomes.skillWeb)))return Promise.resolve({status:'rejected',reason:'schema',recoverable:false} as const);
    if(hasRankedCupMark(record.setup)&&this.outcomes.visionLongTerm!==6&&this.outcomes.visionLongTerm!==7||hasRankedEventMark(record.setup)&&this.outcomes.visionLongTerm!==5&&this.outcomes.visionLongTerm!==6&&this.outcomes.visionLongTerm!==7)return Promise.resolve({status:'rejected',reason:'schema',recoverable:false} as const);
    if (!bindsEconomyPilotMark(record.setup,Boolean(this.economyPilot))) return Promise.resolve({status:'rejected',reason:'schema',recoverable:false} as const);
    if (hasStaminaCareerMark(record.setup) && !this.staminaPilot) return Promise.resolve({status:'rejected',reason:'schema',recoverable:false} as const);
    if (record.changeover && (!this.allowsChangeover(record.setup?.heroMasteryV1) || record.changeover.version===2&&this.outcomes.club4ChangeoverV1!==1))
      return Promise.resolve({status:'rejected',reason:'schema',recoverable:false} as const);
    const day = dayOfClock(now ?? Date.now());
    return settleLiveAtomic(record, this.authority, {
      careerId: CANDIDATE_SLOT,
      accepts: raw => {
        const envelope = JSON.parse(raw);
        if (typeof envelope.payload !== 'string' || computeChecksum(envelope.payload) !== envelope.checksum) throw new Error('invalid career envelope');
        const payload = JSON.parse(envelope.payload);
        // A rated set is settled only after its start mark. Refused here, before any claim on its slot is taken.
        if (this.outcomes.ratingTestV1===1 && payload.reservation === reservation && payload.ratingV1?.open?.reservation !== reservation) return false;
        if (!rawBindsClubRevisit(raw,Boolean(this.outcomes.clubRevisit),this.outcomes.premiumJourney??false,Boolean(this.outcomes.specializationRebuild),Boolean(this.outcomes.masteryJourney),Boolean(this.outcomes.controlJourney),this.outcomes.visionLongTerm??false)||hasClubRevisitMark(record.setup)&&!this.outcomes.clubRevisit||record.setup.premiumJourneyV1!==((this.outcomes.premiumJourney===2||this.outcomes.premiumJourney===3)&&record.setup.a633CareerV1===2?this.outcomes.premiumJourney:this.outcomes.premiumJourney===true&&hasClubRevisitMark(record.setup)?1:undefined)||(this.outcomes.masteryJourney&&record.setup.premiumJourneyV1===2?record.setup.premiumMasteryJourneyV1!==1:Object.hasOwn(record.setup,"premiumMasteryJourneyV1"))||(this.outcomes.equipmentJourney?record.setup.equipmentJourneyV1!==1:Object.hasOwn(record.setup,"equipmentJourneyV1"))||payload?.identity !== careerIdentityOf(record.slot) || !rawBindsEconomyPilot(raw,this.economyPilot,this.outcomes.duplicateFocus,this.outcomes.cashCommission,this.outcomes.equipmentJourney)) return false;
        // The envelope contains a serialized Delta, not the decoded host the
        // economy compatibility check needs.
        if (this.extension?.incompatible || this.developmentPilot || hasRawAthleteDevelopment(raw)) {
          const save = decodeCandidate(raw,...this.decodeProfile);
          if (!save || this.extension?.incompatible?.(save)) return false;
          if((this.outcomes.visionLongTerm===5||this.outcomes.visionLongTerm===6||this.outcomes.visionLongTerm===7)&&save.reservation===reservation){
            const binding=save.rankedWorldV1&&rankedEventBinding(save.rankedWorldV1);
            if(Boolean(binding)!==hasRankedEventMark(record.setup)||binding&&!rankedEventMatchesBinding(record.setup.rankedEventV1,binding,record.setup))return false;
            const cup=rankedCupBinding(save.rankedCupV1);
            if(Boolean(cup)!==hasRankedCupMark(record.setup)||cup&&!rankedCupMatchesBinding(record.setup.rankedCupEventV1,cup,record.setup,save.rankedCupV1?.active?.tier??'open'))return false;

          }
        }
        const result = payload.result;
        if ((record.changeover || payload.interrupted?.checkpoint?.changeover || hasHeroMasteryMark(record.setup) || hasRawHeroDraft(payload.delta) ||
            hasOpponentPolicyMark(record.setup) || hasRawOpponentDraft(payload.delta) || hasLiveRacketVariantV1(record.setup)) && payload.reservation === reservation &&
            (!payload.interrupted?.finished || canonicalJson(payload.interrupted.finished) !== canonicalJson(record))) return false;
        return payload.reservation === reservation || (result?.source === 'live' &&
          result.receipt?.reservation === reservation && result.receipt?.matchId === record.matchId);
      },
      mutate: (verifiedRecord, outcome, points) => raw => {
        const save = decodeCandidate(raw,...this.decodeProfile);
        if (!save) throw new Error('invalid disposable career');
        if (save.result?.source === 'live' && save.result.receipt.matchId === verifiedRecord.matchId) return { reject: 'already' };
        const progressed = now === undefined ? save : this.advanced(save, now);
        const played = applyCandidateLive(progressed, verifiedRecord, outcome,this.allowsRacketChoice(),readLiveObjectives(points,'near'));
        const next = played && { ...played, delta: grantDailyCase(progressed.delta, played.delta, day) };
        if (!next) {
          // A bound v2 set can still be unpaid (purse or duplicate exceeds ledger room).
          // Superseded would permanently consume the slot. Abort to the existing pending path.
          const finished = save.interrupted?.finished;
          if (progressed.delta.athlete.economy.ledgerVersion === 2 && save.reservation === reservation &&
              (!finished || canonicalJson(finished) === canonicalJson(verifiedRecord)) &&
              boundLiveSetup(progressed.delta, verifiedRecord, progressed.rpg)) {
            throw new Error('Unpaid v2 live settlement');
          }
          return { reject: 'superseded' };
        }
        const mastered = this.masteryPilot && next.crownMastery
          ? { ...next, crownMastery: advanceCrownMastery(next, verifiedRecord) } : next;
        const disciplines = this.masteryPilot ? earnedCrownDisciplines(mastered,verifiedRecord,points) : undefined;
        const prepared = disciplines && mastered.crownMastery
          ? {...mastered,crownMastery:{...mastered.crownMastery,disciplines}} : mastered;
        this.extension?.verified?.(verifiedRecord,points);
        const reconciled=this.extension ? this.extension.reconcile(prepared) : prepared;
        if(reconciled.delta.archive?.arenaWinTourTestV1!==save.delta.archive?.arenaWinTourTestV1||Object.hasOwn(reconciled.delta.archive??{},'arenaWinTourTestV1')!==(this.outcomes.arenaWinTourTestV1===1))throw new Error('Arena TEST enrollment changed at settlement');
        if(reconciled.delta.archive?.sportMasteryEnrolledV1!==save.delta.archive?.sportMasteryEnrolledV1||Object.hasOwn(reconciled.delta.archive??{},'sportMasteryEnrolledV1')!==Object.hasOwn(save.delta.archive??{},'sportMasteryEnrolledV1'))throw new Error('Sport mastery enrollment changed at settlement');
        if(this.outcomes.partnerGrowthV1===1&&!validPartnerMatchHistoryAdvance(save.delta,reconciled.delta))throw new Error('Partner match history progression invalid');
        if(!ratingHolds(reconciled))throw new Error('Rating ledger does not match the settled set');
        if(!savedRoadHolds(reconciled))throw new Error('Road does not match the settled set');
        const payload=encodeCandidate((this.outcomes.visionLongTerm===3||this.outcomes.visionLongTerm===4||this.outcomes.visionLongTerm===5||this.outcomes.visionLongTerm===6||this.outcomes.visionLongTerm===7)?reconcileWorldJournal(save,reconciled):reconciled);
        if (!rawBindsEconomyPilot(payload,this.economyPilot,this.outcomes.duplicateFocus,this.outcomes.cashCommission,this.outcomes.equipmentJourney)) throw new Error('Economy profile binding failed');
        return { payload };
      },
    });
  }

  private async commit(rev: number, payload: string): Promise<CandidateWrite> {
    try {
      const result = await this.authority.commit(CANDIDATE_SLOT, rev, payload);
      return result.ok ? 'applied' : 'stale';
    } catch { return 'unavailable'; }
  }
}
