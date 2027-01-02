import { RatedWorldMatch, selectedRatedPair, type RatedWorldControls } from '../careerWorld/RatedWorldMatch';
import { alphaHomeGoals } from './alphaHomeMotivation';
import { RoundAcademy, useAcademySession } from '../careerWorld/AlphaAcademy';
import { alphaAcademyEnabled } from '../livePractice/practiceScenarioGate';
import { ALPHA_RATING_PROFILE, worldRatingGate } from '../liveSettlement/ratingLedger';
import { alphaChapterBeats, alphaInterludes, alphaMainQuest, alphaResultMoment, alphaStoryCount, alphaStoryNext, alphaUnreadInterludes, type AlphaInterludeId, type AlphaInterlude } from '../careerWorld/alphaStoryContent';
import {SkillWebPanel} from '../skillWeb/SkillWebPanel';
import { manualMergeProgress, visibleManualMergeCount } from '../bplus/manualMerge';
import { RatingStakes, useRating } from '../careerWorld/ratingView';
import { onRoad, RoadRound, roadStep, RoadTicket, useRoad } from '../careerWorld/roadView';
import { alphaRoad, roadDoorOpen, RoadDoor, RoundBack, RoundCard, StallHelp, waitingRound } from '../careerWorld/AlphaGuide';
import { titleGates } from '../liveSettlement/ratingLaws';
import { AlphaClubTrail, AlphaWorldTrail } from '../careerWorld/AlphaJourneyProgress';
import type { Help } from '../careerWorld/alphaHelp';
import type { ClaimManualMerge } from './ManualMergePresentation';
import { pairsOf, threePairCard } from '../liveSettlement/threePairRoster';
import { quickMatchPairs, quickMatchSetup } from './quickMatch';
import { PadelBallIcon } from '../careerWorld/PadelBallIcon';
import { contractChallenge, nextPartnerTrial } from './careerChallenge';
import { gearGuidance } from '../livingHome/gearGuidance';
import { planRecord, settledFact } from '../careerWorld/model';
import { planWord } from '../careerWorld/planNames';
import { lastSetup } from '../careerWorld/lastSetup';
import { pageTop } from '../careerWorld/pageTop';
import { RouteFeedbackButton } from './RouteFeedbackButton';
import { usePremiumVisualPilot } from '../premiumVisualPilot/flag';
import '../premiumVisualPilot/palette.css';
import { useCollectionMastery } from '../collectionMastery/context';
import {RankedTacticsBrief} from '../longTerm/rankedTactics';
import { EventSet, EventTicket, type EventNow } from '../careerWorld/EventBoard';
import { CUP_HOME } from '../careerWorld/grounds';
import type { CupProgress, CupTitles } from '../careerReputation/model';
import { unifiedPremiumSignature } from '../careerReputation/flag';
import type { HorizonGoal } from './careerHorizonPlan';
import { doorOpen, opening, type Feature, type Door } from '../careerWorld/opening';
import { chapterQuests, stepPartner } from '../careerWorld/quests';
import { CaseHero, CaseOpening, CaseRow, CaseSaved } from '../careerWorld/CaseOpening';
import '../careerWorld/calm.css';
import { closeSheets, openSheet, Sheet } from '../careerWorld/Sheet';
import { openDeck } from '../careerWorld/Deck';
import { dealsOpen } from '../careerWorld/life';
import { AXIS_WORD, BodyLevels, type Body } from '../livingHome/body';
import { GoalBar, LivingBadge, ReadyCard, TrainingSheet } from '../livingHome/LivingHome';
import { useDelivery } from '../livingHome/delivery';
import { DeliveryBox, Equipment } from '../livingHome/DeliveryBox';
import { clubReadiness, fairRatingAdmission, nextStage, readiness, stageAsk, stageReady, STAGE_NAME, type Stage } from '../livingHome/demands';
import { bodyOf, drillOf, ENDURANCE_RANKS, ENERGY_MS, type LivingAxis } from '../livingHome/rules';
import { planMatchupRead, seasonEventReadiness } from '../careerWorld/matchupScout';
import { bringTool } from '../careerWorld/Tool';
import { useSealedCases, veiled } from '../careerWorld/sealedCases';
import { keepOwnSide, readOwnSide } from '../careerWorld/ownSide';
import { DailyTasks, nearDailyCourtTask, type DailyAction } from '../careerWorld/TaskViews';
import { dailyName, type DailyRow } from '../careerWorld/daily';
import { dailyDay,dailyContext,dailyOpen,rollDaily,tomorrowPreview } from '../careerWorld/daily';
import { nextDayLoss,visibleReturnStreak } from '../careerWorld/returnStreak';
import { OpeningStrip, QuestCard, ResultSteps, stage as worldStage, StoryScene } from '../careerWorld/Story';
import { RivalStars } from '../careerWorld/RivalBook';
import { crownCall, defended } from '../careerWorld/crown';
import { listDue, pairList } from '../careerWorld/ladder';
import { GroundStrip } from '../careerWorld/GroundStrip';
import type { Ground } from '../livePractice/ground';
import { StoryBoard, type BoardTab } from '../careerWorld/StoryBoard';
import { pageToTell, peopleOf, personScene, sceneMark, unwatched, type SceneId } from '../careerWorld/storyline';
import { fetchPieces, piece } from './piece';
import { newRouteHandoffs } from './routeHandoffs';
import { verifiedSetExperience } from '../clubhouseTalk/setExperience';
import { CourtDuel, RivalHabits } from '../careerWorld/CourtEffect';
import { drillResult } from './trainingChoiceModel';
import { keepCareer } from '../careerWorld/phoneCourt';
import { TitleArt, CareerWorldPanel, OtherPairRow, personalOf, MoreFold, PairStory, RivalMemoryCard } from '../careerWorld/CareerWorld';
import { careerGoals, chosen } from '../careerWorld/ambition';
import { otherPair, ordinaryHomeRecovery, titlePlanContinuity, type Fix } from '../careerWorld/coach';
import { ordinaryCoachStatus, unfold } from '../careerWorld/HomeRoom';
import { GIVEN_AWAY, PEEL_CHAPTER, peelAfter } from '../careerWorld/Keepsake';
import { careerPartnerEligible, usesTitleSeries } from '../v10d/career';
import { bringTitles } from '../careerWorld/titleStake';
import { bringDucks } from '../careerWorld/duckFans';
import { bringFans, fameLevel } from '../careerWorld/courtFame';
import { DIVISION_ROMAN, rankOf } from '../careerWorld/view';
import { bringMates } from '../careerWorld/courtMate';
import { bringGrown } from '../careerWorld/growthShot';
import { bringLesson } from '../careerWorld/courtLesson';
import { clubMentor } from '../livingWorld7/boardModel';
import { lessonById } from '../careerWorld/lessons';
import { cabinetTitleIds } from '../careerWorld/cabinet';
import type { SeasonSources } from '../careerWorld/season';
import { CUP_GATE, type RankedCupEvent, type RankedCupTier } from '../longTerm/rankedCup';
import { arenaStep } from '../careerWorld/arenaStep';
import {RankedHomeEntry} from '../longTerm/RankedHomeEntry';
import {premiumSport4Enabled} from '../longTerm/flag';
import { veteranRematchScoutingRecord, veteranRematchPlan, titleRematchPreparationTarget, titleOpeningPlan } from './RematchScouting';
import { admittedClubOrdinaryPair, clubRevisitProgress, canPrepareClubRevisit, clubRevisitResultProgress, nextClubRevisit, validVeteranPreparation, type VeteranPreparationPick, type ClubRevisitWin } from '../road8/clubRevisit';
import { ClubRevisitPicker } from '../road8/ClubRevisitPicker';
import { peakMastery } from '../peakMastery/peakMastery';
import { resultCaseOpportunity,resultCaseCanonicalPreparation } from './resultCaseOpportunity';
import { resultCounterTarget, resultCounterPractice } from './ResultCounterPreparation';
import '../rewardExperience/rewardExperience.css';
import { masteryDuplicateOutcome } from '../bplus/equipmentMastery';
import { captureLocalePreparation, localePreparationNamespace, unmodifiedLocaleClick, validLocalePreparation } from './localePreparation';
import { netRushWarmup } from '../livePractice/netRushWarmup';
import { staminaCareerEnabled } from '../livePractice/unifiedStamina';
import { nextOrdinaryRacketTuning } from '../liveSettlement/deltaAdapter';
import { firstResultGlassPreparation } from './firstResultGlassPractice';
import { AthleteDisplayName, useAthleteDisplayName, useAthleteKitColor } from './AthleteDisplayNameEditor';
import { athleteDisplayNameKey, athleteKitColorKey } from './athleteDisplayName';
import { heroLookKey, PAINTED } from '../heroLook/heroLook';
import { useHeroLookChoice } from '../heroLook/HeroFace';
import { HeroIntro } from '../heroLook/HeroLookPicker';
import { BASE_RACKET_V1, CONTROL_RACKET_V1, isRacketModelV2, type RacketModelChoiceV1 } from '../bplus/racketChoiceV1';
import { d23RivalPolicyForOrdinaryLive, d23RivalProfilePair } from '../livePractice/d23RivalAdapter';
import { isNamedOrdinaryPair } from '../livePractice/heroMasteryV1';
import { RacketChoicePanel } from './RacketChoicePanel';
import { earnedRacketTrial, earnedRacketTrialEnabled } from './earnedRacketTrial';
import { IntegratedLiveBuild } from './IntegratedLiveBuild';
import { localTrainingFocusEnabled, readBuildChoice, writeBuildChoice, type BuildChoice } from './buildChoice';
import { buildAxes, careerBuildEnabled, MATCH_PLANS, recipePreparationUpdate, reviewMatchRecipe, readCareerBuild, readMatchRecipes, sameRecipe, writeCareerBuild, type CareerBuild, type MatchRecipe } from './careerBuild';
import { buildName, CareerBuildCard, HomeBuildStrip, ResultBuildStep } from './CareerBuildCard';
import { MatchBuildsPanel } from './MatchBuildsPanel';
import { CrownAirComparisonCard } from './CrownAirComparisonCard';
import { buildCrownAirComparison, saveNewCrownAirComparison, transferCrownAirComparison } from './crownAirComparison';
import { PARTNERS_CATALOG } from '../../content/catalogs/gameCatalog';
import type { VerifiedTrialPartner } from '../liveSettlement/verifiedTrialPartner';
import { trialResultTarget } from './trialResultTarget';
import { applyPastSeriesCase, pastSeriesCaseEnabled } from './pastSeriesCase';
import { CrownMasteryCard } from '../livingWorld7/CrownMasteryCard';
import { arenaCopy } from '../careerWorld/alphaArenaLabels';
import { chronicleWinningRound } from '../livingWorld7/careerChronicle';
import { crownTrainingRecall } from '../livingWorld7/crownTrainingRecall';
import type { CrownMasteryRound } from '../livingWorld7/crownMastery';
import type { CrownDisciplineProof } from '../livingWorld7/crownDisciplines';
import { suggestedCrownPlan, type CrownMastery } from '../livingWorld7/crownMastery';
import { CROWN_SERIES_RIVALS } from '../livingWorld7/postCrownSeries';
import type { ObjectiveCandidate } from '../livingWorld7/nextObjective';
import { crownTitleGear } from '../livingWorld7/crownTitleGear';
import type { CrownSeriesControls } from '../livingWorld7/CrownClubSeries';
import { canRememberCrownPreparation, crownPreparationPreference, crownSeriesPreparation, currentCrownSeriesPreparation, durableCrownPreparation,
  clearCrownPreparation, crownSeriesHomeContinuation, rememberCrownPreparation, restoreCrownPreparation, shouldDiscardCrownPreparation,
  type CrownSeriesPreparation, type DurableCrownPreparation } from '../livingWorld7/postCrownSeries';
import { drillLeg, drillTargetKey, phaseOf, readDrillPlan, restorableDrillSetup } from '../incrementalV02/twoDrillPlan';
import type { DrillPlanTarget } from '../incrementalV02/HomeDrillItinerary';
import { sameAcademyRematch } from './academyRematch';
import { useObjectivePreference } from '../livingWorld7/useObjectivePreference';
import { partnershipPreference, partnershipPursuit, startPartnershipPursuit } from '../livingWorld7/partnershipPursuit';
import { clubGoalHomeLine, clubGoalOrdinaryTarget, clubGoalPreference, clubGoalResultNote, currentClubGoal, matchesClubGoal, startClubGoalPin } from '../livingWorld7/clubGoal';
import { liveSpecializationOption } from '../talentV03/liveSpecialization';
import { livingWorldEnabled } from '../livingWorld7/worldModel';
import { PLAN_LABELS } from './LivingPlans';
import type { StandaloneClubExhibition } from '../livePractice/LivePractice';
import type { LoadedSetup } from '../livePractice/careerSetup';
import { CONVERGENCE_SCALE, styleForPlan } from '../livePractice/sportingSetup';
import { HELD_FAMILY_V2 } from '../livePractice/joystick';
import { canUseClubRivalChoices, clubExhibitionEnabled, clubExhibitionSetup, veteranClubCareer, veteranClubExhibitionSetup } from '../livingWorld7/clubExhibition';
import { ClubhouseSoundSwitch } from '../livePractice/ClubhouseSoundSwitch';
import { careerArenaDrawer } from './careerArenaNavigation';
import { clubSetChoices } from './ClubSetPlanning';
import { CupEntryBlocked } from '../convergenceCup/CupEntryBlocked';
import type { CupEntryBlock } from '../convergenceCup/legaciesCup';
import { ordinaryTechniquePreparation } from './ordinaryTechniqueReview';
import { developmentMatchMode, earlyDevelopmentPointRoute } from './developmentMatchReturn';
import { quickLobTrainingChoice } from './quickLobTrainingChoice';
import { livingUniverseEnabled } from '../livingUniverse/livingUniverseFlag';
import { deriveUniverseContext } from '../livingUniverse/universeContext';
import { getUniverseSport } from '../livingUniverse/universeSport';
import { schoolLivePreparation } from '../livingUniverse/universeSport';
import { getUniverseStory } from '../livingUniverse/universeStory';
import type { VerifiedFirstGlassLesson, VerifiedLivePpBlock, VerifiedRearGlassSetback } from '../liveSettlement/candidateSave';
import { EarthTraining } from './EarthTraining';
import { ElementTraining } from './ElementTraining';
import type { AthleteTrainerBudgetControls } from '../incrementalV02/AthleteTrainerBudget';
import { angleAccess, availableSp, canTrainElementAtCap, elementSessionAxis, flatDriveAccess, athleteLevel, netRushAccess, permanentRank, type Axis, type RpgState, type TechniqueId } from '../../lib/legacies/progression';
import type { CandidateAction } from '../liveSettlement/candidateCareer';
import type { CareerFiles } from '../liveSettlement/careerFile';
import { tideSoftAngleDecision } from './LegacyPier';
import { LegacyAthlete } from './LegacyAthlete';
import { LEGACIES_DB } from "./livingSession";
import { DockArtwork } from './DockArtwork';
import { Award, ChevronRight, Dumbbell, Home, Layers, Shirt, Star, Map as MapIcon, Play, RotateCcw, Settings, Shield, Swords, Trophy, User, Volume2, VolumeX } from 'lucide-react';
import { careerWorldPage } from '../careerWorld/flag';
import { lazy, Suspense, startTransition, useCallback, useMemo, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { HomeStorySheet, LivingStoryJournal, LivingStoryTeaser } from '../livingStory/LivingStory';
import { HomeCareerBrief } from '../livingCareer8/CareerLife';
import { careerLifeEnabled } from '../livingCareer8/lifeModel';
import { postCrownJournalRival } from '../livingStory/storyModel';
import { soundFx } from '../../adapters/audio/soundFx';
import { formatCashCents, formatCompactCashCents } from '../../core/economy/ledger';
import type { MatchPlan } from '../../core/match/rallyTrace';
import type { CourtSide, PrimaryAxisId } from '../../core/types';
import { archiveModelName, archiveSeriesName } from '../bplus/archiveLabels';
import { signedGearPoints } from './statPointsDisplay';
import { dailyWinsToday, archiveModel, archiveTier, buyArchiveCase, commissionArchiveModel, equipArchiveModel, type ArchiveCase, type ArchiveSlot, type ArchiveRequest } from '../bplus/archive';
import { firstEarnedHomeGear, firstJourneyStep } from './firstEarnedHomeGear';
import type { LiveMatchRecord, RecorderCheckpoint } from '../liveSettlement/record';
import { AXES, DEVELOPMENT_CAP, effortProgress, startCoach, startHomeProgram, toggleHomeProgram } from '../v10c/development';
import {
  buyHomeTrainingEquipment,
  cancelDeltaStudy,
  cancelDeltaTour,
  chooseDeltaPerk,
  collectDelta,
  deltaChapterCount,
  deltaFrontier,
  dismissDeltaChapter,
  improveDeltaAxis,
  improveDeltaHome,
  inviteDeltaTrial,
  pauseDeltaStudy,
  postCrownOrdinaryLivePair,
  selectDeltaSide,
  startDeltaStudy,
  startDeltaTour,
  startDeltaTraining,
  switchDeltaPartner,
  deltaTourUnlocked,
  type DeltaArenaEvent,
  type DeltaState,
  type DeltaTourFormat,
} from '../w19/deltaEngine';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import type { WaveXRewardInfo } from '../waveX/WaveXCareerView';
import { resolveEquipmentSlotArt } from '../waveX/waveXAssets';
import { resolveX3EquipmentSlotArt } from '../waveX3/waveX3Assets';
import { firstServes } from '../waveX3/playtestFeedback';
import { KitIcon, kitSource } from './PlaytestKit';
import { activeArenaTourResume, arenaResultContinuation } from './arenaObjectivePresentation';
import { ReceiptDraws } from './GearDecision';
import { committedComparedKit, compareToEquipped, gearDeltaText, worthEquipping } from './gearCompare';
import { resultPpGain, setOutcome } from './economyCopy';
import { X3PairArt } from '../waveX3/X3PairArt';
import type { X2AthleteTab } from './WaveX2Athlete';
import { KitFittingPanel } from './KitFittingPanel';
import { applyKitFitting, kitFittingCommitted, kitFittingEnabled, type KitFitting } from './kitFitting';
import { revealGearCollection } from './collectionNavigation';
import type { TrainingFocusRequest } from './trainingFocus';
import { blockedRecordedSet, blockedRecordedSetCopy, savedSetPhase } from './savedSetPresentation';
import { WaveX2Home } from './WaveX2Home';
import { livingArenaAvailable } from './waveX2Model';
import { titleProgress, cupNeedsCourt, earnedCaseForLastSet, callIntent, listIntent, matchIntent, nextMatch, rematchSelection, venueName, type MatchChoice, type MatchSelection, type T } from './waveX2Model';
import { confirmReceiptPreparation, equipFromReceipt, receiptAction } from './resultReceipt';
import './waveX2.css';
import './betaResult.css';
import './betaJourney.css';
import './livingNavigation.css';
import '../redesignDirections/clubhouse.css';
import '../redesignDirections/clubhouseOutcome.css';
import './commercialPolish.css';
import '../artDirection/clubhouseArtDirection.css';
import '../visualWorld/visualWorld.css';
import '../road7Experience/road7Experience.css';
import '../careerWorld/courtNoir.css';
import { HomeDrill, confirmedHomeDrillStart, useDrillReceipt } from './HomeDrill';
import { fundedHomeRepeatAxis, fundedHomeRepeatEnabled, IncHomePanel, sponsorMatchGoal, type IncrementalProp } from '../incrementalV02/IncHomePanel';
import { lateEarthEffect, lateEarthMark, readLateEarth, rememberLateEarth } from './lateEarthReview';
import { lateMovementEffect, linkedMovementStart, readLateMovement, rememberLateMovement } from './lateMovementReview';
import { allowsGlassKitPreparation, canReadPostCrownTacticalReview, glassContactKitFitting, resultMentorLessons } from './postCrownTacticalReview';
import { beginLateJourney, currentLateJourney, earnedLateJourneyObjective, lateReceiptJourney, readLateJourney, recordedLateFollowUp, writeLateJourney, type LateJourney } from './lateCareerJourney';
import { LateCareerJourneyCard } from './LateCareerJourneyCard';
import { earthTrainingGoal } from './earthTrainingProgress';
import { EARTH_EFFORT } from '../liveSettlement/candidateCareer';
import { WorldCard } from '../longTerm/WorldCard';
import { WorldChallengeCard } from '../longTerm/WorldChallengeCard';
import { RankedLeagueCard, type RankedLeagueView } from '../longTerm/RankedLeagueCard';
import { EventRecord, RankedCupCard, type RankedCupView, type RankedCupAccess } from '../longTerm/RankedCupCard';
import { revealRankedCompetition, type RankedBrowseTarget } from '../longTerm/rankedCompetitionNavigation';
import {rankedEntryLabel,rankedEntryOpponent,validRankedEntryReview,type RankedEntryReview,type RankedEntryTier,type RankedEntrySection} from '../longTerm/rankedEntryPreparation';
import {fixedVeteranReturn} from '../longTerm/fixedVeteranReturn';
import {rankedCupFollowup,type RankedCupPreparation,type RankedPriorPoint} from '../longTerm/rankedCupFollowup';
import { ActualWorldRankCard } from '../longTerm/ActualWorldRankCard';
import { useLongTerm } from '../longTerm/context';
import { worldChallengePreparation, type WorldChallenge } from '../longTerm/worldChallenge';
import { audienceCentsH, bankHours, passiveCapacity, collectable, incProgression, configOf, INC_VERSION_V2, moveQuote, sponsorCentsH } from '../incrementalV02/state';
import type { FlatDrivePilotView } from '../talentV03/FlatDrivePilotChoice';
import { clubhouseUxEnabled, readLivingMute, readLivingStorySeen, writeLivingMute, writeLivingStorySeen } from './livingSession';

import { purchasedKitReview } from './purchasedKitReview';
import { mirrorReturnCarry, restoreReturnCarry, returnNotice } from './returnCarry';
import { ReturnCarryNotice } from './ReturnCarryNotice';
import { NextSetLedger, nextSetLedger } from './NextSetLedger';
import { cancelPreparedHomeDrill, preparationChoices, preparationOutcome, previewPreparation, readPreparationMark, writePreparationMark, type PreparationKind, type PreparationMark } from './setPreparation';
import { postCrownKitBuildPreparation,stagePostCrownKitBuild } from './postCrownKitBuild';
import { committedTrainingCyclePreparation, committedShortDrillPreparation, crownTrainingPreparation, developmentPreparationTarget, editableOrdinaryLivePreparation, ordinaryBuildPreparation, preparationChoice, readPreparationTarget, resultPreparationTarget, sameOrdinaryLivePreparation, standaloneLivePreparation, writePreparationTarget, type PreparationTarget } from './rematchPreparation';
import { startReviewedPausedFocusCoach } from './pausedFocusCoach';
import { resultTrainerInvestment } from './resultTrainerInvestment';
import { homeMoveOutcome, homeMoveTarget, type HomeMoveRequest } from './homeMovePreparation';
import { firstWinFreeTrainingTarget, resultGearPreparationTarget, resultWinDevelopmentTarget } from './resultWinDevelopment';
import { crownRivalPreparation } from '../livingWorld7/crownRivalPreparation';
import { athleteHorizon } from './athleteHorizon';
import { TrophyShelf } from './TrophyShelf';
import { followGoal } from './CareerHorizonCard';
import { readControl } from '../careerWorld/controlMode';
import { ComfortSheet } from '../careerWorld/ComfortSheet';
import { HomeShop, RoomThings } from '../careerWorld/OffCourt';
import { thingsOpen } from '../careerWorld/life';
import { NextTimeLine, nextTimeOf } from '../careerWorld/nextTime';
import { openSavedHomePlan, SavingChip, savingFor } from '../careerWorld/saving';
import { returnWorkoutOf } from './returnWorkout';
import { HomeArchiveFold, HomeLifeSection, HomeReturnSummary, useReturnSummary } from './HomeLifeSection';
import type { HorizonRoutes } from './CareerHorizonCard';
import { UNIFIED_A633_FLAG, unifiedAlphaEnabled } from '../athleteMastery9/techniqueMasteryFlag';
import { schoolDrillOffer, type SchoolDrillOffer } from '../livingWorld7/schoolDrill';
import { athleteObjective, PostCrownAthleteGoals, type AthleteGoalRoutes } from './PostCrownAthleteGoals';
import { crownMentorVisits, crownMentorReturn, type CrownMentorVisit } from '../livingWorld7/crownMentorPreparation';
import { currentSchoolSetupVisit, earnedSchoolTactic, schoolSetupVisitStillMatches, type SchoolSetupVisit } from './schoolSetupVisit';
import { rivalKey, seenWorld, worldIdOf } from '../careerWorld/rivalIdentity';

type ModelId = Parameters<typeof archiveModel>[0];
type Tab = 'home' | 'athlete' | 'matchday' | 'career';

// Only Home and the actual legal startup shell are in the first route graph.
// Keep lazy views under UnifiedCareer's already-revealed Suspense boundary, so
// transitioning to a cold tab keeps the current committed route until JS/CSS arrive.
const WaveX2Athlete=piece(()=>import('./WaveX2Athlete').then(m=>({default:m.WaveX2Athlete})));
const WaveX2Career=piece(()=>import('./WaveX2Career').then(m=>({default:m.WaveX2Career})));
const WaveX2Matchday=piece(()=>import('./WaveX2Matchday').then(m=>({default:m.WaveX2Matchday})));

function ExhibitionCourtWait({ t, onBack, failed }: { t: T; onBack: () => void; failed?: boolean }) {
  return <main className="min-h-dvh max-w-[460px] mx-auto p-4">
    <p role={failed ? 'alert' : 'status'}>{failed ? t('The exhibition court did not load.', 'Показательный корт не загрузился.')
      : t('Loading exhibition court…', 'Загружаем показательный корт…')}</p>
    <button type="button" autoFocus className="min-h-11 padel-control" onClick={onBack}>
      {t('Back to rival profile', 'К профилю соперников')}
    </button>
  </main>;
}

// Result presentation is not part of initial Home. Start its shared
// content-addressed module when an actual match is requested; a returning
// receipt still loads directly within its own suspense boundary.
let loadedResult:typeof import('./LivingResult').LivingResult|undefined;
const loadResultPresentation=()=>import('./LivingResult').then(m=>{
  loadedResult=m.LivingResult;
  return {default:m.LivingResult};
});
const LivingResult=piece(loadResultPresentation);
/** Keep the chosen component stable for this receipt, including genuine cold
 * loads. A successfully prewarmed result never enters the lazy fallback. */
function ResultPresentation(props: Parameters<NonNullable<typeof loadedResult>>[0]) {
  const [Presentation] = useState(() => loadedResult ?? LivingResult);
  return <Presentation {...props} />;
}
// These opt-in deep athlete and world tools are not rendered on Home, Matchday or Gear.
// Delay their independent presentation bundles until their actual screen is opened.
const loadTalentWorkbench=()=>import('../talentV03/TalentWorkbench').then(m=>({default:m.TalentWorkbench}));
const TalentWorkbench=piece(loadTalentWorkbench);
const loadSpecializationRebuildPanel=()=>import('../talentV03/SpecializationRebuildPanel').then(m=>({default:m.SpecializationRebuildPanel}));
const SpecializationRebuildPanel=piece(loadSpecializationRebuildPanel);
const loadLivingUniverse=()=>import('../livingUniverse/LivingUniverse').then(m=>({default:m.LivingUniverse}));
const LivingUniverse=piece(loadLivingUniverse);
const SMALL_PIECES=[loadLivingUniverse,loadTalentWorkbench,loadResultPresentation,loadSpecializationRebuildPanel];
const prewarmResultPresentation=()=>{ if(!loadedResult)void loadResultPresentation().catch(()=>{}); };

const ExhibitionCourt = lazy(() => import('../livePractice/LivePractice')
  .then(({ LivePractice }) => ({ default: ({ disposable }: { t: T; disposable: StandaloneClubExhibition }) => <LivePractice disposable={disposable}/> }))
  .catch(() => ({ default: ({ t, disposable }: { t: T; disposable: StandaloneClubExhibition }) =>
    <ExhibitionCourtWait t={t} onBack={disposable.onBack} failed/> })));

export function WaveX2CareerView({
  uxVariant = 'wave-x2',
  playtest = false,
  integrity = false,
  beta = false,
  living = false,
  truthUi = false,
  presentationNamespace,
  chooseRacket,
  showRacketChoice = false,
  integratedRpg = false,
  integratedDepthPilot = false,
  staminaCareer = false,
  elementTrainingV1 = false,
  athleteDevelopmentV1 = false,
  postCrownLive = false,
  clubRevisitEnabled = false,
  combinedSportingWarmup = false,
  manualServiceCareerV1,
  mirroredServiceCareer = false,
  specializationRebuild,
  clubRevisitWins,
  convergence,
  cupBlocked,
  closure = false,
  experience = false,
  conciseLossResult, premium2 = false, rematchPreparation = false, detailedKitTotals = false, continuousCareerRoutes = false, preciseJournalRead = false, honestJournalGoal = false, truthfulSchoolDraft = false,
  complete = false,
  keyboardRouteFocus = false,
  preserveRematchPlan = false, preserveDeclinedRematch = false,
  livingV05 = false,
  returnFromCup = false,
  nextTrainingUx = false,
  truthfulTrainingDraft = false,
  safeDraftExit = false,
  focusDraftReturn = false,
  rpgGain,
  newPoint = false,
  liveRecord,
  readSettledChangeover,
  state,
  ru,
  t,
  disabled,
  languageHref,
  careerFiles,
  trial,
  canPlayLive,
  checkpoint,
  finished,
  rewardInfo,
  resultPP,
  livePpBlock,
  rearGlassSetback, firstGlassLesson,
  signedTrialResult,
  showReward, freshReward,
  problemText,
  liveCheckpointProblem = false,
  onReopen,
  onDismissReward,
  onDevelop,
  onRarityTarget,
  onManualMerge,
  applyMatchRecipe,
  equipmentMasteryPanel,
  startPreparedEarth,
  onPrepare,
  rankedCompetition, rankedCup, ratedWorld,
  onStartLive,
  sessionPace,
  onCanonical,
  crownSeries,
  crownMastery,
  careerEvolution = false,
  onDiscard,
  onRecover,
  incremental,
  talent3 = false,
  courtSideEnabled = false,
}: {
  playtest?: boolean;
  integrity?: boolean;
  beta?: boolean;
  living?: boolean;
  truthUi?: boolean;
  presentationNamespace?: string;
  closure?: boolean;
  experience?: boolean;
  premium2?: boolean;
  conciseLossResult?: boolean;
  rematchPreparation?: boolean;
  detailedKitTotals?: boolean;
  continuousCareerRoutes?: boolean;
  preciseJournalRead?: boolean;
  honestJournalGoal?: boolean;
  truthfulSchoolDraft?: boolean;
  complete?: boolean;
  keyboardRouteFocus?: boolean;
  preserveRematchPlan?: boolean;
  preserveDeclinedRematch?: boolean;
  livingV05?: boolean;
  nextTrainingUx?: boolean;
  truthfulTrainingDraft?: boolean;
  safeDraftExit?: boolean;
  focusDraftReturn?: boolean;
  rpgGain?: number;
  newPoint?: boolean;
  cupBlocked?: CupEntryBlock;
  equipmentMasteryPanel?: import('react').ReactNode;
  convergence?: { rpg: RpgState; earth?: number; earthSessionId?: string; athletePlan?: boolean; act: (action: CandidateAction) => void; cup?: string };
  liveRecord?: LiveMatchRecord;
  readSettledChangeover?: (expected: DeltaState) => Readonly<{from: MatchPlan; to: MatchPlan}> | undefined;
  uxVariant?: 'wave-x2' | 'wave-x3';
  state: DeltaState;
  ru: boolean;
  t: T;
  chooseRacket?: (model:RacketModelChoiceV1)=>void;
  showRacketChoice?: boolean;
  /** Integrated Sporting RPG candidate (own save namespace). */
  integratedRpg?: boolean;
  integratedDepthPilot?: boolean;
  staminaCareer?: boolean;
  elementTrainingV1?:boolean;
  /** Athlete Development challenger: bounded, earned post-cap training on the technique pilot. */
  athleteDevelopmentV1?: boolean;
  postCrownLive?: boolean;
  clubRevisitEnabled?: boolean;
  combinedSportingWarmup?:boolean|3;
  manualServiceCareerV1?:5|6;
  mirroredServiceCareer?:boolean;
  specializationRebuild?: {blocked:boolean};
  clubRevisitWins?: readonly ClubRevisitWin[];
  disabled: boolean;
  languageHref: string;
  careerFiles?: CareerFiles;
  /** Release build: which of the two careers on this phone is open. */
  trial?: boolean;
  canPlayLive: boolean;
  checkpoint?: RecorderCheckpoint;
  finished?: LiveMatchRecord;
  resultPP?: number;
  livePpBlock?: VerifiedLivePpBlock;
  rearGlassSetback?: VerifiedRearGlassSetback;
  firstGlassLesson?: VerifiedFirstGlassLesson;
  signedTrialResult?: {fact:VerifiedTrialPartner; sign:()=>Promise<DeltaState | undefined>};
  rewardInfo?: WaveXRewardInfo;
  showReward: boolean;
  freshReward?: boolean;
  problemText?: string;
  liveCheckpointProblem?: boolean;
  onReopen?: () => void | Promise<void>;
  onDismissReward: (committedPreparation?: DeltaState) => void;
  onDevelop: (fn: (s: DeltaState) => DeltaState) => Promise<DeltaState | undefined>;
  /** Careers that upgrade items by hand; absent while a set or a cup is open. */
  onRarityTarget?: (id:ModelId|null,revision:number)=>Promise<DeltaState|undefined>;
  onManualMerge?: (id: ModelId, level: number, revision: number) => Promise<DeltaState | undefined>;
  applyMatchRecipe?: (recipe: MatchRecipe, rival: string) => Promise<boolean>;
  startPreparedEarth?: () => Promise<string | undefined>;
  rankedCompetition?: {
    view:RankedLeagueView;/** The road has reached the League. */open?:boolean;canStart:boolean;canAbandon:boolean;resume:boolean;recoveryPending:boolean;
    activeLegs:readonly {rival:string;gamesFor:number;gamesAgainst:number;won:boolean}[];
    start:()=>Promise<DeltaState|undefined>;
    prepare:(ordinal:number,leg:0|1,plan:MatchPlan,side?:'left'|'right')=>Promise<DeltaState|undefined>;
    abandon:(ordinal:number)=>Promise<DeltaState|undefined>;
  };
  ratedWorld?:RatedWorldControls;
  rankedCup?: {
    /** Career Reputation: titles won per cup. */ titles?:CupTitles;
    view:RankedCupView;access:RankedCupAccess;regionalAccess:RankedCupAccess;canStart:boolean;canStartRegional:boolean;canAbandon:boolean;resume:boolean;recoveryPending:boolean;
    start:()=>Promise<DeltaState|undefined>;startRegional:()=>Promise<DeltaState|undefined>;
    nationalAccess?:RankedCupAccess;worldAccess?:RankedCupAccess;canStartNational?:boolean;canStartWorld?:boolean;
    startNational?:()=>Promise<DeltaState|undefined>;startWorld?:()=>Promise<DeltaState|undefined>;
    history?:readonly RankedCupEvent[];careerState?:Pick<DeltaState,'world'|'athlete'>;partnerForm?:Parameters<typeof RankedCupCard>[0]['partnerForm'];
    prepare:(ordinal:number,leg:0|1,plan:MatchPlan,side?:'left'|'right')=>Promise<DeltaState|undefined>;
    abandon:(ordinal:number)=>Promise<DeltaState|undefined>;
  };
  onPrepare: (champion: boolean, plan: MatchPlan, arenaEvent?: DeltaArenaEvent, elite?: boolean, ordinaryName?: string, courtSideV1?: 'left' | 'right', postCrownLive?: true, revisitClub?:number, lateLive?: true, crownCall?: true) => Promise<DeltaState | undefined>;
  onStartLive: (preparedPace?: DeltaState) => void;
  sessionPace?: boolean;
  onCanonical: () => Promise<unknown>;
  crownSeries?: CrownSeriesControls;
  crownMastery?: { book?: CrownMastery; available: boolean; start: () => void;
    specialize: (technique: TechniqueId) => Promise<DeltaState | undefined> };
  careerEvolution?: boolean;
  onDiscard: () => Promise<unknown>;
  onRecover: () => Promise<unknown>;
  /** V0.2 incremental slice (flag-gated, disposable save only). */
  incremental?: IncrementalProp;
  /** V0.3 Talent & Specialization UX prototype (default off). */
  talent3?: boolean;
  courtSideEnabled?: boolean;
  returnFromCup?: boolean;
}) {
  const clubhouse = typeof window !== 'undefined' && clubhouseUxEnabled(window.location.pathname,
    new URLSearchParams(window.location.search), playtest && living && premium2 && Boolean(convergence));
  const collectionB = useCollectionMastery()?.variant === 2;
  const visualPilot = usePremiumVisualPilot();
  const [tab, commitTab] = useState<Tab>(() => (state.draft ? 'matchday' : returnFromCup ? 'career' : 'home'));
  const routeRequest=useRef<Tab>(tab), committedRoute=useRef<Tab>(tab);
  const routeHandoffs=useRef(newRouteHandoffs<Tab>());
  const setTab=useCallback((next:Tab)=>{
    routeRequest.current=next;
    routeHandoffs.current.cancel();
    startTransition(()=>commitTab(next));
  },[]);
  const [universePrep, setUniversePrep] = useState<{ school: string; tab: 'athlete' | 'matchday'; keyboard: boolean; visit?: SchoolSetupVisit; mentorVisit?: CrownMentorVisit }>();
  const routeContent = useRef<HTMLElement>(null);
  const flushRouteHandoffs=useCallback(()=>{
    const surface=routeContent.current;
    if(!surface || surface.inert || routeRequest.current!==committedRoute.current) return;
    routeHandoffs.current.flush(committedRoute.current);
  },[]);
  /** A route may take longer than one frame to load its UI and stylesheet.
   * The action belongs to the actual committed destination, not a timer. */
  function afterRoute(next:Tab, action:()=>void) {
    routeHandoffs.current.add(next,action);
    requestAnimationFrame(flushRouteHandoffs);
  }
  const crownCollectionRequest = useRef<{ career: number; seq: number; keyboard: boolean } | undefined>(undefined);
  const universeCueRef = useRef<HTMLElement>(null);
  const draftReturnCanceled = useRef(false);
  const matchdayRivalProfile = useRef<string | undefined>(undefined);
  const keyboardDestination = useRef<Tab | undefined>(returnFromCup && !state.draft ? 'career' : undefined);
  const routeLabel = { home: t('Home', 'Дом'), athlete: t('Athlete', 'Атлет'), matchday: t('Matchday', 'Матч'), career: t('Career', 'Карьера') };
  const [pointPlanDetour, setPointPlanDetour] = useState<PreparationTarget>();
  const [techniqueDetour, setTechniqueDetour] = useState<PreparationTarget>();
  const [athletePage, setAthleteTab] = useState<X2AthleteTab>('equipment');
  /** Career World: sections a control has led to in this visit. A way in always works, whatever the career has met so far. */
  const [visitedSections, setVisitedSections] = useState<readonly Feature[]>([]);
  const athleteSection = (page: X2AthleteTab): Feature | undefined => page === 'equipment' ? 'gear' : page === 'training' ? undefined : page;
  const visitSection = (id: Feature) => setVisitedSections(was => was.includes(id) ? was : [...was, id]);
  const [homeShop, setHomeShop] = useState(false), [comfort, setComfort] = useState(false);
  const [worldScene, setWorldScene] = useState<SceneId>(), [alphaMoment, setAlphaMoment] = useState<AlphaInterludeId>(), [boardTab, setBoardTab] = useState<BoardTab>('chapters');
  // The Athlete page opens on Gear, or on Training while a new career has no gear to show.
  const athleteTab = athletePage === 'equipment' && !visitedSections.includes('gear') && !opening(state, incremental?.inc, convergence?.rpg).has('gear') ? 'training' : athletePage;
  const masteryDestination = useRef<{technique: TechniqueId; keyboard: boolean}>(undefined);
  useEffect(() => {
    if (tab !== 'athlete' || athleteTab !== 'talents' || !masteryDestination.current) return;
    const request = masteryDestination.current;
    masteryDestination.current = undefined;
    const section = routeContent.current?.querySelector<HTMLElement>(`[data-testid="career-mastery-specialization-${request.technique}"]`);
    section?.scrollIntoView({ block: 'nearest' });
    if (request.keyboard) section?.focus({ preventScroll: true });
  }, [tab, athleteTab]);
  function chooseAthleteSubtab(next: X2AthleteTab) {
    closeSheets();
    if (next !== 'talents') { setUniversePrep(undefined); setPointPlanDetour(undefined); }
    if (next !== 'equipment') crownCollectionRequest.current = undefined;
    setAthleteTab(next);
    const section = athleteSection(next);
    if (section) { visitSection(section); noteSection(section); }
  }
  const universeCue = universePrep?.tab === tab && (tab !== 'athlete' || athleteTab === 'talents') ? universePrep : undefined;
  const universeSchool = universeCue && getUniverseStory(ru ? 'ru' : 'en').schools.find(school => school.id === universeCue.school);
  useLayoutEffect(() => {
    const node = universeCueRef.current;
    if (!universeCue || !node) return;
    const frame = requestAnimationFrame(() => {
      if (universeCueRef.current !== node) return;
      node.scrollIntoView({ block: 'center', behavior: 'instant' });
      if (universeCue.keyboard) node.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [universeCue]);
  const sofiaDestination = useRef<{keyboard: boolean} | undefined>(undefined);
  useLayoutEffect(() => {
    if (!sofiaDestination.current || tab !== 'athlete' || athleteTab !== 'partner') return;
    const {keyboard} = sofiaDestination.current;
    sofiaDestination.current = undefined;
    const card = routeContent.current?.querySelector<HTMLElement>('[data-testid="wx-partner-partner_sofia"]');
    card?.scrollIntoView({block:'nearest', behavior:'instant'});
    if (keyboard) card?.querySelector<HTMLElement>('[data-testid="wx-open-trial-match"]:not(:disabled), [data-testid="wx-trial-partner_sofia"]:not(:disabled), [data-testid="wx-switch-partner_sofia"]:not(:disabled)')?.focus({preventScroll:true});
  }, [tab, athleteTab]);
  const [muted, setMuted] = useState(() => living ? readLivingMute(soundFx.isMuted(), undefined, presentationNamespace) : soundFx.isMuted());
  function toggleMute() {
    if (living) {
      soundFx.setMuted(!muted);
      writeLivingMute(!muted, undefined, presentationNamespace);
    }
    setMuted(!muted);
  }
  // One-tap play: prepare commits the frozen draft, then the live court opens on the next render.
  const [pendingPlay, setPendingPlay] = useState(false);
  const paceCommit = useRef<DeltaState | undefined>(undefined);
  const [focusSlot, setFocusSlot] = useState<ArchiveSlot | undefined>();
  const partnerDetour = useRef<PreparationTarget | undefined>(undefined);
  const [gearReturn, setGearReturn] = useState<{ model: ModelId; career: number; seq: number; frontier: number; rival: string; champion: boolean; titleLive?: true; purchaseIndex?: number; purchaseReviewId?: number; keyboard?: boolean }>();
  const quickBusy = useRef(false);
  const [quickRunning, setQuickRunning] = useState(false);
  const [glassKitReturn, setGlassKitReturn] = useState<{ target: PreparationTarget; fitting: KitFitting }>();
  const [localeOpening] = useState(() => {
    if (!staminaCareer || typeof window === 'undefined' || onReopen || problemText) return;
    const key = localePreparationNamespace(presentationNamespace, document.referrer, window.location.href);
    if (key) return { key, target: validLocalePreparation(state, readPreparationTarget(key)) };
  });
  // Read in the initializer but consume after mount, so both Strict Mode initializers agree.
  const world = Boolean(incremental?.inc.world);
  const worldSaved = world && state.matchSeq > 0;
  useEffect(() => { if (worldSaved) keepCareer(); }, [worldSaved]);
  useEffect(() => world ? fetchPieces(SMALL_PIECES) : undefined, [world]);
  // Career talks replay the last set to prove it. Doing it while Home is idle keeps the Career tab quick; the proof is remembered.
  const talkCredit = convergence?.rpg.earnedSets.at(-1);
  useEffect(() => world && liveRecord
    ? fetchPieces([async () => { verifiedSetExperience(state, liveRecord, talkCredit); }], 2500) : undefined,
  // eslint-disable-next-line react-hooks/exhaustive-deps -- `state` changes every second; one proof belongs to one record.
  [world, liveRecord?.matchId, talkCredit]);
  useEffect(() => { if (localeOpening) writePreparationTarget(localeOpening.key); }, [localeOpening]);
  // Unified Alpha TEST: Match opens on the round that waits; an ordinary set is asked for and forgotten on leaving Match.
  const [ordinaryInstead, setOrdinaryInstead] = useState(false);
  const [ratedWorldPick,setRatedWorldPick]=useState<{seq:number;id:string}>();
  const ratedWorldWrite=useRef(false);
  const [choice, setChoice] = useState<MatchChoice | undefined>(() => localeOpening?.target
    ? { kind:'ordinary', name:localeOpening.target.rival } : undefined);
  const [openArena, setOpenArena] = useState(false);
  const [veteranPick,setVeteranPick]=useState<VeteranPreparationPick>();
  const [veteranReview,setVeteranReview]=useState<VeteranPreparationPick>();
  const [veteranPickerOpen,setVeteranPickerOpen]=useState(false);
  const homeMoveRequest = useRef<HomeMoveRequest & { namespace: string } | undefined>(undefined);
  const developmentPreparationEnabled = Boolean(clubhouse && nextTrainingUx && continuousCareerRoutes && integrity &&
    closure && incremental?.inc.version === INC_VERSION_V2);
  const preparationNamespace = (rematchPreparation || developmentPreparationEnabled) && integrity ? presentationNamespace : undefined;
  // On a fresh session, bring back the tab-local preparation hints this career left (navigation only).
  const [carriedPreparation] = useState(() => restoreReturnCarry(preparationNamespace));
  const [preparation, setPreparation] = useState(() =>
    preparationNamespace ? readPreparationTarget(preparationNamespace) : undefined);
  const preparedChoice = preparationNamespace && (preparation?.development ? developmentPreparationEnabled : rematchPreparation)
    ? preparationChoice(state, preparation, developmentPreparationEnabled, postCrownLive) : undefined;
  // The restored hint is the current preparation on the first render, so its own validity check decides.
  const [carryNotice, setCarryNotice] = useState(() => returnNotice(state, carriedPreparation, Boolean(preparedChoice)));
  const keptLocaleOpening = choice?.kind === 'ordinary' && choice.name === localeOpening?.target?.rival &&
    state.matchSeq === localeOpening.target.seq && state.cleared === localeOpening.target.frontier;
  const [playedSetup] = useState(() => careerWorldPage() ? lastSetup(state, liveRecord) : undefined);
  // Career World: the side is chosen once, on the partner page, and every set starts from it.
  const [ownSide, setOwnSide] = useState(() => courtSideEnabled && careerWorldPage() ? readOwnSide(state.athlete.createdAtMs) : undefined);
  const [courtSide, putCourtSide] = useState<'left' | 'right' | undefined>(() =>
    courtSideEnabled ? (localeOpening?.target ? localeOpening.target.side : preparedChoice ? preparation?.side : undefined) ?? ownSide ?? playedSetup?.side : undefined);
  const setCourtSide = (side: 'left' | 'right' | undefined) => putCourtSide(side ?? ownSide);
  const [plan, setPlan] = useState<MatchPlan>(() => state.draft?.plan ?? localeOpening?.target?.plan
    ?? ((preserveRematchPlan || preparation?.development) && preparedChoice ? preparation?.plan : undefined)
    // A court match unmounts this screen: the next set starts from the plan and side last played, not silently from Standard.
    ?? playedSetup?.plan ?? 'balanced');
  /** The pair that came for the Crown is offered first; the player can still choose anybody else. */
  const crownDue = incremental?.inc.world ? crownCall(state, incremental.inc.world) : undefined;
  const calledIntent = integrity && !crownSeries?.book?.active ? callIntent(state, crownDue, Boolean(postCrownLive)) : undefined;
  // Between two calls the ordinary set is the next pair of the list.
  const listRow = !calledIntent && integrity && !crownSeries?.book?.active && incremental?.inc.world ? listDue(state, incremental.inc.world) : undefined;
  const listOffer = listIntent(state, listRow, Boolean(postCrownLive));
  const listedIntent = !choice || choice.kind === 'call' ? listOffer : undefined;
  const intent = !integrity ? undefined : calledIntent && (!choice || choice.kind === 'call') ? calledIntent : listedIntent ?? matchIntent(state, choice?.kind === 'call' ? undefined : choice, postCrownLive);
  // Carry is only a default for Matchday and the explicitly relabeled Home action.
  // Explicit opponent choices always win; no other entry changes its behavior.
  const preparedIntent = !choice && preparedChoice ? matchIntent(state, preparedChoice, postCrownLive) : undefined;
  const preparedDevelopment = Boolean(preparedIntent && preparation?.development);
  const matchdayIntent = preparedIntent ?? intent;
  // In Collection B, the Career CTA must describe the same valid carried setup it opens.
  const careerHeaderIntent = collectionB ? matchdayIntent : intent;
  const specializationFluency = careerEvolution && crownMastery?.book?.rounds.length === 2 ? {
    angle: crownMastery.book.disciplines?.some(proof => proof.technique === 'angle') === true,
    rush: crownMastery.book.disciplines?.some(proof => proof.technique === 'rush') === true,
  } : undefined;
  const earthLinkScope = careerEvolution && staminaCareer && startPreparedEarth ? preparationNamespace : undefined;
  const [earthLink, setEarthLink] = useState(() => readLateEarth(earthLinkScope));
  const earthGoalForMatch = convergence ? earthTrainingGoal(convergence.rpg.effort.endurance) : undefined;
  const earthMatchTarget = earthLinkScope && postCrownLive && matchdayIntent?.postCrownOrdinaryLive === true
    ? developmentPreparationTarget(state, matchdayIntent, 'live', plan, courtSideEnabled ? courtSide : undefined, true)
    : undefined;
  const earthMatchEffect = convergence && earthMatchTarget
    ? lateEarthEffect(earthLink, earthMatchTarget, convergence.rpg, convergence.earthSessionId) : undefined;
  const [movementLink,setMovementLink] = useState(() => readLateMovement(earthLinkScope));
  const movementEffect = lateMovementEffect(state,earthMatchTarget,movementLink,incremental?.curve);
  const movementReviewAllowed = Boolean(earthMatchTarget && !state.training && !convergence?.earthSessionId &&
    (movementEffect?.kind==='active' || (!state.development?.home && !state.development?.coach &&
      state.athlete.axes.agility<DEVELOPMENT_CAP)));

  const [lateJourney,setLateJourney] = useState(() => readLateJourney(earthLinkScope));
  const lateJourneyCurrent = earthLinkScope && careerEvolution && postCrownLive && !onReopen && !problemText
    ? currentLateJourney(state,lateJourney,rewardInfo,liveRecord,convergence?.rpg.earnedSets.at(-1)) : undefined;
  const journeyEarthEffect = lateJourneyCurrent && convergence
    ? lateEarthEffect(earthLink,lateJourneyCurrent.origin,convergence.rpg,convergence.earthSessionId) : undefined;
  const journeyMovementEffect = lateJourneyCurrent
    ? lateMovementEffect(state,lateJourneyCurrent.origin,movementLink,incremental?.curve) : undefined;
  const earnedJourney = earnedLateJourneyObjective(state,lateJourneyCurrent,journeyEarthEffect,journeyMovementEffect,crownMastery?.book);
  const journeyFollowUp = earthLinkScope
    ? recordedLateFollowUp(state,lateJourney,rewardInfo,liveRecord,convergence?.rpg.earnedSets) : undefined;
  const crownMasteryMatchday = Boolean(crownMastery?.book && crownMastery.available &&
    matchdayIntent?.postCrownOrdinaryLive === true && !state.draft && !openArena && !problemText && !onReopen);
  // After the Crown, every ordinary Live set can be prepared with owned gear, not only Crown Mastery rounds.
  // Fitting and ordinary kit-only presets reuse the reviewed equip. Advanced recipes remain Crown Mastery only.
  const postCrownKitChoice = Boolean(postCrownLive && matchdayIntent?.postCrownOrdinaryLive === true && !state.draft &&
    !openArena && !problemText && !onReopen && !crownSeries?.book?.active && !state.sportResearch);
  const staminaMatchday = staminaCareer && matchdayIntent?.live && !matchdayIntent.champion &&
    !matchdayIntent.arenaEvent && !matchdayIntent.elite && !state.tour?.active && !state.trialPartner &&
    !crownSeries?.book?.active && state.athlete.economy.ledgerVersion === 2 && Boolean(d23RivalProfilePair(matchdayIntent.rivalName)) &&
    (isNamedOrdinaryPair(state.cleared, matchdayIntent.rivalName, threePairCard(state.cleared, matchdayIntent.rivalName) ? 1 : undefined) ||
      (postCrownLive && Boolean(postCrownOrdinaryLivePair(state, matchdayIntent.rivalName))));
  useEffect(() => {
    if (preparationNamespace && preparation && !preparedChoice &&
       (preparation.development ? developmentPreparationEnabled : rematchPreparation)) {
      if ((preserveRematchPlan || preparation.development) && preparation.plan && !state.draft && !keptLocaleOpening) setPlan('balanced');
      if (preparation.development && !state.draft && !keptLocaleOpening) setCourtSide(undefined);
      writePreparationTarget(preparationNamespace);
      setPreparation(undefined);
    }
  }, [preparationNamespace, preparation, preparedChoice, preserveRematchPlan, state.draft, developmentPreparationEnabled, rematchPreparation, keptLocaleOpening]);

  // Mirror after every commit, so a cleared, used or replaced hint never comes back on return.
  useEffect(() => { mirrorReturnCarry(preparationNamespace); });

  // Play now, or prepare first: the existing Coach session or free Home drill, started only by the player.
  const [setPreparationBusy, setSetPreparationBusy] = useState(false);
  const [, setPreparationMarkVersion] = useState(0);
  async function prepareBeforeSet(kind: PreparationKind, axis: PrimaryAxisId, rival: string) {
    if (convergence?.earth !== undefined || setPreparationBusy) return;
    const preview = previewPreparation(state, kind, axis, incremental?.curve);
    if (!preview) return;
    setSetPreparationBusy(true);
    try {
      let mark: PreparationMark | undefined;
      const ok = await onDevelop(current => {
        const currentPreview = previewPreparation(current, kind, axis, incremental?.curve);
        if (currentPreview) mark = {
          career: current.athlete.createdAtMs, seq: current.matchSeq, rival, kind, axis,
          from: currentPreview.from, to: currentPreview.to,
          position: { before: effortProgress(current, axis, incremental?.curve).effort, after: currentPreview.effortAfter },
        };
        return kind === 'coach' ? startCoach(current, axis) : startHomeProgram(current, axis, false);
      });
      if (ok?.development?.[kind]?.axis !== axis || !preparationNamespace || !mark ||
          ok.athlete.createdAtMs !== mark.career || ok.matchSeq !== mark.seq) return;
      writePreparationMark(preparationNamespace, mark);
      setPreparationMarkVersion(v => v + 1);
    } finally { setSetPreparationBusy(false); }
  }
  function stopHomeDrill() {
    void cancelPreparedHomeDrill(preparationNamespace, onDevelop, undefined, incremental?.curve).then(cleared => {
      if (!cleared) return;
      mirrorReturnCarry(preparationNamespace);
      setPreparationMarkVersion(value => value + 1);
    });
  }
  function storeLateJourney(journey:LateJourney) {
    if (!earthLinkScope) return;
    writeLateJourney(earthLinkScope,journey);
    setLateJourney(journey);
  }

  function rememberPreparation(target?: PreparationTarget) {
    if (!preparationNamespace) return;
    setPreparation(target);
    writePreparationTarget(preparationNamespace, target);
    const follow=lateJourneyCurrent?.followUp;
    if (follow && target?.development==='live' && !target.champion && target.plan &&
        target.rival===follow.rival && target.seq===follow.seq && target.career===follow.career &&
        target.frontier===follow.frontier && (follow.plan!==target.plan || follow.side!==target.side)) {
      storeLateJourney({...lateJourneyCurrent,followUp:{...follow,plan:target.plan,side:target.side}});
    }
  }

  const optedInToLocalSetup = useRef(Boolean(localeOpening?.target));
  function selectMatchdayPlan(nextPlan: MatchPlan) {
    optedInToLocalSetup.current = true;
    setPlan(nextPlan);
    if (developmentPreparationEnabled && !competitionActive && !disabled && !pendingPlay && !problemText && !onReopen && !modal &&
        typeof location!=='undefined' && unifiedPremiumSignature(new URLSearchParams(location.search)) &&
        matchdayIntent?.champion && !matchdayIntent.arenaEvent && rewardInfo?.source==='live' && rewardInfo.champion && !rewardInfo.won) {
      const target=titleRematchPreparationTarget(state,matchdayIntent.rivalName,liveRecord,convergence?.rpg.earnedSets.at(-1),nextPlan,courtSide);
      if(target){rememberPreparation(target);setChoice(undefined);return;}
    }
    if ((preserveRematchPlan || preparedDevelopment) && preparation && preparedIntent) {
      rememberPreparation({ ...preparation, plan: nextPlan });
      return;
    }
    // A V7 player can choose the tactic once for an existing editable, lawful
    // ordinary club set. Reuse the exact carried preparation, never reserve a
    // match, pin a ladder/Crown call, or replace a protected route.
    if (state.archive?.rarityPoolV1 === 7 && preparationNamespace && developmentPreparationEnabled &&
        !competitionActive && !disabled && !pendingPlay && !problemText && !onReopen && !modal &&
        !openArena && !veteranPick && !state.draft && !state.tour?.active && !state.trialPartner &&
        !calledIntent && !listedIntent && !preparedIntent) {
      const target=ordinaryBuildPreparation(state,matchdayIntent,nextPlan,courtSideEnabled ? courtSide : undefined);
      if(target){rememberPreparation(target);setChoice(undefined);}
    }
  }

  function selectMatchdaySide(side: 'left' | 'right' | undefined) {
    optedInToLocalSetup.current = true;
    setCourtSide(side);
    if (courtSideEnabled && matchdayIntent?.postCrownOrdinaryLive === true) {
      const target = developmentPreparationTarget(state, matchdayIntent, 'live', plan, side, postCrownLive);
      if (target) {
        rememberPreparation(target);
        setChoice(undefined);
      }
      return;
    }
    if (preparedDevelopment && preparation?.development === 'live') rememberPreparation({ ...preparation, side });
  }

  function stageMatchBuild(nextPlan: MatchPlan, nextSide: 'left' | 'right' | undefined) {
    const earlyTarget=earlyBuildReview && recipePreparationUpdate(earlyBuildReview,
      sameOrdinaryLivePreparation(earlyBuildReview,latestEarlyBuildReview.current),true,
      Boolean(courtSideEnabled),nextPlan,nextSide);
    if (earlyBuildReview && !earlyTarget) return; // The player changed matchup or already started.
    optedInToLocalSetup.current = true;
    setPlan(nextPlan);
    if (courtSideEnabled) setCourtSide(nextSide);
    if (crownMasteryMatchday && matchdayIntent?.postCrownOrdinaryLive === true) {
      const target = developmentPreparationTarget(state, matchdayIntent, 'live', nextPlan,
        courtSideEnabled ? nextSide : undefined, true);
      if (target) {
        rememberPreparation(target);
        setChoice(undefined);
      }
      return;
    }
    if (earlyTarget) {
      rememberPreparation(earlyTarget);
      setChoice(undefined);
      return;
    }
    const target = recipePreparationUpdate(preparation, Boolean(preparedIntent),
      Boolean(preserveRematchPlan || preparedDevelopment), Boolean(courtSideEnabled), nextPlan, nextSide);
    if (target) rememberPreparation(target);
  }

  function prepareCrownMasteryRival(rival: string, nextPlan: MatchPlan, side: 'left' | 'right' | undefined, keyboard: boolean) {
    if (!preparationNamespace || !developmentPreparationEnabled || !postCrownLive ||
        !crownMastery?.book || !crownMastery.available || disabled || pendingPlay || modal || onReopen || problemText) return;
    const target = developmentPreparationTarget(state, { rivalName: rival, champion: false },
      'live', nextPlan, courtSideEnabled ? side : undefined, true);
    if (!target) return;
    setChoice(undefined);
    setPlan(nextPlan);
    if (courtSideEnabled) setCourtSide(side);
    rememberPreparation(target);
    goFromControl('matchday', keyboard);
  }

  async function prepareCrownDiscipline(proof: CrownDisciplineProof, keyboard: boolean) {
    if (!convergence || !crownMastery?.available || !crownMastery.book?.disciplines?.includes(proof) ||
        !preparationNamespace || !developmentPreparationEnabled || !postCrownLive ||
        disabled || pendingPlay || modal || onReopen || problemText) return;
    const option = liveSpecializationOption(convergence.rpg,proof.technique,true);
    if (option.status !== 'ready' && option.status !== 'equipped') return;
    if (!developmentPreparationTarget(state,{rivalName:proof.rival,champion:false},'live',proof.plan,proof.side,true)) return;
    if (option.status === 'ready') {
      const committed = await crownMastery.specialize(proof.technique);
      if (!committed || committed.matchSeq !== state.matchSeq || committed.athlete.createdAtMs !== state.athlete.createdAtMs ||
          committed.draft || committed.tour?.active) return;
    }
    prepareCrownMasteryRival(proof.rival,proof.plan,proof.side,keyboard);
  }

  function chooseMatchday(choice: MatchChoice) {
    setOrdinaryInstead(true);
    if ((preserveRematchPlan || preparedDevelopment) && preparation && preparedIntent) {
      const sameIntent = choice.kind === 'ordinary' ? !preparation.champion && choice.name === preparation.rival
        : choice.kind === 'title' && preparation.champion;
      if (sameIntent) return; // Re-selecting this exact opponent does not discard preparation.
      if (preparation.plan) setPlan('balanced');
      if (preparation.development) setCourtSide(undefined);
    }
    rememberPreparation();
    setChoice(choice);
  }
  const next = intent === undefined ? nextMatch(state, postCrownLive) : intent;
  const [reopening, setReopening] = useState(false);

  async function reopenReceipt() {
    if (reopening || !onReopen) return;
    setReopening(true);
    try { await onReopen(); }
    finally { setReopening(false); }
  }

  useEffect(() => { soundFx.setMuted(muted); }, [muted]);
  useEffect(() => {
    if (state.draft) {
      setVeteranPick(undefined);
      setVeteranReview(undefined);
      setVeteranPickerOpen(false);
      setPlan(state.draft.plan);
      setCourtSide(undefined);
      setChoice(undefined);
      setOpenArena(false);
      setTab('matchday');
    }
  }, [state.draft,setTab]);
  useEffect(() => {
    if (!pendingPlay || disabled || !state.draft) return;
    setPendingPlay(false);
    const preparedPace = paceCommit.current;
    paceCommit.current = undefined;
    if (canPlayLive && !finished) {prewarmResultPresentation();onStartLive(preparedPace);}
  }, [pendingPlay, disabled, state.draft, canPlayLive, finished, onStartLive]);

  const matchdayKitWrite = useRef(false);
  const [matchdayKitSaving, setMatchdayKitSaving] = useState(false);
  const play = async (sel: MatchSelection, fromReceipt = false, pace?: 3, crownLiveRequested?: true, lateLive?: true) => {
    if (rankedCompetition?.view.active||rankedCup?.view.active) {goFromControl('matchday',false);return;}
    if (matchdayKitWrite.current) return;
    if (crownLiveRequested && (state.draft || quickBusy.current || disabled || pendingPlay || modal || onReopen || problemText ||
        matchdayIntent?.postCrownOrdinaryLive !== true || sel.champion || sel.arenaEvent || sel.elite ||
        sel.ordinaryName !== matchdayIntent.ordinaryName)) return;
    if (lateLive && (state.draft || quickBusy.current || disabled || pendingPlay || modal || onReopen || problemText || matchdayIntent?.lateLive !== true ||
        sel.arenaEvent !== matchdayIntent.arenaEvent || sel.ordinaryName !== matchdayIntent.ordinaryName)) return;
    if (state.draft) {
      if (canPlayLive && !finished) {prewarmResultPresentation();onStartLive();}
      return;
    }
    // Let the normal pending-start path run only after the explicit pace is
    // bound to the exact successful prepare response. No secondary draft write.
    if (sessionPace && !fromReceipt && pace === 3) {
      const prepared = await onPrepare(sel.champion, plan, sel.arenaEvent, sel.elite, sel.ordinaryName,
        courtSideEnabled ? courtSide : undefined);
      if (prepared?.draft) {
        paceCommit.current = prepared;
        setPendingPlay(true);
      }
      return;
    }
    setPendingPlay(true);
    const write = matchdayIntent?.call && sel.ordinaryName === matchdayIntent.call.name
      ? onPrepare(false, plan, undefined, false, sel.ordinaryName, courtSideEnabled ? courtSide : undefined, true, undefined, lateLive, true)
      : lateLive
      ? onPrepare(sel.champion, plan, sel.arenaEvent, sel.elite, sel.ordinaryName, sel.arenaEvent || !courtSideEnabled ? undefined : courtSide, sel.arenaEvent ? undefined : true, undefined, true)
      : crownLiveRequested
      ? onPrepare(sel.champion, plan, sel.arenaEvent, sel.elite, sel.ordinaryName, courtSideEnabled ? courtSide : undefined, true)
      : onPrepare(sel.champion, plan, sel.arenaEvent, sel.elite, sel.ordinaryName, courtSideEnabled ? courtSide : undefined);
    const prepared = fromReceipt ? await confirmReceiptPreparation(write, onDismissReward) : await write;
    if (!prepared) setPendingPlay(false);
  };
  const rankedWorldContext=useLongTerm();
  const road=useRoad();
  const ratingView = useRating(), alphaEnrolled = ratingView?.ledger.profile === ALPHA_RATING_PROFILE;
  const alphaAcademy = alphaAcademyEnabled(typeof location==='undefined'?undefined:location.href,import.meta.env.DEV,!ru,alphaEnrolled);
  const academySession = useAcademySession(state.athlete.createdAtMs, alphaAcademy);
  const rankedActive=rankedCompetition?.view.active, cupActive=rankedCup?.view.active;
  const competitionActive=rankedActive||cupActive;
  // Home speaks about the pair that Play opens: inside a League or cup event that is the event's next pair.
  const homeRival=cupActive?.next.rivalName??rankedActive?.next.name??next?.rivalName;
  const revisitAvailable = () => !competitionActive && clubRevisitEnabled && postCrownLive && !state.draft && !crownSeries?.book?.active &&
    !state.tour?.active && !state.trialPartner && !state.sportResearch && !onReopen && !problemText && !modal && !openArena;
  const currentVeteranPick = () => revisitAvailable() ? validVeteranPreparation(state,veteranPick) : undefined;
  const chooseWorldChallenge = (pick:WorldChallenge,keyboard:boolean) => {
    if (!revisitAvailable() || disabled || pendingPlay || quickBusy.current || matchdayKitWrite.current) return;
    const command=worldChallengePreparation(state,pick,plan,courtSideEnabled?courtSide:undefined);
    if (!command) return;
    setVeteranReview(undefined);
    if (pick.role==='veteran-exhibition') {
      setChoice(undefined);
      setVeteranPick({club:pick.club,rival:pick.rival,career:pick.career,seq:pick.seq,plan,side:courtSideEnabled?courtSide:undefined});
      setVeteranPickerOpen(true);
    } else {
      setVeteranPick(undefined);
      setVeteranPickerOpen(false);
      chooseMatchday({kind:'ordinary',name:pick.rival});
    }
    goFromControl('matchday',keyboard);
  };
  const rankedBrowseRequest=useRef<Readonly<{target:RankedBrowseTarget;keyboard:boolean}> | undefined>(undefined);
  const browseRanked=(keyboard:boolean,target:RankedBrowseTarget='all')=>{
    if(!visualPilot){goFromControl('career',keyboard);return;}
    if(tab==='career'&&revealRankedCompetition(routeContent.current,target,keyboard))return;
    rankedBrowseRequest.current={target,keyboard};goFromControl('career',keyboard);
  };
  const [rankedEntryReview,setRankedEntryReview]=useState<RankedEntryReview>();
  const rankedOpen=(keyboard:boolean)=>{setRankedEntryReview(undefined);setOpenArena(false);setChoice(undefined);goFromControl('matchday',keyboard);};
  const competitionDisabled=disabled||pendingPlay||Boolean(problemText||onReopen);
  const rankedEntryAvailable=(tier:RankedEntryTier)=>Boolean(tier==='league'?rankedCompetition?.canStart:
    tier==='open'?rankedCup?.canStart&&rankedCup.access.ready:
    tier==='regional'?rankedCup?.canStartRegional&&rankedCup.regionalAccess.ready:
    tier==='national'?rankedCup?.canStartNational&&rankedCup.nationalAccess?.ready:
    rankedCup?.canStartWorld&&rankedCup.worldAccess?.ready);
  // Career Reputation names a cup as the next goal only while the player may really enter it.
  const cupKeys=rankedCup?.titles?(['open','regional','national','world'] as const).filter(rankedEntryAvailable).join():undefined;
  const cupLeague=rankedCup?.access.ready===false&&rankedCup.access.reason==='mini-win-required';
  const ratingJourney=worldRatingGate(ratingView?.ledger,'open')!==undefined;
  const nextRatingCup=ratingJourney&&rankedCup?.titles?(['open','regional','national','world'] as const).find(tier=>!rankedCup.titles?.[tier]):undefined;
  const ratingGate=nextRatingCup?worldRatingGate(ratingView?.ledger,nextRatingCup):undefined;
  const crownGate=!ratingJourney&&rankedCup?([['open',rankedCup.access],['regional',rankedCup.regionalAccess],['national',rankedCup.nationalAccess],['world',rankedCup.worldAccess]] as const).find(([,a])=>a?.ready===false&&a.reason==='defences-required')?.[0]:undefined;
  const leagueStage=rankedCompetition?.view.road,worldRoadKey=incremental?.inc.world&&rankedCup?.titles?JSON.stringify({defended:defended(incremental.inc.world),
    begun:Boolean(rankedCup.history?.some(e=>e.legs.some(l=>l.won))||cupActive?.playerLegs.some(l=>l.won)||rankedCompetition?.view.careerTable.some(r=>r.id==='you'&&r.wins>0)),
    ...(ratingJourney?{ratingJourney:true,...(ratingGate&&nextRatingCup?{ratingGate:{...ratingGate,tier:nextRatingCup}}:{})}:crownGate?{gate:{tier:crownGate,need:CUP_GATE[crownGate]}}:{}),...(leagueStage?{division:{...leagueStage,open:Boolean(rankedCompetition?.open)}}:{})}):undefined;
  const cupTitleKey=rankedCup?.titles&&JSON.stringify(rankedCup.titles);
  const reputationCups=useMemo<CupProgress|undefined>(()=>cupKeys===undefined||!cupTitleKey?undefined:{titles:JSON.parse(cupTitleKey) as CupTitles,open:cupKeys?cupKeys.split(',') as RankedCupTier[]:[],...(cupLeague?{league:true as const}:{}),...(worldRoadKey?JSON.parse(worldRoadKey) as Pick<CupProgress,'begun'|'defended'|'gate'|'division'|'ratingJourney'|'ratingGate'>:{})},[cupKeys,cupTitleKey,cupLeague,worldRoadKey]);
  const alphaWorldJourney=!ru&&alphaRoad(road)&&state.cleared>=FRONTIERS.length&&reputationCups?<AlphaWorldTrail cups={reputationCups} mastery={reputationCups.division?.div===0?pairList(state,incremental?.inc.world):undefined}/>:undefined;
  const alphaWorldCareerJourney=ratingJourney&&alphaWorldJourney&&reputationCups?<AlphaWorldTrail cups={reputationCups} clubTitles={state.cleared} mastery={reputationCups.division?.div===0?pairList(state,incremental?.inc.world):undefined}/>:alphaWorldJourney;
  /** Career World reads the ranked layer's own decisions; it never admits or draws an event itself. */
  const openTour=state.tour?.active?arenaStep(state)?.tour:undefined;
  const seasonBlocker:SeasonSources['blocker']=ru?undefined:state.draft?'draft':state.trialPartner?'trial':(state.development?.home||state.development?.coach||state.training||convergence?.earth!==undefined)?'drill':undefined;
  const worldSeason:SeasonSources|undefined=rankedCup?.titles&&incremental?.inc.world?{...(reputationCups?.defended!==undefined?{road:reputationCups}:{}),...(rankedCompetition?.view.field?{league:rankedCompetition.view.field}:{}),...(openTour?{tour:openTour}:{}),...(seasonBlocker?{blocker:seasonBlocker}:{}),...(state.livingV1?{asks:Object.fromEntries((['open','regional','national','world','league'] as const).flatMap(id=>{const stage=id==='league'?leagueStage?.div||undefined:id;if(!stage||stageReady(state,stage as Stage))return [];const r=readiness(state,stageAsk(stage as Stage));return [[id,r.body<r.ask.body?`Train ${AXIS_WORD[r.weakest]} to ${r.ask.body}`:`Gear strength ${r.gear}/${r.ask.gear}`]];}))}:{}),titles:rankedCup.titles,history:rankedCup.history??[],
    access:{open:rankedCup.access,regional:rankedCup.regionalAccess,...(rankedCup.nationalAccess?{national:rankedCup.nationalAccess}:{}),...(rankedCup.worldAccess?{world:rankedCup.worldAccess}:{})},
    can:(['league','open','regional','national','world'] as const).filter(rankedEntryAvailable),
    ...(cupActive?{active:{id:cupActive.tier??'open',leg:cupActive.playerLegs.length?1 as const:0 as const,next:cupActive.next.rivalName}}:rankedActive?{active:{id:'league' as const,leg:rankedActive.played?1 as const:0 as const,next:rankedActive.next.name,...(rankedActive.div?{division:rankedActive.div}:{})}}:{})}:undefined;
  const rankedReviewBlocked=Boolean(!visualPilot||competitionActive||state.draft||state.tour?.active||state.trialPartner||competitionDisabled);
  const currentRankedReview=validRankedEntryReview(rankedEntryReview,state.athlete.createdAtMs,state.matchSeq,rankedReviewBlocked,rankedEntryAvailable);
  const rankedReviewOpponent=currentRankedReview?rankedEntryOpponent(currentRankedReview.tier,rankedCompetition?.view.field,{
    open:rankedCup?.access,regional:rankedCup?.regionalAccess,national:rankedCup?.nationalAccess,world:rankedCup?.worldAccess,
  }):undefined;
  const reviewRankedEntry=(tier:RankedEntryTier,keyboard:boolean,section:RankedEntrySection='equipment',priorPoint?:RankedPriorPoint)=>{
    if(rankedReviewBlocked||!rankedEntryAvailable(tier)||section==='talents'&&!(talent3&&convergence))return;
    partnerDetour.current=undefined;
    setRankedEntryReview({tier,career:state.athlete.createdAtMs,seq:state.matchSeq,...(priorPoint?{priorPoint}:{})});
    goFromControl('athlete',keyboard,section);
  };
  /** Career World: enters the picked event at once, or goes back to the one being played. */
  const enterEvent=async(tier:RankedEntryTier,keyboard:boolean)=>{
    if(competitionActive){rankedOpen(keyboard);return;}
    if(competitionDisabled||!rankedEntryAvailable(tier))return;
    const start=tier==='league'?rankedCompetition?.start:tier==='open'?rankedCup?.start:tier==='regional'?rankedCup?.startRegional:tier==='national'?rankedCup?.startNational:rankedCup?.startWorld;
    if(await start?.())rankedOpen(keyboard);
  };
  const returnRankedEntry=(keyboard:boolean)=>{
    if(!currentRankedReview)return;
    setRankedEntryReview(undefined);
    browseRanked(keyboard,currentRankedReview.tier);
  };
  const playCompetition=async(controls:NonNullable<typeof rankedCompetition>|NonNullable<typeof rankedCup>,ordinal:number,leg:0|1,keyboard:boolean)=>{
    if(competitionDisabled)return;
    if(tab!=='matchday'){rankedOpen(keyboard);return;}
    if(controls.recoveryPending){await onRecover();return;}
    if(controls.resume){if(canPlayLive&&!finished){prewarmResultPresentation();onStartLive();}return;}
    setPendingPlay(true);
    const next=await controls.prepare(ordinal,leg,plan,courtSideEnabled?courtSide:undefined);
    if(!next?.draft)setPendingPlay(false);
  };
  const sharedCompetitionNote=typeof location!=='undefined'&&premiumSport4Enabled(new URLSearchParams(location.search));
  // Career World: the button starts the set on Match and only leads there from Home.
  const eventPlayLabel=incremental?.inc.world?(tab==='matchday'?'Play set':'Go to the set'):undefined;
  const rankedCard=()=>rankedCompetition?<RankedLeagueCard playLabel={eventPlayLabel} sharedNote={sharedCompetitionNote} view={rankedCompetition.view} you={athleteName.value||t('You','Вы')} t={t}
    canStart={rankedCompetition.canStart} canAbandon={rankedCompetition.canAbandon} resume={rankedCompetition.resume}
    activeLegs={rankedCompetition.activeLegs} disabled={competitionDisabled}
    onReviewCups={visualPilot&&rankedCup?.canStart&&rankedCup.access.ready?keyboard=>browseRanked(keyboard,'cup'):undefined}
    onReviewGear={visualPilot&&!competitionActive?keyboard=>reviewRankedEntry('league',keyboard):undefined}
    onReviewSection={visualPilot&&!competitionActive?(section,keyboard)=>reviewRankedEntry('league',keyboard,section):undefined} techniquesAvailable={Boolean(talent3&&convergence)}
    onStart={async keyboard=>{if(competitionDisabled||!rankedCompetition.canStart)return;if(await rankedCompetition.start())rankedOpen(keyboard);}}
    onPlay={keyboard=>{if(rankedActive)void playCompetition(rankedCompetition,rankedActive.ordinal,rankedActive.played as 0|1,keyboard);}}
    onAbandon={async keyboard=>{if(!rankedActive||!rankedCompetition.canAbandon||competitionDisabled)return;
      if(await rankedCompetition.abandon(rankedActive.ordinal))goFromControl('home',keyboard);}}/>:undefined;
  const prepareFixedVeteran=(keyboard:boolean)=>{
    if(!fixedVeteran||!revisitAvailable()||competitionDisabled||quickBusy.current||matchdayKitWrite.current)return;
    const {choice,record}=fixedVeteran;
    if(!canPrepareClubRevisit(state,choice.club,choice.rival))return;
    setChoice(undefined);setVeteranReview(undefined);setVeteranPickerOpen(true);
    setVeteranPick({club:choice.club,rival:choice.rival,career:choice.career,seq:choice.seq,
      plan:veteranRematchPlan(record),side:courtSideEnabled?record.setup.courtSideV1:undefined});
    goFromControl('matchday',keyboard);
  };
  const cupCard=()=>rankedCup?<RankedCupCard ratingJourney={reputationCups?.ratingJourney} ratingGate={reputationCups?.ratingGate} playLabel={eventPlayLabel} sharedNote={sharedCompetitionNote} view={rankedCup.view} access={rankedCup.access} you={athleteName.value||t('You','Вы')} t={t}
    veteranReturn={fixedVeteran?.type==='regional-exit'?{rival:fixedVeteran.choice.rival,prepare:prepareFixedVeteran}:undefined}
    leagueCompleted={rankedCompetition?.view.completedEvents} regionalAccess={rankedCup.regionalAccess} canStartRegional={rankedCup.canStartRegional} canStart={rankedCup.canStart} canAbandon={rankedCup.canAbandon}
    resume={rankedCup.resume} disabled={competitionDisabled} nationalAccess={rankedCup.nationalAccess} worldAccess={rankedCup.worldAccess}
    canStartNational={rankedCup.canStartNational} canStartWorld={rankedCup.canStartWorld} history={rankedCup.history} careerState={rankedCup.careerState} partnerForm={rankedCup.partnerForm}
    onReviewGear={visualPilot&&!competitionActive?reviewRankedEntry:undefined}
    onReviewSection={visualPilot&&!competitionActive?(tier,section,keyboard)=>reviewRankedEntry(tier,keyboard,section):undefined} techniquesAvailable={Boolean(talent3&&convergence)}
    onStartNational={rankedCup.startNational?async keyboard=>{if(competitionDisabled||!rankedCup.canStartNational)return;if(await rankedCup.startNational?.())rankedOpen(keyboard);}:undefined}
    onStartWorld={rankedCup.startWorld?async keyboard=>{if(competitionDisabled||!rankedCup.canStartWorld)return;if(await rankedCup.startWorld?.())rankedOpen(keyboard);}:undefined}
    onStart={async keyboard=>{if(competitionDisabled||!rankedCup.canStart)return;if(await rankedCup.start())rankedOpen(keyboard);}}
    onStartRegional={async keyboard=>{if(competitionDisabled||!rankedCup.canStartRegional)return;if(await rankedCup.startRegional())rankedOpen(keyboard);}}
    onPlay={keyboard=>{if(cupActive)void playCompetition(rankedCup,cupActive.ordinal,cupActive.playerLegs.length as 0|1,keyboard);}}
    onAbandon={async keyboard=>{if(!cupActive||!rankedCup.canAbandon||competitionDisabled)return;
      if(await rankedCup.abandon(cupActive.ordinal))goFromControl('home',keyboard);}}/>:undefined;
  const competitionCards=()=><>{cupActive?cupCard():rankedActive?rankedCard():<>{rankedWorldContext?.actualCompetitionWorld&&<ActualWorldRankCard personal={personalRank} sharedNote={sharedCompetitionNote} view={rankedWorldContext.actualRank} you={athleteName.value||t('You','Вы')} t={t} kit={rankedWorldContext.kit} onGear={keyboard=>goFromControl('athlete',keyboard,'equipment')}/>} {rankedCard()}{cupCard()}</>}
    {sharedCompetitionNote&&<p className="ranked-league-note" data-testid="ranked-competition-note">{t('Local game standings, not a real-world ranking. Your sets are played; NPC sets are simulated. Normal match rewards only; no rank-based entry or stat bonus.','Локальная игровая таблица, не реальный мировой рейтинг. Ваши сеты сыграны; сеты NPC моделируются. Только обычные награды за матч; рейтинг не даёт допуска или бонусов характеристик.')}</p>}</>;
  /** Career World: the event that is being played, for its own Home line and Match screen. */
  const eventNow:EventNow|undefined=!incremental?.inc.world?undefined:cupActive?{id:cupActive.tier??'open',name:rankedEntryLabel(cupActive.tier??'open',t),next:cupActive.next.rivalName,leg:cupActive.playerLegs.length,of:2,
    played:cupActive.playerLegs.map(leg=>({rival:cupActive.roster.find(pair=>pair.id===leg.rivalId)?.name??'',won:leg.won,gamesFor:leg.gamesFor,gamesAgainst:leg.gamesAgainst}))}:
    rankedActive?{id:'league',...(rankedActive.div?{division:rankedActive.div}:{}),name:`${rankedEntryLabel('league',t)}${rankedActive.div?` ${DIVISION_ROMAN[rankedActive.div]}`:''}`,next:rankedActive.next.name,leg:rankedActive.played,of:2,played:rankedCompetition?.activeLegs??[]}:undefined;
  const rankedCupResult=Boolean(rankedCup&&liveRecord?.setup.rankedCupEventV1&&liveRecord.setup.seq===state.matchSeq);
  const rankedMiniResult=Boolean(rankedCompetition&&liveRecord?.setup.rankedEventV1&&liveRecord.setup.seq===state.matchSeq);
  const rankedResult=rankedCupResult||rankedMiniResult;
  const resolveRankedFollowup=()=>rankedCupResult&&rankedCup&&rewardInfo?.source==='live'&&rankedCupFollowup({
    last:rankedCup.view.last,blocked:rankedReviewBlocked||Boolean(state.last),
    record:liveRecord,credit:convergence?.rpg.earnedSets.at(-1),career:state.athlete.createdAtMs,seq:state.matchSeq,
    accesses:{open:rankedCup.access,regional:rankedCup.regionalAccess,national:rankedCup.nationalAccess,world:rankedCup.worldAccess},
    available:rankedEntryAvailable,
  });
  const rankedFollowupTarget=resolveRankedFollowup();
  const rankedFollowup:RankedCupPreparation|undefined=rankedFollowupTarget?{...rankedFollowupTarget,
    techniquesAvailable:Boolean(talent3&&convergence),prepare:(section,keyboard,priorPoint)=>{
      const current=resolveRankedFollowup();
      if(!current||current.tier!==rankedFollowupTarget.tier||current.rival!==rankedFollowupTarget.rival||
        section==='talents'&&!(talent3&&convergence))return;
      onDismissReward();
      reviewRankedEntry(current.tier,keyboard,section,priorPoint?.rival===liveRecord?.setup.rivalName?priorPoint:undefined);
    }}:undefined;
  const rankedResultNext=(keyboard:boolean)=>{
    onDismissReward();
    if(competitionActive){rankedOpen(keyboard);return;}
    // Career World keeps the League and the cups in a sheet of the road, which the browse route knows how to open.
    if(visualPilot&&incremental?.inc.world){rankedBrowseRequest.current={target:rankedCupResult?'cup':'league',keyboard};goFromControl('career',keyboard);return;}
    goFromControl('career',keyboard);
    // Return to the authoritative outcome, not the unrelated first Career card.
    afterRoute('career',()=>{
      const card=routeContent.current?.querySelector<HTMLElement>(rankedCupResult?'[data-testid="ranked-cup-card"]':'[data-testid="ranked-league-card"]');
      const outcome=card?.querySelector<HTMLElement>(rankedCupResult?'[data-testid="ranked-cup-last-result"]':'[data-testid="ranked-league-last-result"]')??card;
      if (visualPilot && outcome) for (let parent=outcome.parentElement; parent; parent=parent.parentElement) if (parent instanceof HTMLDetailsElement) parent.open=true;
      outcome?.scrollIntoView({block:'center'});
      if(keyboard&&outcome){outcome.tabIndex=-1;outcome.focus({preventScroll:true});}
    });
  };
  const playClubRevisit = async () => {
    const pick=currentVeteranPick();
    if (!pick) return;
    const {club,rival}=pick;
    if (!revisitAvailable() || disabled || pendingPlay || quickBusy.current || matchdayKitWrite.current ||
      !canPrepareClubRevisit(state,club,rival)) return;
    setPendingPlay(true);
    const prepared = await onPrepare(false,pick.plan,undefined,false,rival,courtSideEnabled?pick.side:undefined,true,club);
    if (!prepared?.draft) setPendingPlay(false);
  };
  const quick = async (sel: MatchSelection, fromReceipt = false) => {
    if (sel.arenaEvent && !state.draft && cupNeedsCourt(matchIntent(state, { kind: 'cup', event: sel.arenaEvent }, postCrownLive))) {
      // A rematch from the result opens the cup's page; there the only way in is the court.
      if (fromReceipt) onDismissReward();
      setChoice({ kind: 'cup', event: sel.arenaEvent });
      goFromControl('matchday', false);
      return;
    }
    // Manual control: a rematch opens the match page wherever the set can be played on court.
    if (fromReceipt && !state.draft && sel.ordinaryName && careerWorldPage() && readControl() === 'manual') {
      const pick = { kind: 'ordinary' as const, name: sel.ordinaryName }, again = matchIntent(state, pick, postCrownLive);
      if (again?.lateLive || again?.postCrownOrdinaryLive) { onDismissReward(); setChoice(pick); goFromControl('matchday', false); return; }
    }
    if (competitionActive || matchdayKitWrite.current || quickBusy.current || (convergence && state.cleared < 4 && !sel.arenaEvent)) return;
    quickBusy.current = true;
    setQuickRunning(true);
    prewarmResultPresentation();
    try {
      if (!state.draft) {
        // Career World TEST: Quick prepares the court set whenever there is one, so that both ways to play share rivals, gear and techniques.
        const same = careerWorldPage() && matchdayIntent && matchdayIntent.arenaEvent === sel.arenaEvent && matchdayIntent.ordinaryName === sel.ordinaryName;
        const late = same && matchdayIntent.lateLive === true, court = same && matchdayIntent.postCrownOrdinaryLive === true;
        const write = late || court
          ? onPrepare(sel.champion, plan, sel.arenaEvent, sel.elite, sel.ordinaryName, sel.arenaEvent || !courtSideEnabled ? undefined : courtSide, sel.arenaEvent ? undefined : true, undefined, late ? true : undefined)
          : onPrepare(sel.champion, plan, sel.arenaEvent, sel.elite, sel.ordinaryName);
        const prepared = fromReceipt ? await confirmReceiptPreparation(write, onDismissReward) : await write;
        if (!prepared) return;
      }
      await onCanonical();
    } finally {
      quickBusy.current = false;
      setQuickRunning(false);
    }
  };
  const playNext = () => {
    if (!next?.live) { setTab('matchday'); return; }
    void play(next);
  };

  const pp = state.archive ? state.archive.ppHalf / 2 : 0;
  const tone = rewardInfo ? (rewardInfo.won ? (rewardInfo.champion || rewardInfo.arenaEvent ? 'milestone' : 'victory') : 'defeat') : 'victory';
  const earned = showReward ? earnedCaseForLastSet(state) : undefined;
  const newItem = earned?.draws.find(d => !d.duplicate);
  const equipCandidate = newItem && state.archive?.equipped[archiveModel(newItem.id).slot] !== newItem.id ? newItem.id : undefined;
  // Playtest: Equip leads only when it is a real gain or trade-off; weaker/equal models stay owned, Equip stays available.
  const outcome = showReward ? setOutcome(state) : undefined;
  const equipFirst = Boolean(equipCandidate && (!playtest || worthEquipping(compareToEquipped(state.archive?.equipped ?? {}, equipCandidate).verdict)));

  const [homeStory, setHomeStory] = useState(false);
  const [dismissedReturn, setDismissedReturn] = useState<string>();
  const [journalSchoolRequest, requestJournalSchool] = useState(0);
  const [storyOpen, setStoryOpen] = useState(false);
  const [storySeenHere, setStorySeen] = useState(() => living ? readLivingStorySeen(undefined, presentationNamespace) : 0);
  // Career World keeps the chapters read in the save, so a scene is new only once.
  const storySeen = Math.max(storySeenHere, incremental?.inc.world?.guide?.story ?? 0);
  function rememberStory(count: number) {
    setStorySeen(count);
    if (incremental?.inc.world && count > (incremental.inc.world.guide?.story ?? 0)) void incremental.act?.({ op: 'world-guide', note: { story: count } });
    if (living) writeLivingStorySeen(count, undefined, presentationNamespace);
  }
  const journalFocus = useRef(false);
  const journalReturnFocus = useRef<HTMLButtonElement | undefined>(undefined);
  const [journalRequest, setJournalRequest] = useState<{ id: number; visit: number }>();
  useEffect(() => {
    if (!living || tab !== 'career' || !storyOpen || !journalFocus.current) return;
    journalFocus.current = false;
    document.querySelector<HTMLElement>(journalRequest ? '[data-testid="living-story-chapter"] h3' : '[data-testid="living-story-journal"] .living-story-title')?.focus();
  }, [living, tab, storyOpen, journalRequest]);

  function resultHint() {
    if (playtest || tone === 'defeat') {
      if (playtest && rewardInfo) {
        const serves = rewardInfo.source === 'live' && liveRecord && firstServes(liveRecord);
        if (serves) {
          const { ours, theirs } = serves;
          return t(`First serves in · Your pair ${ours.in}/${ours.total} · Rivals ${theirs.in}/${theirs.total}`,
            `Попадания с первой подачи · Вы ${ours.in}/${ours.total} · Соперники ${theirs.in}/${theirs.total}`);
        }
        const points = state.last?.match.events;
        if (rewardInfo.source === 'canonical' && points?.length) {
          const won = points.filter(p => p.winningPair === 'player_pair').length;
          return t(`Your pair won ${won} of ${points.length} points.`, `Ваша пара выиграла ${won} из ${points.length} очков.`);
        }
        return t(`Games won · Your pair first (${rewardInfo.scoreLabel})`, `Геймы · Ваша пара указана первой (${rewardInfo.scoreLabel})`);
      }
      return t('Close one. A drill or a different game plan can swing the rematch.', 'Было близко. Тренировка или другой план игры могут решить реванш.');
    }
    return tone === 'milestone'
      ? t('A new stage of your career is open.', 'Открыт новый этап карьеры.')
      : t('One step closer to the title set.', 'Ещё шаг к титульному сету.');
  }

  // Live receipts include duplicate cash. Canonical receipts record only the purse.
  const duplicateCash = earned?.cashCents ?? 0;
  const totalCash = (rewardInfo?.cashCents ?? 0) + (playtest && rewardInfo?.source === 'canonical' ? duplicateCash : 0);
  const modal = playtest && showReward && Boolean(rewardInfo);
  // Career World: earned points wait behind the Athlete tab, so the tab itself says how many.
  const dockPoints = careerWorldPage() && convergence && !state.draft ? availableSp(convergence.rpg) : 0;
  const receiptJourney = !earnedJourney && prioritizeLateChoice()
    ? lateReceiptJourney(state,rewardInfo,liveRecord,convergence?.rpg.earnedSets.at(-1),{
      saved:lateJourneyCurrent,prepared:preparation,explicitChoice:Boolean(choice),
      sideEnabled:Boolean(courtSideEnabled),offerUnselected:tab==='career',book:crownMastery?.book,
    }) : undefined;
  const visibleJourney = receiptJourney?.journey ?? lateJourneyCurrent;
  const nextJourney = earnedJourney ?? receiptJourney;
  const journeyObjective = nextJourney?.objective;
  const ordinaryRacketTuning = matchdayIntent && !problemText && !onReopen && !modal && !openArena &&
    !crownSeries?.book?.active && !disabled && !pendingPlay
    ? nextOrdinaryRacketTuning(state,convergence?.rpg,matchdayIntent,integratedDepthPilot) : undefined;
  useLayoutEffect(()=>{
    if(committedRoute.current!==tab)pageTop();
    committedRoute.current=tab;
    const frame=requestAnimationFrame(flushRouteHandoffs);
    return ()=>cancelAnimationFrame(frame);
  },[tab,modal,flushRouteHandoffs]);
  // A same-tab Result dismissal also has to wait until the landmark is no longer inert.
  useLayoutEffect(() => {
    if (modal || keyboardDestination.current !== tab) return;
    keyboardDestination.current = undefined;
    routeContent.current?.focus({ preventScroll: true });
  }, [tab, modal]);
  const titleObjectiveFocus = useRef<{keyboard: boolean; career: number; seq: number} | undefined>(undefined);
  useLayoutEffect(() => {
    const request = titleObjectiveFocus.current;
    if (tab !== 'career' || modal || !request) return;
    titleObjectiveFocus.current = undefined;
    if (request.career !== state.athlete.createdAtMs || request.seq !== state.matchSeq || state.draft) return;
    const section = routeContent.current?.querySelector<HTMLElement>('[data-testid="wx-career-now"]');
    section?.scrollIntoView({block:'start', behavior:'instant'});
    if (request.keyboard) {
      const play = section?.querySelector<HTMLButtonElement>('button.lc-play:not(:disabled)');
      (play ?? routeContent.current)?.focus({preventScroll:true});
    }
  }, [tab, modal, state.athlete.createdAtMs, state.matchSeq, state.draft]);
  useLayoutEffect(()=>{
    if(tab!=='career'||modal||!rankedBrowseRequest.current)return;
    const request=rankedBrowseRequest.current;rankedBrowseRequest.current=undefined;
    revealRankedCompetition(routeContent.current,request.target,request.keyboard);
  },[tab,modal]);
  const blockedReceipt = integrity && modal && Boolean(onReopen);
  const rematch = rewardInfo && rematchSelection(state, rewardInfo, playtest);
  /** The next match with this pair is ready: they have just taken the Crown, or they are still next on the list. */
  const crownLost = Boolean(rewardInfo && !rewardInfo.won && (calledIntent && crownDue?.taken && crownDue.pair.name === rewardInfo.rival
    || listOffer && listRow?.pair.name === rewardInfo.rival));
  // An ordinary Live loss must never make the next explicitly dual-mode set a
  // hidden Quick settlement. An unverifiable old/modal state fails closed.
  const crownLiveLoss = state.cleared === FRONTIERS.length && rewardInfo?.source === 'live' &&
    !rewardInfo.won && !rewardInfo.champion && !rewardInfo.arenaEvent;
  const titleRematchReview = modal && developmentPreparationEnabled && preparationNamespace && !competitionActive && !disabled && !pendingPlay &&
      !problemText && !onReopen && typeof location!=='undefined' && unifiedPremiumSignature(new URLSearchParams(location.search)) &&
      rewardInfo?.source==='live' && rewardInfo.champion && !rewardInfo.won && !rewardInfo.arenaEvent && liveRecord
    ? titleRematchPreparationTarget(state,rewardInfo.rival,liveRecord,convergence?.rpg.earnedSets.at(-1),titleOpeningPlan(liveRecord)) : undefined;
  const crownLiveRematch = crownLiveLoss && postCrownLive && preparationNamespace && !disabled && !pendingPlay &&
    !onReopen && !problemText && rematch && rewardInfo ? resultPreparationTarget(state, rewardInfo, {
      legacy:false, quickDevelopment:false, postCrownLive:true,
      liveDevelopment:{ record:liveRecord, latestCredit:convergence?.rpg.earnedSets.at(-1), plan },
    }) : undefined;

  const winDevelopment = modal && preparationNamespace && developmentPreparationEnabled && !problemText && !onReopen && rewardInfo?.won
    ? resultWinDevelopmentTarget(state, rewardInfo, next, {
      record: liveRecord, latestCredit: convergence?.rpg.earnedSets.at(-1),
    }) : undefined;

  const investment = winDevelopment && rewardInfo && incremental && convergence?.earth === undefined && !disabled && !pendingPlay
    ? resultTrainerInvestment(state, incremental.inc, incremental.cashCents, rewardInfo.cashCents)
    : undefined;
  const [trainerReview, setTrainerReview] = useState<{
    axis: PrimaryAxisId; namespace: string; target: PreparationTarget;
  }>();
  const homeInvestmentFocus = useRef<{keyboard:boolean} | undefined>(undefined);
  useLayoutEffect(() => {
    const request = homeInvestmentFocus.current;
    if (!request || tab !== 'home' || modal) return;
    homeInvestmentFocus.current = undefined;
    const details = routeContent.current?.querySelector<HTMLDetailsElement>('details[data-testid="clubhouse-home-upgrades"]');
    if (!details) return;
    unfold(details);
    details.open = true;
    details.scrollIntoView({block:'start', behavior:'instant'});
    if (request.keyboard) details.querySelector('summary')?.focus({preventScroll:true});
  }, [tab, modal]);

  const resolveLossPreparation = (enterDevelopment: boolean, reviewOpening = false) => crownLiveLoss ? crownLiveRematch : rewardInfo && rematch
    ? resultPreparationTarget(state, rewardInfo, {
        legacy: rematchPreparation,
        quickDevelopment: enterDevelopment && developmentPreparationEnabled && !problemText && !onReopen,
        liveDevelopment: enterDevelopment && developmentPreparationEnabled && !problemText && !onReopen
          ? { record: liveRecord, latestCredit: convergence?.rpg.earnedSets.at(-1), plan,
            side: courtSideEnabled ? courtSide : undefined,
            ...(reviewOpening && !optedInToLocalSetup.current && !choice && !preparedIntent && plan === 'balanced' && courtSide === ownSide
              ? { reviewFrozenOpening: { sideEnabled: Boolean(courtSideEnabled) } } : {}) } : undefined,
      })
    : undefined;
  const lossSetupReview = modal && preparationNamespace && !disabled && !pendingPlay && !state.tour?.active
    ? resolveLossPreparation(true) : undefined;

  function prepareFromResult(enterDevelopment = false, reviewOpening = false) {
    if (!preparationNamespace || !rewardInfo) return;
    if (enterDevelopment && developmentPreparationEnabled && !problemText && !onReopen && rewardInfo.won) {
      if (!winDevelopment) return;
      if (preparedIntent?.rivalName === winDevelopment.rival)
        return preparedDevelopment && preparation?.development === 'live' ? preparation : undefined;
      setChoice(undefined);
      setPlan('balanced');
      setCourtSide(undefined);
      rememberPreparation(winDevelopment);
      return winDevelopment;
    }
    const target = resolveLossPreparation(enterDevelopment, reviewOpening);
    if (target) {
      setChoice(undefined);
      if ((target === crownLiveRematch || (reviewOpening && target.development === 'live')) && target.plan) {
        setPlan(target.plan);
        setCourtSide(courtSideEnabled ? target.side : undefined);
      }
      rememberPreparation(target);
    }
    return target;
  }

  const [academyVisit, setAcademyVisit] = useState<VerifiedRearGlassSetback>();
  const roundFirst = Boolean(waitingRound(road) || (roadDoorOpen(road) && !openArena)) && !state.draft && !ordinaryInstead && !choice;
  // A club match picked from the rating choice: Match, showing the ordinary set.
  const clubMatch = () => {
    // Preserve an existing valid ordinary choice; do not open an unrelated title/cup or invalid stale intent.
    if (!matchdayIntent || matchdayIntent.champion || matchdayIntent.arenaEvent || matchdayIntent.call) {
      const rivals = deltaFrontier(state).ordinaryRivals, rival = rivals[state.matchSeq % rivals.length];
      if (rival) chooseMatchday({kind:'ordinary',name:rival.name});
    }
    setOrdinaryInstead(true);
    goFromControl('matchday', false);
  };
  const ratedPair=selectedRatedPair(ratedWorld?.view,ratedWorldPick?.seq===state.matchSeq?ratedWorldPick.id:undefined);
  const comparableLocal=ratingView?.ledger.law==='world-comparable-elo'&&onRoad(road)&&ratedWorld?.view.stage==='local';
  const localNeed=comparableLocal?titleGates(road!.law)[road!.career.cleared]:undefined;
  const localRatingGate=comparableLocal&&localNeed!==undefined&&!road!.career.roadV1!.active?{have:road!.qualificationRating??road!.rating,need:localNeed}:undefined;
  const ratedWorldDue=Boolean(!ru&&ratedWorld&&ratedPair&&(localRatingGate?localRatingGate.have<localRatingGate.need:ratingGate&&!ratingGate.earned)&&ratingView&&!competitionActive&&!state.draft&&!openArena&&!currentVeteranPick()&&!academyVisit);
  const ratedWorldFocus=ratedWorldDue&&!ordinaryInstead&&!choice;
  const openRatedMatch=()=>{setOrdinaryInstead(false);setChoice(undefined);setOpenArena(false);goFromControl('matchday',false);};
  const playRatedMatch=async()=>{
    if(!ratedWorld||!ratedPair||!ratedWorldFocus||competitionDisabled||modal||quickBusy.current||ratedWorldWrite.current||matchdayKitWrite.current)return;
    ratedWorldWrite.current=true;setPendingPlay(true);
    try {const prepared=await ratedWorld.prepare(ratedPair.id,plan,courtSideEnabled?courtSide:undefined);if(!prepared?.draft)setPendingPlay(false);}
    finally{ratedWorldWrite.current=false;}
  };
  const ratedWorldCard=(compact:boolean)=>ratedWorldDue&&ratedWorld&&ratedPair&&ratingView?<RatedWorldMatch view={ratedWorld.view} pair={ratedPair} rating={ratingView.ledger.rating} plan={plan}
    compact={compact} disabled={competitionDisabled||modal} onSelect={id=>setRatedWorldPick({seq:state.matchSeq,id})} onPlan={setPlan}
    side={courtSide} onSide={courtSideEnabled?setCourtSide:undefined} onPlay={compact?openRatedMatch:()=>void playRatedMatch()}
    qualification={ratingView.ledger.law==='world-comparable-elo'?(localRatingGate??ratingGate):undefined}
    onTournament={comparableLocal&&roadDoorOpen(road)?()=>road!.enter('open'):undefined} onOther={()=>setOrdinaryInstead(true)}/>:undefined;
  const alphaCareerPrimary=ratedWorldFocus&&comparableLocal&&onRoad(road)?<>{ratedWorldCard(true)}<AlphaClubTrail career={road.career} fullRoad/></>:!ru&&incremental?.inc.world&&alphaRoad(road)&&onRoad(road)&&!state.draft
    ? waitingRound(road)?<RoundCard poster={fairRatingAdmission(state)} compact plan={plan} onPlan={setPlan} fullRoad={ratingJourney}/>:<RoadTicket plan={plan} onMatch={clubMatch} fullRoad={ratingJourney}/>:ratedWorldFocus?<>{ratedWorldCard(true)}{alphaWorldCareerJourney}</>:undefined;
  const stallGo = (to: Help['to'], keyboard: boolean) => {
    if (to !== 'training') { goFromControl('athlete', keyboard, to); return; }
    goFromControl('home', keyboard); afterRoute('home', openLivingTraining);
  };
  const stallHelp = <StallHelp state={state} rpg={convergence?.rpg} disabled={disabled || pendingPlay || Boolean(onReopen) || Boolean(problemText)} onGo={stallGo} />;
  const go = (next: Tab, sub?: X2AthleteTab) => {
    closeSheets();
    if (next !== 'matchday') setOrdinaryInstead(false);
    setUniversePrep(undefined);
    if (next !== 'matchday') { setAcademyVisit(undefined); setGlassKitReturn(undefined); setVeteranPick(undefined); setVeteranPickerOpen(false); }
    if (next !== 'athlete') {setVeteranReview(undefined);setRankedEntryReview(undefined);}
    if (next !== 'home') setTrainerReview(undefined);
    if (next !== 'athlete' || sub !== 'talents') {
      setPointPlanDetour(undefined);
      setTechniqueDetour(undefined);
    }
    draftReturnCanceled.current = true;
    if (next !== 'athlete' || sub !== 'equipment') {
      setGearReturn(undefined);
      crownCollectionRequest.current = undefined;
    }
    if (next !== 'athlete' || sub !== 'partner') partnerDetour.current = undefined;
    if (next !== 'athlete' || sub !== 'training') homeTechniqueRequest.current=undefined;
    if (sub) setAthleteTab(sub);
    const section = sub && athleteSection(sub);
    if (section) visitSection(section);
    setOpenArena(false);
    if (next !== 'career') { journalReturnFocus.current = undefined; setStoryOpen(false); setJournalRequest(undefined); requestJournalSchool(0); }
    setTab(next);
    if(next===tab)pageTop();
  };

  function goFromControl(next: Tab, keyboard: boolean, sub?: X2AthleteTab) {
    if (keyboardRouteFocus && keyboard) {
      if (next === tab && !modal) routeContent.current?.focus({ preventScroll: true });
      else keyboardDestination.current = next;
    }
    go(next, sub);
  }

  const availableVeteranReview = revisitAvailable() && tab==='athlete'
    ? validVeteranPreparation(state,veteranReview) : undefined;
  function reviewVeteranKitOrTechniques(destination:'equipment'|'talents', keyboard:boolean) {
    const pick=currentVeteranPick();
    if (!pick || disabled || pendingPlay || quickBusy.current || matchdayKitWrite.current) return;
    if (destination==='equipment') setFocusSlot('racket');
    setGearReturn(undefined);
    goFromControl('athlete',keyboard,destination);
    setVeteranReview(pick);
  }
  function returnVeteranPreparation(keyboard:boolean) {
    const pick=availableVeteranReview;
    if (!pick || disabled || pendingPlay || quickBusy.current || matchdayKitWrite.current) return;
    setChoice(undefined);
    setOpenArena(false);
    setVeteranPick(pick);
    setVeteranPickerOpen(true);
    goFromControl('matchday',keyboard);
  }

  function reviewCrownLiveRematch(keyboard: boolean) {
    if (!crownLiveRematch || prepareFromResult(true) !== crownLiveRematch) return;
    onDismissReward();
    goFromControl('matchday', keyboard);
  }

  useEffect(() => {
    if (tab !== 'career' || !matchdayRivalProfile.current) return;
    // The Career child has now mounted its existing profile listener.
    const name = matchdayRivalProfile.current;
    matchdayRivalProfile.current = undefined;
    window.dispatchEvent(new CustomEvent('lw-focus-pair', { detail: name }));
  }, [tab]);

  /** Open and reveal the existing Home gym upgrades; buying stays an explicit choice there. */
  function openHomeUpgrades(keyboard: boolean) {
    const upgrades = document.querySelector<HTMLDetailsElement>('[data-testid="clubhouse-home-upgrades"]');
    const summary = upgrades?.querySelector('summary');
    if (!upgrades || !summary) return;
    unfold(upgrades);
    upgrades.open = true;
    summary.scrollIntoView({ block: 'nearest' });
    if (keyboard) summary.focus({ preventScroll: true });
  }
  /** Invest on Home names one purchase: open the gym at that purchase, not at its first line. */
  function openHomePurchase(id: 'trainer' | 'home' | 'wing', track: string | undefined, keyboard: boolean) {
    openHomeUpgrades(keyboard);
    const button = (name: string) => document.querySelector<HTMLButtonElement>(`[data-testid="${name}"]`);
    const target = id === 'trainer' ? button(`inc2-buy-${track}`) : id === 'home' ? button('inc2-move')
      : document.querySelector<HTMLButtonElement>('[data-testid="inc2-legacy-wing"] button');
    // Before every trainer is ready there is no move button yet: the way to it is funding the trainers.
    const next = target ?? document.querySelector<HTMLButtonElement>('[data-testid="inc2-even-funding"] button');
    if (!next) return;
    next.scrollIntoView({ block: 'center' });
    if (keyboard) next.focus({ preventScroll: true });
  }

  function openMatchday(keyboard = false) {
    goFromControl('matchday', keyboard);
    if (!preparedDevelopment && living && !choice && !state.tour?.active && !matchdayIntent?.postCrownOrdinaryLive &&
        livingArenaAvailable(state)) setOpenArena(true);
  }

  const openEarnedChapter = livingV05 && !state.draft && !onReopen ? (id: number, opener?: HTMLButtonElement) => {
    journalReturnFocus.current = tab === 'career' ? opener : undefined;
    journalFocus.current = true;
    setJournalRequest(previous => ({ id, visit: (previous?.visit ?? 0) + 1 }));
    setStoryOpen(true);
    go('career');
  } : undefined;

  const careerNotes = new URLSearchParams(location.search).get('careerNotes4') === '1';
  const mayNavigateJournal = !disabled && !onReopen && !problemText && !pendingPlay && !modal;
  const driveRpg = convergence?.rpg;
  const driveLocked = !mayNavigateJournal || Boolean(state.draft || state.trialPartner || state.tour?.active ||
    state.sportResearch || crownSeries?.book?.active);
  const flatDrivePilot: FlatDrivePilotView | undefined = careerEvolution && staminaCareer && convergence && driveRpg?.flatDrivePilotV1 === 1 ? {
    unlocked: flatDriveAccess(driveRpg),
    earnedOrdinary: typeof driveRpg.flatDriveOrdinaryMatch === 'string' && driveRpg.earnedSets.includes(driveRpg.flatDriveOrdinaryMatch),
    learned: driveRpg.learnedFlatDrive === true,
    equipped: driveRpg.activeFlatDrive === true,
    locked: driveLocked,
    learn: () => { if (!driveLocked) convergence.act({type:'learn-flat-drive'}); },
    toggle: () => { if (!driveLocked) convergence.act({type:'toggle-flat-drive'}); },
  } : undefined;
  const [seriesVisit, setSeriesVisit] = useState<CrownSeriesPreparation>();
  const seriesRouteReady = Boolean(clubhouse && playtest && living && crownSeries && mayNavigateJournal);
  const seriesPlanNamespace = clubhouse && playtest && living && integrity && crownSeries && !onReopen && !problemText
    ? presentationNamespace : undefined;
  const seriesCareer = state.athlete.createdAtMs;
  const storedSeriesPlan = useMemo(() => seriesPlanNamespace ? crownPreparationPreference.read(seriesPlanNamespace) : undefined,
    [seriesPlanNamespace,seriesCareer]);
  const [changedSeriesPlan,setChangedSeriesPlan] = useState<{namespace:string; career:number; value:DurableCrownPreparation | undefined}>();
  const savedSeriesPlan = seriesPlanNamespace && changedSeriesPlan?.namespace === seriesPlanNamespace &&
    changedSeriesPlan.career === seriesCareer ? changedSeriesPlan.value : storedSeriesPlan;
  const expireSeriesPlan = useCallback((stale:DurableCrownPreparation) => {
    if (!seriesPlanNamespace) return;
    clearCrownPreparation(seriesPlanNamespace,stale);
    setChangedSeriesPlan({namespace:seriesPlanNamespace,career:seriesCareer,value:undefined});
  }, [seriesPlanNamespace,seriesCareer]);
  const recalledSeriesPlan = seriesRouteReady ? restoreCrownPreparation(state,crownSeries?.book,savedSeriesPlan) : undefined;
  const activeSeriesVisit = currentCrownSeriesPreparation(state,crownSeries?.book,seriesVisit) ?? recalledSeriesPlan;
  const lastRecalledSeriesPlan = useRef<{namespace:string; plan:DurableCrownPreparation} | undefined>(undefined);
  useEffect(() => {
    if (!seriesRouteReady) return;
    const witnessed = lastRecalledSeriesPlan.current?.namespace === seriesPlanNamespace ? lastRecalledSeriesPlan.current?.plan : undefined;
    lastRecalledSeriesPlan.current = recalledSeriesPlan && seriesPlanNamespace
      ? {namespace:seriesPlanNamespace,plan:recalledSeriesPlan} : undefined;
    if (savedSeriesPlan && shouldDiscardCrownPreparation(state,crownSeries?.book,savedSeriesPlan,witnessed))
      expireSeriesPlan(savedSeriesPlan);
  }, [seriesRouteReady,seriesPlanNamespace,recalledSeriesPlan,savedSeriesPlan,state,crownSeries?.book,expireSeriesPlan]);
  const seriesHomeContinuation = seriesRouteReady && tab === 'home'
    ? crownSeriesHomeContinuation(state,crownSeries?.book,savedSeriesPlan) : undefined;
  const seriesReturnFocus = useRef<boolean | undefined>(undefined);
  useLayoutEffect(() => {
    if (tab !== 'career' || seriesReturnFocus.current === undefined) return;
    const keyboard=seriesReturnFocus.current;
    seriesReturnFocus.current=undefined;
    const row=routeContent.current?.querySelector<HTMLElement>('[data-testid="wx-crown-series"]');
    if (row) unfold(row);
    row?.scrollIntoView({block:'start'});
    if (keyboard) row?.querySelector<HTMLButtonElement>('[data-testid="wx-crown-series-play"]')?.focus({preventScroll:true});
  }, [tab]);

  const partnershipEnabled = Boolean(clubhouse && playtest && living && integrity && livingV05 && presentationNamespace &&
    livingWorldEnabled(location.search) && new URLSearchParams(location.search).get('partnership1') === '1');
  const followClubGoalEnabled = Boolean(clubhouse && playtest && living && integrity && livingV05 && presentationNamespace &&
    livingWorldEnabled(location.search) && new URLSearchParams(location.search).get('clubGoal1') === '1');
  const careerIdentity = state.athlete.createdAtMs;
  const displayNameScope=playtest && clubhouse && careerEvolution && integratedRpg && staminaCareer
    ? athleteDisplayNameKey(presentationNamespace,careerIdentity) : undefined;
  const athleteName=useAthleteDisplayName(displayNameScope);
  const personalRank=incremental?.inc.world?personalOf(rankedWorldContext?.actualRank,state,incremental.inc,ru,athleteName.value||undefined):undefined;
  const kitColorScope=displayNameScope ? athleteKitColorKey(presentationNamespace,careerIdentity) : undefined;
  const athleteKit=useAthleteKitColor(kitColorScope);
  const heroLook=useHeroLookChoice(displayNameScope && incremental?.inc.world ? heroLookKey(presentationNamespace,careerIdentity) : undefined);
  const goalStorageReady = !problemText && !onReopen;
  const partnership = useObjectivePreference(partnershipEnabled && goalStorageReady ? presentationNamespace : undefined,
    careerIdentity, partnershipPreference);
  const {value: clubGoal, write: writeClubSweep, expire: expireClubSweep} = useObjectivePreference(
    followClubGoalEnabled && goalStorageReady ? presentationNamespace : undefined, careerIdentity, clubGoalPreference);
  const partnershipGoal = partnership.value;
  const followedClub = followClubGoalEnabled ? currentClubGoal(state, clubGoal, ru) : undefined;
  // Do not feed the goal into the shared default (Result, Journal, or other setup routes).
  const ordinaryClubGoal = mayNavigateJournal && !choice && !preparedIntent && !state.draft
    ? clubGoalOrdinaryTarget(state, followedClub) : undefined;
  const homeGoalIntent = plan === 'balanced' && courtSide === ownSide ? ordinaryClubGoal?.intent : undefined;
  const homeIntent = preparedIntent ?? homeGoalIntent ?? intent;
  const followedResult = followClubGoalEnabled && modal && !problemText && !onReopen
    ? clubGoalResultNote(state, clubGoal, rewardInfo, liveRecord, ru) : undefined;
  useEffect(() => {
    // A different career/snapshot is read-only here. Only the career that
    // actually left this club can expire its own preference.
    if (!clubGoal || !followClubGoalEnabled || !presentationNamespace || problemText || onReopen ||
        clubGoal.career !== careerIdentity || clubGoal.enrolledSeq > state.matchSeq ||
        state.cleared <= clubGoal.club || followedResult?.closed) return;
    expireClubSweep(clubGoal);
  }, [clubGoal, followClubGoalEnabled, presentationNamespace, problemText, onReopen, careerIdentity, state.cleared,
    state.matchSeq, followedResult?.closed, expireClubSweep]);
  const canOpenCrownCollection = clubhouse && playtest && living && mayNavigateJournal &&
    state.cleared === FRONTIERS.length && Boolean(state.archive) && !state.draft;
  useLayoutEffect(() => {
    const request = crownCollectionRequest.current;
    if (!request || tab !== 'athlete' || routeRequest.current!=='athlete') return;
    crownCollectionRequest.current = undefined;
    if (athleteTab !== 'equipment' || !canOpenCrownCollection || state.tour?.active ||
        request.career !== state.athlete.createdAtMs || request.seq !== state.matchSeq) return;
    revealGearCollection(routeContent.current, request.keyboard);
  }, [tab, athleteTab, canOpenCrownCollection, state.tour?.active, state.athlete.createdAtMs, state.matchSeq]);

  const openArenaSetup=(target:NonNullable<ReturnType<typeof activeArenaTourResume>>,keyboard:boolean)=>{
    chooseMatchday(target.choice);
    setPlan(target.plan);
    setCourtSide(undefined);
    goFromControl('matchday',keyboard);
    // Career World: the round and its plan are already chosen, so Match opens at the top with Play in sight.
    setOpenArena(target.kind==='cup'&&!incremental?.inc.world);
  };
  const resumeActiveArenaTour=(keyboard:boolean)=>{
    if(disabled||pendingPlay||quickBusy.current||problemText||onReopen||state.draft)return;
    const target=activeArenaTourResume(state,intent?.arenaEvent,plan);
    if(target)openArenaSetup(target,keyboard);
  };
  const openArenaDrawer = (keyboard: boolean) => {
    goFromControl('matchday', keyboard);
    setOpenArena(true);
  };
  const [clubExhibition, setClubExhibition] = useState<{
    loaded: LoadedSetup; plan: MatchPlan; rivalChoices: boolean; career: number; seq: number; opener: HTMLButtonElement; keyboard: boolean;
  }>();
  const exhibitionReturn = useRef<{ opener: HTMLButtonElement; keyboard: boolean } | undefined>(undefined);
  const exhibitionQuery = location.search;
  const veteranExhibition=veteranClubCareer(state,location.pathname,location.hostname,exhibitionQuery);
  const exhibitionAvailable = clubhouse && playtest && living && integrity && livingV05 &&
    Boolean(convergence) && mayNavigateJournal && !state.draft && !state.tour?.active &&
    tab === 'career' && clubExhibitionEnabled(exhibitionQuery);
  const friendlyPairs = manualServiceCareerV1 === 6 && clubhouse && playtest && living && integrity && convergence && mayNavigateJournal && !openArena && !competitionActive &&
    tab === 'matchday' ? quickMatchPairs(state) : [];
  const exhibitionActive = (clubExhibition?.loaded.quickMatchV1 === 1 ? friendlyPairs.length > 0 : exhibitionAvailable) && clubExhibition?.career === state.athlete.createdAtMs &&
    clubExhibition.seq === state.matchSeq ? clubExhibition : undefined;
  useLayoutEffect(() => {
    if (clubExhibition && !exhibitionActive) setClubExhibition(undefined);
    if (clubExhibition || !exhibitionReturn.current) return;
    const { opener, keyboard } = exhibitionReturn.current;
    exhibitionReturn.current = undefined;
    if (!opener.isConnected) return;
    opener.scrollIntoView({ block: 'center', behavior: 'instant' });
    if (keyboard) opener.focus({ preventScroll: true });
  }, [clubExhibition, exhibitionActive]);
  const universeAvailable = livingUniverseEnabled(location.pathname, new URLSearchParams(location.search),
    playtest && Boolean(convergence) && Boolean(livingV05) && living && truthUi);
  const universeContext = universeAvailable ? deriveUniverseContext(state, ru) : undefined;
  const journalSchool = clubhouse && mayNavigateJournal && universeContext?.journal.canOpen && state.cleared > 0
    ? getUniverseStory(ru ? 'ru' : 'en').schools.find(s => universeContext.schoolProgress.some(p => p.id === s.id && p.status === 'current'))
    : undefined;
  const journalMatchday = matchdayIntent === undefined ? next : matchdayIntent;
  const journalOrdinaryRival = journalMatchday?.live && !journalMatchday.champion && !journalMatchday.arenaEvent &&
    journalMatchday.ordinaryName === journalMatchday.rivalName &&
    pairsOf(state, state.cleared).some(pair => pair.name === journalMatchday.rivalName)
    ? journalMatchday.rivalName : undefined;
  const journalCrownRival = careerEvolution && integratedRpg && postCrownLive
    ? postCrownJournalRival(state, journalMatchday) : undefined;
  const earnedJournal = {
    restoredCanon: livingV05,
    careerNotes,
    postCrownOrdinaryRival: journalCrownRival,
    onOpenNext: clubhouse && livingV05 && mayNavigateJournal && !state.draft && !state.tour?.active &&
      ((journalMatchday?.live && !journalMatchday.arenaEvent) || journalCrownRival) ? openMatchday : undefined,
    onOpenArena: clubhouse && livingV05 && mayNavigateJournal && livingArenaAvailable(state) ? openArenaDrawer : undefined,
    onOpenSofia: livingV05 && careerNotes && (clubhouse ? mayNavigateJournal : !disabled && !onReopen)
      ? (keyboard: boolean) => {
        sofiaDestination.current = {keyboard};
        goFromControl('athlete', keyboard, 'partner');
      } : undefined,
  };

  function openLivingJournal() {
    journalReturnFocus.current = undefined;
    journalFocus.current = true;
    setJournalRequest(undefined);
    setStoryOpen(true);
    go('career');
  }

  async function equipReward(id: ModelId) {
    const slot = archiveModel(id).slot;
    const pending = onDevelop(s => (s.archive ? equipArchiveModel(s, id, s.archive.revision) : s));
    if (integrity && (await pending)?.archive?.equipped[slot] !== id) return;
    onDismissReward();
    setFocusSlot(slot);
    go('athlete', 'equipment');
  }

  // The authority publishes only committed snapshots. A rejected write must never look worn.
  const [equipping, setEquipping] = useState<ModelId>();
  const [failedSeq, setFailedSeq] = useState<number>();
  const resultB = playtest && integrity && beta;
  const resultBusy = Boolean(equipping) || disabled;
  const changeoverTarget = !resultBusy && !pendingPlay
    ? rewardInfo?.won ? winDevelopment
      : lossSetupReview?.development === 'live' && !lossSetupReview.champion ? lossSetupReview : undefined
    : undefined;
  const verifiedChangeover = changeoverTarget ? readSettledChangeover?.(state) : undefined;
  const trialResultIntent = preparedIntent ?? (rewardInfo?.won ? next : rewardInfo &&
    matchIntent(state,{kind:'ordinary',name:rewardInfo.rival}));
  const [pairedOnResult,setPairedOnResult] = useState<{seq:number;id:string}>();
  const trialTarget = modal && clubhouse && preparationNamespace && developmentPreparationEnabled &&
    !disabled && !pendingPlay && !resultBusy && !problemText && !onReopen
    ? trialResultTarget(state,signedTrialResult?.fact,rewardInfo,trialResultIntent,plan,courtSideEnabled ? courtSide : undefined) : undefined;

  async function inlineEquip(id: ModelId) {
    if (resultBusy || state.draft || blockedReceipt) return;
    setEquipping(id);
    setFailedSeq(undefined);
    try {
      const committed = await onDevelop(equipFromReceipt(state, id));
      if (committed?.archive?.equipped[archiveModel(id).slot] !== id) setFailedSeq(state.matchSeq);
    } catch {
      setFailedSeq(state.matchSeq);
    } finally {
      setEquipping(undefined);
    }
  }

  const [drillOpen, setDrillOpen] = useState(false);
  const [practiceReturn, setPracticeReturn] = useState<PreparationTarget>();
  useEffect(() => {
    if (!drillOpen) setPracticeReturn(undefined);
  }, [drillOpen]);
  const [focusAxis, setFocusAxis] = useState<PrimaryAxisId | 'endurance'>();
  const [trainingFocusRequest, setTrainingFocusRequest] = useState<TrainingFocusRequest>();
  const [elementGoalReview,setElementGoalReview]=useState<{axis:PrimaryAxisId;keyboard:boolean}>();
  useEffect(()=>{
    if (!elementGoalReview || tab!=='athlete' || athleteTab!=='training') return;
    const frame=requestAnimationFrame(()=>{
      const row=document.querySelector<HTMLElement>(`[data-testid="wx-element-${elementGoalReview.axis}"]`);
      row?.scrollIntoView({block:'nearest'});
      if (elementGoalReview.keyboard) row?.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus({preventScroll:true});
      setElementGoalReview(undefined);
    });
    return ()=>cancelAnimationFrame(frame);
  },[elementGoalReview,tab,athleteTab]);
  const focusFromHomeDrill = useRef(false);
  useEffect(() => {
    if (!focusFromHomeDrill.current || tab !== 'athlete' || athleteTab !== 'training' || !focusAxis) return;
    focusFromHomeDrill.current = false;
    const target = focusAxis === 'endurance' ? 'earth-training-heading' : `wx-axis-${focusAxis}`;
    const control = document.querySelector<HTMLElement>(`[data-testid="${target}"]`);
    control?.scrollIntoView({block:'center', behavior:'instant'});
    control?.focus({preventScroll:true});
  }, [tab, athleteTab, focusAxis]);
  const contextualDrill = resultB && Boolean(state.development) && !state.training;
  const premiumAthlete = premium2;
  const completeRpg = premiumAthlete && new URLSearchParams(location.search).get('complete') === '1';
  const openSchoolTraining = (schoolAxis: PrimaryAxisId | 'endurance', keyboard = false) => {
    const coachAxis = state.development?.home || (completeRpg && convergence?.earth !== undefined)
      ? undefined : state.development?.coach?.axis;
    const axis = coachAxis ?? schoolAxis;
    if (axis !== 'endurance' || completeRpg) setFocusAxis(axis);
    goFromControl('athlete', keyboard, 'training');
  };
  const homeTechniqueRequest = useRef<'angle' | 'rush' | undefined>(undefined);
  function revealAthleteTechnique(allowDisabled = false, target: 'angle' | 'rush' = 'angle') {
    const control = routeContent.current?.querySelector<HTMLButtonElement>(target === 'rush' ? '[data-testid="convergence-net-rush"]' : '[data-testid="convergence-angle"]');
    const technique = control?.closest('details');
    const attributes = technique?.parentElement?.closest<HTMLDetailsElement>('details.em2-progression');
    if (!control || (!allowDisabled && control.disabled) || !technique || !attributes) return false;
    attributes.open = true;
    technique.open = true;
    const focus = control.disabled ? technique.querySelector<HTMLElement>('summary') : control;
    focus?.scrollIntoView({ block: 'center', behavior: 'instant' });
    focus?.focus({ preventScroll: true });
    return true;
  }
  function revealAthletePoint(axis: Axis) {
    const control = routeContent.current?.querySelector<HTMLButtonElement>(`[data-testid="convergence-allocate-${axis}"]`);
    const attributes = control?.closest<HTMLDetailsElement>('details.em2-progression');
    if (!control || control.disabled || !attributes) return false;
    attributes.open = true;
    control.scrollIntoView({ block: 'center', behavior: 'instant' });
    control.focus({ preventScroll: true });
    return true;
  }
  useEffect(() => {
    const technique = homeTechniqueRequest.current;
    if (!technique || tab !== 'athlete' || routeRequest.current!=='athlete') return;
    homeTechniqueRequest.current = undefined;
    if (athleteTab !== 'training' || modal || onReopen || problemText || pendingPlay) return;
    revealAthleteTechnique(false, technique);
  }, [tab, athleteTab, modal, onReopen, problemText, pendingPlay]);
  const openAllocationFromResult = useRef(false);
  const resultFocus = useRef<'attributes' | 'training' | 'cases' | undefined>(undefined);
  const [caseDetour,setCaseDetour]=useState<PreparationTarget>();
  useEffect(() => {
    if (modal || onReopen || !resultFocus.current) return;
    const target = resultFocus.current === 'attributes' && tab === 'athlete'
      ? '[data-testid="wx-athlete-progression"]'
      : resultFocus.current === 'training' && tab === 'home' && !drillOpen
        ? '[data-testid="wx-train-anchor"]'
        : resultFocus.current === 'cases' && tab==='athlete' && athleteTab==='equipment' ? '[data-testid="wx-cases"]' : undefined;
    if (!target) return;
    resultFocus.current = undefined;
    const control = document.querySelector<HTMLElement>(target);
    control?.scrollIntoView({ block: 'center', behavior: 'instant' });
    control?.focus({ preventScroll: true });
  }, [modal, onReopen, tab, athleteTab, drillOpen]);
  const activeElement=elementTrainingV1 ? elementSessionAxis(convergence?.earthSessionId) : undefined;
  const earthRemaining=activeElement ? undefined : convergence?.earth;
  const earthDrill = !activeElement && clubhouse && completeRpg && nextTrainingUx && incremental?.inc.version === INC_VERSION_V2 && convergence
    ? { rpg: convergence.rpg, sessionId: convergence.earthSessionId } : undefined;
  const receipt = useDrillReceipt(state, contextualDrill, incremental?.curve, earthDrill);
  const trialRivals = deltaFrontier(state).ordinaryRivals;
  const trialRival = trialRivals[state.matchSeq % trialRivals.length];
  const trialChoice: MatchChoice | undefined = trialRival && { kind: 'ordinary', name: trialRival.name };
  const trialIntent = trialChoice && continuousCareerRoutes && integrity && closure && !disabled &&
    !state.draft && !state.tour?.active && state.trialPartner ? matchIntent(state, trialChoice) : null;
  // Quick remains an ordinary trial after Crown; only project the existing
  // Matchday capability, never start a match from the partner card.
  const clubhouseV2 = incremental?.inc.version === INC_VERSION_V2 && clubhouse;
  // Unified Closed Alpha only: return summary, trophy shelf and career horizon on Home (presentation, no new rules).
  const [unifiedLife] = useState(() => typeof location !== 'undefined' &&
    unifiedAlphaEnabled(location.pathname, location.hostname, new URLSearchParams(location.search)));
  const homeLife = unifiedLife && clubhouseV2 && Boolean(convergence);
  const activeArenaHomeReadOnly = Boolean(state.tour?.active && state.archive?.upgradeTargetV1===2 &&
    typeof location!=='undefined' && premiumSport4Enabled(new URLSearchParams(location.search)));
  /** Career World TEST: an open Arena tour keeps goals, money, training and the story usable. Only techniques, the racket choice,
   * the rebuild and other competitions wait for its end, as the career rules ask. */
  const tourShut = Boolean(state.tour?.active) && !incremental?.inc.world;
  // Career World: a won case stays closed until the player opens it, at the result, at home or in Gear.
  const { sealed, open: unseal } = useSealedCases(state, Boolean(incremental?.inc.world)), [unboxed, setUnboxed] = useState<ArchiveCase>();
  const known = useMemo(() => veiled(state, sealed), [state, sealed]);
  const returning = useReturnSummary(homeLife, state.roadV1?.field ? known : state, convergence?.rpg, incremental?.inc);
  // A receipt can project the latest ordinary exhibition while its modal is visible.
  // Only navigation (not projection) requires the receipt to be dismissed.
  const fixedVeteran=fixedVeteranReturn({state,record:liveRecord,credit:convergence?.rpg.earnedSets.at(-1),
    access:rankedCup?.regionalAccess,last:rankedCup?.view.last,
    blocked:!clubRevisitEnabled||!postCrownLive||Boolean(competitionActive||crownSeries?.book?.active||onReopen||problemText||competitionDisabled)});
  const homeVeteranProgress = homeLife && incremental && revisitAvailable() && !disabled && !pendingPlay && !matchdayKitSaving
    ? clubRevisitProgress(state,clubRevisitWins) : undefined;
  const resultVeteranProgress = clubRevisitEnabled && !problemText && !onReopen && !state.draft && !pendingPlay
    ? clubRevisitResultProgress(state,clubRevisitWins,liveRecord,convergence?.rpg.earnedSets.at(-1),rewardInfo) : undefined;
  const veteranPlayed = resultVeteranProgress && liveRecord?.setup.clubRevisitV1
    ? veteranRematchScoutingRecord(state,liveRecord.setup.clubRevisitV1.club,liveRecord.setup.rivalName,liveRecord,convergence?.rpg.earnedSets.at(-1))
      ?? (fixedVeteran?.type==='exhibition'?fixedVeteran.record:undefined)
    : undefined;
  const prepareVeteranRematch = (keyboard:boolean) => {
    const record=veteranPlayed;
    const club=record?.setup.clubRevisitV1?.club;
    if (!record || club===undefined || resultBusy || pendingPlay || quickBusy.current || matchdayKitWrite.current ||
      !canPrepareClubRevisit(state,club,record.setup.rivalName)) return;
    setChoice(undefined);
    setOpenArena(false);
    setVeteranPick({club,rival:record.setup.rivalName,career:state.athlete.createdAtMs,seq:state.matchSeq,
      plan:veteranRematchPlan(record), side:courtSideEnabled?record.setup.courtSideV1:undefined});
    setVeteranPickerOpen(true);
    onDismissReward(state);
    goFromControl('matchday',keyboard);
  };
  const selectVeteranGoal = (pair:{club:number;rival:string},keyboard:boolean,fromResult=false) => {
    const current = fromResult ? resultVeteranProgress : revisitAvailable() ? clubRevisitProgress(state,clubRevisitWins) : undefined;
    if (fromResult) {
      const next = nextClubRevisit(current);
      if (!next || next.club!==pair.club || next.rival!==pair.rival) return;
    }
    if (!current || disabled || pendingPlay ||
      quickBusy.current || matchdayKitWrite.current || resultBusy || !canPrepareClubRevisit(state,pair.club,pair.rival)) return;
    setChoice(undefined);
    setOpenArena(false);
    setVeteranPick({club:pair.club,rival:pair.rival,career:state.athlete.createdAtMs,seq:state.matchSeq,plan,side:courtSideEnabled?courtSide:undefined});
    setVeteranPickerOpen(true);
    if (fromResult) onDismissReward(state);
    goFromControl('matchday',keyboard);
  };
  const homeLifeRoutes: HorizonRoutes = {
    veteran: homeVeteranProgress ? (pair,keyboard) => selectVeteranGoal(pair,keyboard) : undefined,
    match: keyboard => openMatchday(keyboard), athlete: keyboard => goFromControl('athlete', keyboard, 'training'),
    gear: keyboard => goFromControl('athlete', keyboard, 'equipment'), career: keyboard => goFromControl('career', keyboard),
    home: keyboard => openHomeUpgrades(keyboard), buy: (id, track, keyboard) => openHomePurchase(id, track, keyboard), cup: keyboard => browseRanked(keyboard, 'cup'), partner: keyboard => goFromControl('athlete', keyboard, 'partner'),
    arena:(mode,keyboard)=>mode==='resume'?resumeActiveArenaTour(keyboard):openArenaDrawer(keyboard),
    earnedCase: () => { if (!worldBlocked && !resultBusy && sealed[0] && !state.draft) openOne(sealed[0]); },
    gearSlot:(slot,keyboard)=>{setFocusSlot(slot);goFromControl('athlete',keyboard,'equipment');},
    // Same as the Career cup cards: preselect a lawful opponent or cup on Matchday; the match starts only from there.
    choose: (pick, keyboard) => {
      if(pick.kind==='call' && (calledIntent || listOffer) && !state.draft){chooseMatchday(pick);goFromControl('matchday',keyboard);return;}
      if (state.tour?.active && !tourShut) { openMatchday(keyboard); return; }
      if (state.draft || state.tour?.active || !matchIntent(state, pick)) return;
      chooseMatchday(pick);
      goFromControl('matchday', keyboard);
    },
    ...(incremental?.inc.world ? { tier: (tier, keyboard) => { if (competitionActive) goFromControl('matchday', keyboard); else browseRanked(keyboard, tier); }, panel: (panel, keyboard) => {
      if (state.livingV1 && panel === 'drill') { openLivingTraining(); return; }
      if (panel === 'drill' && (convergence?.earth !== undefined || state.development?.coach || state.training)) { goFromControl('athlete', keyboard, 'training'); return; }
      goFromControl('home', keyboard);
      afterRoute('home', () => { const card = document.querySelector<HTMLElement>(`[data-testid="${panel === 'spend' ? 'cw-spend' : 'cw-drills'}"]`); if (card) { unfold(card); card.scrollIntoView({ block: 'center' }); } });
    } } : {}),
  };
  const worldBlocked = disabled || pendingPlay || Boolean(onReopen || problemText);
  /** One condition of a lesson or one advice after a defeat. Every branch is an action the career already has; none starts a match. */
  /** Living Home TEST: the one training sheet, over whatever screen the player is on. */
  function openLivingTraining() { closeSheets(); openSheet(document.querySelector('[data-testid="living-training"]')); }
  function applyWorldFix(fix: Fix, keyboard: boolean) {
    if (worldBlocked || quickBusy.current || matchdayKitWrite.current || state.draft) return;
    if (fix.do === 'drill') {
      if (state.livingV1) { openLivingTraining(); return; }
      void incremental?.act?.({ op: 'world-drill', drill: [fix.axis, 0] });
      return;
    }
    if (fix.do === 'practice') {
      if (competitionActive || state.tour?.active) return;
      setOrdinaryInstead(true);
      goFromControl('matchday', keyboard);
      afterRoute('matchday', () => { document.querySelector<HTMLButtonElement>('[data-testid="cw-practice-open"]')?.click(); });
      return;
    }
    if (fix.do === 'partner') { if (fix.met) void onDevelop(s => switchDeltaPartner(s, fix.id)); else goFromControl('athlete', keyboard, 'partner'); return; }
    if (fix.do === 'plan') { selectMatchdayPlan(fix.plan); setVeteranPick(pick => pick && { ...pick, plan: fix.plan }); return; }
    if (fix.do === 'side') { selectMatchdaySide(fix.side); setVeteranPick(pick => pick && { ...pick, side: fix.side }); return; }
    if (fix.do === 'choose') { homeLifeRoutes.choose?.(fix.choice, keyboard); return; }
    if (fix.do === 'revisit' && revisitAvailable()) { setChoice(undefined); setOpenArena(false); goFromControl('matchday', keyboard); setVeteranPickerOpen(true); return; }
    browseRanked(keyboard, 'all');
  }
  /** Opens Matchday on the right pair with the asked plan and side already picked. */
  function prepareWorldSet(fixes: readonly Fix[], keyboard: boolean) {
    const place = fixes.find(f => f.do === 'choose' || f.do === 'revisit' || f.do === 'cups') ?? fixes.find(f => f.do === 'partner' && !f.met), plan = fixes.find(f => f.do === 'plan'), side = fixes.find(f => f.do === 'side');
    if (place) applyWorldFix(place, keyboard); else goFromControl('matchday', keyboard);
    if (plan?.do === 'plan') { optedInToLocalSetup.current = true; setPlan(plan.plan); }
    if (side?.do === 'side' && courtSideEnabled) setCourtSide(side.side);
  }
  // Living Home trial: new training equipment waits in a box at home until the player opens it.
  const delivery = useDelivery(state, state.livingV1 && incremental?.inc);
  const lastCase = showReward ? earnedCaseForLastSet(state) : undefined, wonNow = lastCase && sealed.includes(lastCase) ? lastCase : undefined;
  const openOne = (one: ArchiveCase) => { unseal(one); setUnboxed(one); };
  // Opening is an optional presentation of an already-settled case. Keep the
  // exact receipt across an equip update that may replace the saved object.
  const unboxedReceipt = unboxed?.kind === 'daily' ? state.archive?.cases.find(c => c.kind === 'daily' && c.seq === unboxed.seq) : unboxed?.kind === 'earned'
    ? state.archive?.cases.find(c => c.kind === 'earned' && c.seq === unboxed.seq && c.milestone === unboxed.milestone)
    : undefined;
  /** One level of one item, only from copies the player has already seen, and only for the save the button was drawn from. */
  const upgradeItem: ClaimManualMerge | undefined = state.archive?.manualMergeV1 && onManualMerge && !disabled && !worldBlocked && !state.draft ? async (id, revision, level) => {
    const p = state.archive!, now = manualMergeProgress(p, id, p.cases.filter(c => !sealed.includes(c)));
    if (p.revision !== revision || !now.ready || now.level !== level) return false;
    const after = (await onManualMerge(id, level, revision))?.archive;
    return Boolean(after && manualMergeProgress(after, id).level === level + 1);
  } : undefined;
  // An upgrade by hand waits for the player's own press, so the Athlete tab says one is there. Seen copies only, and only while the claim is open.
  const pinRarityTarget = (state.archive?.rarityPoolV1===3||(state.archive?.rarityPoolV1===4||(state.archive?.rarityPoolV1===5||(state.archive?.rarityPoolV1===6||state.archive?.rarityPoolV1===7))))&&onRarityTarget&&!disabled&&!worldBlocked&&!state.draft ? async(id:ModelId|null)=>{
    const p=state.archive!;
    if(id!==null&&!p.cases.filter(c=>!sealed.includes(c)).some(c=>c.draws.some(d=>d.id===id)))return false;
    return (await onRarityTarget(id,p.revision))?.archive?.rarityTargetV1?.target===id;
  }:undefined;
  const dockUpgrades = careerWorldPage() && upgradeItem && !state.draft && !state.tour?.active && !state.trialPartner
    ? visibleManualMergeCount(state.archive, state.archive?.cases.filter(c => !sealed.includes(c))) : 0;
  const caseRow = !showReward && sealed.length > 0 && !state.draft ? <CaseRow count={sealed.length} disabled={worldBlocked} onOpen={() => openOne(sealed[0]!)} /> : undefined;
  const worldCareer = incremental?.inc.world ? careerGoals(state, convergence?.rpg, incremental.inc, homeVeteranProgress, Boolean(rankedWorldContext), reputationCups, false,!ru&&worldSeason?{season:worldSeason,plan,waitingCases:sealed.length,allowVeteran:Boolean(homeVeteranProgress),listOffer,callOffer:matchdayIntent}:undefined) : undefined;
  const worldNext = worldCareer?.goals[0];
  const homeActivityNext = state.roadV1?.field && incremental?.inc.world
    ? alphaHomeGoals(known,careerGoals(known,convergence?.rpg,incremental.inc,homeVeteranProgress,Boolean(rankedWorldContext),reputationCups)).goals[0]
    : worldNext;
  // The Home ticket already names a list pair or a Crown caller. Show only the useful mastery goal
  // here; the world trail below it has the complete round and challenge counts.
  const worldGoalLine = worldNext?.id==='world-list-between' ? undefined
    : worldNext?.id==='world-list-next' ? `Goal: ${worldNext.brings?.[0] ?? 'World rivals mastery'}`
    : worldNext && `Goal: ${worldNext.title[0]}${worldNext.need > 1 && worldNext.need <= 100 && !/\d\/\d/.test(worldNext.title[0]) ? ` · ${worldNext.have}/${worldNext.need}` : ''}`;
  // Career World: which sections this career has met, the chapter it is living and the scene being watched.
  // A section that opened with the last set is told first; one the player has passed by for a while may wait.
  const openNow = opening(state, incremental?.inc, convergence?.rpg), openBefore = opening({ ...state, matchSeq: state.matchSeq - 1 }, incremental?.inc, convergence?.rpg);
  const justOpened = openNow.fresh.filter(f => !openBefore.has(f.id)), worldOpening = justOpened.length ? { ...openNow, fresh: [...justOpened, ...openNow.fresh.filter(f => !justOpened.includes(f))] } : openNow;
  const sectionOpen = (id: Feature) => worldOpening.has(id) || visitedSections.includes(id);
  const worldChapter = incremental?.inc.world && worldCareer?.sources ? chapterQuests({ ...worldCareer.sources, seen: known, ...(reputationCups ? { cups: reputationCups } : {}) }) : undefined;
  /** Scenes not watched yet. Home offers any of them; Result only what this very set has opened. */
  const worldPeople = incremental?.inc.world ? peopleOf(state, incremental.inc.world) : [], waiting = unwatched(worldPeople, incremental?.inc.world?.guide?.seen);
  const alphaChapterCount=alphaStoryCount(state,ratingView?.ledger,reputationCups,ru);
  const alphaNarrative=alphaChapterCount!==undefined, mainQuest=alphaMainQuest(state,ratingView?.ledger,reputationCups,ru);
  const newChapter = alphaChapterCount!==undefined ? alphaStoryNext(alphaChapterCount,storySeen) : worldChapter && storySeen <= worldChapter.id ? worldChapter.id : undefined;
  const alphaStoryChapter=alphaChapterCount===undefined?undefined:newChapter??alphaChapterCount-1;
  const resultScene = newChapter ?? waiting.find(id => { const at = personScene(id)!; return worldPeople.some(p => p.person.id === at[0] && p.person.by !== 'lessons' && p.have === p.person.needs[at[1] - 1]); });
  // A brand-new career begins with the raffle: once, before anything was played, and it can be skipped at any line.
  const raffle = tab === 'home' && !modal && !worldBlocked && !state.draft && state.matchSeq === 0 && worldChapter?.id === 0 && storySeen === 0;
  /** Before the first line of the story the player says who they are. A career that has been played keeps its look and can change it in the profile. */
  const [heroEdit, setHeroEdit] = useState(false);
  const heroIntro = raffle && Boolean(displayNameScope) && !heroLook.chosen;
  // Only the prologue opens on its own. Later scenes wait for the player to open the story.
  const nextPage = pageToTell(worldChapter?.id, storySeen, state.matchSeq);
  const told = (tab === 'home' || tab === 'matchday') && !modal && !worldBlocked && !state.draft && !heroIntro && !unboxed ? nextPage : undefined;
  useEffect(() => { if (told !== undefined) setWorldScene(at => at ?? told); }, [told]);
  // No clean-up: the career leaves the screen while a set is played, and that is when the stands are drawn.
  useEffect(() => { bringDucks(storySeen >= 8); }, [storySeen]);
  const fame = incremental?.inc.world ? fameLevel(state.cleared, rankOf(incremental.inc)) : 0;
  const lessonOn = incremental?.inc.world?.active, lessonMarks = lessonOn?.marks.length ?? 0, lessonId = lessonOn?.id;
  useEffect(() => { const row = lessonById(lessonId);
    bringLesson(row && { id: row.id, title: row.title[0], face: clubMentor(row.mentor, false)?.face.src, marks: lessonMarks, need: row.need }); }, [lessonId, lessonMarks]);
  const mateWorld = incremental?.inc.world, pairSets = state.athlete.story.pairHistory;
  useEffect(() => { bringMates(mateWorld && { world: mateWorld, rivalIdentityV1: state.rivalIdentityV1, together: Object.fromEntries(Object.entries(pairSets ?? {}).map(([id, p]) => [id, p?.played ?? 0]))}); }, [mateWorld, pairSets, state.rivalIdentityV1]);
  useEffect(() => { bringGrown(mateWorld?.grown); }, [mateWorld]);
  const fameName = athleteName.value || state.athlete.athleteName;
  // Kept while the court is open, where this view is gone; the next career sets its own.
  useEffect(() => { bringFans(fame ? { name: fameName, level: fame } : undefined); }, [fame, fameName]);
  const ownTitles = incremental?.inc.world && cabinetTitleIds(state, reputationCups?.titles, incremental.inc.world.titles).join(), lastTitleSet = !usesTitleSeries(state) || state.world?.series.won === 1;
  const division = reputationCups?.division, lastDivisionSet = division?.div && division.need - division.have === 1 ? division.div : undefined;
  // Which wins would bring a new title: the hall celebrates it on court, before the result is opened.
  useEffect(() => { bringTitles(ownTitles === undefined ? undefined : { cleared: state.cleared, ids: ownTitles.split(','), last: lastTitleSet, ...(lastDivisionSet ? { league: lastDivisionSet } : {}) }); }, [ownTitles, state.cleared, lastTitleSet, lastDivisionSet]);
  const closeScene = (id: SceneId) => {
    const person = personScene(id), mark = person && sceneMark(...person);
    if (typeof id === 'number') { if (id + 1 > storySeen) rememberStory(id + 1); }
    else if (mark && !incremental?.inc.world?.guide?.seen?.includes(mark)) void incremental?.act?.({ op: 'world-guide', note: { seen: mark } });
    setWorldScene(undefined);
  };
  const openBoard = (page: BoardTab, keyboard: boolean) => {
    setBoardTab(page); goFromControl('career', keyboard);
    afterRoute('career', () => { const board = document.querySelector<HTMLElement>('[data-testid="cw-story-shelf"]'); if (board) { unfold(board); board.scrollIntoView({ block: 'start' }); } });
  };
  const openAwards = (keyboard: boolean) => openBoard('feats', keyboard);
  const noteSection = (id: Feature) => { if (worldOpening.fresh.some(f => f.id === id)) void incremental?.act?.({ op: 'world-guide', note: { seen: id } }); };
  const lookAtSection = (id: Feature, keyboard: boolean) => {
    noteSection(id);
    if (id === 'gear' || id === 'talents' || id === 'partner') { goFromControl('athlete', keyboard, id === 'gear' ? 'equipment' : id); return; }
    if (id === 'practice') { applyWorldFix({ do: 'practice' } as Fix, keyboard); return; }
    if (id === 'tasks') { goFromControl('home', keyboard); afterRoute('home', () => openSheet(document.querySelector('[data-testid="cw-tasks-sheet"]'))); return; }
    const card = ({ mentors: 'cw-mentors', pairs: 'cw-career-pairs', invest: 'cw-spend', goals: 'career-horizon', clips: 'cw-home-gym' } as const)[id];
    goFromControl(id === 'mentors' || id === 'pairs' ? 'career' : 'home', keyboard);
    afterRoute(id === 'mentors' || id === 'pairs' ? 'career' : 'home', () => { const node = document.querySelector<HTMLElement>(`[data-testid="${card}"]`); if (!node) return; unfold(node); if (node instanceof HTMLDetailsElement) node.open = true; node.scrollIntoView({ block: 'center' }); });
  };
  /** A step of the chapter opens the place it is done in; a lesson opens its own mentor. */
  const starWorld = incremental?.inc.world;
  // Which of two namesakes a screen is about (rivalIdentity.ts). Every other pair, and every other career, keeps its plain name.
  const facingKey = (name: string) => rivalKey(state, name, currentVeteranPick()?.rival === name ? undefined : state.draft?.rivalName === name ? worldIdOf(state.draft) : matchdayIntent?.rivalName === name ? matchdayIntent.call?.id : undefined);
  const facingWorld = (name: string) => starWorld && seenWorld(starWorld, name, facingKey(name));
  const facingMemory = (name: string) => { const world = facingWorld(name); return world && Object.hasOwn(world.rivals, name) ? world.rivals[name] : undefined; };
  const rivalStars = starWorld && ((rival: string) => <RivalStars memory={facingMemory(rival)} />);
  const groundCard = starWorld && ((rival: string, ground: Ground) => <GroundStrip ground={ground} rival={rival} memory={facingMemory(rival)} />);
  const eventWorld = starWorld && eventNow && seenWorld(starWorld, eventNow.next, rivalKey(state, eventNow.next, cupActive ? cupActive.next.rivalId : rankedActive?.next.id));
  const [livingSuggestedAxis, setLivingSuggestedAxis] = useState<LivingAxis>();
  const eventControls=cupActive?rankedCup:rankedCompetition;
  const eventRead = eventNow && !ru ? (() => {
    const worldStyle = cupActive?.next.worldProfile?.style;
    const mem = eventWorld && Object.hasOwn(eventWorld.rivals, eventNow.next) ? eventWorld.rivals[eventNow.next] : undefined;
    return {
      scout: planMatchupRead(eventNow.next, plan, mem, worldStyle),
      readiness: state.archive ? seasonEventReadiness(state, convergence?.rpg, eventNow.id, eventNow.division) : undefined,
    };
  })() : undefined;
  const eventSet=eventNow&&eventControls&&<EventSet event={eventNow} journey={alphaWorldJourney} you={athleteName.value||state.athlete.athleteName} partner={state.athlete.selectedPartnerId} plan={plan} onPlan={setPlan} t={t}
    records={eventWorld?planRecord(eventWorld,eventNow.next):undefined} ground={eventWorld&&<GroundStrip ground={CUP_HOME[eventNow.id]} rival={eventNow.next} memory={Object.hasOwn(eventWorld.rivals,eventNow.next)?eventWorld.rivals[eventNow.next]:undefined}/>}
    about={<div className="cw-event-facts">{eventRead?.readiness && <p className="cw-event-readiness" data-testid="cw-event-sheet-readiness" data-band={eventRead.readiness.band}><strong>{eventRead.readiness.label}</strong><small>{eventRead.readiness.detail}</small></p>}{eventRead?.scout && <p className="x2-small cw-event-scout" data-testid="cw-event-scout">{[eventRead.scout.tendency?.label, eventRead.scout.fitNote, eventRead.scout.historyNote ?? 'No fixed-plan history vs them yet'].filter(Boolean).join(' · ')}</p>}<RivalHabits rival={eventNow.next} ru={false}/><RankedTacticsBrief rival={eventNow.next} profile={cupActive?.next.worldProfile} plan={plan} t={t}/>{rankedCup?.careerState&&<EventRecord state={rankedCup.careerState} cup={cupActive} league={rankedActive} t={t}/>}</div>}
    resume={eventControls.resume} pending={pendingPlay} disabled={competitionDisabled} canLeave={eventControls.canAbandon}
    onPlay={keyboard=>{if(cupActive&&rankedCup)void playCompetition(rankedCup,cupActive.ordinal,cupActive.playerLegs.length as 0|1,keyboard);else if(rankedActive&&rankedCompetition)void playCompetition(rankedCompetition,rankedActive.ordinal,rankedActive.played as 0|1,keyboard);}}
    onLeave={async keyboard=>{const ordinal=cupActive?.ordinal??rankedActive?.ordinal;if(ordinal===undefined||!eventControls.canAbandon||competitionDisabled)return;if(await eventControls.abandon(ordinal))goFromControl('home',keyboard);}}/>;
  /** "Play a set with Sofia" opens that set: with the pair already formed, or as the one trial set a new partner plays first. */
  const playWith = async (id: string, keyboard: boolean) => {
    const paired = state.athlete.selectedPartnerId === id, met = (state.athlete.story.pairHistory?.[id]?.played ?? 0) > 0;
    if (competitionActive || state.draft || state.tour?.active || !trialChoice || !paired && (met || !state.cleared || !careerPartnerEligible(state, id))) { goFromControl('athlete', keyboard, 'partner'); return; }
    if (!paired && state.trialPartner !== id && !await onDevelop(s => inviteDeltaTrial(s, id))) return;
    chooseMatchday(trialChoice);
    goFromControl('matchday', keyboard);
  };
  const sponsorChallenge=contractChallenge(state,incremental?.inc);
  const trialDoor=nextPartnerTrial(state,incremental?.inc);
  const sponsorDoor=sectionOpen('goals') && dealsOpen(state) && !incremental?.inc.world?.deals?.now && (incremental?.inc.world?.deals?.round??0)===0;
  const homeChampionDoors=!worldBlocked&&!competitionDisabled&&!competitionActive&&!state.draft&&!state.tour?.active && Boolean(incremental?.inc.world)
    ? { ...(trialDoor&&trialChoice?{[trialDoor==='partner_lucas'?'lucas':'sofia']:(keyboard:boolean)=>void playWith(trialDoor,keyboard)}:{}), ...(sponsorDoor?{sponsor:true}:{}), ...(sectionOpen('goals')&&sponsorChallenge?{challenge:sponsorChallenge}:{}) } : undefined;
  const followStep = (goal: HorizonGoal, keyboard: boolean) => { const mate = stepPartner(goal.id);
    return goal.id.startsWith('quest-lesson') ? lookAtSection('mentors', keyboard) : mate ? void playWith(mate, keyboard) : followGoal(goal, homeLifeRoutes, keyboard); };
  // In the fresh fair journey an earned tournament is the next sporting goal,
  // not an unsolicited Arena challenge. Preserve all explicitly prepared/selected sets.
  const fairCupGoal = !ru && fairRatingAdmission(state) && visualPilot && !competitionActive &&
    !state.draft && !state.tour?.active && !state.trialPartner && !openArena &&
    !currentVeteranPick() && !academyVisit && !preparedIntent && worldNext?.route === 'cup' &&
    worldNext.tier && rankedEntryAvailable(worldNext.tier) ? worldNext : undefined;
  const fairCupFocus = Boolean(fairCupGoal && !choice && !ordinaryInstead);
  const fairCupTicket = fairCupGoal && fairCupFocus ? <section className="x2-ticket cw-event-ticket" data-testid="fair-cup-next" aria-label="Next tournament">
    <p className="x2-eyebrow">{fairCupGoal.tier === 'league' ? 'Optional next challenge' : 'Next tournament'}</p>
    <strong>{fairCupGoal.title[0]}</strong>
    <button type="button" className="x2-cta is-block" data-testid="fair-cup-next-go" disabled={competitionDisabled || modal}
      onClick={e=>followStep(fairCupGoal,e.detail===0)}>{fairCupGoal.tier === 'league' ? 'Explore World League' : 'Open tournament'}</button>
    <button type="button" className="x2-btn is-quiet" data-testid="fair-cup-other-matches" disabled={competitionDisabled || modal}
      onClick={e=>{goFromControl('matchday',e.detail===0);setOrdinaryInstead(true);}}>Other matches</button>
    {alphaWorldJourney}
  </section> : undefined;
  const stepMentor = Number([...(worldChapter?.quests ?? []), ...(worldChapter?.left ?? [])].find(q => q.kind === 'lesson' && !q.done && !q.wait)?.id.split('-')[1] ?? NaN);
  const openEverything = incremental?.act ? () => { void incremental.act({ op: 'world-guide', note: { all: true } }); } : undefined;
  const worldStrip = incremental?.inc.world && !state.draft
    ? <OpeningStrip opening={worldOpening} onLook={worldBlocked ? undefined : lookAtSection} onAll={worldBlocked ? undefined : openEverything} t={t} ru={ru} /> : undefined;
  // Home says one new thing at a time: a closed case, else a new section unless the story step below asks for the same, else the line for next time.
  const freshSection = worldOpening.fresh[0]?.id, storyAsks = { gear: 'gear', lesson: 'mentors', partner: 'partner' }[worldChapter?.now?.kind as string];
  const beaten = !ru && !state.draft && !state.tour?.active ? otherPair(state, incremental?.inc.world, next?.rivalName) : undefined;
  const homePrimary=homeIntent??next;
  const homeRecovery=!ru&&(!state.livingV1||state.livingEnrolledV1)&&!worldBlocked&&!modal&&!competitionActive&&!crownSeries?.book?.active
    ? ordinaryHomeRecovery(state,incremental?.inc.world,homePrimary):undefined;
  const recoveryCue=homeRecovery?<div className="cw-loss cw-other" data-testid="cw-home-recovery">
    <OtherPairRow pair={homeRecovery} compact disabled={worldBlocked} onFix={(fixes,keyboard)=>{closeSheets();prepareWorldSet(fixes,keyboard);}} />
  </div>:undefined;
  const homePair = !homeRecovery && beaten && <div className="cw-loss cw-other"><OtherPairRow pair={beaten} disabled={worldBlocked} onFix={prepareWorldSet} /></div>;
  // After a few sets in one sitting the line about tomorrow may lead: a home the bank finishes, or a set lost by one game, is worth more than a new section,
  // and any line is worth more than a section that has been standing here for sets.
  const homeKey = homeRival && rivalKey(state, homeRival, cupActive ? cupActive.next.rivalId : rankedActive ? rankedActive.next.id : next?.call?.id);
  /** The career's memory as the line about the next pair reads it. Never written back. */
  const homeInc = incremental && (incremental.inc.world && homeRival && homeKey && homeKey !== homeRival ? { ...incremental.inc, world: seenWorld(incremental.inc.world, homeRival, homeKey) } : incremental.inc);
  const nextLine = !ru && !state.draft && !returning.summary && homeInc?.world ? nextTimeOf({ state, rpg: convergence?.rpg, inc: homeInc, rival: homeRival, focus: chosen(homeInc) }) : undefined;
  const returnWorld=incremental?.inc.world, streak=returnWorld?.returnStreakV1, day=dailyDay(state.clockMs);
  const returnLoss=streak&&nextDayLoss(streak,day), returnMemory=returnLoss&&returnWorld&&Object.hasOwn(returnWorld.rivals,returnLoss.rival)?returnWorld.rivals[returnLoss.rival]:undefined;
  const invitationKey=returnLoss?`padel:return-streak${returnWorld?.returnStreakEnrolledV1===1?'':'-test'}:invite:${state.athlete.createdAtMs}:${returnLoss.seq}:${day}`:undefined;
  let inviteDismissed=dismissedReturn===invitationKey;
  if(invitationKey) {try{inviteDismissed ||= localStorage.getItem(invitationKey)==='1';}catch{/* Presentation only */}}
  const returnCurrent = returnLoss && matchdayIntent?.rivalName===returnLoss.rival;
  const returnPick = returnLoss ? {kind:'ordinary' as const,name:returnLoss.rival} : undefined;
  const returnIntent = returnPick && matchIntent(state,returnPick,postCrownLive);
  const returnEligible=Boolean(returnLoss&&returnMemory?.last[0]===returnLoss.seq&&returnMemory.last[1]===0&&
    !inviteDismissed&&!worldBlocked&&!modal&&!state.draft&&!state.tour?.active&&!competitionActive&&!state.trialPartner&&!crownSeries?.book?.active&&
    (returnCurrent ? matchdayIntent?.live||matchdayIntent?.postCrownOrdinaryLive||matchdayIntent?.lateLive :
      !choice&&!preparation&&!preparedIntent&&!calledIntent&&!listedIntent&&returnIntent?.ordinaryName===returnPick?.name&&(returnIntent?.live||returnIntent?.postCrownOrdinaryLive)));
  const dismissInvite=()=>{if(invitationKey){setDismissedReturn(invitationKey);try{localStorage.setItem(invitationKey,'1');}catch{/* Presentation only */}}};
  const dailyReturnCtx=returnWorld&&dailyContext(state,returnWorld.rivals);
  const returnTomorrow=streak&&dailyReturnCtx&&dailyOpen(dailyReturnCtx)?tomorrowPreview(rollDaily(returnWorld?.daily,dailyReturnCtx,day),dailyReturnCtx,day):undefined;
  const returnCue=streak&&streak.lastSeq>0&&!ru&&!state.draft&&!state.tour?.active&&!competitionActive&&(!worldBlocked)&&
    (returnEligible&&returnLoss ? <div className="cw-return-invite" data-testid="cw-return-invite">
      <span className="cw-return-invite-art"><X3PairArt name={returnLoss.rival} /></span><span className="cw-return-invite-copy"><strong>{returnLoss.rival}</strong><small>Yesterday · Rematch?</small></span>
      <button type="button" className="x2-btn is-quiet" data-testid="cw-return-invite-accept" onClick={event=>{if(!returnEligible)return;closeSheets();dismissInvite();if(returnPick&&!returnCurrent)chooseMatchday(returnPick);goFromControl('matchday',event.detail===0);}}>Prepare</button>
      <button type="button" className="x2-icon-btn" aria-label="Dismiss rematch invitation" data-testid="cw-return-invite-dismiss" onClick={dismissInvite}>×</button>
    </div> : <div className="cw-return-streak-home" data-testid="cw-return-streak-home"><span>{visibleReturnStreak(streak,day) ? `${visibleReturnStreak(streak,day)} day streak` : 'New run'} · Best {streak.best}</span>
      {returnTomorrow && <small>{returnTomorrow.newWeek?'Tomorrow: new week':returnTomorrow.newTasks>0?`Tomorrow: ${returnTomorrow.newTasks} new task${returnTomorrow.newTasks===1?'':'s'}`:returnTomorrow.waiting?`Tomorrow: ${returnTomorrow.waiting} tasks waiting`:'Tomorrow: no new tasks yet'}</small>}
    </div>);
  const nextFirst = nextLine && (nextLine.id === 'move' || nextLine.id === 'near' || !justOpened.length);
  const saving = incremental?.inc.world && sectionOpen('invest') ? savingFor(state, incremental.inc, chosen(incremental.inc)) : undefined;
  // Living Home TEST: the next big match, its three demands and the ways to meet them.
  const living2 = state.livingV1 && incremental?.inc, livingStage = living2 && state.cleared >= FRONTIERS.length ? nextStage(rankedCup?.titles, rankedCompetition?.view.road?.div) : undefined;
  const livingReady = living2 && state.archive?.arenaWinTourTestV1!==1 && !fairRatingAdmission(state) ? clubReadiness(state) ?? (livingStage && readiness(state, stageAsk(livingStage))) : undefined;
  const ordinaryTitleRating = !ratingView && !state.roadV1 && state.cleared < FRONTIERS.length ? titleProgress(state).rating : undefined;
  const livingBusy = Boolean(state.draft || state.tour?.active || competitionActive), livingWins = state.cleared < FRONTIERS.length ? { have: ordinaryTitleRating ? Math.min(2,state.localWins) : titleProgress(state).wins, need: 2 } : undefined;
  const ordinaryRatingDue = Boolean(state.matchSeq > 0 && ordinaryTitleRating && (!ordinaryTitleRating.open || (livingWins && livingWins.have < livingWins.need)));
  const livingGear = livingReady && !livingBusy ? gearGuidance(known,livingReady.ask.gear,plan,sealed.length) : undefined;
  const livingNow = drillOf(state.livingV1?.now?.drill);
  // Living Home's new directions are English-only, including names in the hints.
  const livingReadyTitle = livingStage ? STAGE_NAME(livingStage) : state.cleared < FRONTIERS.length ? `Title of ${FRONTIERS[state.cleared]!.name.split(' · ').pop()}` : undefined;
  const bodyHint = livingReady && state.livingV1 && livingReady.body < livingReady.ask.body ? (() => {
    const w = livingReady.weakest, label = w[0]!.toUpperCase() + w.slice(1), gap = livingReady.ask.body - livingReady.body;
    const capNote = w === 'endurance' && livingReady.body >= ENDURANCE_RANKS[1] ? ' (court stamina capped at 18; needed for event entry)' : '';
    if (state.livingV1.tired) return `Train ${label} to ${livingReady.ask.body} (+${gap})${capNote} · resting now, matches stay open.`;
    if (livingNow?.axes.includes(w)) return `Training ${label} (${livingNow.name}) toward ${livingReady.ask.body} (${livingReady.body}/${livingReady.ask.body})${capNote}.`;
    if (livingNow) return `${label} ${livingReady.body}/${livingReady.ask.body} (+${gap})${capNote} · switch from ${livingNow.name} to train it.`;
    return `Train ${label} to ${livingReady.ask.body} (+${gap})${capNote}: every attribute must reach ${livingReady.ask.body}.`;
  })() : undefined;
  const gearHint = livingGear?.kind==='waiting'
    ? `${livingGear.count} earned case${livingGear.count===1?'':'s'} ready. Reveal before comparing gear.`
    : livingGear?.kind==='compare'
    ? `Compare ${archiveModelName(en=>en,livingGear.model)} (+${livingGear.gain} kit points; strength ${livingGear.after}).`
    : livingGear?.kind==='upgrade'
    ? `Upgrade ${archiveModelName(en=>en,livingGear.model)} (+${livingGear.gain} kit points; strength ${livingGear.after}).`
    : livingGear?.kind==='case'
    ? `${state.archive?.rarityPoolV1?'Sport':archiveSeriesName(en=>en,livingGear.tier)} case: ${livingGear.balance}/${livingGear.price} PP.${livingGear.balance<livingGear.price?` Need ${livingGear.price-livingGear.balance} more PP.`:' Ready to open in Gear.'}` : undefined;
  const earnRoute=livingGear?.kind==='case'?livingGear.route:undefined;
  const livingEarn=earnRoute && !disabled && !pendingPlay && !problemText && !onReopen ? (
    earnRoute.kind==='tour' ? {label:'Earn PP · Arena tours',open:openArenaDrawer}
      : earnRoute.kind==='medal' ? {label:'Play for a new Arena medal and case',open:(keyboard:boolean)=>homeLifeRoutes.choose?.({kind:'cup',event:earnRoute.event},keyboard)}
      : {label:earnRoute.caseOnWin?`Win a case · ${earnRoute.name}`:`Earn PP · ${earnRoute.name}`,open:(keyboard:boolean)=>homeLifeRoutes.choose?.({kind:'ordinary',name:earnRoute.name},keyboard)}
  ):undefined;
  // The title waits only for this: name the one number that is short, not the whole list.
  const livingHint = !livingReady || livingReady.ready || livingBusy || livingWins && livingWins.have < livingWins.need ? undefined
    : livingReady.body < livingReady.ask.body ? `${AXIS_WORD[livingReady.weakest]} ${livingReady.body}/${livingReady.ask.body}` : `Gear ${livingReady.gear}/${livingReady.ask.gear}`;
  const readyCard = livingReady && (!livingReady.ready || ordinaryRatingDue) && !livingBusy ? <ReadyCard compactMatchday={Boolean(tab==='matchday' && world && unifiedLife && visualPilot && !ru && !openArena && !competitionActive)} compactHome={Boolean(tab==='home' && world && unifiedLife && visualPilot && !ru)} title={livingStage ? STAGE_NAME(livingStage) : `Title of ${FRONTIERS[state.cleared]!.name.split(' · ').pop()}`} ready={livingReady} {...(livingWins ? { wins: livingWins } : {})} clubRating={ordinaryTitleRating} onTrain={openLivingTraining}
    bodyHelp={bodyHint} gearHelp={gearHint} earn={livingEarn}
    onGear={keyboard => { if(livingGear?.kind==='waiting' && sealed[0]) { if (!worldBlocked) openOne(sealed[0]); return; } if(livingGear?.kind==='compare'||livingGear?.kind==='upgrade')setFocusSlot(livingGear.slot); goFromControl('athlete', keyboard, 'equipment'); }} {...(tab === 'home' && sectionOpen('goals') ? { onGoals: () => { openDeck('cw-home-deck', 'goals'); } } : {})} {...(tab === 'matchday' ? {} : { onPlay: (keyboard: boolean) => goFromControl('matchday', keyboard) })} /> : undefined;
  const livingBody: Body | undefined = state.livingV1 && { level: bodyOf(state)!, train: openLivingTraining };
  const livingNeeded = livingReady && livingReady.body < livingReady.ask.body && livingReadyTitle
    ? { axis: livingReady.weakest, target: livingReady.ask.body, title: livingReadyTitle } : undefined;
  const livingGearReq = livingReady && livingReadyTitle ? { title: livingReadyTitle, need: livingReady.ask.gear } : undefined;
  const courtNoir = world && unifiedLife && visualPilot;
  const alphaMoments = useMemo(()=>alphaEnrolled&&courtNoir ? alphaInterludes(state,ratingView?.ledger,reputationCups,ru) : [],[alphaEnrolled,courtNoir,state,ratingView?.ledger,reputationCups,ru]);
  const activeAlphaMoment = alphaMoments.find(moment=>moment.id===alphaMoment);
  const guideMarks=incremental?.inc.world?.guide?.seen ?? [];
  const resultMoment=alphaResultMoment(alphaMoments,guideMarks,state.matchSeq,Boolean(alphaNarrative&&courtNoir&&rewardInfo?.source==='live'&&!worldBlocked&&!resultBusy&&!state.draft&&!competitionActive&&!state.tour?.active&&!state.roadV1?.active),resultScene!==undefined);
  const allowMoment = !worldBlocked&&!state.draft&&!competitionActive&&!modal&&!state.tour?.active;
  const unreadAlphaMoment = allowMoment&&guideMarks.length<48 ? alphaUnreadInterludes(alphaMoments,guideMarks)[0] : undefined;
  const openAlphaMoment = (moment: AlphaInterlude) => { if(allowMoment&&worldScene===undefined) setAlphaMoment(moment.id); };
  const closeAlphaMoment = (id: AlphaInterludeId) => { setAlphaMoment(undefined); if(guideMarks.length<48&&!guideMarks.includes(id)) void incremental?.act?.({op:'world-guide',note:{seen:id}}); };
  const returnWorkout = courtNoir&&!ru&&homeLife&&!livingBusy&&!disabled&&!pendingPlay&&!onReopen&&!problemText&&homeInc ? returnWorkoutOf(state, homeInc, returning.summary, livingReady||undefined) : undefined;
  const titleContinuityFact = courtNoir && !ru && !worldBlocked && !modal && !competitionActive && !crownSeries?.book?.active &&
    !preparedDevelopment && liveRecord && liveRecord.slot===`${state.athlete.createdAtMs}:delta:${state.matchSeq}` &&
    liveRecord.setup.frontierIndex===state.cleared && !liveRecord.setup.bo3Leg &&
    liveRecord.matchId===convergence?.rpg.earnedSets.at(-1)
    ? settledFact({delta:state,result:{source:'live',record:liveRecord}}) : undefined;
  const homeTitlePlan = titlePlanContinuity(state,incremental?.inc.world,titleContinuityFact,homePrimary,plan);
  const matchTitlePlan = titlePlanContinuity(state,incremental?.inc.world,titleContinuityFact,matchdayIntent,plan);
  const matchdayQualification = courtNoir && !ru && !openArena && !competitionActive ? readyCard : undefined;
  const livingSheet = living2 && <TrainingSheet courtNoir={courtNoir} onFreshStart={keyboard => goFromControl('home', keyboard)} state={state} inc={living2} act={incremental?.act} disabled={disabled || pendingPlay || Boolean(onReopen || problemText)} needed={livingNeeded} suggested={livingSuggestedAxis} />;
  // Replace the generic news slot with one actionable early development choice.
  // Read only the visible archive; a sealed case retains the existing CaseRow.
  const journeyStep = !ru && incremental?.inc.world && !worldBlocked && !modal && !showReward && !unboxed
    && !competitionActive && !state.draft && !state.tour?.active
    ? firstJourneyStep(known, sealed.length, premiumAthlete && convergence ? availableSp(convergence.rpg) : 0) : undefined;
  const journeyAction = journeyStep && <button type="button" className="cw-opened" data-testid="cw-journey-action" data-action={journeyStep.kind}
    onClick={e => {
      if (quickBusy.current || matchdayKitWrite.current || worldBlocked || state.draft || state.tour?.active || competitionActive) return;
      if (journeyStep.kind === 'gear') {
        if (firstEarnedHomeGear(known) !== journeyStep.model) return;
        if (gearReady && trainingTarget?.live && !trainingTarget.arenaEvent && !trainingTarget.elite)
          setGearReturn({model:journeyStep.model, keyboard:e.detail===0, career:state.athlete.createdAtMs, seq:state.matchSeq,
            frontier:state.cleared, rival:trainingTarget.rivalName, champion:trainingTarget.champion});
        setFocusSlot(archiveModel(journeyStep.model).slot);
        goFromControl('athlete', e.detail === 0, 'equipment');
      } else if (convergence && availableSp(convergence.rpg) > 0) {
        openAllocationFromResult.current = true;
        resultFocus.current = 'attributes';
        goFromControl('athlete', e.detail === 0, 'training');
      }
    }}><i>{journeyStep.kind === 'gear' ? <Shirt size={22} aria-hidden="true" /> : <Star size={22} aria-hidden="true" />}</i>
      <span>{journeyStep.kind === 'gear' ? <><small>First-win gear · review</small><strong>{archiveModelName(en => en, journeyStep.model, true)}</strong></>
        : <><small>Ready to develop</small><strong>Use {journeyStep.count} earned skill point{journeyStep.count === 1 ? '' : 's'}</strong></>}</span>
      <ChevronRight size={20} aria-hidden="true" /></button>;
  const homeNews = journeyAction ?? (!nextFirst && freshSection && !['invest', 'goals', storyAsks].includes(freshSection) ? worldStrip : undefined);
  const academyQuery = new URLSearchParams(location.search);
  const academyPractice = clubhouseV2 && academyQuery.getAll('academy1').length === 1 && academyQuery.get('academy1') === '1';
  const academyOnline = academyPractice && premium2 && courtSideEnabled && Boolean(convergence?.rpg) && !academyQuery.has('offline') && !academyQuery.has('localoffline') && !(completeRpg && convergence?.earth);
  const academyLossTarget = lossSetupReview && matchIntent(state,{kind:'ordinary',name:lossSetupReview.rival});
  const academyObserved = academyOnline && !disabled && !onReopen && !pendingPlay && !problemText &&
    sameAcademyRematch(state,rearGlassSetback,lossSetupReview,academyLossTarget);
  const academyRematchCue = academyOnline && mayNavigateJournal &&
    sameAcademyRematch(state,academyVisit,preparation,matchdayIntent);
  const getFirstGlassTarget = () => {
    if (!modal || !clubhouseV2 || !integratedRpg || !staminaCareer || !preparationNamespace || !rewardInfo ||
        rewardInfo.source!=='live' || rewardInfo.champion || rewardInfo.arenaEvent || resultBusy ||
        quickBusy.current || pendingPlay || problemText || onReopen || choice || openArena || academyObserved ||
        state.training || state.development?.home || state.development?.coach || convergence?.earth ||
        academyQuery.has('offline') || academyQuery.has('localoffline')) return;
    const target=rewardInfo.won ? winDevelopment : resolveLossPreparation(true,true);
    if (rewardInfo.won && optedInToLocalSetup.current && !preparedIntent) return;
    return firstResultGlassPreparation(state,firstGlassLesson,liveRecord,target,preparation,
      readPreparationTarget(preparationNamespace));
  };
  const firstGlassTarget=getFirstGlassTarget();
  const buildNamespace = playtest && clubhouse && convergence && integrity && !disabled && !pendingPlay &&
    !modal && !problemText && !onReopen && !state.draft && !state.trialPartner && !state.tour?.active &&
    state.cleared < FRONTIERS.length && typeof location !== 'undefined' && localTrainingFocusEnabled(location)
      ? presentationNamespace : undefined;
  const scope = buildNamespace ? `${buildNamespace}:${state.athlete.createdAtMs}` : undefined;
  const [buildPreference, setBuildPreference] = useState<{ scope: string; choice?: BuildChoice }>();
  const buildChoice = scope ? (buildPreference?.scope === scope ? buildPreference.choice
    : readBuildChoice(buildNamespace, state.athlete.createdAtMs)) : undefined;
  const chooseBuild = (choice: BuildChoice | undefined) => {
    if (scope && writeBuildChoice(buildNamespace, state.athlete.createdAtMs, choice)) setBuildPreference({ scope, choice });
  };
  const allowKitFitting = clubhouseV2 && integrity && typeof location !== 'undefined' &&
    kitFittingEnabled(location.pathname, location.search);
  // Career build (careerBuild1): an optional local direction preference. Its actions reuse existing authorities.
  const careerBuildNamespace = playtest && clubhouseV2 && convergence && integrity && !state.trialPartner &&
    !state.tour?.active && !state.draft && state.sportResearch !== 'durable-arena' &&
    typeof location !== 'undefined' && careerBuildEnabled(location) ? presentationNamespace : undefined;
  const earlyBuildReview = careerBuildNamespace && allowKitFitting && developmentPreparationEnabled && preparationNamespace && tab==='matchday' &&
    !openArena && !modal && !onReopen && !problemText
    ? ordinaryBuildPreparation(state,matchdayIntent,plan,courtSideEnabled ? courtSide : undefined) : undefined;
  const latestEarlyBuildReview = useRef(earlyBuildReview);
  latestEarlyBuildReview.current=earlyBuildReview;
  const lateKitBuildReview=careerBuildNamespace && allowKitFitting && developmentPreparationEnabled && preparationNamespace &&
    tab==='matchday' && postCrownKitChoice && !crownMasteryMatchday && !modal
    ? postCrownKitBuildPreparation(state,matchdayIntent,true,plan,courtSideEnabled ? courtSide : undefined) : undefined;
  const latestLateKitBuildReview=useRef(lateKitBuildReview);
  latestLateKitBuildReview.current=lateKitBuildReview;

  const earnedAir = crownMastery?.book?.disciplines?.find(proof=>proof.technique==='rush');
  const airComparison = careerEvolution && careerBuildNamespace && allowKitFitting && applyMatchRecipe &&
    crownMastery?.available && postCrownLive && convergence && earnedAir && !problemText && !onReopen
    ? buildCrownAirComparison(state,convergence.rpg,earnedAir,Boolean(courtSideEnabled)) : undefined;
  const reviewCrownAirTransfer = () => airComparison && convergence && crownMastery?.book
    ? transferCrownAirComparison(state,convergence.rpg,crownMastery.book,
        readMatchRecipes(careerBuildNamespace,state.athlete.createdAtMs),Boolean(courtSideEnabled)) : undefined;
  const airTransfer = tab==='career' ? reviewCrownAirTransfer() : undefined;
  const careerBuildScope = careerBuildNamespace ? `${careerBuildNamespace}:${state.athlete.createdAtMs}` : undefined;
  const [careerBuildPref, setCareerBuildPref] = useState<{ scope: string; build?: CareerBuild }>();
  const careerBuild = careerBuildScope ? (careerBuildPref?.scope === careerBuildScope ? careerBuildPref.build
    : readCareerBuild(careerBuildNamespace, state.athlete.createdAtMs)) : undefined;
  const chooseCareerBuild = (build: CareerBuild | undefined) => {
    if (careerBuildScope && writeCareerBuild(careerBuildNamespace, state.athlete.createdAtMs, build))
      setCareerBuildPref({ scope: careerBuildScope, build });
  };
  /** Career World TEST: the existing local build choice, as the attributes it develops. It stays readable during a tour. */
  const worldBuild = incremental?.inc.world ? careerBuildScope ? careerBuild : readCareerBuild(presentationNamespace, state.athlete.createdAtMs) : undefined;
  const ownSkill = AXES.find(axis => chosen(incremental?.inc) === `skill-${axis}`);
  const worldDirection = ownSkill ? [ownSkill] : worldBuild ? buildAxes(worldBuild) : [];
  const [careerBuildKitAxis, setCareerBuildKitAxis] = useState<PrimaryAxisId>();
  const careerBuildBusy = disabled || pendingPlay || Boolean(modal) || Boolean(problemText) || Boolean(onReopen);
  const careerBuildDrillOpen = !careerBuildBusy && !state.draft && !state.tour?.active && !state.training &&
    Boolean(state.development) && !state.development?.home && !state.development?.coach && convergence?.earth === undefined;
  async function commitKitFitting(fitting: KitFitting) {
    if (disabled || problemText || onReopen || pendingPlay || modal) return false;
    return kitFittingCommitted(await onDevelop(current => applyKitFitting(current, fitting)), fitting);
  }
  async function commitMatchdayKit(fitting: KitFitting) {
    if (matchdayKitWrite.current) return false;
    matchdayKitWrite.current = true;
    setMatchdayKitSaving(true);
    try { return await commitKitFitting(fitting); }
    finally {
      matchdayKitWrite.current = false;
      setMatchdayKitSaving(false);
    }
  }
  async function applyLateKitBuild(recipe:MatchRecipe) {
    const target=lateKitBuildReview;
    if (!target || !sameOrdinaryLivePreparation(target,latestLateKitBuildReview.current) || matchdayKitWrite.current ||
        quickBusy.current || disabled || pendingPlay || modal || onReopen || problemText) return false;
    const sides=Boolean(courtSideEnabled);
    const checked=reviewMatchRecipe(state,recipe,sides);
    if (checked.kind!=='ready') return false;
    matchdayKitWrite.current=true;
    setMatchdayKitSaving(true);
    try {
      const fitted=checked.kit==='current' ? state : await onDevelop(current =>
        sameOrdinaryLivePreparation(target,latestLateKitBuildReview.current) && preparationChoice(current,target,true,true)
          ? applyKitFitting(current,checked.fitting.fitting) : current);
      if (!fitted || (checked.kit==='review' && !kitFittingCommitted(fitted,checked.fitting.fitting))) return false;
      const next=stagePostCrownKitBuild(fitted,target,latestLateKitBuildReview.current,recipe,sides);
      if (!next?.plan) return false;
      optedInToLocalSetup.current=true;
      setPlan(next.plan);
      if (sides) setCourtSide(next.side);
      rememberPreparation(next);
      setChoice(undefined);
      return true;
    } finally {
      matchdayKitWrite.current=false;
      setMatchdayKitSaving(false);
    }
  }
  async function commitReviewedCrownRecipe(recipe: MatchRecipe,rival: string) {
    if (!applyMatchRecipe || matchdayKitWrite.current || quickBusy.current ||
        disabled || pendingPlay || modal || onReopen || problemText ||
        (recipe.side && !courtSideEnabled)) return false;
    matchdayKitWrite.current = true;
    setMatchdayKitSaving(true);
    try { return await applyMatchRecipe(recipe, rival); }
    finally { matchdayKitWrite.current = false; setMatchdayKitSaving(false); }
  }
  async function commitCrownMatchRecipe(recipe: MatchRecipe) {
    return Boolean(crownMasteryMatchday && matchdayIntent?.rivalName &&
      await commitReviewedCrownRecipe(recipe,matchdayIntent.rivalName));
  }
  async function applyCrownAirTransfer(slot:'A'|'B',keyboard:boolean) {
    if (!airTransfer || !preparationNamespace || !developmentPreparationEnabled || !postCrownLive ||
        !crownMastery?.available || tab!=='career') return false;
    const checked=reviewCrownAirTransfer();
    if (!checked || checked.target.rival!==airTransfer.target.rival || !sameRecipe(checked[slot],airTransfer[slot])) return false;
    // The existing durable action authorizes gear and technique together. Only
    // after successful readback do we reuse the already-supported exact preparation.
    if (!await commitReviewedCrownRecipe(checked[slot],checked.target.rival)) return false;
    prepareCrownMasteryRival(checked.target.rival,checked[slot].plan,checked[slot].side,keyboard);
    return true;
  }
  const resultGlassKit = allowKitFitting && developmentPreparationEnabled && convergence && crownMastery?.book &&
    crownMastery.available && !disabled && !pendingPlay && !onReopen && !problemText && !openArena && !crownSeries?.book?.active
    ? glassContactKitFitting(state) : undefined;
  function canCompareResultGlassKit(target: PreparationTarget) {
    return Boolean(resultGlassKit && preparationNamespace && !resultBusy && !quickBusy.current &&
      !matchdayKitWrite.current && allowsGlassKitPreparation(state, target, Boolean(choice),
        preparation, readPreparationTarget(preparationNamespace)));
  }
  const resultGlassKitOpening = liveRecord && MATCH_PLANS.find(value => styleForPlan(value) === liveRecord.setup.styles.near);
  const resultGlassKitTarget = liveRecord && resultGlassKitOpening && developmentPreparationTarget(state,
    {rivalName:liveRecord.setup.rivalName,champion:false},'live',resultGlassKitOpening,
    courtSideEnabled ? liveRecord.setup.courtSideV1 : undefined,true);
  const rushReviewFocus = useRef<{ target: PreparationTarget; keyboard: boolean } | undefined>(undefined);
  useLayoutEffect(() => {
    const request = rushReviewFocus.current;
    if (!request || tab !== 'matchday' || modal) return;
    rushReviewFocus.current = undefined;
    if (!sameOrdinaryLivePreparation(request.target, preparation)) return;
    const button = routeContent.current?.querySelector<HTMLButtonElement>('[data-testid="wx-net-rush-practice"]');
    if (!button || button.disabled) return;
    button.scrollIntoView({block:'nearest', behavior:'instant'});
    if (request.keyboard) button.focus({preventScroll:true});
  }, [tab, modal, preparation]);
  function canOpenResultRush(target: PreparationTarget) {
    const query = new URLSearchParams(location.search);
    return Boolean(careerEvolution && clubhouse && playtest && living && premium2 && integratedRpg && convergence && !convergence.earth &&
      !disabled && !pendingPlay && !onReopen && !problemText && !openArena && !crownSeries?.book?.active &&
      !resultBusy && !quickBusy.current && !matchdayKitWrite.current && preparationNamespace &&
      rewardInfo && liveRecord && canReadPostCrownTacticalReview(state,rewardInfo,liveRecord,convergence.rpg.earnedSets.at(-1)) &&
      (!liveRecord.setup.courtSideV1 || courtSideEnabled) &&
      !['offline','localoffline','proof'].some(key=>query.has(key)) &&
      staminaCareerEnabled(location.pathname,location.hostname,query) &&
      (!optedInToLocalSetup.current || (plan===target.plan && courtSide===target.side)) &&
      allowsGlassKitPreparation(state,target,Boolean(choice),preparation,readPreparationTarget(preparationNamespace)) &&
      target.plan === 'net_pressure' && netRushWarmup(state,convergence.rpg,target.rival,target.plan));
  }
  function openTacticalReview(destination: 'matchday' | 'techniques' | 'training', keyboard: boolean,
    compareGlassKit = false, focusRush = false) {
    if (!careerEvolution || !liveRecord || !postCrownLive || !preparationNamespace || onReopen || problemText ||
        resultBusy || quickBusy.current || state.draft || state.tour?.active ||
        liveRecord.setup.seq !== state.matchSeq || liveRecord.setup.champion ||
        liveRecord.matchId !== convergence?.rpg.earnedSets.at(-1)) return;
    const rivalName = liveRecord.setup.rivalName;
    const opening = MATCH_PLANS.find(value => styleForPlan(value) === liveRecord.setup.styles.near);
    if (!opening) return;
    const side = courtSideEnabled ? liveRecord.setup.courtSideV1 : undefined;
    const target = developmentPreparationTarget(state, {rivalName, champion:false}, 'live', opening, side, true);
    if (!target || (compareGlassKit && (destination !== 'matchday' || !canCompareResultGlassKit(target))) ||
        (focusRush && (destination !== 'matchday' || !canOpenResultRush(target)))) return;
    if (focusRush) rushReviewFocus.current = {target,keyboard};
    const startJourney = earthLinkScope && rewardInfo &&
      beginLateJourney(state,rewardInfo,liveRecord,convergence?.rpg.earnedSets.at(-1),target);
    if (startJourney && lateJourney?.matchId!==startJourney.matchId) storeLateJourney(startJourney);
    setChoice(undefined);
    setPlan(opening);
    if (courtSideEnabled) setCourtSide(side);
    setGlassKitReturn(compareGlassKit && resultGlassKit && destination === 'matchday'
      ? { target, fitting: resultGlassKit } : undefined);
    rememberPreparation(target);
    onDismissReward();
    if (destination === 'matchday') goFromControl('matchday', keyboard);
    else goFromControl('athlete', keyboard, destination === 'techniques' ? 'talents' : 'training');
  }
  function openJourneySetup(useFollowUp:boolean,keyboard:boolean) {
    if (!prioritizeLateChoice() || !visibleJourney || !journeyObjective || matchdayKitWrite.current || quickBusy.current) return;
    const target = useFollowUp ? visibleJourney.followUp ?? journeyObjective.target : visibleJourney.origin;
    if (!preparationChoice(state,target,true,true)) return;
    // Only explicit review creates a carried preference. Nothing here reserves a set.
    if (useFollowUp && !visibleJourney.followUp) storeLateJourney({...visibleJourney,followUp:target});
    else if (!useFollowUp && visibleJourney.followUp) storeLateJourney({...visibleJourney,followUp:undefined});
    setChoice(undefined);
    setPlan(target.plan);
    if (courtSideEnabled) setCourtSide(target.side);
    rememberPreparation(target);
    goFromControl('matchday',keyboard);
  }

  function prioritizeLateChoice() {
    return earthLinkScope && !disabled && !pendingPlay && !modal && !problemText && !onReopen &&
      !state.draft && !state.tour?.active && !state.trialPartner && !openArena && !crownSeries?.book?.active;
  }

  const allowPastSeriesCase = clubhouseV2 && playtest && living && integrity &&
    !modal && !problemText && !onReopen && !pendingPlay && typeof location !== 'undefined' &&
    pastSeriesCaseEnabled(location.pathname, location.search);
  const trialPick = developmentMatchMode(state, trialIntent, { clubhouseV2, recovery: false })
    ? trialChoice : undefined;

  const trainingTarget = matchdayIntent === undefined ? next : matchdayIntent;
  const trainingMode = developmentMatchMode(state, trainingTarget, {
    clubhouseV2: clubhouseV2 && continuousCareerRoutes && integrity && closure,
    recovery: Boolean(onReopen || problemText),
  });
  const quickControlTarget = modal && rewardInfo && developmentPreparationEnabled && preparationNamespace &&
    !resultBusy && !pendingPlay && !onReopen && !problemText && incremental?.curve && convergence?.earth === undefined &&
    !state.training && state.development && !state.development.home && !state.development.coach &&
    state.athlete.axes.control < DEVELOPMENT_CAP
    ? resultPreparationTarget(state, rewardInfo, {legacy:false, quickDevelopment:true}) : undefined;
  const quickLobLesson = quickControlTarget?.development === 'quick' &&
    quickLobTrainingChoice(state, convergence?.rpg.earnedSets.at(-1));
  const trainerDrillReview = tab === 'home' && trainerReview && trainerReview.namespace === preparationNamespace &&
    preparedDevelopment && preparation?.development === 'live' && preparedIntent?.rivalName === trainerReview.target.rival &&
    preparation.career === trainerReview.target.career && preparation.seq === trainerReview.target.seq &&
    preparation.frontier === trainerReview.target.frontier && trainingMode === 'live' && completeRpg && convergence &&
    convergence.earth === undefined && incremental?.inc.version === INC_VERSION_V2 && !disabled && !pendingPlay &&
    !onReopen && !problemText && !modal && !state.draft && !state.training && !state.tour?.active && state.development &&
    !state.development.home && !state.development.coach && state.athlete.axes[trainerReview.axis] < DEVELOPMENT_CAP
    ? {axis: trainerReview.axis, open: (keyboard: boolean) => {
      if (resultFocus.current === 'training') resultFocus.current = undefined;
      setTrainingFocusRequest({axis: trainerReview.axis, keyboard});
      go('athlete', 'training');
    }} : undefined;
  const lifestyleB = typeof location !== 'undefined' && fundedHomeRepeatEnabled(location.search, location.pathname);
  const sponsorGoal = tab === 'home' && lifestyleB && playtest && living && integrity && convergence && clubhouseV2 &&
    mayNavigateJournal && !choice && !preparedIntent && !openArena && !liveCheckpointProblem && !matchdayKitSaving
    ? sponsorMatchGoal(state) : undefined;
  const sponsorMatch = sponsorGoal ? { goal: sponsorGoal, open: (keyboard: boolean) => {
    // Do not overwrite an explicit plan or an active/saved match. This opens preparation only.
    if (!mayNavigateJournal || choice || preparedIntent || openArena || liveCheckpointProblem || matchdayKitWrite.current) return;
    const current = sponsorMatchGoal(state);
    if (!current || current.rival !== sponsorGoal.rival || current.pick.kind !== sponsorGoal.pick.kind) return;
    chooseMatchday(current.pick);
    goFromControl('matchday', keyboard);
  } } : undefined;
  const standaloneNamespace = lifestyleB && preparationNamespace ? `${preparationNamespace}:standalone-live` : undefined;
  const [savedStandalone, setSavedStandalone] = useState<PreparationTarget>();
  const [standaloneMessage, setStandaloneMessage] = useState<'saved' | 'restored' | 'unavailable'>();
  useEffect(() => {
    try { setSavedStandalone(standaloneNamespace ? readPreparationTarget(standaloneNamespace, window.localStorage) : undefined); }
    catch { setSavedStandalone(undefined); }
    setStandaloneMessage(undefined);
  }, [standaloneNamespace, state.athlete.createdAtMs, state.matchSeq, state.cleared]);
  const standaloneAllowed = standaloneNamespace && tab === 'matchday' && courtSideEnabled &&
    !trialPick && !matchdayKitSaving && reviewRouteAvailable() && convergence?.earth === undefined;
  const crownStandalone = Boolean(standaloneAllowed && state.cleared === FRONTIERS.length &&
    postCrownLive && crownMastery?.book && crownMastery.available && developmentPreparationEnabled &&
    !openArena && !crownSeries?.book?.active && !state.sportResearch &&
    (matchdayIntent?.postCrownOrdinaryLive === true || (!choice && !preparedIntent)));
  const crownStandaloneTarget = crownStandalone && matchdayIntent?.postCrownOrdinaryLive === true ? standaloneLivePreparation(state,
    developmentPreparationTarget(state,matchdayIntent,'live',plan,courtSide,true),choice,true) : undefined;
  const allowsStandaloneTarget = (target:PreparationTarget) => !crownStandalone ||
    [preparation, preparationNamespace ? readPreparationTarget(preparationNamespace) : undefined].every(existing =>
      !preparationChoice(state,existing,true,true) || sameOrdinaryLivePreparation(target,existing));
  const standaloneCandidate = crownStandaloneTarget
    ? ((choice?.kind === 'ordinary' || preparedDevelopment) && allowsStandaloneTarget(crownStandaloneTarget)
      ? crownStandaloneTarget : undefined)
    : standaloneAllowed && !preparation && matchdayIntent?.live && matchdayIntent.ordinaryName === matchdayIntent.rivalName &&
      !matchdayIntent.champion && !matchdayIntent.arenaEvent && !matchdayIntent.elite
      ? standaloneLivePreparation(state, developmentPreparationTarget(state, matchdayIntent, 'live', plan, courtSide)) : undefined;
  const savedStandaloneTarget = standaloneLivePreparation(state, savedStandalone, choice, crownStandalone);
  const standaloneRestore = (standaloneCandidate || crownStandalone) && savedStandaloneTarget &&
    allowsStandaloneTarget(savedStandaloneTarget) ? savedStandaloneTarget : undefined;
  const standaloneControls = standaloneNamespace && (standaloneCandidate || standaloneRestore) ? {
    message: standaloneMessage,
    lateLive: crownStandalone,
    neutralRestore: Boolean(crownStandalone && !choice && !preparedIntent && standaloneRestore),
    save: standaloneCandidate ? () => {
      if (matchdayKitWrite.current || quickBusy.current || !allowsStandaloneTarget(standaloneCandidate)) return;
      try {
        if (crownStandalone) {
          const current = standaloneLivePreparation(state,readPreparationTarget(standaloneNamespace,window.localStorage),undefined,true);
          if ((current || savedStandalone) && (!current || !sameOrdinaryLivePreparation(current,savedStandalone))) {
            setSavedStandalone(current);
            setStandaloneMessage('unavailable');
            return;
          }
        }
        writePreparationTarget(standaloneNamespace, standaloneCandidate, window.localStorage);
        const saved = standaloneLivePreparation(state, readPreparationTarget(standaloneNamespace, window.localStorage),undefined,crownStandalone);
        if (sameOrdinaryLivePreparation(standaloneCandidate, saved)) {
          setSavedStandalone(saved);
          setStandaloneMessage('saved');
          return;
        }
      } catch { /* Unavailable storage does not affect play. */ }
      setStandaloneMessage('unavailable');
    } : undefined,
    restore: standaloneRestore ? {
      rival: standaloneRestore.rival,
      select: () => {
        if (matchdayKitWrite.current || quickBusy.current || !allowsStandaloneTarget(standaloneRestore)) return;
        let restored: PreparationTarget | undefined;
        try { restored = standaloneLivePreparation(state, readPreparationTarget(standaloneNamespace, window.localStorage), choice, crownStandalone); }
        catch { /* Unavailable storage does not affect play. */ }
        if (!sameOrdinaryLivePreparation(standaloneRestore, restored) || !restored?.plan) {
          setSavedStandalone(restored);
          setStandaloneMessage('unavailable');
          return;
        }
        if (crownStandalone) {
          // A bookmark is navigation only. Keep Live explicit and keep Quick independently available.
          if (!preparationNamespace) return;
          setPreparation(restored);
          writePreparationTarget(preparationNamespace,restored);
          setChoice(undefined);
        } else setChoice({kind:'ordinary', name:restored.rival});
        setPlan(restored.plan);
        setCourtSide(restored.side);
        setStandaloneMessage('restored');
      },
    } : undefined,
  } : undefined;
  const shortDrillSelection = useRef<PreparationTarget | undefined>(undefined);
  const chosenDrillSelection = useRef<PreparationTarget | undefined>(undefined);
  const explicitlySelectedLive = developmentPreparationEnabled && preparationNamespace &&
    choice?.kind === 'ordinary' && trainingTarget?.ordinaryName === choice.name && trainingMode === 'live' && !pendingPlay
    ? developmentPreparationTarget(state, trainingTarget, 'live', plan, courtSideEnabled ? courtSide : undefined)
    : undefined;
  shortDrillSelection.current = tab === 'home' ? explicitlySelectedLive : undefined;
  chosenDrillSelection.current = lifestyleB && (tab === 'home' || (tab === 'athlete' && athleteTab === 'training')) &&
    !onReopen && !problemText ? explicitlySelectedLive : undefined;
  function rememberCommittedTraining(target?: PreparationTarget) {
    if (target) {
      rememberPreparation(target);
      setChoice(undefined);
    }
  }
  function careerBuildTrain(axis: PrimaryAxisId) {
    if (state.livingV1) { openLivingTraining(); return; }
    if (lifestyleB && chosenDrillSelection.current) void startPrimaryHomeDrill(axis, false);
    else void onDevelop(s => (s.development ? startHomeProgram(s, axis, false) : startDeltaTraining(s, axis)));
  }
  function startPrimaryHomeDrill(axis: PrimaryAxisId, long: boolean, funded?: PreparationTarget) {
    const idle = !disabled && !state.development?.home && !state.development?.coach;
    const requested = idle && !long ? shortDrillSelection.current : undefined;
    const cycle = idle && convergence?.earth === undefined ? chosenDrillSelection.current : undefined;
    return onDevelop(current => {
      if (funded && (!preparationChoice(current, funded, true) || current.tour?.active)) return current;
      return startHomeProgram(current, axis, long);
    }).then(ok => {
      if (clubhouseV2 && nextTrainingUx
        ? !confirmedHomeDrillStart(state, ok, 'home', axis, long) : ok?.development?.home?.axis !== axis) return false;
      setDrillOpen(false);
      rememberCommittedTraining(lifestyleB
        ? committedTrainingCyclePreparation(cycle, chosenDrillSelection.current, state, ok, axis, long ? 'focus' : 'short')
        : committedShortDrillPreparation(requested, shortDrillSelection.current, ok, axis));
      return true;
    });
  }
  async function startCrownMovementShort() {
    if (!earthLinkScope || !preparationNamespace || !earthMatchTarget || !preparedDevelopment || !crownMasteryMatchday ||
        !movementReviewAllowed || movementEffect?.kind==='active' || !reviewRouteAvailable() ||
        !sameOrdinaryLivePreparation(earthMatchTarget,preparation)) return false;
    const target=earthMatchTarget;
    const id=crypto.randomUUID()+':0';
    const next=await onDevelop(current =>
      !current.development?.coach && preparationChoice(current,target,true,true) &&
      sameOrdinaryLivePreparation(target,readPreparationTarget(preparationNamespace))
        ? startHomeProgram(current,'agility',false,id) : current);
    const mark=linkedMovementStart(state,next,target,id,incremental?.curve);
    if (!mark) return false;
    rememberLateMovement(earthLinkScope,mark);
    setMovementLink(mark);
    return true;
  }
  function startPrimaryCoach(axis: PrimaryAxisId) {
    const cycle = !disabled && convergence?.earth === undefined ? chosenDrillSelection.current : undefined;
    return onDevelop(s => startCoach(s, axis)).then(ok => {
      const confirmed = clubhouseV2 && nextTrainingUx
        ? confirmedHomeDrillStart(state, ok, 'coach', axis) : ok?.development?.coach?.axis === axis;
      if (confirmed) {
        setDrillOpen(false);
        rememberCommittedTraining(committedTrainingCyclePreparation(cycle, chosenDrillSelection.current, state, ok, axis, 'coach'));
      }
      return confirmed;
    });
  }
  const selectedForFundedRepeat = shortDrillSelection.current ??
    (preparedDevelopment && preparation?.development === 'live' && preparedIntent === trainingTarget ? preparation : undefined);
  const controlPlanTarget = convergence?.athletePlan && talent3 && clubhouseV2 && preparationNamespace &&
    reviewRouteAvailable() && trainingMode === 'live' &&
    (explicitlySelectedLive ?? (preparedDevelopment && preparedIntent === trainingTarget ? preparation : undefined));
  const controlPlan = controlPlanTarget && !controlPlanTarget.champion && controlPlanTarget.development === 'live' &&
    preparationChoice(state, controlPlanTarget, true) ? {
      key: JSON.stringify(controlPlanTarget), rival:controlPlanTarget.rival,
      open: (keyboard: boolean) => {
        setPointPlanDetour(controlPlanTarget);
        goFromControl('athlete', keyboard, 'talents');
      },
    } : undefined;
  const reviewWinningTraining = (round:CrownMasteryRound) => tab==='career' && postCrownLive && earthLinkScope && completeRpg &&
    preparationNamespace && developmentPreparationEnabled && crownMastery?.available && crownMastery.book &&
    convergence && convergence.earth===undefined && !choice && !matchdayKitSaving && !openArena && reviewRouteAvailable()
    ? crownTrainingRecall(state,crownMastery.book,round,convergence.rpg,{
        sideEnabled:Boolean(courtSideEnabled),earthAvailable:earthGoalForMatch!==undefined,remembered:preparation,
      }) : undefined;
  function openWinningTraining(round:CrownMasteryRound, keyboard:boolean) {
    if (matchdayKitWrite.current || quickBusy.current) return;
    const review=reviewWinningTraining(round);
    if (!review) return;
    setPlan(review.target.plan);
    if (courtSideEnabled) setCourtSide(review.target.side);
    rememberPreparation(review.target);
    setTrainingFocusRequest({axis:review.axis,keyboard});
    go('athlete','training');
  }
  function reviewRouteAvailable() {
    return !disabled && !pendingPlay && !onReopen && !problemText && !modal && !state.draft && !state.tour?.active;
  }
  const explicitCrownLiveSetup = postCrownLive && matchdayIntent?.postCrownOrdinaryLive === true &&
    (choice?.kind === 'ordinary' || (preparedIntent === matchdayIntent && preparation?.development === 'live'));
  // Leaving an explicitly editable Live setup to check an earned build is
  // an intentional return target. Retain only the current navigation choice;
  // gear, partner and techniques continue to be read from the authoritative
  // career, and no match is prepared until the player actually plays.
  function retainOrdinaryReviewPreparation(target: PreparationTarget) {
    if (!unifiedLife) return true; // Historical profile behavior stays unchanged.
    if (!preparationNamespace || !reviewRouteAvailable() || matchdayKitWrite.current || quickBusy.current ||
        openArena || crownSeries?.book?.active || state.trialPartner || state.sportResearch) return false;
    const current = editableOrdinaryLivePreparation(state,matchdayIntent,plan,
      courtSideEnabled ? courtSide : undefined,explicitCrownLiveSetup);
    if (!sameOrdinaryLivePreparation(target,current)) return false;
    rememberPreparation(target);
    // Commit only the existing local navigation hint for a cold app return.
    mirrorReturnCarry(preparationNamespace);
    setChoice(undefined);
    return true;
  }
  const ordinaryTechniqueSetup = convergence && careerEvolution && staminaCareer && integratedRpg && talent3 &&
    clubhouseV2 && developmentPreparationEnabled && (trainingMode === 'live' || explicitCrownLiveSetup) && reviewRouteAvailable() &&
    !openArena && !matchdayKitSaving && !crownSeries?.book?.active
    ? ordinaryTechniquePreparation(state, convergence.rpg, matchdayIntent, plan, courtSideEnabled ? courtSide : undefined,
        explicitCrownLiveSetup)
    : undefined;
  const reviewMatchdayTechniques = ordinaryTechniqueSetup && !quickBusy.current ? (keyboard: boolean) => {
    if (!retainOrdinaryReviewPreparation(ordinaryTechniqueSetup)) return;
    setTechniqueDetour(ordinaryTechniqueSetup);
    goFromControl('athlete', keyboard, 'talents');
  } : undefined;
  const returnFromTechniqueReview = tab === 'athlete' && athleteTab === 'talents' && techniqueDetour &&
    sameOrdinaryLivePreparation(techniqueDetour, ordinaryTechniqueSetup) && !quickBusy.current
    ? techniqueDetour : undefined;
  const pointPlanReturn = pointPlanDetour && controlPlan?.key === JSON.stringify(pointPlanDetour) &&
    convergence?.rpg.activeAngle && convergence.rpg.learnedAngle && angleAccess(convergence.rpg) ? {
      rival:pointPlanDetour.rival,
      open: (keyboard: boolean) => {
        rememberPreparation(pointPlanDetour);
        setChoice(undefined);
        goFromControl('matchday', keyboard);
      },
    } : undefined;
  const fundedRepeat = tab === 'home' && !drillOpen && clubhouseV2 && contextualDrill && lifestyleB &&
    developmentPreparationEnabled && trainingMode === 'live' && selectedForFundedRepeat &&
    !selectedForFundedRepeat.champion && Boolean(preparationNamespace) &&
    convergence && convergence.earth === undefined && !disabled && !pendingPlay && !modal && !onReopen && !problemText && incremental
    ? { rival:selectedForFundedRepeat.rival, start: async (axis: PrimaryAxisId, keyboard: boolean) => {
      if (fundedHomeRepeatAxis(incremental.inc, state) !== axis) return false;
      const started = await startPrimaryHomeDrill(axis, false, selectedForFundedRepeat);
      if (started && keyboard) requestAnimationFrame(() => {
        routeContent.current?.querySelector<HTMLButtonElement>('[data-testid="wx-train-anchor"]')?.focus();
      });
      return started;
    } } : undefined;
  // UI preference only; every leg uses the existing guarded activity write.
  const routineTarget = selectedForFundedRepeat;
  const routineNamespace = preparationNamespace && `${preparationNamespace}:${state.athlete.createdAtMs}`;
  const routineKey = routineTarget && drillTargetKey(routineTarget);
  const routineAuthority = useRef<{ namespace: string; key: string } | undefined>(undefined);
  const drillPlanHome = tab === 'home' && !drillOpen && clubhouseV2 && contextualDrill &&
    lifestyleB && developmentPreparationEnabled && routineNamespace && convergence && convergence.earth === undefined &&
    !pendingPlay && !onReopen && !problemText && !modal && !state.draft && !state.tour?.active && incremental;
  const localRoutine = drillPlanHome && routineNamespace ? readDrillPlan(routineNamespace) : undefined;
  const restoreSetup = !disabled && drillPlanHome ? restorableDrillSetup(state, localRoutine, Boolean(choice || preparedChoice)) : undefined;
  const restoreDrillPlan = restoreSetup && routineNamespace ? { rival: restoreSetup.rival, open: () => {
    const now = readDrillPlan(routineNamespace);
    const setup = now?.id === localRoutine?.id ? restorableDrillSetup(state, now, Boolean(choice || preparedChoice)) : undefined;
    if (!setup || drillTargetKey(setup) !== drillTargetKey(restoreSetup) || !setup.plan) return;
    rememberPreparation(setup);
    setPlan(setup.plan);
    setCourtSide(courtSideEnabled ? setup.side : undefined);
  } } : undefined;
  const routeForDrillPlan = drillPlanHome && trainingMode === 'live' && routineTarget && !routineTarget.champion &&
    routineNamespace && routineKey
    ? { namespace: routineNamespace, key: routineKey, target: routineTarget } : undefined;
  const drillPlan: DrillPlanTarget | undefined = routeForDrillPlan
    ? { namespace: routeForDrillPlan.namespace, key: routeForDrillPlan.key, rival: routeForDrillPlan.target.rival, setup: routeForDrillPlan.target, start: async (request, leg) => {
      const requestedId = drillLeg(request, leg);
      const next = await onDevelop(current => {
        const stored = readDrillPlan(routeForDrillPlan.namespace);
        if (routineAuthority.current?.namespace !== routeForDrillPlan.namespace || routineAuthority.current.key !== routeForDrillPlan.key ||
            !stored || stored.id !== request.id || stored.attempted !== leg || stored.target !== routineKey ||
            stored.axes[0] !== request.axes[0] || stored.axes[1] !== request.axes[1] ||
            !preparationChoice(current, routeForDrillPlan.target, true) ||
            phaseOf(stored, current) !== (leg === 0 ? 'first' : 'second')) return current;
        return startHomeProgram(current, request.axes[leg], false, requestedId);
      });
      if (!next || next.development?.home?.drillId !== requestedId ||
          phaseOf(request, next) !== (leg === 0 ? 'first-active' : 'second-active')) return false;
      if (routineAuthority.current?.namespace === routeForDrillPlan.namespace && routineAuthority.current.key === routeForDrillPlan.key)
        rememberCommittedTraining(routeForDrillPlan.target);
      return true;
    } } : undefined;
  routineAuthority.current = routeForDrillPlan;
  const reviewMatchdayTraining = lifestyleB && nextTrainingUx && completeRpg && clubhouseV2 &&
    developmentPreparationEnabled && preparationNamespace && incremental?.inc.version === INC_VERSION_V2 &&
    convergence && convergence.earth === undefined && reviewRouteAvailable() && !matchdayKitSaving &&
    !state.training && state.development && !state.development.home && !state.development.coach &&
    !trialPick && AXES.some(axis => state.athlete.axes[axis] < DEVELOPMENT_CAP) &&
    matchdayIntent?.live && !matchdayIntent.champion && !matchdayIntent.arenaEvent && !matchdayIntent.elite &&
    matchdayIntent.ordinaryName === matchdayIntent.rivalName
    ? (keyboard: boolean) => {
      if (matchdayKitWrite.current) return;
      const target = developmentPreparationTarget(state, matchdayIntent, 'live', plan, courtSideEnabled ? courtSide : undefined);
      if (!target) return;
      rememberPreparation(target);
      setChoice(undefined);
      goFromControl('athlete', keyboard, 'training');
    } : undefined;
  const partnerReviewTarget = developmentPreparationEnabled && preparationNamespace && state.cleared > 0 &&
    (trainingMode === 'live' || explicitCrownLiveSetup) && reviewRouteAvailable() &&
    !openArena && !matchdayKitSaving && !crownSeries?.book?.active
    ? editableOrdinaryLivePreparation(state,matchdayIntent,plan,courtSideEnabled ? courtSide : undefined,explicitCrownLiveSetup)
    : undefined;
  const reviewLivePartner = partnerReviewTarget && !quickBusy.current ? (keyboard: boolean) => {
    if (!retainOrdinaryReviewPreparation(partnerReviewTarget)) return;
    // Remember only the navigation return. Do not alter the selected partner.
    partnerDetour.current = partnerReviewTarget;
    goFromControl('athlete', keyboard, 'partner');
  } : undefined;
  const inspectedTarget = partnerDetour.current;
  const returnFromPartnerReview = inspectedTarget && !quickBusy.current &&
    sameOrdinaryLivePreparation(inspectedTarget,partnerReviewTarget) ? partnerReviewTarget : undefined;
  const primaryReceiptAxis = receipt?.axis !== 'endurance' ? receipt?.axis : undefined;
  const nextBaseProgress = clubhouseV2 && contextualDrill && nextTrainingUx && incremental?.curve
    && primaryReceiptAxis && state.development && !disabled && !onReopen && !problemText && convergence?.earth === undefined
    ? effortProgress(state, primaryReceiptAxis, incremental.curve) : undefined;
  const drillContinuation = primaryReceiptAxis && nextBaseProgress && nextBaseProgress.goal > nextBaseProgress.effort
    ? { remaining: nextBaseProgress.goal - nextBaseProgress.effort, open: (keyboard: boolean) => {
      setTrainingFocusRequest({ axis: primaryReceiptAxis, keyboard });
      // The receipt's exact axis owns this explicit navigation's focus.
      go('athlete', 'training');
    } } : undefined;
  const reviewAllocation = completeRpg && nextTrainingUx && incremental?.inc.version === INC_VERSION_V2;
  // The build detour keeps the same editable ordinary Live fixture, not a draft
  // or a second path to learning/equipment. Existing Attributes owns both writes.
  function keepBuildReviewPreparation() {
    if (trainingMode !== 'live' || !developmentPreparationEnabled || !preparationNamespace ||
        !matchdayIntent?.live || matchdayIntent.champion || matchdayIntent.arenaEvent || matchdayIntent.elite ||
        matchdayIntent.ordinaryName !== matchdayIntent.rivalName || state.trialPartner || state.tour?.active || state.draft) return;
    const target = developmentPreparationTarget(state, matchdayIntent, 'live', plan, courtSideEnabled ? courtSide : undefined);
    if (!target) return;
    rememberPreparation(target);
    setChoice(undefined);
  }
  const trainerBudget: AthleteTrainerBudgetControls | undefined =
    nextTrainingUx && incremental?.inc.version === INC_VERSION_V2 && !problemText && !onReopen
      ? { inc: incremental.inc, buy: axis => { void incremental.act({ op: 'buy', track: axis, count: 1 }); } }
      : undefined;
  function openDevelopmentMatchday(target: { rivalName: string; champion: boolean }, mode: 'live' | 'quick', keyboard: boolean) {
    if (developmentPreparationEnabled && preparationNamespace) {
      const preparationTarget = developmentPreparationTarget(state, target, mode, plan, courtSideEnabled ? courtSide : undefined);
      if (preparationTarget) {
        rememberPreparation(preparationTarget);
        setChoice(undefined);
      }
    }
    goFromControl('matchday', keyboard);
  }

  const developmentMatch = nextTrainingUx && incremental?.inc.version === INC_VERSION_V2 && trainingMode && trainingTarget
    && !disabled && !onReopen && !problemText && !pendingPlay && !state.draft && !state.training
    && !state.development?.home && !state.development?.coach && convergence?.earth === undefined
    ? { rival: trainingTarget.rivalName, mode: trainingMode, chosen: trainingTarget !== next, open: (keyboard: boolean) => openDevelopmentMatchday(trainingTarget, trainingMode, keyboard) }
    : undefined;
  // Points already earned can be spent on the way to court. Opening the sheet spends nothing.
  const earlyDevelopmentRoute = !competitionActive && earlyDevelopmentPointRoute(state, matchdayIntent);
  const unspentPoints = earlyDevelopmentRoute && careerWorldPage() && premiumAthlete && incremental?.inc.version === INC_VERSION_V2 && convergence &&
    !competitionActive && !state.draft && !state.tour?.active && !state.trialPartner && !disabled && !problemText && !onReopen && !pendingPlay
    ? availableSp(convergence.rpg) : 0;
  const matchSkillPoints = unspentPoints > 0 ? { count: unspentPoints, open: (keyboard: boolean) => {
    openAllocationFromResult.current = true;
    goFromControl('athlete', keyboard, 'training');
  } } : undefined;
  const crownTrainingTarget = tab === 'career' && playtest && living && mayNavigateJournal &&
    developmentPreparationEnabled && preparationNamespace && developmentMatch?.mode === 'quick'
    ? crownTrainingPreparation(state, trainingTarget, plan) : undefined;
  const selectedForHomeMove = (choice?.kind === 'ordinary' && choice.name === trainingTarget?.rivalName) ||
    (preparedDevelopment && preparedIntent === trainingTarget);
  const selectedHomeMove = tab === 'home' && !modal && developmentMatch?.mode === 'live' && preparationNamespace
    ? homeMoveTarget(state, trainingTarget, selectedForHomeMove, plan, courtSideEnabled ? courtSide : undefined) : undefined;
  const currentMoveRequest = homeMoveRequest.current?.namespace === preparationNamespace ? homeMoveRequest.current : undefined;
  const movePhase = incremental && homeMoveOutcome(incremental.inc, selectedHomeMove, currentMoveRequest);
  const movePreparation = movePhase && incremental && selectedHomeMove && preparationNamespace && developmentMatch
    ? {
        rival: selectedHomeMove.rival,
        phase: movePhase,
        open: developmentMatch.open,
        relocate: () => {
          const price = moveQuote(incremental.inc);
          if (price === null || price > incremental.cashCents) return;
          const request = { namespace: preparationNamespace, target: selectedHomeMove, nextTier: incremental.inc.tier + 1, price };
          homeMoveRequest.current = request;
          void (async () => {
            try {
              // Only the authority publishes a Move. The view never predicts a debit or gain.
              if (await incremental.act({ op: 'move' })) return;
            } catch { /* The existing write path reports the failure. */ }
            if (homeMoveRequest.current === request) homeMoveRequest.current = undefined;
          })();
        },
      } : undefined;
  const homeRankFlag = lifestyleB && typeof location !== 'undefined' && ['localhost','127.0.0.1','[::1]'].includes(location.hostname) &&
    new URLSearchParams(location.search).getAll('homeRank1').join(',') === '1';
  const rankProjectTarget = homeRankFlag && tab === 'home' && preparationNamespace && developmentPreparationEnabled &&
    completeRpg && convergence && convergence.earth === undefined && !drillOpen && !pendingPlay && !problemText &&
    !onReopen && !modal && !trialPick && trainingTarget?.live && trainingTarget.ordinaryName === trainingTarget.rivalName &&
    !trainingTarget.champion && !trainingTarget.arenaEvent && !trainingTarget.elite
    ? developmentPreparationTarget(state, trainingTarget, 'live', plan, courtSideEnabled ? courtSide : undefined) : undefined;
  const rankProjectScope = useRef('');
  rankProjectScope.current = rankProjectTarget ? JSON.stringify([preparationNamespace, rankProjectTarget]) : '';
  const rankProjectKey = rankProjectScope.current;
  const rankProjectReview = rankProjectTarget ? {rival:rankProjectTarget.rival, open: (axis:PrimaryAxisId, keyboard:boolean, committed?:DeltaState) => {
    if (rankProjectScope.current !== rankProjectKey || !preparationChoice(committed ?? state,rankProjectTarget,true)) return;
    setChoice(undefined);
    rememberPreparation(rankProjectTarget);
    setTrainingFocusRequest({axis,keyboard});
    go('athlete','training');
  }} : undefined;
  const gearReady = nextTrainingUx && !disabled && incremental?.inc.version === INC_VERSION_V2
    && trainingMode && trainingTarget && !pendingPlay && !state.draft && !state.tour?.active && !onReopen && !problemText;
  const caseReceiptOffer=modal&&unifiedLife&&gearReady&&rewardInfo&&!resultBusy&&!choice&&
    resultCaseOpportunity(state,rewardInfo,{record:liveRecord,resultPP,block:livePpBlock});
  const defaultCasePreparation=()=>{
    if(!rewardInfo||optedInToLocalSetup.current||choice)return;
    const verified=rewardInfo.won ? winDevelopment : resolveLossPreparation(true,true);
    if(verified)return verified;
    // A settled canonical ordinary result may return to the currently admitted
    // Live setup (rather than forcing a Quick mode the current club disallows).
    // Do not create a title/arena/trial route to accommodate equipment.
    return resultCaseCanonicalPreparation(state,rewardInfo,trainingTarget,plan,courtSideEnabled?courtSide:undefined,postCrownLive);
  };
  const caseResultPreparation=caseReceiptOffer && (
    preparedDevelopment&&preparation&&preparedIntent?.rivalName===preparation.rival
      ? preparation
      : defaultCasePreparation());
  const caseReturn=caseDetour&&preparedDevelopment&&preparation&&preparedIntent?.rivalName===caseDetour.rival&&
    caseDetour.seq===state.matchSeq&&caseDetour.career===state.athlete.createdAtMs&&caseDetour.frontier===state.cleared&&
    preparation.development===caseDetour.development&&!state.draft&&!problemText&&!onReopen&&!pendingPlay&&!disabled
    ? {rival:caseDetour.rival,open:(keyboard:boolean)=>{
      setCaseDetour(undefined);
      goFromControl('matchday',keyboard);
    }} : undefined;

  // An exact prepared Crown Live route already has its own return control.
  // Do not offer the generic late Quick shortcut as a conflicting next action.
  const exactCrownTrainingReturn = crownMasteryMatchday && preparedDevelopment &&
    Boolean(earthMatchTarget && sameOrdinaryLivePreparation(earthMatchTarget,preparation)) &&
    tab==='athlete' && athleteTab==='training';
  const trainingMatch = receipt && !exactCrownTrainingReturn ? developmentMatch : undefined;
  const openEarnedSchoolTraining = (schoolAxis: PrimaryAxisId | 'endurance', keyboard = false) => {
    if (!clubhouseV2 || !developmentPreparationEnabled) {
      openSchoolTraining(schoolAxis, keyboard);
      return;
    }
    if (!mayNavigateJournal || state.draft || state.tour?.active) return;
    // A running program remains the only actionable training. Never retarget
    // it, or advertise a primary-axis choice that the player cannot make now.
    const idle = !state.training && state.development && !state.development.home &&
      !state.development.coach && completeRpg && convergence && convergence.earth === undefined;
    if (idle && schoolAxis !== 'endurance' && state.athlete.axes[schoolAxis] < DEVELOPMENT_CAP) {
      setTrainingFocusRequest({ axis: schoolAxis, keyboard });
      // Keep choice, plan, receiving side and preparation untouched. Athlete
      // already derives the named Matchday return from that exact target.
      go('athlete', 'training');
      return;
    }
    openSchoolTraining(schoolAxis, keyboard);
  };
  // After the Crown: the athlete goals the saved build can still pursue, and the ones it cannot.
  const elementTrainingAvailable=elementTrainingV1 && convergence && canTrainElementAtCap(convergence.rpg);
  const afterCrownAthleteGoals = convergence && clubhouse && state.cleared === FRONTIERS.length
    ? athleteHorizon(state, convergence.rpg, { integrated: integratedRpg, curve: incremental?.curve,elementTraining: Boolean(elementTrainingAvailable) }) : undefined;
  const afterCrownAthleteRoutes: AthleteGoalRoutes = {
    element: elementTrainingAvailable ? (axis,keyboard)=>{
      setElementGoalReview({axis,keyboard});
      goFromControl('athlete',keyboard,'training');
    } : undefined,
    talents: talent3 ? keyboard => goFromControl('athlete', keyboard, 'talents') : undefined,
    train: completeRpg && clubhouseV2 ? (axis, keyboard) => openEarnedSchoolTraining(axis, keyboard) : undefined,
  };
  // The unfinished Crown Mastery round is the first suggested post-Crown objective when it can be prepared now.
  const masteryReady = Boolean(crownMastery && clubhouse && !problemText && !onReopen && crownMastery.available && postCrownLive &&
    !disabled && !pendingPlay && !modal && preparationNamespace);
  // A Crown Mastery round for the rival the player already prepared keeps the player's plan and side.
  const ownPreparation = (rival: string) => preparedDevelopment && preparation?.development === 'live' && !preparation.champion &&
    preparation.rival === rival ? preparation : undefined;
  const masteryPlan = (rival: string) => ownPreparation(rival)?.plan ?? suggestedCrownPlan(rival, crownMastery?.book?.rounds[0]?.plan);
  const masterySide = (rival: string) => ownPreparation(rival)?.side;
  const masteryRival = crownMastery?.book && crownMastery.book.rounds.length < 2
    ? CROWN_SERIES_RIVALS.find(rival => !crownMastery.book!.rounds.some(round => round.rival === rival)) : undefined;
  const afterCrownMastery: ObjectiveCandidate | undefined = !masteryReady || !crownMastery ? undefined
    : !crownMastery.book ? { id: 'mastery:start', kind: 'mastery', title: t(arenaCopy('Crown Mastery'), 'Мастерство после Короны'),
      detail: t(arenaCopy('Beat both Crown pairs with two different opening plans.'), 'Обыграйте обе пары Короны с двумя разными стартовыми планами.'),
      label: t('Take on the challenge', 'Принять вызов'), act: () => crownMastery.start() }
    : masteryRival ? { id: 'mastery:' + masteryRival, kind: 'mastery',
      title: t(arenaCopy(`Crown Mastery · ${crownMastery.book.rounds.length}/2`), `Мастерство после Короны · ${crownMastery.book.rounds.length}/2`),
      detail: t(`Next: ${masteryRival} on court`, `Дальше: ${masteryRival} на корте`),
      label: t(`Prepare · ${PLAN_LABELS.en[masteryPlan(masteryRival)]}`, `Подготовка · ${PLAN_LABELS.ru[masteryPlan(masteryRival)]}`),
      act: keyboard => prepareCrownMasteryRival(masteryRival, masteryPlan(masteryRival), masterySide(masteryRival), keyboard) }
    : undefined;
  // The set the player already prepared leads After the Crown: it is their choice, and it still applies.
  const preparedLate = preparedDevelopment && preparation?.development === 'live' && !preparation.champion &&
    preparedIntent?.postCrownOrdinaryLive === true && mayNavigateJournal ? preparation : undefined;
  const afterCrownPrepared: ObjectiveCandidate | undefined = preparedLate ? { id: 'prepared:' + preparedLate.rival, kind: 'prepared',
    title: t(`Your prepared set vs ${preparedLate.rival}`, `Ваш подготовленный сет против ${preparedLate.rival}`),
    detail: [preparedLate.plan ? PLAN_LABELS[ru ? 'ru' : 'en'][preparedLate.plan] : undefined,
      preparedLate.side === 'left' ? t('receive left', 'приём слева') : preparedLate.side === 'right' ? t('receive right', 'приём справа') : undefined,
      t('Live or Quick stays your choice', 'Live или быстрый сет — на ваш выбор')].filter(Boolean).join(' · '),
    label: t('Continue match setup', 'Продолжить подготовку к матчу'),
    act: keyboard => goFromControl('matchday', keyboard) } : undefined;
  const reviewOwnedTitleGear = () => tab==='career' && canOpenCrownCollection && gearReady &&
    !openArena && !crownSeries?.book?.active && !state.sportResearch && !matchdayKitSaving &&
    trainingTarget?.postCrownOrdinaryLive && trainingTarget.ordinaryName===trainingTarget.rivalName
    ? crownTitleGear(state) : undefined;
  const ownedTitleGear = reviewOwnedTitleGear();
  const afterCrownTitleGear: ObjectiveCandidate | undefined = ownedTitleGear && {
    id: 'title-gear:' + ownedTitleGear.model, kind: 'title-gear',
    title: archiveModelName(t, ownedTitleGear.model, true),
    detail: `${t('From your title at', 'Из титульного кейса:')} ${venueName(FRONTIERS[ownedTitleGear.club]!.name, ru)} · ${gearDeltaText(ownedTitleGear.comparison, ru,(state.archive?.rarityPoolV1===4||(state.archive?.rarityPoolV1===5||(state.archive?.rarityPoolV1===6||state.archive?.rarityPoolV1===7)))?n=>signedGearPoints(n,state.archive):undefined)}`,
    label: t('Compare with worn kit', 'Сравнить с надетым'),
    act: keyboard => {
      if (matchdayKitWrite.current || quickBusy.current || !trainingTarget || reviewOwnedTitleGear()?.model!==ownedTitleGear.model) return;
      setGearReturn({model:ownedTitleGear.model, career:state.athlete.createdAtMs, seq:state.matchSeq,
        frontier:state.cleared, rival:trainingTarget.rivalName, champion:false, titleLive:true, keyboard});
      setFocusSlot(archiveModel(ownedTitleGear.model).slot);
      goFromControl('athlete', keyboard, 'equipment');
    },
  };
  const declinePractice = drillOpen && tab === 'home' && practiceReturn?.development === 'live' && !practiceReturn.champion &&
    practiceReturn === preparation && preparedIntent?.rivalName === practiceReturn.rival && developmentMatch?.mode === 'live' &&
    developmentMatch.rival === practiceReturn.rival ? { ...developmentMatch, open: (keyboard: boolean) => {
      setDrillOpen(false);
      developmentMatch.open(keyboard);
    }} : undefined;
  const reviewUpgrade = gearReady && rewardInfo?.source === 'live' && rewardInfo.won && earned
    ? (model: ModelId, keyboard: boolean) => {
      if (!earned.draws.some(draw => draw.id===model && (!draw.duplicate || masteryDuplicateOutcome(state.archive,earned,model)?.kind==='promoted')) || !state.archive?.owned.includes(model)) return;
      // Keep the explicitly chosen detour if app reloads after review or equip,
      // before the player uses the existing Match setup control.
      if (!choice && !crownSeries?.book?.active && resultGearPreparationTarget(state, winDevelopment, trainingTarget))
        prepareFromResult(true);
      setGearReturn({ model, career: state.athlete.createdAtMs, seq: state.matchSeq, frontier: state.cleared,
        rival: trainingTarget.rivalName, champion: trainingTarget.champion });
      onDismissReward();
      setFocusSlot(archiveModel(model).slot);
      goFromControl('athlete', keyboard, 'equipment');
    } : undefined;
  const reviewPurchasedKit = gearReady && convergence && tab === 'athlete' && athleteTab === 'equipment'
    ? (model: ModelId, keyboard: boolean) => {
      const purchaseIndex = purchasedKitReview(state, model);
      if (purchaseIndex === undefined || state.archive?.equipped[archiveModel(model).slot] === model) return;
      setGearReturn(previous => ({ model, purchaseIndex, purchaseReviewId: (previous?.purchaseReviewId ?? 0) + 1,
        keyboard, career: state.athlete.createdAtMs, seq: state.matchSeq,
        frontier: state.cleared, rival: trainingTarget.rivalName, champion: trainingTarget.champion }));
      setFocusSlot(archiveModel(model).slot);
    } : undefined;
  // Keep the review mounted through an in-flight save or recoverable error.
  // Action availability remains governed by gearReady, not by the React key.
  const gearReview = gearReturn && trainingTarget && tab === 'athlete' && athleteTab === 'equipment'
    && !state.draft && !state.tour?.active
    && gearReturn.career === state.athlete.createdAtMs && gearReturn.seq === state.matchSeq && gearReturn.frontier === state.cleared
    && gearReturn.rival === trainingTarget.rivalName && gearReturn.champion === trainingTarget.champion
    && (!gearReturn.titleLive || (trainingTarget.postCrownOrdinaryLive && trainingTarget.ordinaryName===trainingTarget.rivalName))
    && (gearReturn.purchaseIndex === undefined || purchasedKitReview(state, gearReturn.model) === gearReturn.purchaseIndex)
    && archiveModel(gearReturn.model).slot === focusSlot && state.archive?.owned.includes(gearReturn.model)
    ? gearReturn : undefined;
  const gearMatch = gearReady && gearReview
    ? { model: gearReview.model, rival: gearReview.rival, mode: gearReview.titleLive ? 'live' as const : trainingMode, focusComparison: gearReview.keyboard, open: (keyboard: boolean) => {
      // Crown Matchday offers both ordinary Live and Quick. Return to the selected setup, not a new intent.
      if (gearReview.titleLive) goFromControl('matchday', keyboard);
      else if (trainingMode === 'live') openDevelopmentMatchday({ rivalName: gearReview.rival, champion: gearReview.champion }, trainingMode, keyboard);
      else goFromControl('matchday', keyboard);
    } }
    : undefined;
  useEffect(() => {
    if (routeRequest.current !== 'athlete' || tab === 'athlete' && athleteTab !== 'equipment') setGearReturn(undefined);
  }, [tab, athleteTab]);
  function openTraining() {
    if (state.livingV1) { openLivingTraining(); return; }
    if (!contextualDrill) { go('athlete', 'training'); return; }
    go('home');
    setDrillOpen(true);
  }
  function dailyActionFor(row: DailyRow): DailyAction | undefined {
    const world = incremental?.inc.world;
    if (!world || worldBlocked || modal || state.draft || state.tour?.active || competitionActive ||
        crownSeries?.book?.active || state.trialPartner ||
        quickBusy.current || matchdayKitWrite.current) return;
    const detail = dailyName(row);
    const action = (label: string, open: (keyboard:boolean) => void): DailyAction => ({kind:row.k,label,detail,open});
    const hasPreparation = Boolean(choice || preparation || preparedIntent || calledIntent || listedIntent);
    if (row.k === 'drills') {
      if (state.training || state.development?.home || state.development?.coach || activeElement || !contextualDrill && !state.livingV1) return;
      return action('Train at home', () => openTraining());
    }
    if (row.k === 'partners') return action('Review partners', keyboard => goFromControl('athlete',keyboard,'partner'));
    if (row.k === 'courts') return action('Review club opponents', keyboard => goFromControl('career',keyboard));
    // These actions are explicitly chosen, but must not silently replace another prepared matchup.
    if (row.k === 'plan' && !hasPreparation && (row.p === 'balanced' || row.p === 'net_pressure' || row.p === 'patient_defense')) {
      const selectedPlan = row.p;
      return action('Prepare '+planWord(selectedPlan,t,selectedPlan), keyboard => {
        setPlan(selectedPlan); goFromControl('matchday',keyboard);
      });
    }
    if (row.k === 'revenge' || row.k === 'newpair') {
      const eligibleName=(name:string)=>row.k==='revenge'
        ? Object.hasOwn(world.rivals,name) && world.rivals[name]!.run<0
        : !Object.hasOwn(world.rivals,name) || !world.rivals[name]!.best;
      // The actual queued challenger is already prepared; do not replace it.
      if (matchdayIntent && eligibleName(facingKey(matchdayIntent.rivalName)) &&
          (matchdayIntent.live || matchdayIntent.postCrownOrdinaryLive || matchdayIntent.lateLive)) {
        return action('Prepare vs '+matchdayIntent.rivalName, keyboard=>goFromControl('matchday',keyboard));
      }
      if (hasPreparation) return;

      const available=deltaFrontier(state).ordinaryRivals.filter(({name}) => {
        const intent=matchIntent(state,{kind:'ordinary',name},postCrownLive);
        return intent?.ordinaryName===name && !intent.champion && (intent.live || intent.postCrownOrdinaryLive);
      });
      const eligible=available.filter(({name}) => eligibleName(name));
      const rival=eligible[0]?.name;
      if (rival) return action('Prepare vs '+rival, keyboard => {
        chooseMatchday({kind:'ordinary',name:rival}); goFromControl('matchday',keyboard);
      });
      return;
    }
    if (['plan','revenge','newpair'].includes(row.k)) return;
    const near=nearDailyCourtTask(row)&&Boolean(matchdayIntent&&(row.k==='sets'||row.k==='games'||matchdayIntent.live||matchdayIntent.postCrownOrdinaryLive||matchdayIntent.lateLive));
    return {...action('Match setup', keyboard => goFromControl('matchday',keyboard)),...(near?{nearCompletion:true,detail:`${detail} · ${row.have}/${row.n}`}:{})};
  }
  useEffect(() => {
    if (onReopen || tab !== 'home') setDrillOpen(false);
  }, [onReopen, tab]);

  const isX3 = uxVariant === 'wave-x3';
  const tideAngle = talent3 && experience && convergence && incremental?.inc.version === INC_VERSION_V2 &&
    !disabled && !onReopen && !problemText && !pendingPlay
    ? tideSoftAngleDecision(state, convergence.rpg, trainingTarget) : undefined;

  const reachedSchool = universeContext?.schoolProgress.find(school => school.status === 'current')?.id;
  // Practice is a detachable court, never a reservation or an implicit tactic
  // change. Back only opens the same ordinary Matchday selected before the lesson.
  const reviewSchoolDrill=(school:SchoolDrillOffer['school'])=>{
    if (!unifiedLife || !convergence || tab!=='career' || !mayNavigateJournal || !clubhouse || !living ||
        matchdayKitSaving || matchdayKitWrite.current || quickBusy.current || openArena || crownSeries?.book?.active) return;
    const q=new URLSearchParams(location.search);
    if (['proof','offline','localoffline'].some(key=>q.has(key))) return;
    return schoolDrillOffer(state,convergence.rpg,school,matchdayIntent,plan,courtSideEnabled?courtSide:undefined,
      q.get('unifiedA6332')==='1'?2:q.get(UNIFIED_A633_FLAG)==='1',combinedSportingWarmup);
  };
  function returnFromSchoolDrill(offer:SchoolDrillOffer,keyboard:boolean) {
    if (reviewSchoolDrill(offer.school)?.key!==offer.key) return false;
    goFromControl('matchday',keyboard);
    return true;
  }

  const crownMentorReady = careerEvolution && postCrownLive && clubhouse && living && livingV05 &&
    livingWorldEnabled(exhibitionQuery) && mayNavigateJournal && crownMastery?.available &&
    preparationNamespace && developmentPreparationEnabled && !matchdayKitSaving;
  const selectedMentorSide=courtSideEnabled ? courtSide : undefined;
  const resultMentorReady = careerEvolution && postCrownLive && clubhouse && living && livingV05 &&
    livingWorldEnabled(exhibitionQuery) && crownMastery?.available && preparationNamespace && developmentPreparationEnabled &&
    !disabled && !resultBusy && !pendingPlay && !onReopen && !problemText && !state.draft && !state.tour?.active &&
    !openArena && !crownSeries?.book?.active && !matchdayKitSaving && Boolean(modal);
  const reviewResultMentors=()=>resultMentorReady && rewardInfo
    ? resultMentorLessons(state,rewardInfo,liveRecord,convergence?.rpg.earnedSets.at(-1),
      courtSideEnabled ? liveRecord?.setup.courtSideV1 : undefined,preparation)
    : [];
  function applyResultMentor(offer:CrownMentorVisit,keyboard:boolean) {
    if (matchdayKitWrite.current || quickBusy.current) return;
    const current=reviewResultMentors().find(lesson=>lesson.school===offer.school && lesson.anchor===offer.anchor &&
      sameOrdinaryLivePreparation(offer.target,lesson.target));
    if (!current) return;
    setChoice(undefined);
    setPlan(current.target.plan);
    if (courtSideEnabled) setCourtSide(current.target.side);
    rememberPreparation(current.target);
    onDismissReward();
    goFromControl('matchday',keyboard);
    setUniversePrep({school:current.school,tab:'matchday',keyboard,mentorVisit:current});
  }
  const prepareWorldCrownRival = tab==='career' && careerEvolution && postCrownLive && preparationNamespace &&
    developmentPreparationEnabled && mayNavigateJournal && !disabled && !pendingPlay && !modal && !openArena &&
    !state.draft && !state.tour?.active && !crownSeries?.book?.active && !matchdayKitSaving
    ? (rival:string) => crownRivalPreparation(state,rival,{plan,side:courtSide,sideEnabled:Boolean(courtSideEnabled),
        selected:choice,remembered:preparation})
    : undefined;
  const winningChronicleRound = chronicleWinningRound(state,liveRecord,crownMastery?.book);
  const chronicleDevelopment = winningChronicleRound && prepareWorldCrownRival?.(winningChronicleRound.rival)
    ? reviewWinningTraining(winningChronicleRound) : undefined;
  // A projected default is not a chosen set. Only this empty Career state
  // may ask the earned mentor for a fresh list of available opponents.
  const mentorCanSelectFresh = integrity && tab==='career' && !choice && !preparation && !openArena &&
    !disabled && !pendingPlay && !modal && !onReopen && !problemText && !state.draft && !state.tour?.active;
  const reviewCrownMentor = (school:string) => {
    if (!crownMentorReady) return [];
    const visits=crownMentorVisits(state,school,matchdayIntent,selectedMentorSide,preparation,mentorCanSelectFresh);
    return choice ? visits.filter(visit=>visit.target.rival===matchdayIntent?.rivalName) : visits;
  };
  const earnedMentorVisits=tab==='career' ? ['kiln','bedrock'].flatMap(reviewCrownMentor) : [];
  function applyCrownMentor(offer:CrownMentorVisit,keyboard:boolean) {
    const current=tab==='career' && reviewCrownMentor(offer.school).find(visit=>
      visit.anchor===offer.anchor && sameOrdinaryLivePreparation(visit.target,offer.target));
    if (!current || matchdayKitWrite.current) return;
    setChoice(undefined);
    setPlan(current.target.plan);
    rememberPreparation(current.target);
    goFromControl('matchday',keyboard);
    setUniversePrep({school:current.school,tab:'matchday',keyboard,mentorVisit:current});
  }
  const returnMentorAnchor=crownMentorReady && universeCue?.mentorVisit
    ? crownMentorReturn(state,universeCue.mentorVisit,matchdayIntent,preparation,plan,selectedMentorSide) : undefined;
  const schoolReturn = clubhouse && mayNavigateJournal && universeCue?.tab === 'matchday' &&
    schoolSetupVisitStillMatches(universeCue.visit, state, reachedSchool, matchdayIntent, Boolean(courtSideEnabled));
  const schoolPrepCue = universeCue && universeSchool && (!universeCue.mentorVisit || returnMentorAnchor) &&
    !disabled && !state.draft && !state.tour?.active && !modal && !onReopen && (
          <aside ref={universeCueRef} tabIndex={-1} className="universe-prep-cue" data-testid="universe-prep-cue" aria-label={t('Optional school cue', 'Подсказка школы')}>
            <div>
              <small>{t('Look for this on court', 'На что смотреть в игре')}</small>
              <strong>{universeSchool.name}</strong>
              <p>{getUniverseSport(universeCue.school, ru ? 'ru' : 'en').courtCue}</p>
              {schoolReturn && <button type="button" className="x2-btn is-quiet" data-testid="wx-return-to-current-school" onClick={() => {
                go('career');
                requestJournalSchool(request => request + 1);
              }}>{t(`Back to ${universeSchool.name}`, `Назад: школа «${universeSchool.name}»`)}</button>}
              {returnMentorAnchor && <button type="button" className="x2-btn is-quiet" style={{minHeight:44}}
                data-testid="wx-return-to-earned-mentor" onClick={() => {
                  matchdayRivalProfile.current=returnMentorAnchor;
                  go('career');
                }}>{t(`Return to ${universeSchool.name}`, `Вернуться в школу «${universeSchool.name}»`)}</button>}
            </div>
            <button type="button" className="x2-btn is-quiet" onClick={event => {
              if (event.detail === 0) routeContent.current?.focus({ preventScroll: true });
              setUniversePrep(undefined);
            }}>{t('Dismiss', 'Скрыть')}</button>
          </aside>
        );

  const exhibitionSide = exhibitionActive?.loaded.setup.courtSideV1;
  const exhibitionPlanLabel = exhibitionActive && [PLAN_LABELS[ru ? 'ru' : 'en'][exhibitionActive.plan],
    exhibitionSide === 'left' ? t('Receive left', 'Приём слева')
      : exhibitionSide === 'right' ? t('Receive right', 'Приём справа') : undefined].filter(Boolean).join(' · ');
  const returnFromExhibition = () => {
    exhibitionReturn.current = exhibitionActive ?? undefined;
    setClubExhibition(undefined);
  };
  const rankedHomeEntry = tab === 'home' && rankedCompetition && !competitionActive && !activeArenaHomeReadOnly && (
          typeof location!=='undefined' && premiumSport4Enabled(new URLSearchParams(location.search))
          ? <RankedHomeEntry place={personalRank?.you.place} view={rankedWorldContext?.actualRank} disabled={competitionDisabled} t={t} onBrowse={keyboard=>browseRanked(keyboard)} onReviewGear={visualPilot?reviewRankedEntry:undefined} entries={[
              {tier:'league',available:rankedCompetition.canStart,start:async keyboard=>{if(!competitionDisabled&&rankedCompetition.canStart&&await rankedCompetition.start())rankedOpen(keyboard);}},
              ...(rankedCup ? [
                {tier:'open' as const,available:rankedCup.canStart&&rankedCup.access.ready,start:async (keyboard:boolean)=>{if(!competitionDisabled&&rankedCup.canStart&&await rankedCup.start())rankedOpen(keyboard);}},
                {tier:'regional' as const,available:rankedCup.canStartRegional&&rankedCup.regionalAccess.ready,start:async (keyboard:boolean)=>{if(!competitionDisabled&&rankedCup.canStartRegional&&await rankedCup.startRegional())rankedOpen(keyboard);}},
                {tier:'national' as const,available:Boolean(rankedCup.canStartNational&&rankedCup.nationalAccess?.ready),start:async (keyboard:boolean)=>{if(!competitionDisabled&&rankedCup.canStartNational&&await rankedCup.startNational?.())rankedOpen(keyboard);}},
                {tier:'world' as const,available:Boolean(rankedCup.canStartWorld&&rankedCup.worldAccess?.ready),start:async (keyboard:boolean)=>{if(!competitionDisabled&&rankedCup.canStartWorld&&await rankedCup.startWorld?.())rankedOpen(keyboard);}},
              ] : [])
            ]}/>
          : competitionCards());
  const homeGym = incremental && <IncHomePanel sponsorMatch={sponsorMatch} clubhouse={clubhouse} rankProjectReview={rankProjectReview} reviewTrainerDrill={trainerDrillReview} movePreparation={movePreparation} fundedRepeat={fundedRepeat} drillPlan={drillPlan} restoreDrillPlan={restoreDrillPlan} lifestyleB={lifestyleB && !drillOpen && !problemText && !pendingPlay} earthActive={convergence?.earth !== undefined} earthCapped={Boolean(convergence && convergence.rpg.effort.endurance >= 90)} prop={convergence ? { ...incremental, rpg: convergence.rpg } : incremental} state={state} ru={ru} t={t} disabled={disabled || Boolean(onReopen)} />;
  const homeLifeShown = homeLife && ((!state.draft && !tourShut) || activeArenaHomeReadOnly);
  // The gym lives in the Invest section; while a set is being prepared the sections are away and it stands alone.
  const worldGym = (sectionOpen('invest') || Boolean(rankProjectReview)) && <MoreFold id="cw-home-gym" open={Boolean(rankProjectReview)} title={t('Home gym', 'Домашний зал')} icon={<Dumbbell size={20} aria-hidden="true" />}>{homeGym}</MoreFold>;
  const buildStrip = careerBuildNamespace && convergence && !state.draft && !state.tour?.active &&
        <HomeBuildStrip state={state} rpg={convergence.rpg} build={careerBuild} disabled={careerBuildBusy} ru={ru} t={t}
          onTrain={careerBuildDrillOpen ? careerBuildTrain : undefined}
          onAllocate={!careerBuildBusy ? axis => convergence.act({ type: 'allocate', axis }) : undefined}
          onEarth={careerBuildDrillOpen && completeRpg ? () => convergence.act({ type: 'train-earth' }) : undefined}
          onOpen={keyboard => goFromControl('athlete', keyboard, 'training')} />;
  const liveBuild = tab === 'matchday' && !competitionActive && !currentVeteranPick() && integratedRpg && convergence && !problemText && !onReopen && !state.tour?.active && !state.trialPartner &&
          matchdayIntent?.live && !matchdayIntent.champion && !matchdayIntent.arenaEvent && (!staminaCareer || staminaMatchday) && sectionOpen('talents') &&
          <IntegratedLiveBuild racketInKit={Boolean(ordinaryRacketTuning)} staminaCareer={staminaMatchday} rpg={convergence.rpg} racket={state.archive?.equipped.racket === BASE_RACKET_V1 && !isRacketModelV2(state.archive?.racketChoiceV1?.selected)
            ? state.archive?.racketChoiceV1?.selected : undefined} t={t} rivalName={matchdayIntent.rivalName}/>;
  const changeLanguage = (event: import("react").MouseEvent<HTMLAnchorElement>) => {
    if (!staminaCareer || !unmodifiedLocaleClick(event)) return;
    const key = localePreparationNamespace(presentationNamespace, window.location.href, event.currentTarget.href);
    if (!key) return;
    const target = tab === 'matchday' && reviewRouteAvailable() && !openArena && !academyVisit &&
      !universePrep && !trialPick && !quickBusy.current && !matchdayKitWrite.current
      ? captureLocalePreparation(state, choice, plan, courtSideEnabled ? courtSide : undefined,
        optedInToLocalSetup.current && !preparedIntent) : undefined;
    writePreparationTarget(key, target);
  };
  return (<BodyLevels value={livingBody}>
    {exhibitionActive && <Suspense fallback={<ExhibitionCourtWait t={t} onBack={returnFromExhibition}/>}>
    <ExhibitionCourt t={t} disposable={{
      kind: 'club-exhibition', loaded: exhibitionActive.loaded, rivalChoices: exhibitionActive.rivalChoices,
      physical: true, physicalScale: CONVERGENCE_SCALE, aimVersion: HELD_FAMILY_V2,
      experience, premium2, visualMode: 'premium-v1', unified: true, playtest: true,
      notice: exhibitionActive.loaded.quickMatchV1 === 1 ? '' : exhibitionActive.loaded.veteranClubExhibitionV1===1 ? t(`Veteran club exhibition vs ${exhibitionActive.loaded.setup.rivalName} · ${exhibitionPlanLabel} · your current kit and techniques · no rewards or career progress`,
        `Ветеранский показательный сет: ${exhibitionActive.loaded.setup.rivalName} · ${exhibitionPlanLabel} · ваши текущие экипировка и приёмы · без наград и прогресса карьеры`) : t(`Club exhibition vs ${exhibitionActive.loaded.setup.rivalName} · ${exhibitionPlanLabel} · no rewards or career progress`,
        `Показательный сет: ${exhibitionActive.loaded.setup.rivalName} · ${exhibitionPlanLabel} · без наград и прогресса карьеры`),
      onBack: returnFromExhibition,
    }} /></Suspense>}
    <div
      className="x2"
      style={exhibitionActive ? { display: 'none' } : undefined}
      inert={Boolean(exhibitionActive) || undefined}
      data-testid="unified-career"
      data-alpha-art={unifiedLife || undefined}
      data-premium-visual-pilot={visualPilot || undefined}
      data-career-world={incremental?.inc.world ? '' : undefined}
      data-court-noir={courtNoir ? 'core-v1' : undefined}
      data-premium-visual-route={visualPilot ? tab : undefined}
      data-ux-direction={clubhouse ? "clubhouse" : undefined}
      data-alpha-rewards={typeof location!=='undefined' && careerLifeEnabled(location) || undefined}
      data-beta={resultB || undefined}
      data-living={living || undefined}
      data-truth-ui={truthUi || undefined}
      data-convergence={Boolean(convergence) || undefined}
      data-closure={closure || undefined}
      data-experience={experience || undefined}
      data-premium2={premium2 || undefined}
      data-ux={uxVariant}
      data-playtest={playtest || undefined}
      data-match-seq={state.matchSeq}
      data-draft={state.draft ? 'yes' : 'no'}
      data-racket={state.archive?.equipped.racket ?? 'starter'}
      data-jersey={state.archive?.equipped.jersey ?? 'starter'}
    >
      <header inert={modal || undefined} className="x2-top">
        {courtNoir && <span className="cn-wordmark" aria-label="Padel: Road to Glory">PADEL</span>}
        <div className="x2-wallet" aria-label={t('Balances', 'Баланс')}>
          <span
            className="x2-coin"
            data-testid="wx-cash"
            title={formatCashCents(state.athlete.economy.cashCents)}
            aria-label={formatCashCents(state.athlete.economy.cashCents)}
          >
            {formatCompactCashCents(state.athlete.economy.cashCents, ru ? 'ru' : 'en')}
          </span>
          <span className="x2-coin x2-coin-pp" data-testid="wx-pp" aria-label={`Padel Points ${pp % 1 === 0 ? pp : pp.toFixed(1)}`}><PadelBallIcon size={15} /><b>{pp % 1 === 0 ? pp : pp.toFixed(1)}{courtNoir && !ru ? ' PP' : null}</b></span>
          {!incremental?.inc.world && <span className="x2-coin x2-coin-xp"><b>{convergence ? t('Career XP', 'XP карьеры') : 'XP'}</b>{state.xp}</span>}
        </div>
        {streak && returnWorld?.returnStreakEnrolledV1!==1 && <span className="cw-trial-tag cw-return-test-tag" data-testid="cw-return-test-tag" aria-label="Return streak TEST"><span>Return </span>TEST</span>}
        {living2 && !state.livingEnrolledV1 && <span className="cw-trial-tag" data-testid="cw-trial-tag"><span className="sr-only">Living home </span>Trial</span>}
        <div className="x2-top-actions">
          {/* Career World keeps the sound in Settings. */}
          {incremental?.inc.world ? null : clubhouse && living ? <ClubhouseSoundSwitch compact className="x2-icon-btn" testId="wx-audio-toggle"
            enabled={!muted} ru={ru} onToggle={toggleMute} /> : <button
            type="button"
            className="x2-icon-btn"
            data-testid="wx-audio-toggle"
            aria-pressed={muted}
            aria-label={muted ? t('Unmute sound', 'Включить звук') : t('Mute sound', 'Выключить звук')}
            onClick={toggleMute}
          >
            {muted ? <VolumeX size={16} aria-hidden="true" /> : <Volume2 size={16} aria-hidden="true" />}
          </button>}
          {incremental?.inc.world ? <button type="button" className="x2-icon-btn" data-testid="cw-settings-open" aria-label="Settings" aria-haspopup="dialog" onClick={() => setComfort(true)}><Settings size={18} aria-hidden="true" /></button>
            : <a className="x2-icon-btn" href={languageHref} aria-label={t('Switch to Russian', 'Переключиться на английский')} onClick={changeLanguage}>{ru ? 'EN' : 'RU'}</a>}
        </div>
      </header>

      {contextualDrill && <HomeDrill noir={courtNoir && !ru} world={incremental?.inc.world} peak={peakMastery(state, incremental?.inc)} comparePrograms={clubhouseV2} curve={incremental?.curve} nextTrainingUx={nextTrainingUx} completeRpg={completeRpg} rpg={convergence?.rpg} earthSeconds={earthRemaining === undefined ? undefined : Math.ceil(earthRemaining / 1000)}
        state={state} ru={ru} t={t} open={drillOpen && !onReopen && tab === 'home' && !modal}
        disabled={disabled || Boolean(activeElement)} receipt={receipt} practiceReturn={declinePractice ?? (drillOpen && chosenDrillSelection.current &&
          developmentMatch?.mode === 'live' && developmentMatch.rival === chosenDrillSelection.current.rival
            ? { ...developmentMatch, open: keyboard => { setDrillOpen(false); developmentMatch.open(keyboard); } } : undefined)}
        onClose={() => setDrillOpen(false)}
        onTrain={startPrimaryHomeDrill}
        onCoach={startPrimaryCoach}
        onToggle={() => void onDevelop(toggleHomeProgram)}
        onStop={stopHomeDrill}
        onGear={incremental ? undefined : axis => void onDevelop(s => buyHomeTrainingEquipment(s, axis))}
        onReviewPrimary={clubhouseV2 && completeRpg && convergence && nextTrainingUx && !disabled && !pendingPlay &&
          !onReopen && !problemText && !state.draft && !state.training && !state.development?.home &&
          !state.development?.coach && convergence.earth === undefined ? (axis, keyboard) => {
          if (resultFocus.current === 'training') resultFocus.current = undefined;
          setTrainingFocusRequest({axis, keyboard});
          setDrillOpen(false);
          // TrainingFocusRequest owns focus; the generic route focus would override its axis.
          go('athlete', 'training');
          return true;
        } : undefined}
        onOptions={(axis, keyboard) => {
          focusFromHomeDrill.current = keyboard;
          if (resultFocus.current === 'training') resultFocus.current = undefined;
          setFocusAxis(completeRpg && convergence ? 'endurance' : axis);
          setDrillOpen(false);
          go('athlete', 'training');
        }}
      />}
      {problemText && !blockedReceipt && !(clubhouse && living && resultB && modal) && (
        <div role="alert" className="x2-alert">
          <span>{blockedRecordedSet(state.draft, {
            confirmedDiscard: Boolean(clubhouse && integratedRpg && canPlayLive && safeDraftExit && checkpoint?.attempts.length),
            checkpointFailed: Boolean(liveCheckpointProblem), finished: Boolean(finished),
          }) ? blockedRecordedSetCopy(t) : clubhouse && liveCheckpointProblem && !finished
            ? t('This saved Live set could not be resumed. A Quick result is not available for this set.',
              'Сохранённый живой сет не удалось продолжить. Быстрый результат для него недоступен.')
            : problemText}</span>
          {onReopen && <button type="button" className="x2-btn is-small" onClick={onReopen}>{t('Reopen', 'Открыть')}</button>}
        </div>
      )}

      {experience && living && homeStory && tab === 'home' && !state.draft && !modal && !onReopen && (
        <HomeStorySheet {...(clubhouse ? earnedJournal : {})} currentOrdinaryRival={careerLifeEnabled(location) ? journalOrdinaryRival : undefined} honestGoal={honestJournalGoal} preciseRead={preciseJournalRead} premiumStory={premium2} state={state} ru={ru} seen={storySeen} onSeen={rememberStory} onDismiss={() => setHomeStory(false)} />
      )}
      {livingSheet && <Sheet id="living-training" title="Training">{livingSheet}</Sheet>}
      {comfort && !modal && <ComfortSheet muted={muted} files={careerFiles} trial={trial} onSound={toggleMute} onClose={() => setComfort(false)}
        {...(living2 ? { onMore: () => { setComfort(false); go('home'); afterRoute('home', () => openDeck('cw-home-deck', 'more')); } } : {})}
        language={<a href={languageHref} lang={ru ? 'en' : 'ru'} data-testid="cw-comfort-language" onClick={changeLanguage}>{ru ? 'English' : 'Русский (unfinished)'}</a>} />}
      {unboxedReceipt && <CaseOpening {...(state.archive?.manualMergeV1 ? { revealed: state.archive.cases.filter(c => !sealed.includes(c)), onUpgrade: upgradeItem } : {})} courtNoir={courtNoir} key={unboxedReceipt.seq} receipt={unboxedReceipt} state={state} disabled={worldBlocked} onClose={() => setUnboxed(current => current?.seq === unboxedReceipt.seq ? undefined : current)}
        firstJourney={state.matchSeq <= 12 && unboxedReceipt.kind === 'earned' && unboxedReceipt.milestone === 'milestone:first-win'} rpg={convergence?.rpg}
        remaining={!showReward ? sealed.length : 0} onNext={!showReward && sealed.length > 0 ? () => openOne(sealed[0]!) : undefined}
        onWear={async id => (await onDevelop(s => s.archive ? equipArchiveModel(s, id, s.archive.revision) : s))?.archive?.equipped[archiveModel(id).slot] === id} />}
      {homeShop && !modal && tab === 'home' && incremental?.inc.world && <HomeShop noir={courtNoir} state={state} inc={incremental.inc} act={incremental.act} disabled={disabled} onClose={() => setHomeShop(false)} />}
      {(heroIntro || heroEdit && tab === 'home' && !modal) && <HeroIntro name={athleteName.value ?? state.athlete.athleteName} look={heroIntro ? undefined : heroLook.chosen ?? PAINTED} place={worldStage(0, 0)} onDone={(look, name) => {
        if (name && name !== (athleteName.value ?? state.athlete.athleteName)) void athleteName.save(athleteName.value, name === state.athlete.athleteName ? '' : name);
        heroLook.choose(look); setHeroEdit(false);
      }} />}
      {worldScene !== undefined && !modal && incremental?.inc.world && <StoryScene courtNoir={courtNoir} key={worldScene} inc={incremental.inc} scene={worldScene} replacement={typeof worldScene==='number'?alphaChapterBeats(worldScene,state,ratingView?.ledger,ru,reputationCups):undefined} ru={ru} onClose={() => closeScene(worldScene)} />}
      {worldScene===undefined && activeAlphaMoment && allowMoment && incremental?.inc.world && <StoryScene courtNoir={courtNoir} key={activeAlphaMoment.id} inc={incremental.inc} interlude={activeAlphaMoment} ru={ru} onClose={()=>closeAlphaMoment(activeAlphaMoment.id)}/>}
      <main inert={modal || undefined} ref={routeContent}
        aria-label={keyboardRouteFocus || returnFromCup ? routeLabel[tab] : undefined}
        tabIndex={keyboardRouteFocus || returnFromCup ? -1 : undefined}
        data-testid={keyboardRouteFocus ? 'wx-route-content' : undefined}
        className={`x2-main ${tab === 'home' || tab === 'matchday' ? 'is-bleed' : ''}`}>
        {/* Career World says nothing here: the match ticket below already shows the next set. */}
        {tab === 'home' && !incremental?.inc.world && carryNotice && !state.draft && !onReopen && !problemText &&
          <ReturnCarryNotice notice={carryNotice} ru={ru} t={t} onDismiss={() => setCarryNotice(undefined)} />}
        {!visualPilot && rankedHomeEntry}
        {tab === 'home' && (
          <WaveX2Home courtNoir={courtNoir}
            competitionEntry={visualPilot ? rankedHomeEntry : undefined}
            onChooseOpponent={visualPilot ? homeLifeRoutes.choose : undefined}
            displayName={athleteName.value} athleteKitColor={athleteKit.value}
            onEditPlayer={displayNameScope && incremental?.inc.world && !disabled && !pendingPlay && !onReopen && !problemText && !state.draft ? () => setHeroEdit(true) : undefined}
            afterTicket={stallHelp}
            goalLine={alphaRoad(road)&&state.cleared>=FRONTIERS.length&&!state.draft?worldGoalLine:undefined}
            worldJourney={!state.draft?alphaWorldJourney:undefined}
            activeCompetition={ratedWorldFocus&&comparableLocal?ratedWorldCard(true):onRoad(road)&&!state.draft?<RoadTicket plan={alphaRoad(road)?plan:undefined} onMatch={clubMatch}/>:eventNow?<EventTicket event={eventNow} journey={alphaWorldJourney} disabled={competitionDisabled} onGo={rankedOpen}/>:competitionActive?competitionCards():fairCupFocus?fairCupTicket:ratedWorldFocus?ratedWorldCard(true):undefined}
            returnCue={returnCue}
            returnInviteReady={Boolean(returnCue && returnEligible && returnLoss?.rival!==homePrimary?.rivalName)}
            recoveryCue={recoveryCue} titlePlanAdvice={homeTitlePlan}
            returnWorkoutReady={Boolean(returnWorkout)}
            returnEntry={courtNoir&&!ru&&!living2&&Boolean(incremental?.inc.world)}
            returnPanel={homeLife && incremental && !state.draft && !tourShut ? <HomeReturnSummary courtNoir={courtNoir} roomEntry={courtNoir&&!ru&&!living2&&Boolean(incremental.inc.world)} rival={homeRival} cups={reputationCups} state={state.roadV1?.field?known:state} waitingCases={state.roadV1?.field?sealed.length:0} rpg={convergence?.rpg}
              inc={homeInc!} act={incremental.act} returning={returning} workout={returnWorkout} routes={homeLifeRoutes} veteranProgress={homeVeteranProgress} t={t} ru={ru}
              disabled={disabled || Boolean(onReopen) || pendingPlay || Boolean(problemText)} /> : undefined}
            clubhouse={clubhouse}
            premium2={premium2}
            complete={complete}
            experience={experience}
            truthUi={truthUi}
            living={living}
            recentSet={living ? rewardInfo : undefined}
            onOpenChapter={openEarnedChapter}
            onOpenStory={living && !state.draft && !onReopen
              ? experience ? () => setHomeStory(true) : storySeen < deltaChapterCount(state) ? openLivingJournal : undefined
              : undefined}
            storyPin={living && clubhouse && experience && !state.draft && !state.tour?.active && !problemText && !onReopen && careerLifeEnabled(location)
              ? <HomeCareerBrief state={state} ru={ru} seen={storySeen} skipGoal={Boolean(nextClubRevisit(homeVeteranProgress))} onOpen={() => setHomeStory(true)} /> : undefined}
            playtest={playtest}
            isX3={isX3}
            state={known}
            ru={ru}
            t={t}
            disabled={disabled || (preparedDevelopment && Boolean(problemText || onReopen))}
            busyPlay={pendingPlay}
            omitUncommittedLineup={preserveDeclinedRematch}
            intent={homeIntent}
            clubGoalLine={mayNavigateJournal ? clubGoalHomeLine(followedClub, preparedDevelopment ? undefined : homeIntent, ru) : undefined}
            crownSeriesResume={seriesHomeContinuation ? { ...seriesHomeContinuation, open:keyboard => {
              const current = seriesRouteReady ? crownSeriesHomeContinuation(state,crownSeries?.book,savedSeriesPlan) : undefined;
              if (!current || current.round !== seriesHomeContinuation.round || current.rival !== seriesHomeContinuation.rival) return;
              seriesReturnFocus.current=keyboard;
              go('career');
            } } : undefined}
            preparedRematch={Boolean(preparedIntent) && !preparedDevelopment}
            preparedDevelopment={preparedDevelopment}
            savedSet={clubhouse && state.draft ? savedSetPhase(canPlayLive, checkpoint?.attempts.length ?? 0, Boolean(finished), liveCheckpointProblem) : undefined}
            explicitChoice={Boolean(choice)}
            integrity={integrity}
            onPlay={competitionActive?()=>rankedOpen(false):preparedDevelopment ? () => openMatchday() : preparedIntent ? () => void play(preparedIntent)
              : homeGoalIntent ? () => void play(homeGoalIntent) : playNext}
            onOpenMatchday={openMatchday}
            onOpenActiveTour={clubhouse && living && mayNavigateJournal && activeArenaTourResume(state,intent?.arenaEvent,plan)
              ? resumeActiveArenaTour : undefined}
            onOpenWardrobe={keyboard => goFromControl('athlete', keyboard, 'equipment')}
            onOpenCases={mayNavigateJournal && !state.draft && !state.tour?.active && !competitionActive ? keyboard=>{
              setCaseDetour(visualPilot && preparedDevelopment && preparation?.development && !preparation.champion &&
                preparedIntent?.rivalName===preparation.rival && preparationChoice(state,preparation,true,postCrownLive)
                ? preparation : undefined);
              resultFocus.current='cases';
              goFromControl('athlete',keyboard,'equipment');
            }:undefined}
            onReviewEarnedGear={gearReady && !modal && !trialPick && (!incremental?.inc.world || Boolean(firstEarnedHomeGear(known))) && trainingTarget?.live && !trainingTarget.champion && !trainingTarget.arenaEvent && !trainingTarget.elite
              ? (model, keyboard) => {
                if (matchdayKitWrite.current || quickBusy.current || firstEarnedHomeGear(state) !== model) return;
                setGearReturn({model, keyboard, career:state.athlete.createdAtMs, seq:state.matchSeq, frontier:state.cleared,
                  rival:trainingTarget.rivalName, champion:trainingTarget.champion});
                setFocusSlot(archiveModel(model).slot);
                goFromControl('athlete', keyboard, 'equipment');
              } : undefined}
            onOpenTraining={activeElement ? () => go('athlete','training') : openTraining}
            onReviewMatchupAxis={mayNavigateJournal && !activeElement && !modal && !onReopen && !problemText && !pendingPlay ? openSchoolTraining : undefined}
            athleteDevelopment={clubhouseV2 && completeRpg && convergence && mayNavigateJournal && !state.draft && !state.tour?.active
              ? { rpg: convergence.rpg, open: keyboard => {
                if (premiumAthlete && availableSp(convergence.rpg) > 0) {
                  openAllocationFromResult.current = true;
                  resultFocus.current = 'attributes';
                }
                goFromControl('athlete', keyboard, 'training');
              }, reviewSoftAngle: !disabled && !modal && !onReopen && !problemText && !pendingPlay &&
                angleAccess(convergence.rpg) && !convergence.rpg.learnedAngle ? () => {
                  homeTechniqueRequest.current = 'angle';
                  go('athlete', 'training');
                } : undefined,
                showMastery: integratedRpg && Boolean(careerBuildScope),
                elementTraining: elementTrainingV1,
                reviewNetRush: integratedRpg && careerBuildScope && !disabled && !modal && !onReopen && !problemText && !pendingPlay &&
                  netRushAccess(convergence.rpg) && !convergence.rpg.learnedNetRush ? () => {
                    homeTechniqueRequest.current = 'rush';
                    go('athlete', 'training');
                  } : undefined } : undefined}
            earthRemainingMs={completeRpg && !onReopen && !problemText ? earthRemaining : undefined}
            onOpenEarthTraining={keyboard => goFromControl('athlete', keyboard, 'training')}
            drillStatusButton={contextualDrill}
            drillReceipt={contextualDrill ? receipt : undefined}
            trainingMatch={trainingMatch}
            drillContinuation={drillContinuation}
            drillResult={courtNoir && !ru && contextualDrill && receipt ? drillResult(state, convergence?.rpg, incremental?.curve, receipt) : undefined}
            onUpgradeHome={() => void onDevelop(improveDeltaHome)}
            onCollect={() => void onDevelop(collectDelta)}
            incremental={incremental ? { tier: incremental.inc.tier, tiers: configOf(incremental.inc).maxTiers, signature: incremental.inc.career !== undefined, legacyWings:incremental.inc.legacyWings,
              ...(incremental.inc.world ? { world: { open: sectionOpen,
                lived: <RoomThings tier={incremental.inc.tier} world={incremental.inc.world} disabled={disabled} onShop={thingsOpen(state) && (!courtNoir || ru && living2) ? () => setHomeShop(true) : undefined} />,
                ...(courtNoir && !(ru && living2) && thingsOpen(state) ? { roomShop: () => setHomeShop(true) } : {}),
                ...(living2 ? { living: { ...(livingHint ? { hint: livingHint } : {}), pose: state.livingV1!.tired ? 'rest' : livingNow?.id ?? 'idle', part: state.livingV1!.energyMs / ENERGY_MS, badge: <LivingBadge state={state} />, kit: <Equipment inc={living2} delivery={delivery} using={state.livingV1!.tired ? undefined : livingNow?.id} />, ...(delivery ? { boxed: Boolean(delivery.opening ?? delivery.waiting.length), box: corner => <DeliveryBox inc={living2} delivery={delivery} corner={corner} disabled={disabled} /> } : {}),
                  ...(!livingNow && !state.livingV1!.tired && state.livingV1!.last ? (() => {
                    const last = state.livingV1!.last, drill = drillOf(last.drill);
                    const up = drill ? drill.axes.flatMap((a, i) => last.to[i]! > last.from[i]! ? [`${AXIS_WORD[a]} ${last.from[i]} → ${last.to[i]}`] : []) : [];
                    return { rested: up.length ? up.join(', ') : `${drill?.name ?? 'Workout'} saved` };
                  })() : {}),
                  says: state.livingV1!.tired ? 'Resting. Open training' : livingNow ? `${livingNow.name} goes on. Open training` : 'Open training', ...(sectionOpen('goals') && dealsOpen(state) ? { onDeals: () => { openDeck('cw-home-deck', 'deals'); } } : {}) },
                  ...(livingReady && !livingReady.ready && !livingBusy && livingWins?.have === 2 ? { objective: 'Get ready for the title set' } : {}) } : {}),
                ...(courtNoir && caseRow ? { reward: caseRow } : {}),
                ...(sectionOpen('tasks') ? { tasks: <DailyTasks state={state} world={incremental.inc.world} disabled={worldBlocked} actionFor={dailyActionFor} onSwap={k => { void incremental.act?.({ op: 'world-daily-swap', k }); }} onLook={() => noteSection('tasks')} /> } : {}),
                ready: living2 && !state.draft && ((state.roadV1?.field?undefined:readyCard) ?? (homeActivityNext && sectionOpen('goals') && <GoalBar goal={homeActivityNext} onOpen={() => { if(!state.roadV1?.field&&!ru&&state.cleared>=FRONTIERS.length&&!worldBlocked&&!competitionDisabled)followGoal(homeActivityNext,homeLifeRoutes,false);else openDeck('cw-home-deck', 'goals'); }} />)),
                story: <>{courtNoir && caseRow ? null : caseRow ?? homePair ?? homeNews}{!caseRow && !homePair && !homeNews && nextLine && <NextTimeLine line={nextLine} />}{worldChapter && <QuestCard inc={incremental.inc} chapter={worldChapter} storyChapter={alphaStoryChapter} mainQuest={mainQuest} unread={newChapter !== undefined} person={waiting[0]} onScene={setWorldScene}
                  onGo={worldBlocked || state.draft ? undefined : followStep} ru={ru} />}</>, ...(storySeen > 0 ? { keepsake: { peel: peelAfter(storySeen), given: storySeen >= GIVEN_AWAY, onOpen: () => setWorldScene(storySeen >= GIVEN_AWAY ? GIVEN_AWAY - 1 : PEEL_CHAPTER[peelAfter(storySeen)]) } } : {}),
                saving: saving && <SavingChip saving={saving} showGymStep={courtNoir && !ru} disabled={worldBlocked} onOpen={state.draft ? undefined : keyboard => { if (saving.short === 0 && saving.cash < saving.left) void incremental.act({ op: 'collect' });
                  else if (courtNoir && !ru && saving.kind === 'home' && openSavedHomePlan()) return;
                  else if (saving.short > 0 || saving.kind === 'project') homeLifeRoutes.panel?.('spend', keyboard); else homeLifeRoutes.buy?.(saving.kind as 'home' | 'wing', undefined, keyboard); }} />,
                titles: cabinetTitleIds(state,reputationCups?.titles,incremental.inc.world.titles), firstChampion:homeChampionDoors, memory:incremental.inc.world,
                sponsorRateCents:sponsorCentsH(state),audienceRateCents:audienceCentsH(incremental.inc), bankCents: collectable(incremental.inc, state), hourCents: sponsorCentsH(state) + audienceCentsH(incremental.inc), full: { cents: passiveCapacity(incremental.inc, state), hours: bankHours(incremental.inc) }, onCollect: () => { void incremental.act({ op: 'collect' }); },
                ...(courtNoir && !ru && !living2 ? { coach: ordinaryCoachStatus(state) } : {}),
                ...(state.development?.home ? { drill: { axis: state.development.home.axis, part: 1 - state.development.home.remainingMs / state.development.home.durationMs, leftMs: state.development.home.remainingMs, running: !state.development.home.paused && !state.development.coach && !state.draft && !state.training && state.development.home.remainingMs > 0 } } : {}),
                more: <>{homeLife && !state.draft && (courtNoir && !ru ? <HomeArchiveFold id="cn-home-record" label="Trophies & milestones" detail={`${state.cleared} club title${state.cleared === 1 ? '' : 's'}`} art={state.cleared > 0 ? <TitleArt id={`club-${state.cleared - 1}`} /> : <Trophy size={20} aria-hidden="true" />}>
                  <TrophyShelf mantel state={state} rpg={convergence?.rpg} inc={incremental.inc} veteranWins={clubRevisitWins} t={t} ru={ru} /></HomeArchiveFold> :
                  <TrophyShelf mantel state={state} rpg={convergence?.rpg} inc={incremental.inc} veteranWins={clubRevisitWins} t={t} ru={ru} />)}{!(courtNoir && !ru) && buildStrip}</> } } : {}),
              panel: (athlete: ReactNode, more: ReactNode, onPanels?: (ids: readonly string[]) => void) => <>{homeLifeShown &&
                <HomeLifeSection courtNoir={courtNoir} onPanels={onPanels} onLook={id => { if (id === 'invest' || id === 'goals') noteSection(id); }} athlete={incremental.inc.world && athlete} gym={incremental.inc.world && worldGym} more={more} open={sectionOpen} onAwards={openAwards} season={worldSeason} record={liveRecord} direction={worldDirection} rival={state.cleared < FRONTIERS.length ? next?.rivalName : undefined} cups={reputationCups} clubhouse={clubhouse} activeArena={activeArenaHomeReadOnly && tourShut} state={known} rpg={convergence?.rpg} inc={incremental.inc} act={incremental.act} routes={homeLifeRoutes} veteranProgress={homeVeteranProgress} veteranWins={clubRevisitWins}
                  disabled={disabled || Boolean(onReopen) || pendingPlay || Boolean(problemText)} t={t} ru={ru} />}
                {!rankedWorldContext?.actualCompetitionWorld && sectionOpen('pairs') && !state.draft && !state.tour?.active && <WorldCard t={t} you={t('You', 'Вы')} />}
                {!rankedWorldContext?.actualCompetitionWorld && revisitAvailable() && <WorldChallengeCard state={state} t={t} disabled={disabled || pendingPlay || matchdayKitSaving}
                  onPrepare={chooseWorldChallenge}/>}
                {!incremental.inc.world && buildStrip}
                {incremental.inc.world ? !homeLifeShown && <>{athlete}{worldGym}{more && <MoreFold id="cw-home-more" title={t('More at home', 'Ещё дома')} icon={<Layers size={20} aria-hidden="true" />}>{more}</MoreFold>}</> : homeGym}</> } : undefined}
          />
        )}
        {tab==='athlete'&&currentRankedReview&&!modal&&<section className="x2-card ranked-entry-preparation" data-testid="ranked-entry-return">
          <strong>{rankedEntryLabel(currentRankedReview.tier,t)}{rankedReviewOpponent?` · ${rankedReviewOpponent}`:''}</strong>
          {currentRankedReview.priorPoint?.ru===ru&&<p className="x2-small" data-testid="ranked-entry-prior-point">
            {t('Previous set','Предыдущий сет')} · {currentRankedReview.priorPoint.rival}: {currentRankedReview.priorPoint.title}
          </p>}
          <button type="button" className="x2-btn is-quiet ranked-league-primary" data-testid="ranked-entry-return-button"
            onClick={e=>returnRankedEntry(e.detail===0)}>{t('Return to event entry','К вступлению в турнир')}</button>
        </section>}
        {availableVeteranReview && <button type="button" className="x2-btn is-quiet" style={{minHeight:44}}
          disabled={disabled || pendingPlay || matchdayKitSaving} data-testid="road8-revisit-return-preparation"
          onClick={event=>returnVeteranPreparation(event.detail===0)}>
          {t(`Back to veteran setup vs ${availableVeteranReview.rival}`, `К ветеранскому матчу: ${availableVeteranReview.rival}`)}
        </button>}
        {tab === 'athlete' && athleteTab === 'training' && !premiumAthlete && convergence && <LegacyAthlete staminaCareer={staminaCareer} integratedRpg={integratedRpg} cupWithRpg={experience} rpg={convergence.rpg}
          delta={state} remaining={earthRemaining} disabled={disabled || Boolean(activeElement)} ru={ru} act={convergence.act} />}
        {tab === 'athlete' && athleteTab === 'partner' && returnFromPartnerReview && (
          <button type="button" className="x2-btn" style={{minHeight:44}} data-testid="wx-return-partner-preparation"
            onClick={event => goFromControl('matchday', event.detail === 0)}>
            {t(`Back to ${returnFromPartnerReview.rival} setup`, `К подготовке: ${returnFromPartnerReview.rival}`)}
          </button>
        )}
        {tab === 'athlete' && athleteTab === 'equipment' && showRacketChoice && state.archive?.racketChoiceV1 &&
          (state.archive.racketChoiceV1.selected || chooseRacket) && !state.draft && !state.tour?.active && !state.trialPartner &&
          <RacketChoicePanel integrated={integratedRpg} key={state.archive.racketChoiceV1.matchId} offer={state.archive.racketChoiceV1} t={t} ru={ru}
            disabled={disabled || pendingPlay || Boolean(modal || onReopen || problemText)}
            trial={integratedRpg && convergence && convergence.earth===undefined &&
              !crownSeries?.book?.active && !matchdayKitSaving && chooseRacket &&
              typeof location!=='undefined' && earnedRacketTrialEnabled(location) ? {
                scope:JSON.stringify([state.athlete.createdAtMs,state.matchSeq,state.archive.revision,convergence.rpg.ranks,convergence.rpg.effort]),
                load:model=>pendingPlay || disabled || modal || openArena || onReopen || problemText ||
                  quickBusy.current || matchdayKitWrite.current ? undefined
                  : earnedRacketTrial(state,convergence.rpg,state.archive!.racketChoiceV1!,model),
              } : undefined}
            choose={model=>chooseRacket?.(model)}/>}
        {tab === 'athlete' && (
          <WaveX2Athlete sealedCases={sealed} onClaimManualMerge={upgradeItem} onRarityTarget={pinRarityTarget}
            livingTraining={livingSheet || undefined}
            livingGearReq={livingGearReq}
            gearTiles={Boolean(incremental?.inc.world)} {...(incremental?.inc.world ? { sectionOpen, door: (id: Door) => doorOpen(state, incremental.inc, id), gearEarnedCaseRow: athleteTab === 'equipment' ? caseRow : undefined, openingStrip: <>{(!freshSection || ['gear', 'talents', 'partner'].includes(freshSection)) && worldStrip}</>, pairStory: (id: string) => <PairStory id={id} inc={incremental!.inc} state={state} ru={t('en','ru') === 'ru'} /> } : {})} partnerRanks={personalRank&&Object.fromEntries(personalRank.people.filter(p=>p.partner).map(p=>[p.partner!,p]))}
            equipmentMasteryPanel={equipmentMasteryPanel}
            displayName={athleteName.value} athleteKitColor={athleteKit.value}
            displayNameEditor={displayNameScope && !disabled && !pendingPlay && !onReopen && !problemText && !state.draft && !tourShut
              ? <AthleteDisplayName compact={unifiedLife} key={displayNameScope} {...athleteName} kit={kitColorScope ? athleteKit : undefined} look={incremental?.inc.world ? { value: heroLook.chosen, choose: heroLook.choose } : undefined} fallback={state.athlete.athleteName} t={t} /> : undefined}
            clubhouse={clubhouse}
            partnerComparison={!currentRankedReview && unifiedLife && returnFromPartnerReview && convergence && !problemText && !onReopen && !pendingPlay &&
              convergence.earth===undefined && !state.trialPartner && !matchdayKitSaving ? {
                state,rpg:convergence.rpg,target:returnFromPartnerReview,plan,side:courtSideEnabled ? courtSide : undefined,
                a633:new URLSearchParams(location.search).get('unifiedA6332')==='1'?2:new URLSearchParams(location.search).get('unifiedA6331')==='1',postCrownLive,
              } : undefined}
            nextRivalName={currentRankedReview?rankedReviewOpponent:integratedRpg && !state.draft && intent?.live && !intent.champion && !intent.arenaEvent && !intent.elite ? intent.rivalName : undefined}
            liveReceivingSide={courtSideEnabled}
            curve={incremental?.curve}
            truthfulTrainingDraft={truthfulTrainingDraft}
            premiumAthlete={premiumAthlete}
            gearFocusRecovery={rematchPreparation}
            detailedKitTotals={detailedKitTotals}
            elementTraining={elementTrainingAvailable && convergence ? <ElementTraining rpg={convergence.rpg} state={state}
              runningId={convergence.earthSessionId} remaining={convergence.earth}
              disabled={disabled || Boolean(problemText || onReopen || pendingPlay || modal || crownSeries?.book?.active)}
              act={convergence.act} t={t} integrated={integratedRpg}
              development={athleteDevelopmentV1 ? { crowned: state.cleared >= FRONTIERS.length } : undefined} /> : undefined}
            elementActive={Boolean(activeElement)}
            earthTraining={completeRpg && convergence ? <EarthTraining staminaCareer={staminaCareer} credit={incremental ? EARTH_EFFORT + (incProgression(configOf(incremental.inc), incremental.inc).enduranceBonus?.(EARTH_EFFORT) ?? 0) : undefined} rpg={convergence.rpg} state={state}
              remaining={earthRemaining} disabled={disabled || Boolean(activeElement)} act={action => {
                if (action.type !== 'train-earth' || !startPreparedEarth || !earthMatchTarget || !earthLinkScope ||
                    !preparedDevelopment || !preparation || disabled || Boolean(problemText || onReopen || pendingPlay || modal)) {
                  convergence.act(action);
                  return;
                }
                const before = convergence.rpg;
                void startPreparedEarth().then(session => {
                  if (!session) return;
                  const mark = lateEarthMark(earthMatchTarget, session, before);
                  rememberLateEarth(earthLinkScope, mark);
                  setEarthLink(mark);
                });
              }} t={t} ru={ru} trainerBudget={trainerBudget}/> : undefined}
            earthActive={completeRpg && convergence?.earth !== undefined}
            progressionPanel={convergence?.rpg.skillWebV1 ? <button type="button" className="x2-card" onClick={()=>chooseAthleteSubtab('talents')}>Skill web · {availableSp(convergence.rpg)} SP</button> : premiumAthlete && convergence ? <details className="em2-progression" ref={node => {
              if (node && openAllocationFromResult.current) {
                bringTool(node);
                node.open = true;
                openAllocationFromResult.current = false;
              }
            }}>
              <summary data-testid="wx-athlete-progression">
                <span>{completeRpg ? t('Attributes','Характеристики') : t('Athlete','Атлет')} · {t('Lv.','Ур.')} {athleteLevel(convergence.rpg)}</span>
                {availableSp(convergence.rpg) > 0 && <b>+{availableSp(convergence.rpg)} {t('to invest','к вложению')}</b>}
                {earthRemaining !== undefined && <small>{t('Endurance','Выносливость')} · {Math.ceil(earthRemaining / 1000)}{t('s',' с')}</small>}
              </summary>
              <LegacyAthlete staminaCareer={staminaCareer} integratedRpg={integratedRpg} cupWithRpg clubhouseCadence={clubhouse} directEarthTraining={completeRpg} rpg={convergence.rpg} delta={state} remaining={earthRemaining}
                reviewPermanentAllocation={reviewAllocation}
                sportingChoice={manualServiceCareerV1===6 && !openArena && !competitionActive && !state.draft && !driveLocked}
                ordinaryPracticeReturn={Boolean(manualServiceCareerV1===6 && ordinaryTechniqueSetup &&
                  sameOrdinaryLivePreparation(ordinaryTechniqueSetup,preparation) && !state.training && !state.development?.home &&
                  !state.development?.coach && convergence.earth===undefined && !new URLSearchParams(location.search).has('offline') && !new URLSearchParams(location.search).has('localoffline') && !new URLSearchParams(location.search).has('proof'))}
                comparePointPlans={reviewAllocation && convergence.athletePlan}
                controlPlan={controlPlan}
                ordinaryQuickPrep={developmentPreparationEnabled && trainingMode === 'quick'}
                preparedReturn={preparedDevelopment && preparedIntent && trainingMode && !disabled && !problemText && !onReopen && !pendingPlay
                  ? {rival: preparedIntent.rivalName, mode: trainingMode, open: openMatchday} : undefined}
                matchReturn={earlyDevelopmentRoute ? developmentMatch : undefined}
                disabled={disabled || (reviewAllocation && Boolean(problemText || onReopen || pendingPlay))}
                ru={ru} act={convergence.act} />
            </details> : undefined}
            talentWorkbench={convergence?.rpg.skillWebV1 ? <SkillWebPanel rpg={convergence.rpg} delta={state} act={convergence.act} blocked={disabled||driveLocked||openArena||Boolean(competitionActive||state.draft||state.tour?.active||state.trialPartner||state.sportResearch||convergence.earth!==undefined||state.training||state.development?.home||state.development?.coach||state.livingV1?.now)} /> : talent3 && convergence ? (
              <>
              {schoolPrepCue}
              <Suspense fallback={<section className="x2-card" role="status">{t('Opening techniques…','Открываем приёмы…')}</section>}>
              {specializationRebuild&&state.cleared>=(state.archive?.taskPPV1?1:FRONTIERS.length)&&<SpecializationRebuildPanel dailyTest={state.archive?.taskPPV1} rpg={convergence.rpg} delta={state} blocked={specializationRebuild.blocked||disabled} ru={ru} act={convergence.act}/> }
              <TalentWorkbench
                careerMastery={careerEvolution}
                flatDrivePilot={flatDrivePilot}
                ordinaryTechniquePilot={careerEvolution && staminaCareer && driveRpg?.techniqueProfileV1 === 'ordinary-techniques-v1'
                  ? {locked:driveLocked || openArena || matchdayKitSaving || Boolean(visualPilot && competitionActive),
                    sportingChoice:manualServiceCareerV1===6 && !openArena && !competitionActive && !state.draft} : undefined}
                postCapWaterTraining={Boolean(elementTrainingAvailable)}
                specializationFluency={specializationFluency}
                onApplySpecialization={specializationFluency
                  ? technique => convergence.act({type:'apply-live-specialization',technique}) : undefined}
                staminaCareer={staminaCareer} integratedRpg={integratedRpg}
                rpg={convergence.rpg}
                delta={state}
                disabled={disabled}
                ru={ru}
                storageNamespace={presentationNamespace ?? 'talent-v03-preview'}
                act={convergence.act}
                onTrainAxis={(axis, keyboard) => {
                  if (clubhouse && completeRpg && state.development)
                    setTrainingFocusRequest({axis, keyboard});
                  else setFocusAxis(axis);
                  chooseAthleteSubtab('training');
                }}
                onOpenPartners={() => chooseAthleteSubtab('partner')}
                pointPlanReturn={pointPlanReturn}
                ordinaryTechniqueReturn={returnFromTechniqueReview ? {rival:returnFromTechniqueReview.rival,
                  open:keyboard => goFromControl('matchday', keyboard)} : undefined}
              />
              </Suspense>
              </>
            ) : undefined}
            experience={experience}
            convergence={Boolean(convergence)}
            latestSetCredit={convergence?.rpg.earnedSets.at(-1)}
            playingRpg={!problemText && !onReopen && !pendingPlay ? convergence?.rpg : undefined}
            convergenceGearRanks={convergence ? { power: permanentRank(convergence.rpg, "power"), agility: permanentRank(convergence.rpg, "agility"), control: permanentRank(convergence.rpg, "control") } : undefined}
            truthUi={truthUi}
            living={living}
            playtest={playtest}
            integrity={integrity}
            key={gearReview ? `gear-${gearReview.purchaseIndex ?? 'earned'}-${gearReview.purchaseReviewId ?? 0}-${gearReview.model}-${state.matchSeq}` : focusSlot ?? 'athlete'}
            isX3={isX3}
            focusSlot={focusSlot}
            gearMatch={gearMatch}
            caseReturn={caseReturn}
            onReviewPurchasedKit={reviewPurchasedKit}
            focusAxis={focusAxis}
            trainingFocusRequest={trainingFocusRequest}
            onTrainingFocusApplied={request => setTrainingFocusRequest(current => current === request ? undefined : current)}
            beta={resultB}
            state={known}
            ru={ru}
            t={t}
            disabled={disabled}
            tab={athleteTab}
            onTab={chooseAthleteSubtab}
            onEquip={(id: ModelId) => void onDevelop(s => (s.archive ? equipArchiveModel(s, id, s.archive.revision) : s))}
            onEquipConfirmed={clubhouse && integrity ? async (id: ModelId) =>
              committedComparedKit(id, (await onDevelop(s => s.archive ? equipArchiveModel(s, id, s.archive.revision) : s))?.archive?.equipped)
              : undefined}
            ownedKitPresetNamespace={allowKitFitting && !modal && !problemText && !onReopen && !pendingPlay
              ? presentationNamespace : undefined}
            onConfirmKitFitting={allowKitFitting ? commitKitFitting : undefined}
            buildChoice={buildChoice}
            onBuildChoice={buildNamespace ? chooseBuild : undefined}
            preferKitAxis={careerBuild ? careerBuildKitAxis : undefined}
            careerPlanLabel={careerBuild ? buildName(careerBuild,ru) : undefined}
            careerBuildCard={careerBuildNamespace && convergence ? <CareerBuildCard staminaCareer={staminaCareer} state={state} rpg={convergence.rpg}
              build={careerBuild} onChoose={chooseCareerBuild} disabled={careerBuildBusy} ru={ru} t={t}
              trainerBudget={careerBuildDrillOpen ? trainerBudget : undefined}
              onTrain={careerBuildDrillOpen ? careerBuildTrain : undefined}
              onAllocate={!careerBuildBusy && !state.draft ? axis => convergence.act({ type: 'allocate', axis }) : undefined}
              onReviewPoint={reviewAllocation && !careerBuildBusy && !state.draft && !state.tour?.active
                ? axis => { if (revealAthletePoint(axis)) keepBuildReviewPreparation(); } : undefined}
              onLearnAngle={!careerBuildBusy && !state.draft && !state.tour?.active ? () => convergence.act({ type: 'learn-angle' }) : undefined}
              onReviewAngle={premiumAthlete && !careerBuildBusy && !state.draft && !state.tour?.active
                ? () => { if (revealAthleteTechnique(true)) keepBuildReviewPreparation(); } : undefined}
              onEarth={careerBuildDrillOpen && completeRpg ? () => convergence.act({ type: 'train-earth' }) : undefined}
              onFitKit={allowKitFitting && !careerBuildBusy ? axis => { setCareerBuildKitAxis(axis); chooseAthleteSubtab('equipment'); } : undefined}
            /> : undefined}
            onBuyCase={async (req: ArchiveRequest, revision?:number) =>
              Boolean(await onDevelop(s => (s.archive ? buyArchiveCase(s, req.kind==='sport'&&(req.mergeTarget??req.upgradeTarget)?archiveModel((req.mergeTarget??req.upgradeTarget)!).tier:archiveTier(s.cleared), req, revision??s.archive.revision) : s)))}
            onOpenPastSeriesCase={allowPastSeriesCase ? quote => onDevelop(current => applyPastSeriesCase(current, quote)) : undefined}
            onCommission={allowPastSeriesCase && state.archive?.cashCommissionV1 === 1 ? async (id: ModelId,revision:number) => Boolean(await onDevelop(s => commissionArchiveModel(s,id,revision))) : undefined}
            onTrainAxis={(axis: PrimaryAxisId, extended = false) => axis==='agility' && !extended && crownMasteryMatchday &&
              movementReviewAllowed && preparedDevelopment && earthMatchTarget &&
              sameOrdinaryLivePreparation(earthMatchTarget,preparation)
              ? void startCrownMovementShort() : lifestyleB && chosenDrillSelection.current
              ? void startPrimaryHomeDrill(axis, extended)
              : void onDevelop(s => (s.development ? startHomeProgram(s, axis, extended) : startDeltaTraining(s, axis)))}
            onToggleHomeProgram={() => void onDevelop(toggleHomeProgram)}
            drillReceipt={nextTrainingUx ? receipt : undefined}
            trainerBudget={trainerBudget}
            trainingMatch={trainingMatch}
            developmentMatch={clubhouseV2 && !trainingTarget?.arenaEvent && !exactCrownTrainingReturn ? developmentMatch : undefined}
            onCancelHomeProgram={stopHomeDrill}
            onBuyHomeEquipment={incremental ? undefined : (axis: PrimaryAxisId) => void onDevelop(s => buyHomeTrainingEquipment(s, axis))}
            onStartCoach={(axis: PrimaryAxisId) => lifestyleB && chosenDrillSelection.current
              ? void startPrimaryCoach(axis) : void onDevelop(s => startCoach(s, axis))}
            onCoachPausedHome={lifestyleB && preparationNamespace && preparation?.development === 'live' &&
              !preparation.champion && preparedIntent?.rivalName === preparation.rival && !crownSeries?.book?.active &&
              convergence?.earth === undefined && reviewRouteAvailable()
              ? axis => void onDevelop(current => startReviewedPausedFocusCoach(current, state, axis, preparation,
                  readPreparationTarget(preparationNamespace))) : undefined}
            onImproveAxis={(axis: PrimaryAxisId) => void onDevelop(s => improveDeltaAxis(s, axis))}
            ownSide={ownSide ?? courtSide}
            onSelectSide={(side: CourtSide) => {
              if (careerWorldPage() && courtSideEnabled) { keepOwnSide(state.athlete.createdAtMs, side); setOwnSide(side); putCourtSide(side); }
              if (!careerWorldPage() || state.cleared > 0 && state.athlete.preferredSide !== side) void onDevelop(s => selectDeltaSide(s, side));
            }}
            onInviteTrial={(id: string) => void onDevelop(s => inviteDeltaTrial(s, id))}
            trialMatchMode={trialPick && trialIntent ? (trialIntent.live ? 'live' : 'quick') : undefined}
            onOpenTrial={trialPick ? () => { chooseMatchday(trialPick); go('matchday'); } : undefined}
            onOpenChapter={openEarnedChapter}
            onSwitchPartner={(id: string) => void onDevelop(s => switchDeltaPartner(s, id))}
            onChoosePerk={(axis: PrimaryAxisId) => void onDevelop(s => chooseDeltaPerk(s, axis))}
          />
        )}
        {tab === 'matchday' && !currentVeteranPick() && showRacketChoice && !integratedRpg && !problemText && !onReopen && !state.tour?.active && !state.trialPartner &&
          state.archive?.racketChoiceV1?.selected === CONTROL_RACKET_V1 && state.archive.equipped.racket === BASE_RACKET_V1 &&
          matchdayIntent?.live && !matchdayIntent.champion && !matchdayIntent.arenaEvent &&
          <p className="x2-card x2-small" data-testid="wx-racket-ordinary-live">
            {t('Backyard Control racket worn · ordinary Live: −0.20 Power, +0.20 Control.',
               'В экипировке Backyard Control · обычный Live: −0,20 силы, +0,20 контроля.')}
          </p>}
        {((tab==='matchday' && !currentVeteranPick()) || (tab==='career' && !incremental?.inc.world) || (tab==='home' && visibleJourney?.followUp)) &&
          prioritizeLateChoice() && visibleJourney && nextJourney &&
          <LateCareerJourneyCard journey={visibleJourney} objective={nextJourney.objective} development={nextJourney.development}
            previous={receiptJourney?.previous} otherRecord={receiptJourney?.otherRecord}
            ready={Boolean(visibleJourney.followUp)} ru={ru} t={t}
            prepare={keyboard=>openJourneySetup(true,keyboard)} rematch={keyboard=>openJourneySetup(false,keyboard)} />}
        {tab === 'matchday' && !fairCupFocus && !ratedWorldFocus && !currentVeteranPick() && crownMasteryMatchday && matchdayIntent && !modal && !disabled && !pendingPlay && (
          <section className="x2-card" data-testid="crown-mastery-matchday">
            <p className="x2-small">{crownMastery?.book?.rounds.some(round => round.rival === matchdayIntent.rivalName)
              ? t('A winning setup is saved in Career. Current equipment and techniques apply.',
                'Победный план сохранён в Карьере. Используются текущая экипировка и приёмы.')
              : crownMastery?.book?.rounds[0]?.plan === plan
                ? t('Choose a different opening plan to earn the second setup. You can still play this set normally.',
                  'Для второго победного плана начните с другой тактики. Обычный сет доступен и так.')
                : t(arenaCopy('Try your plan in a Live set. Quick Result does not advance Crown Mastery.'),
                  'Испытайте план на корте. Быстрый результат не продвигает испытание.')}</p>
            {earthMatchTarget && (movementEffect || movementReviewAllowed) && <div data-testid="late-movement-match-link">
              {movementEffect?.kind==='completed' && <p role="status" className="x2-small" data-testid="late-movement-match-receipt"
                data-before={movementEffect.before} data-rank={movementEffect.rank}>
                {t(`Short Agility drill completed: +${movementEffect.effort} effort.`,
                  `Короткая тренировка ловкости завершена: +${movementEffect.effort} усилий.`)}
                {' '}{movementEffect.rank>movementEffect.before
                  ? t(`Base Agility ${movementEffect.before} → ${movementEffect.rank} applies in this Live setup.`,
                    `Базовая ловкость ${movementEffect.before} → ${movementEffect.rank} действует в этой настройке матча.`)
                  : t('Base Agility is unchanged. Effort counts toward the next level.',
                    'Базовая ловкость пока не изменилась. Усилия идут в зачёт следующего уровня.')}
              </p>}
              {movementEffect?.kind==='uncredited' && <p className="x2-small" data-testid="late-movement-no-credit">
                {t('No completed movement drill to credit here. Your matchup is still ready.',
                  'Для этой подготовки нет зачтённой тренировки движения. Настройка матча сохранена.')}
              </p>}
              {movementEffect?.kind==='active' && <p className="x2-small">
                {movementEffect.paused ? t('Movement drill paused. No credit yet.', 'Тренировка движения на паузе. Начислений пока нет.')
                  : t('Movement drill running. No credit yet.', 'Тренировка движения идёт. Начислений пока нет.')}
              </p>}
              {movementReviewAllowed && <button className="x2-btn is-quiet" style={{minHeight:44}} type="button"
                data-testid="late-movement-review-rival" onClick={event => {
                  rememberPreparation(earthMatchTarget);
                  setChoice(undefined);
                  setTrainingFocusRequest({axis:'agility',keyboard:event.detail===0});
                  go('athlete','training');
                }}>{t('Review movement preparation', 'Подготовка движения')}</button>}
            </div>}
            {earthMatchTarget && (earthGoalForMatch !== undefined || earthMatchEffect) && <div data-testid="late-earth-match-link">
              {earthMatchEffect?.kind === 'completed' && <p role="status" className="x2-small" data-testid="late-earth-match-receipt"
                data-before={earthMatchEffect.before} data-rank={earthMatchEffect.rank}>
                {t(`Completed Earth drill: +${earthMatchEffect.effort} effort.`, `Тренировка Земли завершена: +${earthMatchEffect.effort} усилий.`)}
                {' '}{earthMatchEffect.rank > earthMatchEffect.before
                  ? t(`Endurance ${earthMatchEffect.before} → ${earthMatchEffect.rank}.`, `Выносливость ${earthMatchEffect.before} → ${earthMatchEffect.rank}.`)
                  : t('Rank unchanged; effort counts toward the next rank.', 'Ранг пока не изменился: усилия идут в зачёт следующего ранга.')}
                {earthMatchEffect.lowerCost && <> {t('The same demanding action now uses less Stamina in Live.',
                  'То же трудное действие на корте теперь расходует меньше запаса сил.')}</>}
              </p>}
              {earthMatchEffect?.kind === 'active' && <p className="x2-small">
                {t('Earth drill is still running. No rank credit yet.', 'Тренировка ещё идёт. Ранг пока не начислен.')}</p>}
              {(earthGoalForMatch !== undefined || earthMatchEffect?.kind === 'active') && <button className="x2-btn is-quiet" style={{minHeight:44}}
                type="button" data-testid="late-earth-review-rival" onClick={event => {
                  rememberPreparation(earthMatchTarget);
                  setChoice(undefined);
                  setTrainingFocusRequest({axis:'endurance', keyboard:event.detail === 0});
                  go('athlete','training');
                }}>{t(`Review Endurance vs ${earthMatchTarget.rival}`, `Выносливость против ${earthMatchTarget.rival}`)}</button>}
            </div>}
            <button className="x2-btn is-quiet" style={{minHeight:44}} type="button" data-testid="crown-mastery-review-talents"
              onClick={event => {
                const target = developmentPreparationTarget(state, matchdayIntent, 'live', plan,
                  courtSideEnabled ? courtSide : undefined, true);
                if (!target || !preparationNamespace) return;
                rememberPreparation(target);
                setChoice(undefined);
                goFromControl('athlete',event.detail === 0,'talents');
              }}>{t('Review equipped techniques', 'Проверить оснащённые приёмы')}</button>
          </section>
        )}
        {tab === 'athlete' && crownMasteryMatchday && preparedDevelopment && matchdayIntent && !modal &&
          <button type="button" className="x2-btn is-quiet" style={{minHeight:44}} data-testid="crown-mastery-return"
            disabled={disabled || pendingPlay} onClick={event => goFromControl('matchday',event.detail === 0)}>
            {t(`Back to Live preparation vs ${matchdayIntent.rivalName}`, `К подготовке на корте: ${matchdayIntent.rivalName}`)}
          </button>}
        {tab === 'matchday' && eventSet}
        {tab === 'matchday' && competitionActive && !eventSet && <>
          {!(cupActive?rankedCup?.resume:rankedCompetition?.resume)&&<section className="x2-card" data-testid="ranked-setup" aria-label={t('League setup','Подготовка к лиге')}>
            <h3>{cupActive?t('Cup tactics','Тактика кубка'):t('League tactics','Тактика в лиге')}</h3>
            <div className="x2-row" role="group" aria-label={t('Match plan','План на матч')}>
              {(['balanced','net_pressure','patient_defense'] as const).map(p=><button key={p} className="x2-btn is-quiet" type="button"
                data-testid={'ranked-plan-'+p} aria-pressed={plan===p} disabled={disabled||pendingPlay}
                onClick={()=>setPlan(p)}>{planWord(p,t,p==='balanced'?t('Balanced','Баланс'):p==='net_pressure'?t('Net pressure','У сетки'):t('Defense','Защита'))}</button>)}
            </div>
            {/* Career World: the side belongs to the pair and is chosen on the partner page; the card below describes the opponents. */}
            {courtSideEnabled&&!incremental?.inc.world&&<div className="x2-row" role="group" aria-label={t('Court side','Сторона корта')}>
              {(['left','right'] as const).map(side=><button key={side} type="button" className="x2-btn is-quiet"
                data-testid={'ranked-side-'+side} aria-pressed={courtSide===side} disabled={disabled||pendingPlay} onClick={()=>setCourtSide(side)}>
                {side==='left'?t('Left','Слева'):t('Right','Справа')}</button>)}
            </div>}
            {typeof location!=='undefined'&&premiumSport4Enabled(new URLSearchParams(location.search))&&<RankedTacticsBrief short={Boolean(incremental?.inc.world)} rival={cupActive?.next.rivalName??rankedActive?.next.name??''} profile={cupActive?.next.worldProfile} plan={plan} side={courtSideEnabled?courtSide:undefined} t={t}/>}
            <p className="x2-small">{t('Your current kit and learned techniques are used. Finish or leave the event before changing your career.','Используется текущая экипировка и изученные приёмы. Завершите или покиньте событие, чтобы менять карьеру.')}</p>
          </section>}
          {competitionCards()}
        </>}
        {(tab === 'matchday' && !fairCupFocus && !ratedWorldFocus && !openArena && !matchdayQualification || tab === 'career' && !ratedWorldFocus) && readyCard}
        {tab === 'matchday' && !fairCupFocus && !ratedWorldFocus && <><RoadRound mark={state.draft?.roadGameV1}/><RatingStakes/></>}
        {tab === 'matchday' && !competitionActive && roundFirst && !ratedWorldFocus && (() => { const practice = alphaAcademy && sectionOpen('practice') && !state.draft ? <RoundAcademy career={state.athlete.createdAtMs} session={academySession} disabled={worldBlocked || pendingPlay} onLook={() => noteSection('practice')} /> : undefined;
          return <><RoundCard poster={fairRatingAdmission(state)} practice={fairRatingAdmission(state)?practice:undefined} plan={plan} onPlan={setPlan} onOrdinary={() => setOrdinaryInstead(true)} /><RoadDoor poster={fairRatingAdmission(state)} onOrdinary={clubMatch} you={{ name: athleteName.value ?? state.athlete.athleteName, partnerId: state.athlete.selectedPartnerId }} practice={practice} />{!roadDoorOpen(road) && (!fairRatingAdmission(state)||!waitingRound(road)) && practice}</>; })()}
        {tab === 'career' && !alphaCareerPrimary && <RoundCard poster={fairRatingAdmission(state)} compact plan={plan} onPlan={setPlan} />}
        {tab === 'matchday' && !fairCupFocus && !competitionActive && !openArena && !state.draft && !roundFirst && !ratedWorldFocus && !ratedWorldDue && !fairCupGoal && <RoundBack onBack={() => { setOrdinaryInstead(false); setChoice(undefined); }} />}
        {tab === 'matchday' && fairCupFocus && fairCupTicket}
        {tab === 'matchday' && fairCupGoal && !fairCupFocus && <button type="button" className="x2-btn is-quiet" data-testid="fair-cup-next-back" disabled={competitionDisabled} onClick={()=>{setOrdinaryInstead(false);setChoice(undefined);}}>Back to tournaments</button>}
        {tab === 'matchday' && ratedWorldFocus && !fairCupFocus && ratedWorldCard(false)}
        {tab === 'matchday' && ratedWorldDue && !ratedWorldFocus && <button type="button" className="x2-btn is-quiet" data-testid="rated-world-back" disabled={competitionDisabled} onClick={openRatedMatch}>{comparableLocal?'Back to ranked choices':'Back to rated world matches'}</button>}
        {tab === 'matchday' && !competitionActive && !roundFirst && !ratedWorldFocus && !fairCupFocus && (
          <WaveX2Matchday academySession={alphaAcademy ? academySession : undefined} titlePlanAdvice={matchTitlePlan} titleQualification={matchdayQualification} practiceOpen={!incremental?.inc.world || sectionOpen('practice')} onPracticeLook={() => noteSection('practice')} skillPoints={matchSkillPoints} friendly={friendlyPairs.length && convergence ? { pairs: friendlyPairs, start: (pair, opener, keyboard) => {
              if (quickBusy.current || matchdayKitWrite.current || worldBlocked || clubExhibition) return;
              const loaded = quickMatchSetup(state, convergence.rpg, pair, plan, courtSideEnabled ? courtSide : undefined, crypto.randomUUID());
              if (loaded) setClubExhibition({ loaded, plan, rivalChoices: false, career: state.athlete.createdAtMs, seq: state.matchSeq, opener, keyboard });
            } } : undefined} sponsorChallenge={sponsorChallenge} courtNoir={courtNoir} crownDue={calledIntent && crownDue} listRow={listOffer || state.draft ? listRow : undefined} quickRunning={quickRunning} liveBuild={incremental?.inc.world ? liveBuild : undefined}
            planRecords={starWorld ? rival => planRecord(facingWorld(rival)!, rival) : undefined}
            rivalHistory={starWorld ? facingMemory : undefined}
            rivalStars={rivalStars}
            groundCard={groundCard}
            rivalMemory={incremental?.inc.world ? name => { const pick = currentVeteranPick(), title = !pick && Boolean(matchdayIntent?.champion); const duel = (pick || (matchdayIntent?.arenaEvent ? matchdayIntent.lateLive : !title || matchdayIntent?.live)) && <CourtDuel state={state} you={athleteName.value} rpg={convergence?.rpg} rival={name} plan={pick?.plan ?? plan} title={title} club={pick?.club} cup={pick ? undefined : matchdayIntent?.arenaEvent} elite={matchdayIntent?.elite} call={pick ? undefined : matchdayIntent?.call}
              onDrill={(axis, keyboard) => applyWorldFix({ do: 'drill', axis }, keyboard)} disabled={worldBlocked || Boolean(state.draft)} ru={ru} t={t} />; const memory = <RivalMemoryCard state={state} inc={incremental.inc} rival={name} known={facingKey(name)} record={liveRecord} onFix={applyWorldFix} disabled={worldBlocked || Boolean(state.draft)} t={t} ru={ru}
              setup={{ plan: pick?.plan ?? plan, side: courtSideEnabled ? pick?.side ?? courtSide : undefined, rival: name, partner: state.athlete.selectedPartnerId, veteran: Boolean(pick), live: Boolean(pick || matchdayIntent?.live), stage: !pick && Boolean(matchdayIntent?.champion || matchdayIntent?.arenaEvent) }} />; return courtNoir && !ru ? <>{memory}{duel && <details className="cn-scout-numbers-fold" data-testid="cn-scout-numbers-fold"><summary>Court numbers (m/s &amp; cm)</summary>{duel}</details>}</> : <>{duel}{memory}</>; } : undefined}
            combinedSportingWarmup={combinedSportingWarmup}
            manualServiceCareerV1={manualServiceCareerV1}
            mirroredServiceCareer={mirroredServiceCareer}
            clubRevisitPicker={revisitAvailable() ? <ClubRevisitPicker pairs={clubRevisitProgress(state,clubRevisitWins).pairs}
              open={veteranPickerOpen} disabled={disabled || pendingPlay || matchdayKitSaving}
              mark={rivalStars}
              onSelect={(club,rival)=>{
                if(!revisitAvailable() || disabled || pendingPlay || matchdayKitWrite.current || !canPrepareClubRevisit(state,club,rival))return;
                setVeteranPick({club,rival,career:state.athlete.createdAtMs,seq:state.matchSeq,plan,side:courtSideEnabled?courtSide:undefined});
                setVeteranPickerOpen(true);
              }} ru={ru} t={t}/> : undefined}
            clubRevisitSelection={currentVeteranPick()?{...currentVeteranPick()!,
              fixedReview:fixedVeteran&&currentVeteranPick()?.club===fixedVeteran.choice.club&&currentVeteranPick()?.rival===fixedVeteran.choice.rival?fixedVeteran.record:undefined,
              onPlan:nextPlan=>setVeteranPick(pick=>pick?{...pick,plan:nextPlan}:pick),
              onSide:side=>setVeteranPick(pick=>pick?{...pick,side}:pick),
              onReviewGear: state.archive?.mode==='sport-stable' ? keyboard=>reviewVeteranKitOrTechniques('equipment',keyboard):undefined,
              onReviewTechniques: talent3 && convergence ? keyboard=>reviewVeteranKitOrTechniques('talents',keyboard):undefined,
              onBack:()=>{setVeteranPick(undefined);setVeteranReview(undefined);setVeteranPickerOpen(false);setChoice(undefined);setOpenArena(false);},
              onPlay:()=>void playClubRevisit()
            }:undefined}
            athleteDisplayName={athleteName.value} athleteKitColor={athleteKit.value}
            integratedSporting={integratedRpg}
            ordinaryRacketTuning={ordinaryRacketTuning}
            clubhouse={clubhouse}
            academyPractice={academyPractice}
            academyRematchCue={academyRematchCue}
            premiumProgram={premium2}
            clubGoalNote={followedClub && mayNavigateJournal && matchesClubGoal(matchdayIntent, followedClub)
              ? t(`Club goal · ${followedClub.progress.value}/${followedClub.progress.max} pairs beaten`,
                 `Цель клуба · обыграно пар ${followedClub.progress.value}/${followedClub.progress.max}`) : undefined}
            clubGoalChoice={ordinaryClubGoal && !matchdayKitSaving && !openArena &&
              ordinaryClubGoal.intent.rivalName !== matchdayIntent?.rivalName
              ? {rival: ordinaryClubGoal.pick.name, select: () => chooseMatchday(ordinaryClubGoal.pick)} : undefined}
            schoolPrepCue={schoolPrepCue}
            recentTraining={courtNoir && !ru && receipt && trainingMatch?.mode === 'live' && trainingMatch.rival === matchdayIntent?.rivalName
              ? { rival: trainingMatch.rival, receipt } : undefined}
            earthRemainingMs={completeRpg && !onReopen && !problemText ? earthRemaining : undefined}
            formation={courtSideEnabled ? {side: state.draft?.courtSideV1 ?? courtSide, select: selectMatchdaySide} : undefined}
            gearDoor={world && sectionOpen('gear') && !worldBlocked && !competitionActive &&
              !state.draft && !state.tour?.active && !trialPick && !currentVeteranPick() && !matchdayKitSaving
              ? keyboard => goFromControl('athlete', keyboard, 'equipment') : undefined}
            sideDoor={courtSideEnabled && sectionOpen('partner') ? { other: Boolean(ownSide && courtSide !== ownSide), go: keyboard => goFromControl('athlete', keyboard, 'partner') } : undefined}
            livePairRpg={courtSideEnabled ? convergence?.rpg : undefined}
            latestSetCredit={convergence?.rpg.earnedSets.at(-1)}
            lastTitleScouting={!problemText && !onReopen && !modal && !competitionActive && typeof location!=='undefined' &&
              unifiedPremiumSignature(new URLSearchParams(location.search)) && rewardInfo?.source==='live' && rewardInfo.champion && !rewardInfo.won && !rewardInfo.arenaEvent ? liveRecord : undefined}
            lastLiveScouting={!problemText && !onReopen && !modal && ((rewardInfo?.source==='live' && !rewardInfo.champion && !rewardInfo.arenaEvent) || (currentVeteranPick() && liveRecord?.setup.clubRevisitV1)) ? liveRecord : undefined}
            safeDraftExit={safeDraftExit}
            canPauseAndLeave={clubhouseV2 && !onReopen && !problemText && !modal}
            focusDraftReturn={focusDraftReturn && !draftReturnCanceled.current && !modal && !onReopen}
            liveOnly={Boolean(convergence)}
            living={living}
            openArena={openArena}
            playtest={playtest}
            key={`${state.matchSeq}:${state.cleared}`}
            isX3={isX3}
            state={state}
            plan={plan}
            intent={matchdayIntent}
            onChoose={integrity ? chooseMatchday : undefined}
            crownMasteryKit={crownMasteryMatchday || postCrownKitChoice}
            nextSetLedger={matchdayIntent && !state.draft && matchdayIntent.ordinaryName === matchdayIntent.rivalName &&
              !matchdayIntent.champion && !matchdayIntent.arenaEvent && !matchdayIntent.elite && !trialPick && !problemText && !onReopen
              ? <NextSetLedger compact={unifiedLife} rows={nextSetLedger(state, convergence?.rpg, plan, courtSideEnabled ? courtSide : undefined, incremental?.curve,
                  convergence?.earth === undefined ? undefined : { axis: activeElement ?? 'endurance', remainingMs: convergence.earth }, Boolean(equipmentMasteryPanel && (matchdayIntent.live || crownMasteryMatchday || postCrownKitChoice)))} ru={ru} t={t}
                prepare={preparationNamespace && state.development ? {
                  rival: matchdayIntent.rivalName,
                  choices: disabled || convergence?.earth !== undefined ? undefined : preparationChoices(state, incremental?.curve),
                  outcome: preparationOutcome(state, readPreparationMark(preparationNamespace), liveRecord, convergence?.rpg, matchdayIntent.rivalName, incremental?.curve),
                  busy: setPreparationBusy || disabled,
                  onPrepare: (kind, axis) => void prepareBeforeSet(kind, axis, matchdayIntent.rivalName),
                } : undefined} />
              : undefined}
            matchdayKit={allowKitFitting && currentVeteranPick() && state.archive?.mode==='sport-stable' && state.development && convergence
              ? <KitFittingPanel key={JSON.stringify([state.athlete.createdAtMs,state.matchSeq,'veteran', currentVeteranPick()!.club,currentVeteranPick()!.rival])}
                  state={state} disabled={disabled || pendingPlay || matchdayKitSaving} ru={ru} t={t}
                  confirm={commitMatchdayKit} presetNamespace={presentationNamespace} />
              : allowKitFitting && !problemText && !onReopen && !modal && convergence &&
              state.archive?.mode === 'sport-stable' && state.development && !state.tour?.active && !state.draft &&
              matchdayIntent && (matchdayIntent.live || crownMasteryMatchday || postCrownKitChoice) && matchdayIntent.ordinaryName === matchdayIntent.rivalName &&
              !matchdayIntent.champion && !matchdayIntent.arenaEvent && !matchdayIntent.elite && !trialPick
              ? <KitFittingPanel key={JSON.stringify([state.athlete.createdAtMs, state.matchSeq, state.cleared, matchdayIntent.rivalName])}
                  state={state} disabled={disabled || pendingPlay} ru={ru} t={t}
                  presetNamespace={presentationNamespace} confirm={commitMatchdayKit}
                  initialFitting={glassKitReturn && crownMasteryMatchday &&
                    matchdayIntent.rivalName === glassKitReturn.target.rival && !choice &&
                    plan === glassKitReturn.target.plan && (courtSideEnabled ? courtSide : undefined) === glassKitReturn.target.side &&
                    sameOrdinaryLivePreparation(glassKitReturn.target, preparedDevelopment ? preparation : undefined)
                    ? glassKitReturn.fitting : undefined} /> : undefined}
            matchBuilds={careerBuildNamespace && allowKitFitting && !problemText && !onReopen && !modal &&
              state.archive?.mode === 'sport-stable' && state.development && !state.tour?.active && !state.draft &&
              matchdayIntent && (matchdayIntent.live || crownMasteryMatchday || lateKitBuildReview) && matchdayIntent.ordinaryName === matchdayIntent.rivalName &&
              !matchdayIntent.champion && !matchdayIntent.arenaEvent && !matchdayIntent.elite && !trialPick
              ? <MatchBuildsPanel key={earlyBuildReview?.rival ?? lateKitBuildReview?.rival} state={state} namespace={careerBuildNamespace} plan={plan}
                  side={courtSideEnabled ? courtSide : undefined} sideAvailable={Boolean(courtSideEnabled)}
                  disabled={disabled || pendingPlay || matchdayKitSaving} ru={ru} t={t} confirmKit={commitMatchdayKit}
                  rpg={applyMatchRecipe && crownMasteryMatchday ? convergence?.rpg : undefined}
                  fluency={specializationFluency}
                  ordinaryComparison={lateKitBuildReview ? {rival:lateKitBuildReview.rival,apply:applyLateKitBuild} : undefined}
                  confirmRecipe={applyMatchRecipe && crownMasteryMatchday ? commitCrownMatchRecipe : undefined}
                  onStage={stageMatchBuild} /> : undefined}
            onReviewPartner={reviewLivePartner}
            onReviewTraining={reviewMatchdayTraining}
            onReviewTechniques={reviewMatchdayTechniques}
            onInspectRival={clubhouse && playtest && living && livingV05 && mayNavigateJournal && !universeCue &&
              !matchdayKitSaving && typeof window !== 'undefined' && livingWorldEnabled(window.location.search) ? (name, keyboard) => {
                matchdayRivalProfile.current = name;
                goFromControl('career', keyboard);
              } : undefined}
            standaloneControls={standaloneControls}
            ru={ru}
            t={t}
            disabled={disabled || matchdayKitSaving || (preparedDevelopment && Boolean(problemText || onReopen))}
            canPlayLive={canPlayLive}
            checkpoint={checkpoint}
            finished={finished}
            liveCheckpointProblem={liveCheckpointProblem}
            pending={pendingPlay}
            onSelectPlan={selectMatchdayPlan}
            sessionPace={sessionPace}
            onPlay={(sel, pace, crownLive, late) => void play(sel, false, pace, crownLive, late)}
            onQuick={sel => void quick(sel)}
            onStartLive={() => {prewarmResultPresentation();onStartLive();}}
            onCanonical={() => void onCanonical()}
            onDiscard={() => void onDiscard()}
            onRecover={() => void onRecover()}
            onStartTour={(fmt: DeltaTourFormat, elite: boolean) => void onDevelop(s => startDeltaTour(s, fmt, elite))}
            onCancelTour={() => void onDevelop(cancelDeltaTour)}
          />
        )}
        {tab === 'matchday' && !competitionActive && !openArena && !state.draft && stallHelp}
        {!incremental?.inc.world && liveBuild}
        {tab === 'career' && clubhouse && !convergence?.cup && !onReopen && !problemText &&
          new URLSearchParams(location.search).get('cupRoad5') === '1' &&
          <CupEntryBlocked reason={cupBlocked} t={t} />}
        {tab === 'career' && convergence?.cup && <section className="x2-card" aria-label={t('Exhibition', 'Выставочный турнир')}>
          <a className="x2-cta is-block" data-testid="convergence-cup" href={convergence.cup}>
            {t('Legacies Cup · Live BO3', 'Кубок наследия · Live до двух побед')}
          </a>
          <p className="x2-muted">{t('Exhibition · Separate from career titles and rewards', 'Выставочный турнир · Вне титулов и наград карьеры')}</p>
        </section>}
        {tab === 'career' && rankedCompetition && (!visualPilot || competitionActive && !eventNow) && competitionCards()}
        {tab === 'career' && (
          <WaveX2Career courtNoir={courtNoir}
            journeyPanel={incremental?.inc.world && prioritizeLateChoice() && visibleJourney && nextJourney &&
    <LateCareerJourneyCard journey={visibleJourney} objective={nextJourney.objective} development={nextJourney.development}
                previous={receiptJourney?.previous} otherRecord={receiptJourney?.otherRecord}
                ready={Boolean(visibleJourney.followUp)} ru={ru} t={t}
                prepare={keyboard=>openJourneySetup(true,keyboard)} rematch={keyboard=>openJourneySetup(false,keyboard)} />}
            pairsOpen={!incremental?.inc.world || sectionOpen('pairs')}
            worldPanel={incremental?.inc.world ? extra => <CareerWorldPanel primaryRoad={alphaCareerPrimary} worldJourney={alphaWorldCareerJourney} up={ratedWorldFocus?ratedPair?.name:intent?.rivalName} courtNoir={courtNoir} extra={doorOpen(state, incremental.inc, 'records') ? extra : extra.filter(card => card.id !== 'archive')} onResume={state.draft || state.tour?.active ? keyboard => goFromControl('matchday', keyboard) : undefined} rpg={convergence?.rpg} mentorsOpen={sectionOpen('mentors')} mentor={Number.isNaN(stepMentor) ? undefined : stepMentor} strip={worldStrip} life={{ cups: reputationCups, rating: ratingView?.ledger, chapter: worldChapter, seen: storySeen, onScene: setWorldScene, moment:unreadAlphaMoment, onMoment:allowMoment?openAlphaMoment:undefined, onRivals: keyboard => openBoard('rivals', keyboard), unwatched: waiting.length > 0 }} story={<StoryBoard courtNoir={courtNoir} rating={ratingView?.ledger} moments={alphaMoments} onMoment={allowMoment?openAlphaMoment:undefined} state={state} inc={incremental.inc} collectionArchive={known.archive} cups={reputationCups} chapter={worldChapter} seen={storySeen} tab={boardTab} onTab={setBoardTab} onScene={setWorldScene} onGo={worldBlocked || state.draft ? undefined : followStep} listOffer={!ru && !competitionActive && !state.tour?.active && !state.trialPartner && state.archive?.rarityPoolV1===7 && matchdayIntent===listedIntent ? listedIntent : undefined} ru={ru} />} career={worldCareer} state={state} inc={incremental.inc} act={incremental.act} t={t} ru={ru}
              disabled={disabled || Boolean(onReopen) || pendingPlay || Boolean(problemText)} next={worldNext}
              onNext={worldNext ? keyboard => followGoal(worldNext, homeLifeRoutes, keyboard) : undefined} onCompete={enterEvent} onEventGear={rankedReviewBlocked ? undefined : (tier, keyboard) => reviewRankedEntry(tier, keyboard)} onLeaveTour={state.draft?undefined:()=>{ void onDevelop(cancelDeltaTour); }} onTraining={homeLifeRoutes.panel ? keyboard => homeLifeRoutes.panel!('drill', keyboard) : undefined} season={worldSeason} record={liveRecord} onAlbum={(goal, keyboard) => followGoal(goal, homeLifeRoutes, keyboard)}
              onPrepare={(needs, keyboard) => prepareWorldSet(needs.flatMap(n => n.fix && !n.ok ? [n.fix] : []), keyboard)} /> : undefined}
            clubhouse={clubhouse}
            athleteName={athleteName.value}
            curve={incremental?.curve}
            premiumStory={premium2}
            legacies={truthUi && (Boolean(convergence) || presentationNamespace === LEGACIES_DB)}
            tideActions={convergence ? {truthfulDraft: truthfulSchoolDraft, onOpenMatchday: () => { setChoice(undefined); go('matchday'); }, onTrain: keyboard => openEarnedSchoolTraining('control', keyboard),
              controlBonus: permanentRank(convergence.rpg, 'control'),
              softAngle: tideAngle ? { ...tideAngle, open: keyboard => goFromControl('athlete', keyboard, 'talents') } : undefined,
              onOpenChapter: living ? (id: number, opener: HTMLButtonElement) => {
                journalReturnFocus.current = opener;
                journalFocus.current = true;
                setJournalRequest(previous => ({id, visit: (previous?.visit ?? 0) + 1}));
                setStoryOpen(true);
              } : undefined,
              onMatch: () => {
                if (experience) { setChoice(undefined); go('matchday'); }
                else { setChoice({kind:'ordinary',name:'Mia & Leo'}); setTab('matchday'); }
              },
              ...(closure ? { enduranceTrainingAvailable: completeRpg, onSchoolTrain: openEarnedSchoolTraining, onSchoolMatch: (pick: MatchChoice) => {
                if (!disabled && !state.draft && matchIntent(state, pick)?.live) { setChoice(pick); go('matchday'); }
              }, canSchoolMatch: (pick: MatchChoice) => !disabled && !state.draft && matchIntent(state, pick)?.live === true } : {}),
              trainingBlocked: clubhouseV2 && developmentPreparationEnabled && (!mayNavigateJournal || tourShut),
              trainingActive: Boolean(state.development?.home || state.development?.coach || (completeRpg && convergence.earth !== undefined)),
              canMatch: !disabled && !state.draft && state.cleared === 0,
              rival: state.cleared === 0 ? (experience ? next?.rivalName : 'Mia & Leo') : undefined } : undefined}
            truthUi={truthUi}
            living={living}
            livingV05={livingV05}
            onOpenChapter={openEarnedChapter}
            techniqueProgress={clubhouseV2 && talent3 ? convergence?.rpg : undefined}
            onReviewTechnique={clubhouseV2 && talent3 && convergence && mayNavigateJournal
              ? keyboard => goFromControl('athlete', keyboard, 'talents') : undefined}
            universe={universeContext
              ? <Suspense fallback={<section className="x2-card" role="status">{t('Opening schools…','Открываем школы…')}</section>}><LivingUniverse clubhouse={clubhouse} ru={ru} context={universeContext} journalSchoolRequest={journalSchoolRequest}
                onJournal={clubhouse && (disabled || onReopen || problemText || pendingPlay || modal) ? undefined : openEarnedChapter}
                prepare={school => {
                  if (disabled || onReopen || state.draft || state.tour?.active || (clubhouse && (problemText || pendingPlay || modal))) return;
                  if (school === 'tide') {
                    if (!talent3) return;
                    return { label: t('Open Techniques', 'Открыть приёмы'), run: keyboard => {
                      goFromControl('athlete', keyboard, 'talents');
                      setUniversePrep({ school, tab: 'athlete', keyboard });
                    } };
                  }
                  if (school !== 'slipstream' && school !== 'kiln' && school !== 'bedrock') return;
                  if (clubhouse && !schoolLivePreparation(school, matchdayIntent, courtSideEnabled)) return;
                  const sideEnabled = Boolean(courtSideEnabled);
                  const staged = clubhouse && careerEvolution && mayNavigateJournal && !matchdayKitSaving
                    ? earnedSchoolTactic(state, school, reachedSchool, matchdayIntent, sideEnabled, Boolean(preparedIntent)) : undefined;
                  const visit = staged?.visit ?? (clubhouse
                    ? currentSchoolSetupVisit(state, school, reachedSchool, matchdayIntent, sideEnabled) : undefined);
                  const schoolPlan = staged && PLAN_LABELS[ru ? 'ru' : 'en'][staged.plan];
                  return { label: schoolPlan ? t(`Prepare with ${schoolPlan}`, `Подготовка: ${schoolPlan}`)
                    : clubhouse ? t('Open Live match setup', 'Открыть подготовку к матчу Live')
                      : t('Open match setup', 'Открыть подготовку к матчу'), rivalName: matchdayIntent?.rivalName, run: keyboard => {
                    if (staged && !matchdayKitWrite.current) selectMatchdayPlan(staged.plan);
                    goFromControl('matchday', keyboard);
                    setUniversePrep({ school, tab: 'matchday', keyboard, visit });
                  } };
                }} /></Suspense> : undefined}
            story={living ? <LivingStoryJournal {...earnedJournal}
              currentOrdinaryRival={journalOrdinaryRival}
              firstWinNextRival={livingV05 && mayNavigateJournal && state.wins === 1 && state.cleared === 0 &&
                preparation?.development === 'live' && preparedIntent?.live && !preparedIntent.champion &&
                !preparedIntent.arenaEvent && preparedIntent.ordinaryName === preparedIntent.rivalName
                ? preparedIntent.rivalName : undefined}
              honestGoal={honestJournalGoal} preciseRead={preciseJournalRead} key={journalRequest?.visit ?? 0} initialChapter={journalRequest?.id} state={state} ru={ru} seen={storySeen} onSeen={rememberStory}
              onOpenSchool={journalSchool ? { name: journalSchool.name, run: () => requestJournalSchool(id => id + 1) } : undefined}
              expanded={storyOpen} onToggle={open => {
                if (open) journalReturnFocus.current = undefined;
                setStoryOpen(open);
              }} onCloseFocus={() => {
                const opener = journalReturnFocus.current;
                journalReturnFocus.current = undefined;
                if (!opener?.isConnected) return false;
                if (clubhouse) {
                  for (let ancestor = opener.parentElement; ancestor; ancestor = ancestor.parentElement) {
                    if (ancestor instanceof HTMLDetailsElement &&
                        !ancestor.querySelector(':scope > summary')?.contains(opener)) ancestor.open = true;
                  }
                }
                opener.focus();
                return document.activeElement === opener;
              }} /> : undefined}
            playtest={playtest}
            liveRecord={liveRecord}
            isX3={isX3}
            state={state}
            ru={ru}
            t={t}
            disabled={disabled}
            muted={muted}
            onToggleMute={toggleMute}
            pilotInc={state.archive?.economyPilotV1 === 1 ? incremental?.inc : undefined}
            onCollectBank={() => state.archive?.economyPilotV1 === 1 && incremental ? void incremental.act({op:"collect"}) : void onDevelop(collectDelta)}
            onStartStudy={() => void onDevelop(startDeltaStudy)}
            onPauseStudy={() => void onDevelop(pauseDeltaStudy)}
            onCancelStudy={() => void onDevelop(cancelDeltaStudy)}
            onDismissChapter={() => void onDevelop(dismissDeltaChapter)}
            intent={careerHeaderIntent}
            postCrownLive={postCrownLive}
            onPlanClubSet={clubhouse && playtest && living && mayNavigateJournal && !preparation ? (name, keyboard) => {
              if (!clubSetChoices(state, postCrownLive).some(pair => pair.name === name)) return;
              setChoice({kind:'ordinary', name});
              goFromControl('matchday', keyboard);
            } : undefined}
            earnedArrivalIntent={integrity ? matchdayIntent : matchIntent(state)}
            onPrepareWorldPair={clubhouse && playtest && living && mayNavigateJournal && !disabled && !state.draft && !state.tour?.active ? (pick, keyboard) => {
              if (matchIntent(state, pick)?.live !== true) return;
              chooseMatchday(pick);
              goFromControl('matchday', keyboard);
            } : undefined}
            postCrownRivalPreparation={prepareWorldCrownRival ? {
              canPrepare: rival => Boolean(prepareWorldCrownRival(rival)),
              development: winningChronicleRound && chronicleDevelopment ? {
                rival:winningChronicleRound.rival, matchId:winningChronicleRound.matchId, axis:chronicleDevelopment.axis,
                open:keyboard=>{
                  const round=chronicleWinningRound(state,liveRecord,crownMastery?.book);
                  if (round && round===winningChronicleRound && prepareWorldCrownRival(round.rival))
                    openWinningTraining(round,keyboard);
                },
              } : undefined,
              open: (rival,keyboard) => {
                if (matchdayKitWrite.current || quickBusy.current) return;
                const target=prepareWorldCrownRival(rival);
                if (!target) return;
                setChoice(undefined);
                setPlan(target.plan ?? 'balanced');
                if (courtSideEnabled) setCourtSide(target.side);
                rememberPreparation(target);
                goFromControl('matchday',keyboard);
              },
            } : undefined}
            onPrepareAfterCrownRematch={clubhouse && playtest && living && mayNavigateJournal && !disabled && !state.draft && !state.tour?.active ? (rivalName, keyboard) => {
              const pick: MatchChoice = { kind: 'ordinary', name: rivalName };
              if (!matchIntent(state, pick)) return;
              chooseMatchday(pick);
              goFromControl('matchday', keyboard);
            } : undefined}
            onOpenArenaTours={clubhouse && playtest && living && mayNavigateJournal && !disabled && !state.draft && !state.tour?.active && livingArenaAvailable(state) && deltaTourUnlocked(state)
              ? keyboard => openArenaDrawer(keyboard) : undefined}
            crownSeries={crownSeries && seriesRouteReady ? { ...crownSeries,
              preparation: { plan:activeSeriesVisit?.plan, savedPlan:recalledSeriesPlan?.plan,
                remember: seriesPlanNamespace && canRememberCrownPreparation(state,crownSeries.book) ? selectedPlan => {
                  const target=durableCrownPreparation(state,crownSeries.book,selectedPlan);
                  if (!target) return;
                  const saved=rememberCrownPreparation(seriesPlanNamespace,target);
                  setChangedSeriesPlan({namespace:seriesPlanNamespace,career:seriesCareer,value:saved ? target : undefined});
                } : undefined,
                forget: recalledSeriesPlan ? () => {
                  setSeriesVisit(undefined);
                  expireSeriesPlan(recalledSeriesPlan);
                } : undefined,
                open:(sub,selectedPlan,keyboard) => {
                  const visit=crownSeriesPreparation(state,crownSeries.book,selectedPlan);
                  if (!visit) return;
                  setSeriesVisit(visit);
                  goFromControl('athlete',keyboard,sub);
                } },
            } : undefined}
            careerEvolution={careerEvolution}
            schoolDrills={unifiedLife && convergence ? {offer:reviewSchoolDrill,returnToMatch:returnFromSchoolDrill}:undefined}
            clubhouseTalk={unifiedLife && clubhouse && living && playtest && presentationNamespace && mayNavigateJournal &&
              !state.draft && !state.tour?.active ? {
              namespace: presentationNamespace, live: liveRecord, credit: convergence?.rpg.earnedSets.at(-1),
              counter: (rival, counterPlan, keyboard) => {
                if (matchdayKitWrite.current || quickBusy.current || liveRecord?.setup.rivalName !== rival) return;
                const target = resultCounterTarget(state, liveRecord, convergence?.rpg.earnedSets.at(-1), counterPlan,
                  courtSideEnabled ? courtSide ?? liveRecord?.setup.courtSideV1 : undefined, postCrownLive);
                if (!target) return;
                optedInToLocalSetup.current = true;
                setChoice(undefined);
                setPlan(counterPlan);
                setCourtSide(target.side);
                rememberPreparation(target);
                goFromControl('matchday', keyboard);
              },
              nextRival: matchdayIntent && !matchdayIntent.champion && !matchdayIntent.arenaEvent ? matchdayIntent.ordinaryName : undefined,
              canRematch: rival => {
                const pick = matchIntent(state, { kind: 'ordinary', name: rival });
                return state.cleared < FRONTIERS.length ? pick?.live === true : Boolean(pick);
              },
              rematch: (rival, keyboard) => {
                const pick: MatchChoice = { kind: 'ordinary', name: rival };
                const target = matchIntent(state, pick);
                if (!target || (state.cleared < FRONTIERS.length && !target.live)) return;
                chooseMatchday(pick);
                goFromControl('matchday', keyboard);
              },
              plan: (talkPlan, keyboard) => {
                if (matchdayKitWrite.current || quickBusy.current) return;
                selectMatchdayPlan(talkPlan);
                goFromControl('matchday', keyboard);
              },
              matchday: keyboard => openMatchday(keyboard),
              partners: keyboard => goFromControl('athlete', keyboard, 'partner'),
              schoolDrills: convergence ? {offer:reviewSchoolDrill,returnToMatch:returnFromSchoolDrill} : undefined,
            } : undefined}
            crownMentorChoices={earnedMentorVisits.length ? {visits:earnedMentorVisits,open:applyCrownMentor} : undefined}
            mentorDisciplines={specializationFluency && convergence && crownMastery?.available &&
              !disabled && !pendingPlay && !problemText && !onReopen ? {
              readiness: {
                angle: liveSpecializationOption(convergence.rpg, 'angle', specializationFluency.angle).status,
                rush: liveSpecializationOption(convergence.rpg, 'rush', specializationFluency.rush).status,
              },
              open: (technique, keyboard) => {
                masteryDestination.current = {technique, keyboard};
                goFromControl('athlete', false, 'talents');
              },
            } : undefined}
            afterCrownMastery={afterCrownMastery}
            afterCrownPrepared={afterCrownPrepared}
            afterCrownTitleGear={afterCrownTitleGear}
            afterCrownAthlete={afterCrownAthleteGoals && afterCrownAthleteGoals.length ? {
              open: afterCrownAthleteGoals.some(goal => goal.route !== undefined),
              next: athleteObjective(afterCrownAthleteGoals, afterCrownAthleteRoutes, t,
                !mayNavigateJournal || Boolean(state.draft || state.tour?.active)),
              rows: <PostCrownAthleteGoals goals={afterCrownAthleteGoals} t={t}
                disabled={!mayNavigateJournal || Boolean(state.draft || state.tour?.active)}
                routes={afterCrownAthleteRoutes} />,
            } : undefined}
            crownMasteryPanel={crownMastery && clubhouse && !problemText && !onReopen
              ? <CrownMasteryCard notebook={courtNoir && Boolean(incremental?.inc.world)} t={t} ru={ru} book={crownMastery.book}
                  available={Boolean(crownMastery.available && postCrownLive && !disabled && !pendingPlay && !modal && preparationNamespace)}
                  start={crownMastery.start} prepare={prepareCrownMasteryRival}
                  rivalPolicy={rivalName => d23RivalPolicyForOrdinaryLive(
                    {frontierIndex:deltaFrontier(state).index,rivalName,champion:false,...(threePairCard(state.cleared,rivalName)?{thirdPairV1:1 as const}:{})},
                    Boolean(developmentPreparationEnabled && postCrownLive && !state.draft && postCrownOrdinaryLivePair(state,rivalName)),
                  )}
                  training={{axis: round=>reviewWinningTraining(round)?.axis,open:openWinningTraining}}
                  discipline={convergence ? {rpg:convergence.rpg,prepare:prepareCrownDiscipline,
                    review: keyboard=>goFromControl('athlete',keyboard,'talents'),
                    airComparison: airComparison && careerBuildNamespace && preparationNamespace && developmentPreparationEnabled
                      ? <CrownAirComparisonCard comparison={airComparison} namespace={careerBuildNamespace}
                          career={state.athlete.createdAtMs} t={t} ru={ru} disabled={disabled || pendingPlay || modal || matchdayKitSaving}
                          transfer={airTransfer} applyTransfer={airTransfer ? applyCrownAirTransfer : undefined}
                          save={()=> !disabled && !pendingPlay && !modal && !matchdayKitWrite.current &&
                            saveNewCrownAirComparison(careerBuildNamespace,state.athlete.createdAtMs,airComparison)}
                          open={keyboard=>prepareCrownMasteryRival(airComparison.rival,airComparison.a.plan,
                            airComparison.a.side,keyboard)} /> : undefined} : undefined} /> : undefined}
            crownTraining={crownTrainingTarget ? { rival: crownTrainingTarget.rival, open: keyboard => {
              setChoice(undefined);
              rememberPreparation(crownTrainingTarget);
              goFromControl('athlete', keyboard, 'training');
            } } : undefined}
            rivalExhibition={exhibitionAvailable ? { search: exhibitionQuery, hostname: location.hostname, sideEnabled: courtSideEnabled,
              open: (club, rival, exhibitionPlan, exhibitionSide, rivalChoices, opener, keyboard, gear) => {
              const loaded = veteranExhibition&&convergence ? veteranClubExhibitionSetup(state,convergence.rpg,club,rival,exhibitionPlan,courtSideEnabled?exhibitionSide:undefined,location) : clubExhibitionSetup(state, club, rival, exhibitionPlan, courtSideEnabled ? exhibitionSide : undefined, gear ? { search: exhibitionQuery, hostname: location.hostname, choice: gear } : undefined);
              if (!loaded) return;
              setClubExhibition({ loaded, plan: exhibitionPlan,
                rivalChoices: !veteranExhibition && rivalChoices && canUseClubRivalChoices(state, club, rival, exhibitionQuery),
                career: state.athlete.createdAtMs, seq: state.matchSeq, opener, keyboard });
            } } : undefined}
            partnershipControls={partnershipEnabled && presentationNamespace && mayNavigateJournal ? {
              namespace: presentationNamespace, goal: partnershipGoal, intent: matchdayIntent,
              choose: partner => {
                const goal = startPartnershipPursuit(state, presentationNamespace, partner);
                if (goal) partnership.write(goal);
              },
              stop: () => partnership.write(undefined),
              open: keyboard => {
                const action = partnershipPursuit(state, presentationNamespace, partnershipGoal, matchdayIntent)?.action;
                if (action?.kind === 'setup') goFromControl('matchday', keyboard);
                if (action?.kind === 'roster' && matchdayIntent) {
                  partnerDetour.current = developmentPreparationTarget(state, matchdayIntent, 'live', plan,
                    courtSideEnabled ? courtSide : undefined);
                  goFromControl('athlete', keyboard, 'partner');
                }
              },
            } : undefined}
            sweepFollow={followClubGoalEnabled && mayNavigateJournal && presentationNamespace &&
              (followedClub || startClubGoalPin(state)) ? { progress: followedClub?.progress, toggle: () => {
                const pin = followedClub ? undefined : startClubGoalPin(state);
                writeClubSweep(pin);
              } } : undefined}
            onOpenCollection={canOpenCrownCollection ? keyboard => {
              if (state.tour?.active) return;
              crownCollectionRequest.current = { career:state.athlete.createdAtMs, seq:state.matchSeq, keyboard };
              keyboardDestination.current = undefined;
              go('athlete', 'equipment');
            } : undefined}
            onOpenArenaCup={continuousCareerRoutes && integrity && closure && !disabled && !state.tour?.active && livingArenaAvailable(state)
              ? (event, keyboard) => {
                const pick: MatchChoice = { kind: 'cup', event };
                if (!matchIntent(state, pick)) return;
                chooseMatchday(pick);
                goFromControl('matchday', keyboard);
              } : undefined}
            onResumeOrdinaryLive={playtest && clubhouse && living && continuousCareerRoutes &&
              state.draft && !state.draft.champion && !state.draft.arenaEvent && !state.draft.arenaElite && !state.tour?.active &&
              (state.draft.frontierIndex === state.cleared ||
                (state.cleared === FRONTIERS.length && intent?.live === true && state.draft.frontierIndex === deltaFrontier(state).index)) &&
              admittedClubOrdinaryPair(state.draft) &&
              canPlayLive && (checkpoint?.attempts.length ?? 0) > 0 &&
              !finished && !disabled && !pendingPlay && !modal && !onReopen && !problemText && !liveCheckpointProblem
                ? () => {prewarmResultPresentation();onStartLive();} : undefined}
            onOpenMatchday={openMatchday}
            onGoPlay={keyboard => {
              if (!playtest) go('home');
              else if (collectionB && preparedIntent) openMatchday(keyboard);
              else if(clubhouse&&living&&mayNavigateJournal&&!preparedIntent&&activeArenaTourResume(state,intent?.arenaEvent,plan))
                resumeActiveArenaTour(Boolean(keyboard));
              else if (clubhouse && living && mayNavigateJournal &&
                careerArenaDrawer(state, intent, Boolean(preparedIntent))) openArenaDrawer(Boolean(keyboard));
              else if (state.draft || !next?.live) openMatchday(keyboard);
              else playNext();
            }}
          />
        )}
        {tab === 'career' && closure && convergence && !convergence.cup
          && state.cleared === FRONTIERS.length - 1 && <aside className="x2-card" data-testid="convergence-cup-preview"
            aria-label={t('Legacies Cup', 'Кубок наследия')}>
          <strong>{t('Legacies Cup · Exhibition', 'Кубок наследия · Выставочный турнир')}</strong>
          <p className="x2-muted">{t('Win the Arena title to qualify.', 'Для участия завоюй титул Арены.')}</p>
        </aside>}
        {tab === 'athlete' && (athleteTab === 'training' || athleteTab === 'equipment') && seriesRouteReady && activeSeriesVisit &&
          <button type="button" className="x2-btn is-quiet" data-testid="wx-return-crown-series" onClick={event => {
            seriesReturnFocus.current=event.detail===0;
            goFromControl('career',event.detail===0);
          }}>{t(`Back to series vs ${activeSeriesVisit.rival}`, `Назад в серию: ${activeSeriesVisit.rival}`)}</button>}
        {tab === 'career' && visualPilot && rankedCompetition && !competitionActive && (!incremental?.inc.world
          && <details className="pv-panel pv-disclosure" data-testid="pv-career-competitions"><summary>{t('Ranked competitions', 'Рейтинговые турниры')}</summary>{competitionCards()}</details>)}
      </main>

      {blockedReceipt && (
        <div className="x2-sheet-backdrop" role="dialog" aria-modal="true" aria-labelledby="x2-reopen-title">
          <section className="x2-sheet">
            <h2 id="x2-reopen-title" className="x2-h3">{t('Reopen career', 'Откройте карьеру заново')}</h2>
            <p role="alert">{problemText}</p>
            <button type="button" className="x2-cta is-block" autoFocus disabled={reopening} onClick={() => void reopenReceipt()}>
              {reopening ? t('Opening…', 'Открываем…') : t('Reopen', 'Открыть')}
            </button>
          </section>
        </div>
      )}
      {living && resultB && !blockedReceipt && showReward && rewardInfo && (
        <Suspense fallback={<div className="x2-sheet-backdrop"><section className="x2-sheet" role="status" aria-live="polite">{t('Opening your result…','Открываем результат…')}</section></div>}>
        <ResultPresentation onReviewContract={!worldBlocked&&!resultBusy&&!competitionActive&&!state.draft&&sectionOpen('goals')&&sponsorChallenge?.status==='ready' ? keyboard=>{onDismissReward(state);goFromControl('home',keyboard);afterRoute('home',()=>openDeck('cw-home-deck','deals'));} : undefined} courtNoir={courtNoir} caseRow={wonNow && (wonNow.kind === 'earned' && wonNow.milestone === 'milestone:first-win' ? <CaseHero disabled={resultBusy} onOpen={() => openOne(wonNow)} /> : <CaseSaved count={sealed.length} today={wonNow.kind === 'daily' || (dailyWinsToday(state)?.used ?? 0) < 5 ? dailyWinsToday(state) : undefined} disabled={resultBusy} onOpen={() => openOne(wonNow)} />)} worldSteps={worldChapter ? <ResultSteps chapter={worldChapter} scene={resultScene} alphaStory={alphaNarrative} moment={resultMoment} onMoment={moment=>{onDismissReward();setAlphaMoment(moment.id);}} onScene={id => { onDismissReward(); setWorldScene(id); }} busy={worldBlocked || resultBusy} onGo={rankedResult ? undefined : (goal, keyboard) => { onDismissReward(); followStep(goal, keyboard); }} ru={ru} /> : undefined} worldCareer={worldCareer} onWorldGoal={worldBlocked || resultBusy ? undefined : (goal, keyboard) => { onDismissReward(); followGoal(goal, homeLifeRoutes, keyboard); }} careerInc={incremental?.inc} worldDirection={worldDirection} onWorldFix={incremental?.inc.world && !worldBlocked && !resultBusy ? (fixes, keyboard) => {
            onDismissReward();
            const drill = fixes.find(f => f.do === 'drill');
            const practice = fixes.find(f => f.do === 'practice');
            if (drill && drill.do === 'drill') {
              if (!rankedResult) prepareFromResult(true, true);
              if (state.livingV1) { setLivingSuggestedAxis(drill.axis); goFromControl('home', keyboard); afterRoute('home', () => openLivingTraining()); }
              else { applyWorldFix(drill, keyboard); homeLifeRoutes.panel?.('drill', keyboard); }
            }
            else if (practice) {
              if (!rankedResult) prepareFromResult(true, true);
              applyWorldFix(practice, keyboard);
            }
            else prepareWorldSet(fixes, keyboard);
          } : undefined} freshReward={freshReward} athleteDisplayName={athleteName.value} athleteKitColor={athleteKit.value} clubhouse={clubhouse} cupAvailableAfterCrown={Boolean(convergence?.cup && !onReopen && !problemText)} preserveLossTraining={incremental?.inc.version === INC_VERSION_V2} explainRewardSource={Boolean(incremental)} conciseLossResult={conciseLossResult} premium2={premium2} experience={experience} newPoint={newPoint && Boolean(convergence)}
          firstGlassPractice={firstGlassTarget ? {rival:firstGlassTarget.rival, prepare:()=>{
            const target=getFirstGlassTarget();
            if (!target || !sameOrdinaryLivePreparation(firstGlassTarget,target)) return false;
            setPlan(target.plan ?? 'balanced');
            if (courtSideEnabled) setCourtSide(target.side);
            rememberPreparation(target);
            onDismissReward();
            // The result opener is removed with the dialog; always land on the new route.
            goFromControl('matchday',true);
            return true;
          }} : undefined}
          firstWinFreeTraining={lifestyleB && contextualDrill && nextTrainingUx && completeRpg &&
            incremental?.curve && convergence && convergence.earth === undefined && !disabled && !pendingPlay &&
            firstWinFreeTrainingTarget(state, winDevelopment) && winDevelopment &&
            (preparedIntent?.rivalName !== winDevelopment.rival || preparedDevelopment) ? {rival:winDevelopment.rival,open:() => {
              const target = prepareFromResult(true);
              if (!target || target.rival !== winDevelopment.rival || target.development !== 'live') return;
              setPracticeReturn(target);
              onDismissReward();
              openTraining();
            }} : undefined}
          trainerInvestment={!rankedResult && !competitionActive && investment && winDevelopment ? {...investment, rival: winDevelopment.rival, open: keyboard => {
            prepareFromResult(true);
            if (preparationNamespace) setTrainerReview({axis: investment.track, namespace: preparationNamespace, target: winDevelopment});
            homeInvestmentFocus.current = {keyboard};
            onDismissReward();
            go('home');
          }} : undefined}
          bankedWinDevelopmentRival={winDevelopment?.rival}
          canSpendDevelopmentPoint={incremental?.inc.version !== INC_VERSION_V2 || Boolean(convergence && availableSp(convergence.rpg) > 0)}
          onDevelopment={!competitionActive && experience ? () => {
            if(!rankedResult)prepareFromResult(true);
            if (rematchPreparation && premium2 && convergence) resultFocus.current = 'attributes';
            openAllocationFromResult.current = premium2;
            onDismissReward();
            go('athlete', 'training');
          } : undefined}
          keyboardSafe={closure} rpgGain={rpgGain} athleteRpg={convergence?.rpg} key={state.matchSeq} state={state} reward={rewardInfo} liveRecord={liveRecord} resultPP={resultPP} livePpBlock={livePpBlock}
          t={t} ru={ru} busy={resultBusy} equipping={equipping} equipFailed={failedSeq === state.matchSeq} problemText={clubhouse ? problemText : undefined}
          onEquip={id => { void inlineEquip(id); }}
          onReviewUpgrade={reviewUpgrade}
          onReviewCase={rankedResult ? (!competitionActive && !resultBusy && !disabled && !problemText && !onReopen ? keyboard=>{
              if(!resultCaseOpportunity(state,rewardInfo,{record:liveRecord,resultPP,block:livePpBlock}))return;
              setCaseDetour(undefined);
              resultFocus.current='cases';
              onDismissReward();
              goFromControl('athlete',keyboard,'equipment');
            }:undefined) : caseResultPreparation && caseResultPreparation.development &&
            !caseResultPreparation.champion && preparationChoice(state,caseResultPreparation,true,postCrownLive) ? keyboard=>{
              if(!rewardInfo||!resultCaseOpportunity(state,rewardInfo,{record:liveRecord,resultPP,block:livePpBlock})||resultBusy||
                !preparationChoice(state,caseResultPreparation,true,postCrownLive))return;
              const target=caseResultPreparation;
              if(!(preparedDevelopment&&preparation===target)){
                setChoice(undefined);
                setPlan(target.plan??(rewardInfo.won?'balanced':plan));
                if(courtSideEnabled)setCourtSide(target.side);
                rememberPreparation(target);
              }
              setCaseDetour(target);
              resultFocus.current='cases';
              onDismissReward();
              goFromControl('athlete',keyboard,'equipment');
            } : undefined}
          onViewGear={id => { onDismissReward(); setFocusSlot(archiveModel(id).slot); go('athlete', 'equipment'); }}
          lateJourneyOutcome={journeyFollowUp}
          postCrownTacticalReview={!rankedResult && careerEvolution && postCrownLive && preparationNamespace && !problemText && !onReopen ? {
            practiceAvailable: !resultBusy && !pendingPlay && !state.draft && !state.tour?.active &&
              !academyQuery.has('offline') && !academyQuery.has('localoffline'),
            mentorLessons: {offers:reviewResultMentors(),apply:applyResultMentor},
            glassKitAvailable: Boolean(resultGlassKitTarget && canCompareResultGlassKit(resultGlassKitTarget)),
            openNetRushPreparation: resultGlassKitTarget && canOpenResultRush(resultGlassKitTarget)
              ? keyboard => openTacticalReview('matchday', keyboard, false, true) : undefined,
            returnToPreparation: (keyboard, compare) => openTacticalReview('matchday', keyboard, compare),
            openDevelopment: (focus, keyboard) => openTacticalReview(focus, keyboard),
          } : undefined}
          crownLiveRematchReview={Boolean(crownLiveRematch || titleRematchReview)}
          onRematch={rankedResult ? undefined : titleRematchReview ? keyboard => {
            if(resultBusy || !preparationChoice(state,titleRematchReview,true) || !titleRematchReview.plan)return;
            setChoice(undefined);
            setPlan(titleRematchReview.plan);
            if(courtSideEnabled)setCourtSide(titleRematchReview.side);
            rememberPreparation(titleRematchReview);
            onDismissReward();
            goFromControl('matchday',keyboard);
          } : crownLost ? keyboard => { setChoice({ kind: 'call' }); onDismissReward(); goFromControl('matchday', keyboard); } : crownLiveLoss ? crownLiveRematch ? reviewCrownLiveRematch : undefined : rematch ? () => {
            if (!clubhouse) onDismissReward();
            void (!(matchIntent(state)?.live) ? quick(rematch, clubhouse) : play(rematch, clubhouse));
          } : undefined}
          trialDecision={pairedOnResult?.seq===state.matchSeq && state.athlete.selectedPartnerId===pairedOnResult.id ? {
            tried:PARTNERS_CATALOG[pairedOnResult.id]!.name,paired:true,
          } : signedTrialResult && trialTarget ? {
            // Career World: the result stays open, so the point, the case and the advice on it are not lost with the choice.
            stay:Boolean(incremental?.inc.world),
            tried:PARTNERS_CATALOG[signedTrialResult.fact.tried]!.name,
            previous:PARTNERS_CATALOG[signedTrialResult.fact.previous]!.name,
            next:trialTarget.rival,
            choose:async (sign,keyboard) => {
              const after=sign ? await signedTrialResult.sign() : state;
              if (incremental?.inc.world) { if (sign && after?.athlete.selectedPartnerId===signedTrialResult.fact.tried) setPairedOnResult({seq:after.matchSeq,id:signedTrialResult.fact.tried}); return; }
              if (!after || after.athlete.selectedPartnerId!==(sign ? signedTrialResult.fact.tried : signedTrialResult.fact.previous) ||
                  !preparationChoice(after,trialTarget,true)) return;
              setChoice(undefined);
              rememberPreparation(trialTarget);
              onDismissReward(sign ? after : undefined);
              goFromControl('matchday',keyboard);
            },
          } : undefined}
          crownMasteryProgress={rewardInfo.source === 'live' && !problemText && !onReopen &&
            crownMastery?.book?.rounds.at(-1)?.seq === state.matchSeq &&
            crownMastery.book.rounds.at(-1)?.matchId === liveRecord?.matchId ? {
              total: crownMastery.book.rounds.length,
              open: keyboard => {
                onDismissReward();
                goFromControl('career', keyboard);
                afterRoute('career', () => {
                  const card = routeContent.current?.querySelector<HTMLElement>('[data-testid="crown-mastery"]');
                  if (card) unfold(card);
                  card?.scrollIntoView({block:'start'});
                  if (keyboard) card?.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus({preventScroll:true});
                });
              },
            } : undefined}
          onReviewCrownSeries={crownSeries && rewardInfo.source==='canonical' && !rewardInfo.arenaEvent && !rewardInfo.champion &&
            [crownSeries.book?.active,crownSeries.book?.latest].some(entry=>{
              const last=entry?.rounds.at(-1);
              return last?.seq===state.matchSeq && last.rival===rewardInfo.rival;
            }) ? keyboard => {
              onDismissReward();
              goFromControl('career',keyboard);
              afterRoute('career',()=>{
                const series = routeContent.current?.querySelector<HTMLElement>('[data-testid="wx-crown-series"]');
                if (!series) return;
                unfold(series);
                series.scrollIntoView({block:'start'});
                if (keyboard) { series.tabIndex = -1; series.focus({preventScroll:true}); }
              });
            } : undefined}
          onCounterPreparation={!rankedResult && unifiedLife && preparationNamespace && !resultBusy && !pendingPlay && !problemText && !onReopen &&
            rewardInfo.source==='live' && !rewardInfo.champion && !rewardInfo.arenaEvent &&
            resultCounterTarget(state,liveRecord,convergence?.rpg.earnedSets.at(-1),plan,courtSideEnabled ? courtSide ?? liveRecord?.setup.courtSideV1 : undefined,postCrownLive)
            ? (nextPlan, keyboard) => {
              if (resultBusy || quickBusy.current || pendingPlay) return;
              const target=resultCounterTarget(state,liveRecord,convergence?.rpg.earnedSets.at(-1),nextPlan,courtSideEnabled ? courtSide ?? liveRecord?.setup.courtSideV1 : undefined,postCrownLive);
              if (!target) return;
              optedInToLocalSetup.current=true;
              setChoice(undefined);
              setPlan(nextPlan);
              setCourtSide(target.side);
              rememberPreparation(target);
              onDismissReward(state);
              goFromControl('matchday',keyboard);
            } : undefined}
          counterPractice={!rankedResult && unifiedLife && preparationNamespace && convergence && !resultBusy && !pendingPlay && !problemText && !onReopen &&
            rewardInfo.source==='live' && !rewardInfo.champion && !rewardInfo.arenaEvent
            ? (nextPlan,pressure)=> {
              if(resultBusy || quickBusy.current || pendingPlay || matchdayKitWrite.current) return;
              return resultCounterPractice(state,convergence.rpg,liveRecord,convergence.rpg.earnedSets.at(-1),nextPlan,pressure,
                courtSideEnabled ? courtSide ?? liveRecord?.setup.courtSideV1 : undefined,postCrownLive,
                new URLSearchParams(location.search).get('unifiedA6332')==='1'?2:new URLSearchParams(location.search).get(UNIFIED_A633_FLAG)==='1',combinedSportingWarmup,manualServiceCareerV1);
            }:undefined}
          changeoverReview={!rankedResult && verifiedChangeover && changeoverTarget ? {...verifiedChangeover, rival:changeoverTarget.rival, open: keyboard => {
            if (resultBusy || quickBusy.current || readSettledChangeover?.(state) !== verifiedChangeover) return;
            const target = rewardInfo.won
              ? resultWinDevelopmentTarget(state, rewardInfo, next, {record:liveRecord, latestCredit:convergence?.rpg.earnedSets.at(-1)})
              : resolveLossPreparation(true);
            if (target?.development !== 'live' || target.champion || target.rival !== changeoverTarget.rival) return;
            const side = rewardInfo.won && preparedIntent?.rivalName === target.rival && preparedDevelopment
              ? courtSide : target.side;
            setChoice(undefined);
            setPlan(verifiedChangeover.to);
            if (rewardInfo.won) setCourtSide(side);
            rememberPreparation({...target, plan:verifiedChangeover.to, ...(side ? {side} : {})});
            onDismissReward(state);
            goFromControl('matchday', keyboard);
          }} : undefined}
          liveLossSetupReview={!rankedResult && !crownLiveLoss && lossSetupReview?.development === 'live' && !lossSetupReview.champion
            ? { rival: lossSetupReview.rival, academy: academyObserved, open: keyboard => {
              if (prepareFromResult(true, true)?.development !== 'live') return;
              setAcademyVisit(academyObserved ? rearGlassSetback : undefined);
              onDismissReward();
              goFromControl('matchday', keyboard);
            } } : undefined}
          liveWinSetupReview={!rankedResult && winDevelopment && !resultBusy && !pendingPlay
            ? { rival: winDevelopment.rival, open: keyboard => {
              prepareFromResult(true);
              onDismissReward();
              goFromControl('matchday', keyboard);
            } } : undefined}
          quickControlReview={quickLobLesson && quickControlTarget ? {...quickLobLesson, open: keyboard => {
            setChoice(undefined);
            rememberPreparation(quickControlTarget);
            onDismissReward();
            setTrainingFocusRequest({axis:'control', keyboard});
            go('athlete', 'training');
          }} : undefined}
          onTrain={() => {
            if(rankedResult){
              if(competitionActive)return;
              setPracticeReturn(undefined);
              onDismissReward();
              openTraining();
              return;
            }
            // Training is also an explicit review detour. Preserve the same
            // editable opening when the player declines and returns to setup.
            const target = prepareFromResult(true, contextualDrill);
            setPracticeReturn(contextualDrill && target?.development === 'live' && !target.champion ? target : undefined);
            if (rematchPreparation && contextualDrill) resultFocus.current = 'training';
            onDismissReward();
            openTraining();
          }}
          veteranProgress={resultVeteranProgress}
          onVeteranRematch={veteranPlayed ? prepareVeteranRematch : undefined}
          onNextVeteran={nextClubRevisit(resultVeteranProgress) ? keyboard=>{
            const pair=nextClubRevisit(resultVeteranProgress);
            if (pair) selectVeteranGoal(pair,keyboard,true);
          }:undefined}
          onReturnClubRevisit={!rankedResult&&clubRevisitEnabled && !problemText && !onReopen && !state.draft && !pendingPlay &&
            rewardInfo.source==='live' && liveRecord?.setup.clubRevisitV1 && admittedClubOrdinaryPair(liveRecord.setup) &&
            liveRecord.setup.seq===state.matchSeq && liveRecord.setup.rivalName===rewardInfo.rival &&
            liveRecord.matchId===convergence?.rpg.earnedSets.at(-1) ? keyboard=>{
              if(resultBusy || pendingPlay || quickBusy.current)return;
              setChoice(undefined);
              setOpenArena(false);
              setVeteranPick(undefined);
              setVeteranPickerOpen(false);
              onDismissReward(state);
              goFromControl('matchday',keyboard);
            }:undefined}
          onChooseClubRevisit={!rankedResult&&clubRevisitEnabled && !problemText && !onReopen && !state.draft && !pendingPlay &&
            rewardInfo.source==='live' && liveRecord?.setup.clubRevisitV1 && admittedClubOrdinaryPair(liveRecord.setup) &&
            liveRecord.setup.seq===state.matchSeq && liveRecord.setup.rivalName===rewardInfo.rival &&
            liveRecord.matchId===convergence?.rpg.earnedSets.at(-1) && clubRevisitProgress(state,clubRevisitWins).pairs.length ? keyboard=>{
              if(resultBusy || pendingPlay || quickBusy.current)return;
              setChoice(undefined);
              setOpenArena(false);
              setVeteranPick(undefined);
              setVeteranPickerOpen(true);
              onDismissReward(state);
              goFromControl('matchday',keyboard);
              afterRoute('matchday',()=>routeContent.current?.querySelector('[data-testid="road8-club-revisit"] summary')?.scrollIntoView({block:'center'}));
            }:undefined}
          onReviewArena={!rankedResult&&clubhouse && integrity && !disabled && !resultBusy && !pendingPlay && !problemText && !onReopen &&
            arenaResultContinuation(state,rewardInfo) ? keyboard=>{
              const target=arenaResultContinuation(state,rewardInfo);
              if(!target||quickBusy.current||pendingPlay||disabled)return;
              onDismissReward();
              openArenaSetup(target,keyboard);
            }:undefined}
          rankedEvent={rankedCupResult?{format:'cup',tier:cupActive?.tier??rankedCup?.view.last?.tier,active:Boolean(cupActive),nextRival:cupActive?.next.rivalName,ordinal:liveRecord!.setup.rankedCupEventV1!.ordinal,placement:cupActive?undefined:rankedCup?.view.last?.placement,followup:rankedFollowup,open:rankedResultNext}:rankedMiniResult?{active:Boolean(rankedActive),nextRival:rankedActive?.next.name,ordinal:liveRecord!.setup.rankedEventV1!.ordinal,place:rankedActive?undefined:rankedCompetition?.view.last?.table.find(p=>p.id==='you')?.rank,open:rankedResultNext}:undefined}
          onNext={(keyboard, titleObjective) => {
            if(rankedResult){rankedResultNext(keyboard);return;}
            // On the road the one next step is the bracket's: its next round, or Home where the next event is entered.
            const step = roadStep(road);
            if (step) { onDismissReward(); if (step.next) road!.play(); else goFromControl('home', keyboard); return; }
            // The start of the story is told before the next set, not skipped over by it.
            if (nextPage !== undefined) { onDismissReward(); goFromControl(tone === 'milestone' ? 'home' : 'matchday', keyboard); return; }
            if (clubhouse && tone !== 'milestone' && next?.live) { void play(next, true); return; }
            if (titleObjective) titleObjectiveFocus.current = {keyboard, career:state.athlete.createdAtMs, seq:state.matchSeq};
            onDismissReward();
            if (tone === 'milestone') go('career'); else playNext();
          }}
          nextLive={!rankedResult&&Boolean(next?.live)} nextIntent={rankedResult?undefined:next} clubGoalNote={followedResult?.text}
          buildStep={!rankedResult && careerBuildNamespace && careerBuild && convergence && rewardInfo.source === 'live' &&
            !rewardInfo.champion && !rewardInfo.arenaEvent && liveRecord?.setup.rivalName === rewardInfo.rival &&
            !resultBusy && !pendingPlay && !onReopen && !problemText
            ? <ResultBuildStep state={state} rpg={convergence.rpg} build={careerBuild} ru={ru} t={t} onOpen={keyboard => {
              if (winDevelopment || (!rewardInfo.won && lossSetupReview?.development === 'live' && !lossSetupReview.champion))
                prepareFromResult(true);
              onDismissReward();
              goFromControl('athlete', keyboard, 'training');
            }} /> : undefined}
          story={<LivingStoryTeaser state={state} ru={ru} seen={storySeen} context="result" result={rewardInfo}
            onOpen={() => {
              // Keep the earned first-win chapter and its next ordinary set in the same journey.
              if (livingV05 && state.wins === 1 && state.cleared === 0 && winDevelopment && !resultBusy && !pendingPlay) {
                prepareFromResult(true);
              }
              onDismissReward();
              if (worldChapter) { go('home'); setWorldScene(alphaStoryChapter??worldChapter.id); return; }
              openLivingJournal();
            }} />}
          onHome={keyboard => {
            if(rankedResult){onDismissReward();goFromControl('home',keyboard);return;}
            // Declining preparation must not silently rotate the losing matchup.
            if (investment) prepareFromResult(true);
            else if (preserveDeclinedRematch) prepareFromResult();
            onDismissReward();
            goFromControl('home', keyboard);
          }} /></Suspense>
      )}
      {!(living && resultB) && !blockedReceipt && showReward && rewardInfo && (
        <div className="x2-sheet-backdrop" role="dialog" aria-modal="true" aria-labelledby="x2-result-title">
          <section className={`x2-sheet is-${tone}${playtest ? ' x6' : ''}${resultB ? ' beta-result' : ''}`} data-testid="unified-result" data-source={rewardInfo.source} data-outcome={tone}>
            <div className="x2-sheet-head">
              <div className="x2-sheet-emblem" aria-hidden="true">
                {tone === 'milestone' ? <Trophy size={30} /> : tone === 'victory' ? <Award size={28} /> : <Shield size={26} />}
              </div>
              <span className="x2-eyebrow" id="x2-result-title">
                {tone === 'milestone'
                  ? (rewardInfo.arenaEvent ? t('Cup won', 'Кубок взят') : t('Title won', 'Титул взят'))
                  : tone === 'victory' ? t('Set won', 'Сет выигран') : t('Set lost', 'Сет проигран')}
                {' · '}{rewardInfo.source === 'live' ? t('Live', 'Живой') : t('Quick result', 'Быстрый')}
              </span>
              <div className="x2-score" data-testid="wx-result-score">{rewardInfo.scoreLabel}</div>
              <div className="x2-score-vs">{playtest && <X3PairArt name={rewardInfo.rival} eager testId="wx-result-pair-art" />}{t('vs', 'против')} {rewardInfo.rival}</div>
              <p className="x2-muted" style={{ maxWidth: 320 }}>
                {resultHint()}
              </p>
            </div>

            <div className="x2-gains">
              <div className="x2-gain"><span>{t('Cash', 'Деньги')}</span><strong>+{formatCashCents(totalCash)}</strong></div>
              <div className="x2-gain"><span>XP</span><strong>+{rewardInfo.xp}</strong></div>
              {playtest ? (
                <div className="x2-gain"><span>PP</span><strong>+{resultPpGain(resultPP, earned?.ppHalf, outcome)}</strong></div>
              ) : earned && earned.ppHalf > 0 && (
                <div className="x2-gain"><span>PP</span><strong>+{earned.ppHalf / 2}</strong></div>
              )}
            </div>

            {playtest && outcome && (
              <p className="x2-small x2-set-line" data-testid="wx-set-pp" data-kind={outcome.kind}>
                {outcome.kind === 'counted'
                  ? outcome.awarded > 0
                    ? t(`Counted set · 8/8 · +${outcome.awarded} PP from sets`, `Зачётный сет · 8/8 · +${outcome.awarded} PP за сеты`)
                    : t(`Counted set · ${outcome.remainder}/8 toward set PP`, `Зачётный сет · ${outcome.remainder}/8 до PP за сеты`)
                  : outcome.kind === 'shutout'
                    ? t('Scoreless set · Cash and XP only, not counted for PP', 'Сухое поражение · только Cash и XP, без зачёта PP')
                    : t('Practice set · Cash and XP only, not counted for PP', 'Тренировочный сет · только Cash и XP, без зачёта PP')}
              </p>
            )}
            {playtest && earned && <ReceiptDraws receipt={earned} archive={state.archive} equipped={state.archive?.equipped ?? {}} ru={ru} t={t}
              action={!resultB ? undefined : (draw, comparison) => {
                const action = receiptAction(draw.duplicate, comparison.verdict);
                if (action === 'none') return null;
                const equip = action === 'equip';
                const name = archiveModelName(t, draw.id, true);
                const label = equip ? t('Equip', 'Надеть') : t('View Gear', 'Снаряжение');
                return <button type="button" className={equip ? 'x2-btn px-equip' : 'x2-btn is-quiet'}
                  data-testid={equip ? 'px-equip-inline' : 'px-view-gear'} aria-label={label + ' · ' + name}
                  disabled={resultBusy || Boolean(state.draft)}
                  onClick={() => {
                    if (equip) { void inlineEquip(draw.id); return; }
                    onDismissReward();
                    setFocusSlot(archiveModel(draw.id).slot);
                    go('athlete', 'equipment');
                  }}>
                  {equipping === draw.id ? t('Equipping…','Надеваем…') : label}
                </button>;
              }}
            />}
            {resultB && failedSeq === state.matchSeq && (
              <p role="alert">{t('Could not equip. Try again or keep playing.', 'Не удалось надеть. Повторите или продолжите игру.')}</p>
            )}
            {!playtest && earned && earned.draws.map(d => {
              const m = archiveModel(d.id);
              const iconSrc = playtest ? undefined : isX3 ? resolveX3EquipmentSlotArt(m.slot, d.id).src : resolveEquipmentSlotArt(m.slot, d.id);
              return (
                <div key={d.id} className={`x2-unlock x2-r-${m.grade}`} data-testid="wx-reward-item" data-model={d.id}>
                  {playtest ? <KitIcon slot={m.slot} id={d.id} /> : <img src={iconSrc} alt="" aria-hidden="true" />}
                  <div>
                    <span className="x2-eyebrow x2-rarity">{d.duplicate ? t('Duplicate', 'Дубликат') : t('New gear', 'Новое снаряжение')}</span>
                    <strong style={{ display: 'block', fontSize: 15 }}>{archiveModelName(t, d.id, true)}</strong>
                    {playtest && !kitSource({ slot: m.slot, id: d.id }) && <span className="x2-small">{t('Slot icon', 'Значок слота')} </span>}
                    {d.duplicate && (playtest || earned.cashCents > 0) && <span className="x2-small">{playtest && t('Included in cash: ', 'В сумме: ')}+{formatCashCents(earned.cashCents)}</span>}
                  </div>
                </div>
              );
            })}

            <div className={resultB ? 'x2-list beta-actions' : 'x2-list'}>
              {!resultB && equipCandidate && (
                <button
                  type="button"
                  className={playtest && ((tone === 'defeat' && rematch) || !equipFirst) ? 'x2-btn' : 'x2-cta is-block'}
                  autoFocus={playtest && tone !== 'defeat' && equipFirst}
                  data-testid="wx-reward-equip"
                  data-primary={equipFirst ? 'yes' : 'no'}
                  disabled={disabled || Boolean(state.draft)}
                  onClick={() => void equipReward(equipCandidate)}
                >
                  <User size={18} aria-hidden="true" />
                  {t('Equip and view', 'Надеть и посмотреть')}
                </button>
              )}
              {tone === 'defeat' ? (
                <div className="x2-row">
                  {rematch && (!crownLiveLoss || crownLiveRematch) && (
                    <button
                      type="button"
                      autoFocus={playtest}
                      className={!playtest && equipCandidate ? 'x2-btn' : 'x2-cta is-block'}
                      data-testid="wx-reward-rematch"
                      disabled={disabled}
                      onClick={event => {
                        if (crownLiveLoss) { reviewCrownLiveRematch(event.detail === 0); return; }
                        onDismissReward();
                        void (playtest && !(integrity ? matchIntent(state)?.live : nextMatch(state).live) ? quick(rematch) : play(rematch));
                      }}
                    >
                      <RotateCcw size={16} aria-hidden="true" />
                      {crownLiveRematch ? t('Review rematch setup', 'К настройкам реванша') : t('Rematch', 'Реванш')}{playtest && ` · ${rewardInfo.rival}`}
                    </button>
                  )}
                  <button type="button" className="x2-btn" data-testid="wx-reward-train" onClick={() => { onDismissReward(); openTraining(); }}>
                    <Dumbbell size={15} aria-hidden="true" />
                    {t('Train', 'Тренировка')}
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  className={!resultB && equipFirst ? 'x2-btn' : 'x2-cta is-block'}
                  autoFocus={playtest && (!equipFirst || resultB)}
                  data-testid="wx-reward-next"
                  disabled={resultBusy}
                  onClick={() => { onDismissReward(); if (tone === 'milestone') go('career'); else playNext(); }}
                >
                  {tone === 'milestone' ? <MapIcon size={17} aria-hidden="true" /> : <Play size={17} aria-hidden="true" />}
                  {tone === 'milestone' ? t('See your road', 'Ваш путь') : playtest && !next?.live ? t('Matchday', 'Матч') : t('Play next set', 'Следующий сет')}
                </button>
              )}
              <button type="button" className="x2-btn is-quiet" data-testid="wx-reward-home" disabled={resultB && resultBusy} onClick={() => { onDismissReward(); go('home'); }}>
                <Home size={15} aria-hidden="true" />
                {t('Home', 'Домой')}
              </button>
            </div>
          </section>
        </div>
      )}

      <nav inert={modal || undefined} className="x2-dock" aria-label={courtNoir && !ru ? 'Main navigation' : t('Career', 'Карьера')}>
        {([
          ['home', Home, t('Home', 'Дом')],
          ['athlete', User, t('Athlete', 'Атлет')],
          ['matchday', Swords, t('Match', 'Матч')],
          ['career', Trophy, t('Career', 'Карьера')],
        ] as const).map(([id, Icon, label]) => (
          <RouteFeedbackButton fastNavigation={Boolean(visualPilot && (id!=='matchday'||!availableVeteranReview))} key={id} type="button" data-testid={`wx-tab-${id}`} aria-current={tab === id ? 'page' : undefined} onClick={event => id==='matchday' && availableVeteranReview ? returnVeteranPreparation(event.detail===0) : goFromControl(id, event.detail === 0)}>
            {courtNoir && !ru ? <DockArtwork kind={id} /> : <Icon size={20} aria-hidden="true" />}
            {label}
            {id === 'matchday' && state.draft && <span className="x2-dock-badge" aria-label={t('Match in progress', 'Матч в процессе')} />}
            {id === 'athlete' && dockPoints > 0 && <span className="x2-dock-count x2-num" data-testid="wx-dock-points" aria-label={`${dockPoints} skill points to use`}>+{dockPoints}</span>}
            {id === 'athlete' && !dockPoints && dockUpgrades > 0 && <span className="x2-dock-badge" data-testid="wx-dock-upgrade" aria-label={`${dockUpgrades} gear upgrade${dockUpgrades === 1 ? '' : 's'} ready`} />}
          </RouteFeedbackButton>
        ))}
      </nav>
    </div>
  </BodyLevels>);
}
