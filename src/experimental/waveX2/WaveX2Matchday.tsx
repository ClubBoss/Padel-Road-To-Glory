import { alphaTest } from '../careerWorld/alphaTest';
import { arenaCopy } from '../careerWorld/alphaArenaLabels';
import type { AcademySession } from '../careerWorld/AlphaAcademy';
import { ALPHA_RATING_PROFILE } from '../liveSettlement/ratingLedger';
import { ForfeitButton, useRating } from '../careerWorld/ratingView';
import { onRoad, useRoad } from '../careerWorld/roadView';
import { alphaRoad } from '../careerWorld/AlphaGuide';
import { pairsOf, threePairCard } from '../liveSettlement/threePairRoster';
import { contractMatchHint, type ContractChallenge } from './careerChallenge';
import { MatchDisclosure } from './MatchDisclosure';
import { ordinaryKitBonus } from './gearCompare';
import { careerWorldPage } from '../careerWorld/flag';
import { groundOf } from '../careerWorld/grounds';
import { GROUND_NAME } from '../careerWorld/GroundStrip';
import type { Ground } from '../livePractice/ground';
import { CrownBand, ListBand, MatchStakes } from '../careerWorld/CrownCard';
import type { ListRow } from '../careerWorld/ladder';
import { listPlanReadout } from '../careerWorld/worldRivalReadout';
import type { CrownCall } from '../careerWorld/crown';
import { isGuestId } from '../longTerm/callPair';
import { practiceRally } from '../careerWorld/practiceRally';
import { PracticeHub, type FriendlyPair } from '../careerWorld/PracticeHub';
import { completeStage, completedStages, nextStage, tierLimit, type LearningProgress } from '../careerWorld/practiceLearningMap';
import { alphaAcademyEnabled, scenarioTestEnabled, type ScenarioLearning, type ScenarioLevel } from '../livePractice/practiceScenarioGate';
import { reviewPracticeTransfer, type PracticeTransferReview } from '../careerWorld/practiceTransfer';
import { addShotStar, readShotProgress, readShotStars } from '../careerWorld/shotStars';
import { SHOT_NAME, type ShotDrill } from '../livePractice/ShotDrillResult';
import { shotDrillSetup } from '../livePractice/shotDrillSetup';
import type { LoadedSetup } from '../livePractice/careerSetup';
import { starsOf, STARS } from '../careerWorld/rivalStars';
import { counterPracticeFor, planMatchupRead, rivalTendency } from '../careerWorld/matchupScout';
import type { RivalMemory } from '../careerWorld/model';
import { useControl } from '../careerWorld/controlMode';
import { SideCourt } from '../careerWorld/MiniCourt';
import { WORLD_PLAN, WORLD_PLAN_HINT } from '../careerWorld/planNames';
import { FORMAT_NAME, nextFormat } from '../careerWorld/scouting';
import { arenaStep } from '../careerWorld/arenaStep';
import { matchdayArenaContext } from './matchdayArenaContext';
import { sportingChoiceContactHint } from '../talentV03/ordinaryTechniqueCopy';
import { admittedClubOrdinaryPair } from '../road8/clubRevisit';
import { receivesOpeningServe } from '../livePractice/serviceSideV3';
import { ticketRecord } from '../collectionMastery/stakes';
import { prewarmOrdinaryCourt } from '../liveSettlement/courtPrewarm';
import { road7ExperienceEnabled } from '../road7Experience/road7Flag';
import { RematchScouting, rematchScoutingRecord, veteranRematchScoutingRecord, TitleRematchScouting, titleRematchScoutingRecord } from './RematchScouting';
import { MatchdayTechniqueStrip } from '../athleteMastery9/AthleteSpecializationCard';
import { careerLifeEnabled } from '../livingCareer8/lifeModel';
import './closedAlphaVisual.css';
import { clubBiomeForStage } from '../megaWave2/ClosedAlphaWorld';
import type { LiveRacketVariantV1 } from '../bplus/racketChoiceV1';
import { ordinaryNetRushWarmup } from '../livePractice/netRushWarmup';
import { AthleteKitAccent } from './AthleteKitAccent';
import type { AthleteKitColor } from './athleteDisplayName';
import { partnerWarmup, partnerWarmupEnabled, partnerWarmupName, type PartnerWarmupRole } from '../livePractice/partnerWarmup';
import { sportingWarmup, sportingTechniqueDrills, ordinaryTechniqueContext, servedSportingWarmup } from '../livePractice/sportingWarmup';
import { unifiedAlphaEnabled, UNIFIED_A633_FLAG } from '../athleteMastery9/techniqueMasteryFlag';
import { ordinaryTechniqueName, ordinaryTechniqueDescription } from '../talentV03/ordinaryTechniqueCopy';
import { OwnWarmupDialog } from './OwnWarmupDialog';
import { ownWarmup, ownWarmupEnabled } from '../livePractice/ownWarmup';
import { staminaCareerEnabled } from '../livePractice/unifiedStamina';
import { ordinaryTunedRacketWarmup } from './tunedRacketWarmup';
import { racketDepthCopy } from './racketDepthCopy';
import { practiceRehearsalHref } from '../livePractice/practiceRehearsal';
import { academyHref } from '../livePractice/glassAcademy';
import { MatchdayLiveKit } from './MatchdayLiveKit';
import { MatchdayKitFittingScope } from './KitFittingPanel';
import { kitWarmup, sportingKitWarmup } from './kitWarmup';
import type { KitFitting } from './kitFitting';
import { activeArenaTourResume, arenaMatchdayBrief } from './arenaObjectivePresentation';
import { activeTourBrief } from './activeTourBrief';
import { tourFormatBrief } from './tourFormatBrief';
import { d23RivalPolicyForOrdinaryLive, d23RivalProfileBrief } from '../livePractice/d23RivalAdapter';
import { getPartnerGrowth } from '../../core/progression/partnerGrowth';
import { partnerMatchupFit } from './partnerMatchupFit';
import { equippedTechniqueRead, matchupRead, rivalOpeningComparison, rivalPolicyRallyRead } from './matchupRead';
import { tacticalTradeoff } from '../livePractice/sportingAgency';
import { arenaPlanRecall } from './arenaPlanRecall';
import { arenaCupWinGoal } from './livingCareerProgress';
import { angleAccess } from '../../lib/legacies/progression';
import { MatchdayTrainingCommitment, MatchdayTrainingPayoff } from './MatchdayTrainingCommitment';
import type { DrillReceipt } from './drillProgress';
import { revealFocusedMatchdayControl } from './matchdayFocus';
import { partnerPortrait } from './PlaytestKit';
import { Award, BarChart3, Check, ChevronDown, Crown, ChevronRight, Users, Dumbbell, FastForward, Play, RotateCcw, Shield, Shirt, Sparkles, Swords, Target, Trophy, X } from 'lucide-react';
import { meeting, recordedSets } from '../livingWorld7/worldModel';
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import type { MatchPlan } from '../../core/match/rallyTrace';
import type { RpgState } from '../../lib/legacies/progression';
import type { LiveMatchRecord, RecorderCheckpoint } from '../liveSettlement/record';
import { preparedLiveSetup } from '../liveSettlement/deltaAdapter';
import { checkpointScale } from '../liveSettlement/finishCareer';
import { restoreCheckpoint } from '../liveSettlement/isolation';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import {
  canPlayChampion,
  DELTA_ARENA_EVENTS,
  DELTA_ARENA_RIVALS,
  DELTA_PLANS,
  DELTA_TOUR_FORMATS,
  deltaEliteUnlocked,
  deltaFrontier,
  deltaRival,
  deltaTourUnlocked,
  deltaTourAllowedPlans,
  type DeltaArenaEvent,
  type DeltaState,
  type DeltaTourFormat,
} from '../w19/deltaEngine';
import { ALEX_PORTRAIT, WAVE_X_BACKDROPS } from '../waveX/waveXAssets';
import { useDuetMatchdayBackdrop } from '../duetVisualExcellence/matchdayArt';
import { CareerArtImg } from '../duetVisualExcellence/CareerArtImg';
import { DUET_CLUB_EMBLEMS } from '../duetVisualExcellence/careerArt';
import { WinPrize } from '../careerWorld/WinPrize';
import { DAILY_WINS, dayOfClock } from '../bplus/archive';
import { openSheet, Sheet } from '../careerWorld/Sheet';
import '../careerWorld/calm.css';
import { CLUB_RATING, winPrize } from '../w19/deltaEngine';
import { HeroFace } from '../heroLook/HeroFace';
import { X3PairArt } from '../waveX3/X3PairArt';
import { PairArt } from './PairArt';
import { LivingPlans, PLAN_LABELS } from './LivingPlans';
import { usesTitleSeries } from '../v10d/career';
import { blockedRecordedSet, savedSetCopy, savedSetPhase } from './savedSetPresentation';
import { livePairPlan } from './livePairPlan';
import './livingMatchday.css';
import './premiumPilotMatchday.css';
import '../careerWorld/courtNoirMatch.css';
import { RivalVoice, rivalAccent } from '../careerWorld/RivalVoice';
import { preMatchReply } from '../careerWorld/preMatchTalk';
import { rivalEncounter } from '../careerWorld/rivalPresentation';
import '../careerWorld/screensPolish.css';
import { usePremiumVisualPilot } from '../premiumVisualPilot/flag';
import { premiumSport4Enabled } from '../longTerm/flag';
import { activePartner, cupNeedsCourt, ARENA_NAMES, firstWinCaseGoal, livingArenaAvailable, CALL_STYLE_NAME, pairStyle, titleProgress, styleTail, venueName, type MatchChoice, type MatchSelection, type NextMatch, type T } from './waveX2Model';
import { isGeneratedRivalId, rivalKey, seenState, worldIdOf } from '../careerWorld/rivalIdentity';

const PLAN_HINT: Record<'en' | 'ru', Record<MatchPlan, string>> = {
  en: { balanced: 'Steady rallies, no big risks.', net_pressure: 'Take the net early and finish volleys.', patient_defense: 'Use the glass, wait for the error.' },
  ru: { balanced: 'Ровные розыгрыши без лишнего риска.', net_pressure: 'Рано выходить к сетке и добивать с лёта.', patient_defense: 'Играть от стекла и ждать ошибки.' },
};

// Live plans select positioning/shot profiles, not scripted shots or point outcomes.
const LIVE_PLAN_HINT: typeof PLAN_HINT = careerWorldPage() ? WORLD_PLAN_HINT : {
  en: { balanced: 'Mix net play with deeper coverage.', net_pressure: 'Your pair tends to position closer to the net.', patient_defense: 'Your pair tends to cover from deeper on court.' },
  ru: { balanced: 'Пара сочетает игру у сетки и в глубине.', net_pressure: 'Ваша пара чаще располагается ближе к сетке.', patient_defense: 'Ваша пара чаще располагается в глубине корта.' },
};
const LIVE_STRENGTH = {
  en: { power: 'attacking pace', agility: 'court coverage', control: 'placement' },
  ru: { power: 'темп в атаке', agility: 'охват корта', control: 'точность ударов' },
} as const;

export { livingArenaAvailable } from './waveX2Model';

export function WaveX2Matchday({
  courtNoir = false,
  titleQualification, titlePlanAdvice,
  friendly,
  practiceOpen = true, onPracticeLook, academySession,
  sponsorChallenge,
  clubRevisitPicker,
  rivalMemory, rivalStars, groundCard,
  planRecords,
  rivalHistory,
  clubRevisitSelection,
  crownDue,
  listRow,
  combinedSportingWarmup = false,
  manualServiceCareerV1,
  mirroredServiceCareer = false,
  integratedSporting = false,
  ordinaryRacketTuning,
  athleteDisplayName, athleteKitColor,
  isX3 = false,
  playtest = false,
  premiumProgram = false,
  clubhouse = false,
  living = false,
  openArena = false,
  safeDraftExit = false,
  canPauseAndLeave = false,
  focusDraftReturn = false,
  state,
  plan,
  intent,
  onChoose,
  onReviewPartner,
  onReviewTraining,
  onReviewTechniques,
  onInspectRival,
  standaloneControls,
  matchdayKit,
  nextSetLedger, liveBuild,
  matchBuilds,
  crownMasteryKit,
  ru,
  t,
  disabled,
  canPlayLive,
  checkpoint,
  finished,
  liveCheckpointProblem = false,
  pending,
  onSelectPlan,
  onPlay,
  sessionPace,
  onQuick,
  liveOnly = false,
  formation, sideDoor, gearDoor,
  livePairRpg,
  latestSetCredit,
  lastLiveScouting,
  lastTitleScouting,
  schoolPrepCue,
  clubGoalNote,
  clubGoalChoice,
  academyPractice = false,
  academyRematchCue = false,
  earthRemainingMs,
  recentTraining,
  onStartLive,
  onCanonical,
  quickRunning = false,
  onDiscard,
  onRecover,
  onStartTour,
  onCancelTour,
  skillPoints,
}: {
  courtNoir?: boolean;
  /** Existing Living title requirements, with their original action and eligibility. */ titleQualification?: ReactNode;
  /** A new career meets the practice hall after its first sets. */ practiceOpen?: boolean; onPracticeLook?: () => void; academySession?: AcademySession;
  /** Friendly sets without rewards or risk, in the Practice sheet. */ friendly?: Readonly<{ pairs: readonly FriendlyPair[]; start: (pair: FriendlyPair, opener: HTMLButtonElement, keyboard: boolean) => void }>;
  /** Earned skill points not spent yet, and the way to where they are spent. Optional: play never waits for it. */
  skillPoints?: Readonly<{ count: number; open: (keyboard: boolean) => void }>;
  sponsorChallenge?: ContractChallenge;
  clubRevisitPicker?: ReactNode;
  /** Career World TEST: what the shown pair means to the career. */ rivalMemory?: (rival: string) => ReactNode; /** How that pair has been beaten so far. */ rivalStars?: (rival: string) => ReactNode; /** The club court of a set after the Crown. */ groundCard?: (rival: string, ground: Ground) => ReactNode;
  titlePlanAdvice?: Extract<import('../careerWorld/coach').Advice,{id:'plan'}>;
  /** Career World: own sets on each plan against the shown pair. */ planRecords?: (rival: string) => Parameters<typeof LivingPlans>[0]['records'];
  /** Career World: persisted head-to-head memory for truthful Matchday scouting. */ rivalHistory?: (rival: string) => RivalMemory | undefined;
  /** Career World TEST: the pair that came for the Crown and can be played now. */
  crownDue?: CrownCall;
  /** The next pair of the list, when no pair has come for the Crown. */ listRow?: ListRow;
  clubRevisitSelection?: {club:number;rival:string;fixedReview?:LiveMatchRecord;plan:MatchPlan;side?:'left'|'right';
    onPlan:(plan:MatchPlan)=>void;onSide:(side:'left'|'right'|undefined)=>void;onBack:()=>void;onPlay:()=>void;
    onReviewGear?:(keyboard:boolean)=>void;onReviewTechniques?:(keyboard:boolean)=>void};
  combinedSportingWarmup?:boolean|3;
  manualServiceCareerV1?:5|6;
  mirroredServiceCareer?:boolean;
  integratedSporting?: boolean;
  ordinaryRacketTuning?: LiveRacketVariantV1;
  isX3?: boolean;
  playtest?: boolean;
  premiumProgram?: boolean;
  clubhouse?: boolean;
  living?: boolean;
  openArena?: boolean;
  safeDraftExit?: boolean;
  canPauseAndLeave?: boolean;
  focusDraftReturn?: boolean;
  state: DeltaState;
  athleteDisplayName?: string;
  athleteKitColor?: AthleteKitColor;
  plan: MatchPlan;
  intent?: NextMatch | null;
  onChoose?: (choice: MatchChoice) => void;
  matchdayKit?: ReactNode;
  /** Read-only: what the next ordinary Live set will use, by how long each part lasts. */
  nextSetLedger?: ReactNode;
  /** Career World: the build taken on court, above the play button instead of under the end of the page. */ liveBuild?: ReactNode;
  /** Optional portable match builds (careerBuild1), shown with the kit controls on ordinary Live. */
  matchBuilds?: ReactNode;
  crownMasteryKit?: boolean;
  standaloneControls?: { message?: 'saved' | 'restored' | 'unavailable'; lateLive?: boolean; neutralRestore?: boolean; save?: () => void; restore?: { rival: string; select: () => void } };
  onReviewTraining?: (keyboard: boolean) => void;
  onReviewTechniques?: (keyboard: boolean) => void;
  onReviewPartner?: (keyboard: boolean) => void;
  onInspectRival?: (name: string, keyboard: boolean) => void;
  ru: boolean;
  t: T;
  disabled: boolean;
  canPlayLive: boolean;
  checkpoint?: RecorderCheckpoint;
  finished?: LiveMatchRecord;
  liveCheckpointProblem?: boolean;
  pending: boolean;
  onSelectPlan: (p: MatchPlan) => void;
  onPlay: (sel: MatchSelection, pace?: 3, postCrownLive?: true, lateLive?: true) => void;
  sessionPace?: boolean;
  liveOnly?: boolean;
  formation?: {side?: 'left' | 'right'; select: (side: 'left' | 'right' | undefined) => void};
  /** Career World: the side is chosen on the partner page. `other`: this set is prepared on the other side, for a lesson. */ sideDoor?: { other: boolean; go: (keyboard: boolean) => void };
  /** Open the existing Gear tab without selecting or equipping anything. */
  gearDoor?: (keyboard: boolean) => void;
  livePairRpg?: RpgState;
  latestSetCredit?: string;
  lastLiveScouting?: LiveMatchRecord;
  lastTitleScouting?: LiveMatchRecord;
  schoolPrepCue?: ReactNode;
  clubGoalNote?: string;
  clubGoalChoice?: { rival: string; select: () => void };
  academyPractice?: boolean;
  academyRematchCue?: boolean;
  earthRemainingMs?: number;
  recentTraining?: { rival: string; receipt: DrillReceipt };
  onQuick: (sel: MatchSelection) => void;
  onStartLive: () => void;
  onCanonical: () => void;
  /** Career World TEST: Quick plays the court set out of sight; this takes about a second on a phone. */
  quickRunning?: boolean;
  onDiscard: () => void;
  onRecover: () => void;
  onStartTour: (format: DeltaTourFormat, elite: boolean) => void;
  onCancelTour: () => void;
}) {
  const premiumVisual = usePremiumVisualPilot();
  const rivalSheet = useRef<HTMLDialogElement>(null), prepareSheet = useRef<HTMLDialogElement>(null);
  const rating = useRating(), road = useRoad(), ratingRoad = alphaRoad(road) && onRoad(road);
  const discardDialog = useRef<HTMLDialogElement>(null);
  const nextPlay = useRef<HTMLButtonElement>(null);
  const returnAction = useRef<HTMLButtonElement>(null);
  const returnedFocus = useRef(false);
  useEffect(() => {
    if (!focusDraftReturn || returnedFocus.current || disabled || !state.draft || !returnAction.current) return;
    returnedFocus.current = true;
    // A user who already moved to a control keeps their focus.
    if (document.activeElement === document.body) returnAction.current.focus();
  }, [canPlayLive, disabled, finished, focusDraftReturn, state.draft]);
  const focusAfterDiscard = useRef(false);
  const candidateDraft = state.draft;
  // A court may have been entered without a first saved attempt. Treat zero
  // recorded attempts as an existing reservation, never as permission to edit it.
  const protectOrdinaryLiveDraft = Boolean(safeDraftExit && clubhouse && playtest && living && premiumProgram && canPlayLive &&
    candidateDraft?.selected && !candidateDraft.champion && !candidateDraft.arenaEvent && !state.tour?.active &&
    candidateDraft.seq === state.matchSeq + 1 &&
    (candidateDraft.frontierIndex === state.cleared ||
      (state.cleared === FRONTIERS.length && intent?.live === true && candidateDraft.frontierIndex === deltaFrontier(state).index)) &&
    admittedClubOrdinaryPair(candidateDraft));
  const protectTitleLiveDraft = Boolean(safeDraftExit && clubhouse && playtest && living && premiumProgram && canPlayLive &&
    candidateDraft?.selected && candidateDraft.champion && !candidateDraft.arenaEvent && !state.tour?.active &&
    candidateDraft.seq === state.matchSeq + 1 && candidateDraft.frontierIndex === state.cleared &&
    FRONTIERS[state.cleared]?.champion.name === candidateDraft.rivalName);
  const needsDiscardConfirmation = Boolean(safeDraftExit && (checkpoint?.attempts.length || protectOrdinaryLiveDraft || protectTitleLiveDraft));
  const blockedSet = blockedRecordedSet(candidateDraft, {
    confirmedDiscard: Boolean(clubhouse && integratedSporting && canPlayLive && needsDiscardConfirmation && checkpoint?.attempts.length),
    checkpointFailed: liveCheckpointProblem, finished: Boolean(finished),
  });
  const resumeFromKeyboard = useRef(false);
  useEffect(() => {
    if (blockedSet && !disabled && resumeFromKeyboard.current) {
      resumeFromKeyboard.current = false;
      returnAction.current?.focus();
    }
  }, [blockedSet, disabled]);
  useEffect(() => {
    if (!focusAfterDiscard.current || state.draft || disabled) return;
    focusAfterDiscard.current = false;
    nextPlay.current?.focus();
  }, [state.draft, disabled]);
  const discard = (keyboard: boolean) => {
    discardDialog.current?.close();
    if (safeDraftExit && keyboard) focusAfterDiscard.current = true;
    onDiscard();
  };
  const lang = ru ? 'ru' : 'en';
  const frontier = deltaFrontier(state);
  const draft = state.draft;
  const savedPhase = clubhouse && draft
    ? savedSetPhase(canPlayLive, checkpoint?.attempts.length ?? 0, Boolean(finished), liveCheckpointProblem) : undefined;
  const savedSet = savedPhase ? savedSetCopy(savedPhase, t) : undefined;
  const matchProgram = playtest && living && premiumProgram;
  const worldFirst = clubhouse && matchProgram && isX3 && road7ExperienceEnabled();
  const revisitDraft = draft?.clubRevisitV1 && admittedClubOrdinaryPair(draft) ? draft.clubRevisitV1 : undefined;
  const selectedVeteran = !draft ? clubRevisitSelection : undefined;
  const veteranFocusKey = selectedVeteran ? `${selectedVeteran.club}:${selectedVeteran.rival}` : undefined;
  const previousVeteranFocus = useRef<string|undefined>(undefined);
  useEffect(()=>{
    if(previousVeteranFocus.current===veteranFocusKey)return;
    previousVeteranFocus.current=veteranFocusKey;
    if(!draft)nextPlay.current?.focus({preventScroll:true});
  },[veteranFocusKey,draft]);
  const displayedVenue = selectedVeteran ? FRONTIERS[selectedVeteran.club] : matchProgram && draft ? FRONTIERS.find(f => f.index === (revisitDraft?.club ?? draft.frontierIndex)) : frontier;
  const ordinary = frontier.ordinaryRivals;
  const championReady = canPlayChampion(state);
  const allCleared = state.cleared >= FRONTIERS.length;
  const defaultOrdinary = ordinary[state.matchSeq % ordinary.length]?.name ?? '';

  const [localMode, setMode] = useState<'ordinary' | 'champion' | DeltaArenaEvent>(championReady ? 'champion' : 'ordinary');
  const [localPicked, setPicked] = useState(defaultOrdinary);
  const [elite, setElite] = useState(false);

  const mode = intent === undefined ? localMode : intent === null ? undefined
    : intent.arenaEvent ?? (intent.champion ? 'champion' : 'ordinary');
  const picked = intent === undefined ? localPicked : intent?.ordinaryName;
  const choose = (choice: MatchChoice) => {
    if (onChoose) { onChoose(choice); return; }
    if (choice.kind === 'ordinary') { setMode('ordinary'); setPicked(choice.name); }
    else setMode(choice.kind === 'title' ? 'champion' : choice.kind === 'cup' ? choice.event : 'ordinary');
  };
  const invalid = !selectedVeteran && intent === null;
  const arena = mode === 'glass' || mode === 'overhead' || mode === 'precision';
  const pickedName = ordinary.some(r => r.name === picked) ? picked : defaultOrdinary;
  const cupReady = championReady && (!playtest || allCleared);
  const arenaAvailable = livingArenaAvailable(state);
  const canChooseTour = deltaTourUnlocked(state);
  const showTourBrief = clubhouse && playtest && living && canChooseTour;
  const arenaRef = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const detail = arenaRef.current;
    if (!living || !openArena || !arenaAvailable || !detail) return;
    detail.open = true;
    const summary = detail.querySelector('summary');
    summary?.focus({preventScroll:true});
    summary?.scrollIntoView({block:'center'});
  }, [living, openArena, arenaAvailable]);
  const tour = state.tour?.active;
  const currentTourRule = showTourBrief && tour ? tourFormatBrief(tour.format,t,state.archive?.arenaWinTourTestV1===1) : undefined;
  const cupElite = playtest ? Boolean(tour?.elite) : elite;
  const selection: MatchSelection = intent ?? (arena
    ? { champion: true, arenaEvent: mode, elite: cupElite }
    : mode === 'champion' && championReady
      ? { champion: true, elite: !playtest && elite }
      : { champion: false, ordinaryName: state.world?.functional ? pickedName : undefined });

  const rivalName = selectedVeteran?.rival ?? (matchProgram ? draft?.rivalName : undefined) ?? intent?.rivalName ?? (invalid ? t('Choose opponent', 'Выберите соперника') : draft
    ? draft.rivalName
    : arena
      ? DELTA_ARENA_RIVALS[mode].name
      : selection.champion
        ? deltaRival(state, true, 'club', undefined, selection.elite).name
        : deltaRival(state, false, 'club', undefined, false, pickedName).name);
  const arenaEvent = selectedVeteran ? undefined : draft ? draft.arenaEvent : arena ? mode : undefined;
  const returnTour = showTourBrief && !disabled && !pending ? activeTourBrief(state, arenaEvent) : undefined;
  const isTitle = selectedVeteran ? false : draft ? draft.champion : selection.champion;
  const partner = activePartner(state, playtest ? isTitle : undefined);
  const tourPlans = playtest && arenaEvent && state.tour?.active
    ? deltaTourAllowedPlans(state.tour,arenaEvent,state.archive?.arenaWinTourTestV1===1) : undefined;
  /** Manual control: Quick stays only where there is no court set, so that nobody is stuck. */
  const readLearningControl=useControl();
  const alone = readLearningControl === 'manual' && careerWorldPage();
  const live = intent?.live ?? (!arenaEvent && !allCleared && !state.tour?.active);
  const crownLiveChoice = integratedSporting && clubhouse && matchProgram && allCleared &&
    intent?.postCrownOrdinaryLive === true && !live && !draft && !invalid && !isTitle && !arenaEvent &&
    !tour && !state.trialPartner && !selection.elite &&
    intent.ordinaryName === rivalName && (Boolean(intent.call) || ordinary.some(pair => pair.name === rivalName));
  const call = !selectedVeteran && !draft ? intent?.call : undefined, calledDraft = draft?.callV1;
  // Records of exactly the pair on screen, when a namesake exists (rivalIdentity.ts).
  const rivalSeen = rivalName ? seenState(state, rivalName, rivalKey(state, rivalName, selectedVeteran ? undefined : draft ? worldIdOf(draft) : call?.id)) : state;
  /** Career World TEST: an Arena cup, or a set during a tour, can be played on court as well as settled by Quick. */
  const lateLive = Boolean(intent?.lateLive && !live && !draft && !invalid && !selectedVeteran && intent.rivalName === rivalName);
  const premiumOrdinary = premiumVisual && clubhouse && matchProgram && !draft && !invalid &&
    !selectedVeteran && !isTitle && !arenaEvent && !tour && (live || crownLiveChoice);
  const quickOnlyReason = playtest && !draft && !live && !crownLiveChoice && !lateLive && !invalid && !selectedVeteran
    ? arenaEvent
      ? t('This Arena round uses Quick result; court play is unavailable here.', 'Этот раунд Арены проходит в быстром режиме, без выхода на корт.')
      : state.tour?.active
        ? t('Court play is unavailable during the active tour.', 'Во время активного тура игра на корте недоступна.')
        : undefined
    : undefined;
  // Once Play owns the preparation, the remaining controls must not suggest
  // the player can replace the already submitted rival or tactic.
  const livePreparationBusy = clubhouse && matchProgram && (live || crownLiveChoice) && !arenaEvent && !invalid && (pending || disabled);
  const receivingSide = (live || crownLiveChoice) && !draft && !invalid ? formation?.side : undefined;
  const receiveLabel = receivingSide === 'left' ? t('Receive left', 'Приём слева')
    : receivingSide === 'right' ? t('Receive right', 'Приём справа') : null;
  const showSessionNote = canPauseAndLeave && clubhouse && matchProgram && liveOnly && live &&
    !draft && !invalid && !disabled && !pending && !isTitle && !arenaEvent && !intent?.elite && !tour &&
    state.archive?.mode === 'sport-stable' && Boolean(state.development && intent?.live &&
      intent.ordinaryName === rivalName && pairsOf(state, state.cleared).some(r => r.name === rivalName));
  const firstLiveHelp = Boolean(clubhouse && matchProgram && state.matchSeq === 0 && state.cleared === 0 &&
    intent?.live && !draft && !invalid && !disabled && !pending && !isTitle && !arenaEvent &&
    !tour && !intent.elite && intent.ordinaryName === rivalName && ordinary.some(pair => pair.name === rivalName));
  const titleFinalLive = Boolean(isTitle && live && !arenaEvent && !allCleared && !tour && !selection.elite &&
    FRONTIERS[state.cleared]?.champion.name === rivalName);
  const titleFinalDraft = Boolean(draft?.champion && !draft.arenaEvent && canPlayLive && !allCleared && !tour &&
    FRONTIERS[draft.frontierIndex]?.champion.name === draft.rivalName);
  const showTitleLiveNote = Boolean(!alone && (liveOnly || integratedSporting) && clubhouse && matchProgram && titleFinalLive && !draft && !invalid && !disabled && !pending &&
    state.archive?.mode === 'sport-stable' && state.development);
  const paceScope = sessionPace && showSessionNote && state.cleared < FRONTIERS.length - 1
    ? JSON.stringify([state.athlete.createdAtMs, state.matchSeq, state.cleared, rivalName, partner.id, receivingSide, plan]) : undefined;
  const [pace, setPace] = useState<{ scope?: string; faster: boolean }>({ faster:false });
  if (pace.scope !== paceScope) setPace({ scope:paceScope, faster:false });
  const quicker = Boolean(!alone && paceScope && pace.scope === paceScope && pace.faster);
  const playLabel = pending ? t('Heading to court…', 'Выходим на корт…')
    : isTitle ? careerWorldPage() ? t('Play for the title', 'Играть за титул') : t('Play title set', 'Играть за титул') : t('Play set', 'Играть сет');
  const style = styleTail(call || calledDraft ? CALL_STYLE_NAME[(call ?? calledDraft)!.style] : pairStyle(rivalName), ru);
  const pairPlan = playtest && living && liveOnly && formation && livePairRpg && !pending && !disabled &&
    (draft ? canPlayLive : live && !invalid)
    ? livePairPlan(state, livePairRpg, selection, rivalName, formation.side) : undefined;
  // Same entitlement gate as applyRpg for this supported Live setup.
  const equippedSoftAngle = Boolean(!draft && pairPlan && livePairRpg?.activeAngle &&
    livePairRpg.learnedAngle && angleAccess(livePairRpg));
  const displayPlan = (matchProgram && draft ? draft.selected ?? draft.plan : pairPlan ? draft?.selected : draft?.plan) ?? plan;
  const listPlanCue = !ru && !invalid && !selectedVeteran && crownLiveChoice
    ? listPlanReadout(state,listRow,intent,displayPlan,rating?.ledger.profile===ALPHA_RATING_PROFILE) : undefined;
  // Quick settlement still permits ordinary sporting play. The existing
  // Styles Tour predicate decides which selected tactics can advance the tour.
  // Read actual club eligibility and the authoritative record for the intended
  // rival. This is a consequence of a win, not a predicted outcome or payout.
  const arenaWinGoal = clubhouse && playtest && living && intent && !live && !isTitle && !arenaEvent && !selection.elite &&
    !disabled && !pending && state.world?.functional && state.archive?.mode === 'sport-stable' &&
    deltaRival(state, false, 'club', undefined, false, selection.ordinaryName).name === rivalName
    ? (()=>{const resume=activeArenaTourResume(state);
      return resume?.kind==='qualifier' ? t(`Tour qualifying wins · ${resume.qualifyingWins}/2 · Next cup: ${ARENA_NAMES[lang][resume.event]}`,
        `Отборочные победы тура · ${resume.qualifyingWins}/2 · Следующий кубок: ${ARENA_NAMES[lang][resume.event]}`) : arenaCupWinGoal(state,ru,t);
    })() : undefined;
  const previousArenaPlan = arenaWinGoal && !draft && !invalid && !state.last?.arenaEvent && !state.last?.champion
    ? arenaPlanRecall(state.last?.match, state.athlete.createdAtMs + ':delta:' + state.matchSeq, rivalName, partner.name)
    : undefined;
  let clubStakes: string | undefined;
  let compactClubStakes: string | undefined;
  if (clubhouse && playtest && living && intent && live && !draft && !disabled && !pending &&
      !allCleared && !arenaEvent && !selection.elite && !tour && state.world?.functional && state.archive?.mode === 'sport-stable' &&
      deltaRival(state, isTitle, 'club', undefined, false, selection.ordinaryName).name === rivalName) {
    const progress = titleProgress(state);
    if (isTitle && progress.ready) {
      if (usesTitleSeries(state)) {
        const { won, lost } = state.world.series;
        clubStakes = won === 1 && lost === 1 ? t('This is the deciding set. A win earns the title.', 'Это решающий сет. Победа принесёт титул.')
          : won === 1 ? careerWorldPage() ? t('Win to earn the title.', 'Победа принесёт титул.') : t('Win this set to earn the title.', 'Победа в этом сете принесёт титул.')
          : lost === 1 ? t('Win this set to stay in the title series. Two set wins earn the title.',
            'Победа оставит вас в титульной серии. Для титула нужны две победы в сетах.')
          : t('Win two sets in this series to earn the title.', 'Для титула нужны две победы в сетах этой серии.');
      } else {
        clubStakes = careerWorldPage() ? t('Win to earn the title and move up.', 'Победа принесёт титул и следующий клуб.') : t('Win this set to earn the title and advance to the next stage.',
          'Победа принесёт титул и откроет следующий этап.');
      }
    } else if (!isTitle) {
      const firstCase = firstWinCaseGoal(state, intent);
      compactClubStakes = firstCase
        ? t('First win: gear case', 'Первая победа: кейс')
        : ratingRoad ? 'Optional club set · counts for rating'
        : !progress.ready
          ? progress.rating ? `${rating ? 'Title progress' : 'Club rating'} ${progress.rating.points}/${progress.rating.of} · Win +${CLUB_RATING.win} · Loss −${CLUB_RATING.loss}`
          : progress.wins + 1 === progress.needed
            ? t('Win to unlock title set', 'Победа откроет титульный сет')
            : t(`Title qualifying wins: ${progress.wins}/${progress.needed}`, `Отбор к титулу: ${progress.wins}/${progress.needed}`)
          : t('Optional club set', 'Необязательный сет');
      clubStakes = firstCase
        ? t('Your first win earns a gear case; its contents vary.', 'За первую победу — кейс экипировки; содержимое случайное.')
        : ratingRoad ? 'Optional · This set counts for rating. The road moves through an Open or the Championship.'
        : !progress.ready
        ? progress.wins + 1 === progress.needed ? t('A win here unlocks the title set.', 'Победа откроет титульный сет.')
          : t('A win here brings you closer to the title set.', 'Победа приблизит вас к титульному сету.')
        : state.world.rivals[rivalName]?.won
          ? t('Optional practice · The title set is already available.', 'Необязательная практика · Титульный сет уже доступен.')
          : t('Optional · A win would be your first recorded against this pair.',
            'Необязательно · Это может стать вашей первой записанной победой над этой парой.');
    }
  }
  const tourPlanConsequence = clubhouse && playtest && living && !draft && !disabled && !invalid && !pending &&
    state.archive?.arenaWinTourTestV1!==1 && cupReady && arenaEvent && selection.champion && tour?.format === 'styles' && tourPlans &&
    Boolean(tour.elite) === Boolean(selection.elite) &&
    rivalName === deltaRival(state, true, 'club', arenaEvent, Boolean(selection.elite)).name
    ? tour.rounds.some(round => round.event === arenaEvent)
      ? t('This event already counts toward the Styles Tour.', 'Этот этап уже засчитан в Туре стилей.')
      : tourPlans.includes(displayPlan)
        ? t('Win with this plan to advance the Styles Tour.', 'Победа с этим планом продвинет вас в Туре стилей.')
        : t('You can play this set, but a win with this plan won’t count toward the Styles Tour.',
          'Сыграть можно, но победа с этим планом не засчитается в Тур стилей.')
    : undefined;
  const rivalPolicy = integratedSporting && (pairPlan || crownLiveChoice) && !draft && !isTitle && !arenaEvent && !tour && !selection.elite
    ? d23RivalPolicyForOrdinaryLive({frontierIndex:frontier.index, rivalName, champion:false,...(threePairCard(frontier.index,rivalName)?{thirdPairV1:1 as const}:{})}, true) : undefined;
  const rivalProfileBrief = rivalPolicy ? d23RivalProfileBrief(rivalName, t) : undefined;
  const baseOtherPlan = pairPlan ? (pairPlan.rivalStyle === 'defensive'
    ? t(`${rivalName} tend to set up deeper.`, `${rivalName} чаще располагаются в глубине.`)
    : pairPlan.rivalStyle === 'attacking'
      ? t(`${rivalName} tend to set up closer to the net.`, `${rivalName} чаще располагаются ближе к сетке.`)
      : t(`${rivalName} adjust their depth to your pair’s positioning.`, `${rivalName} меняют глубину в зависимости от позиции вашей пары.`)) : undefined;
  const otherPlan = baseOtherPlan && rivalProfileBrief ? `${baseOtherPlan} ${rivalProfileBrief}` : baseOtherPlan;
  const prepRead = pairPlan?.strengths
    ? t('Each player’s strength. You: ', 'Сильная сторона каждого. Вы: ') + LIVE_STRENGTH[lang][pairPlan.strengths.hero]
      + `. ${pairPlan.partnerName}: ${LIVE_STRENGTH[lang][pairPlan.strengths.partner]}.`
    : undefined;
  const freshMatchup = clubhouse && !draft && pairPlan;
  const compactScouting = freshMatchup && !isTitle && !arenaEvent && !state.tour?.active &&
    typeof window !== 'undefined' && careerLifeEnabled(window.location);
  const crownOpeningRead = crownLiveChoice && !disabled && !pending ? rivalPolicyRallyRead(displayPlan,rivalPolicy,t) : undefined;
  const alternateOpening = livePairRpg?.athleteDevelopmentV1 === 3 && livePairRpg.sets === state.matchSeq &&
    rivalPolicy && matchProgram && clubhouse && !invalid && !draft && !pending && !disabled &&
    !state.sportResearch && !state.trialPartner && !isTitle && !arenaEvent && !tour && !selection.elite &&
    intent?.ordinaryName === rivalName && (compactScouting || crownLiveChoice)
    ? rivalOpeningComparison(displayPlan,rivalPolicy,t) : undefined;
  const alternateOpeningChoice = alternateOpening && (() => {
    const next = alternateOpening.plan;
    const label = PLAN_LABELS[lang][next];
    return <>
      <span className="x2-small" data-testid="wx-alternate-opening-read" aria-live="polite">
        <strong>{label}:</strong>{' '}{tacticalTradeoff(next,t)}. {alternateOpening.cue}
      </span>
      <button type="button" className="x2-btn is-small" style={{minHeight:44}}
        data-testid="wx-use-alternate-opening" onClick={() => onSelectPlan(next)}>
        {t(`Use ${label}`, `Выбрать: ${label}`)}
      </button>
    </>;
  })();
  const crownTechnique = crownOpeningRead && livePairRpg && livePairRpg.sets === state.matchSeq &&
    state.archive?.mode === 'sport-stable' && state.development && state.athlete.economy.ledgerVersion === 2
    ? equippedTechniqueRead(displayPlan, livePairRpg, t) : undefined;
  const kitBuild = freshMatchup ? freshMatchup.build : undefined;
  // Practice is not an offline-pinned route; never cross release boundaries.
  const releaseQuery = typeof location === 'undefined' ? undefined : new URLSearchParams(location.search);
  const premiumSportingProjection = Boolean(premiumVisual && releaseQuery && premiumSport4Enabled(releaseQuery) && combinedSportingWarmup === 3);
  const showShotRehearsal = Boolean(!releaseQuery?.has('offline') && !releaseQuery?.has('localoffline') && freshMatchup && matchProgram && !invalid && !disabled && !pending &&
    !allCleared && !isTitle && !arenaEvent && !tour && !state.training && !earthRemainingMs && !selection.elite && intent?.live &&
    intent.ordinaryName === rivalName && pairsOf(state, state.cleared).some(rival => rival.name === rivalName));
  // Keep the initial Home bundle and historical profiles lazy. Only warm the
  // ordinary court when the unified player's actual Matchday is eligible.
  const warmCourt = Boolean(releaseQuery && !releaseQuery.has('proof') &&
    !invalid && !disabled && !pending && !draft && !isTitle && !arenaEvent && !tour &&
    !state.training && !earthRemainingMs && !selection.elite && intent?.live && !state.trialPartner &&
    typeof location !== 'undefined' && unifiedAlphaEnabled(location.pathname,location.hostname,releaseQuery));
  useEffect(() => warmCourt ? prewarmOrdinaryCourt() : undefined,[warmCourt]);
  const ownWarmupAllowed = showShotRehearsal && ownWarmupEnabled(releaseQuery?.toString() ?? '');
  const localSportingPractice = integratedSporting && !invalid && !disabled && !pending && !earthRemainingMs &&
    !draft && !state.training && livePairRpg && releaseQuery &&
    !['proof', 'offline', 'localoffline'].some(key => releaseQuery.has(key)) &&
    typeof location !== 'undefined' && staminaCareerEnabled(location.pathname,location.hostname,releaseQuery);
  const tuningWarmup = localSportingPractice && livePairRpg && intent && (showShotRehearsal || crownLiveChoice)
    ? ordinaryTunedRacketWarmup(state,livePairRpg,intent,ordinaryRacketTuning) : undefined;
  const tuningCopy = tuningWarmup && racketDepthCopy(tuningWarmup.model,t);
  const tuningNotice = tuningCopy && t(`${tuningCopy.name} · ${tuningCopy.use} Standard practice feed, not ${rivalName}. No techniques, match boosts or rewards.`,
    `${tuningCopy.name} · ${tuningCopy.use} Стандартный тренировочный мяч, не матч против ${rivalName}. Без приёмов, матчевых усилений и наград.`);
  const tuningKey = tuningWarmup && JSON.stringify(['worn-racket',state.athlete.createdAtMs,state.matchSeq,state.cleared,
    rivalName,displayPlan,receivingSide,tuningWarmup.model,tuningWarmup.loaded.builds.alex,tuningWarmup.loaded.equipment]);
  const warmup = !tuningWarmup && ownWarmupAllowed && livePairRpg ? ownWarmup(state,livePairRpg,rivalName) : undefined;
  const warmupKey = warmup ? JSON.stringify([state.athlete.createdAtMs,state.matchSeq,state.cleared,rivalName,displayPlan,formation?.side,
    warmup.builds.alex,warmup.equipment]) : undefined;
  const rushWarmup = localSportingPractice && livePairRpg && intent && (showShotRehearsal || crownLiveChoice)
    ? ordinaryNetRushWarmup(state,livePairRpg,intent,displayPlan) : undefined;
  const rushWarmupKey = rushWarmup ? JSON.stringify(['net-rush',state.athlete.createdAtMs,state.matchSeq,rivalName,
    displayPlan,receivingSide,rushWarmup.builds.alex]) : undefined;
  const sporting = localSportingPractice && releaseQuery && livePairRpg && intent &&
    unifiedAlphaEnabled(location.pathname,location.hostname,releaseQuery) &&
    (showShotRehearsal || crownLiveChoice)
    ? sportingWarmup(state,livePairRpg,intent,displayPlan,receivingSide,releaseQuery.get('unifiedA6332')==='1'?'a633-v2':releaseQuery.get(UNIFIED_A633_FLAG)==='1'?'a633':'ordinary',combinedSportingWarmup,premiumSportingProjection,manualServiceCareerV1) : undefined;
  // Reuse the existing frozen authority readout, including actual worn Merge /
  // outfit contributions. Prime is a separate kernel form, not an item bonus.
  const projectedHero = sporting?.setup.primeSportV1===3 ? sporting.setup.athletes[0] : undefined;
  const projectedKit = projectedHero && {
    worn: careerWorldPage() ? ordinaryKitBonus(state.archive,state.archive?.equipped ?? {}) : {power:projectedHero.effective.power-projectedHero.permanent.power,agility:projectedHero.effective.agility-projectedHero.permanent.agility,control:projectedHero.effective.control-projectedHero.permanent.control},
    developed: {power:projectedHero.permanent.power-state.athlete.axes.power,agility:projectedHero.permanent.agility-state.athlete.axes.agility,control:projectedHero.permanent.control-state.athlete.axes.control},
    oneSet:kitBuild?.oneSet,
  };
  const projectedAngle = projectedHero && sporting?.setup.techniqueLoadoutV1?.active.some(option=>option.id==='soft_angle');
  const sportingKey=sporting && JSON.stringify(['sporting',sporting.setup,sporting.builds]);
  const techniqueDrills=sporting && sportingKey ? sportingTechniqueDrills(sporting).map(drill=>({...drill,key:sportingKey+':'+drill.id})):[];
  const techniqueDrillKey=techniqueDrills.map(d=>d.key).join('|');
  const ordinarySporting=Boolean(sporting && servedSportingWarmup(sporting.setup));
  const sportingCoverKey=ordinarySporting && sportingKey ? sportingKey+':cover' : undefined;
  const [warmupSession, setWarmupSession] = useState<string>();
  const focusedDrill=techniqueDrills.find(d=>d.key===warmupSession);
  const warmupOpener = useRef<HTMLButtonElement | null>(null);
  useEffect(() => {
    if (warmupSession && warmupSession !== warmupKey && warmupSession !== tuningKey && warmupSession !== rushWarmupKey && warmupSession !== sportingKey && warmupSession!==sportingCoverKey && !focusedDrill) setWarmupSession(undefined);
  }, [warmupKey,tuningKey,rushWarmupKey,sportingKey,warmupSession,techniqueDrillKey,focusedDrill,sportingCoverKey]);
  function closeWarmup() {
    setWarmupSession(undefined);
    requestAnimationFrame(() => warmupOpener.current?.focus({preventScroll:true}));
  }
  const pairWarmup = showShotRehearsal && partnerWarmupEnabled(releaseQuery?.toString() ?? '') && livePairRpg
    ? partnerWarmup(state,livePairRpg,rivalName,pairPlan?.receivingSide,displayPlan) : undefined;
  const pairWarmupKey = pairWarmup ? JSON.stringify([state.athlete.createdAtMs,state.matchSeq,state.cleared,rivalName,displayPlan,formation?.side,
    pairWarmup.setup.partnerId,pairWarmup.builds.alex,pairWarmup.builds.mateo,pairWarmup.equipment]) : undefined;
  const pairWarmupPlan = PLAN_LABELS[lang][displayPlan];
  const warmupPartnerName=partnerWarmupName(pairWarmup?.setup.partnerId,ru);
  const [pairWarmupSession,setPairWarmupSession] = useState<{key:string;role:PartnerWarmupRole}>();
  const pairWarmupOpener = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (pairWarmupSession && pairWarmupSession.key !== pairWarmupKey) setPairWarmupSession(undefined);
  },[pairWarmupKey,pairWarmupSession]);
  /** Career World: half a minute on court without a score. Prepared only when asked for. */
  const [practice, setPractice] = useState<NonNullable<ReturnType<typeof practiceRally>>>();
  const practiceButton = useRef<HTMLButtonElement>(null), practiceHub = useRef<HTMLDialogElement>(null);
  const [shotStars, setShotStars] = useState(() => readShotStars(state.athlete.createdAtMs));
  const [practiceTransfer,setPracticeTransfer]=useState<PracticeTransferReview>();
  const [learningSession,setLearningSession] = useState<{career:number; progress:LearningProgress}>();
  const learningProgress = academySession?.progress ?? (learningSession?.career === state.athlete.createdAtMs ? learningSession.progress : {});
  const [shotDrill, setShotDrill] = useState<{ drill: ShotDrill; loaded: LoadedSetup; learning?:ScenarioLearning }>();
  const openShot = (drill: ShotDrill) => setShotDrill({ drill, loaded: shotDrillSetup() });
  const openLearningStage=(drill:ShotDrill,level:ScenarioLevel)=>{if(academySession && nextStage(drill,shotStars,learningProgress,true)!==level && !completedStages(drill,shotStars,learningProgress).includes(level))return;setShotDrill({drill,loaded:shotDrillSetup(),learning:{mode:'manual',level,
    onPassed:passed=>{if(academySession)academySession.pass(drill,passed,shotStars);else setLearningSession(previous=>({career:state.athlete.createdAtMs,
      progress:completeStage(drill,passed,shotStars,previous?.career===state.athlete.createdAtMs?previous.progress:{})}));}}}); };
  const openLearningDemo=()=>setShotDrill({drill:'glass',loaded:shotDrillSetup(),learning:{mode:'demo',level:1}});
  const openPractice = () => setPractice(livePairRpg && practiceRally(state, livePairRpg, displayPlan, receivingSide, manualServiceCareerV1));
  const closePairWarmup = () => {
    setPairWarmupSession(undefined);
    requestAnimationFrame(() => pairWarmupOpener.current?.focus({preventScroll:true}));
  };
  // The dock is often visible while the tactic controls are off-screen.
  // Echo exactly what will be submitted, without another control.
  const launchPreparation = freshMatchup && !disabled && !pending
    ? [PLAN_LABELS[lang][displayPlan], receiveLabel].filter(Boolean).join(' · ')
    : receiveLabel;

  const lastQuick = state.last?.match;
  const quickTactic = lastQuick?.tacticalShift ?? lastQuick?.plan;
  const quickScore = lastQuick?.finalScore;
  // The career also projects settled Live into its canonical summary. Require the
  // latest durable Quick credit before naming a mode; seed alone is not proof.
  const quickRecall = freshMatchup && !isTitle && state.matchSeq > 0 &&
    latestSetCredit === `quick:${state.matchSeq}` && !state.last?.champion && !state.last?.arenaEvent &&
    lastQuick?.seed === `${state.athlete.createdAtMs}:delta:${state.matchSeq}` &&
    lastQuick.winner === 'opponent_pair' && lastQuick.opponentName === rivalName &&
    lastQuick.partnerName === freshMatchup.partnerName && quickTactic && DELTA_PLANS.includes(quickTactic) &&
    quickScore?.setsWonPlayer === 0 && quickScore.setsWonOpponent === 1 &&
    Number.isSafeInteger(quickScore.gamesPlayer) && Number.isSafeInteger(quickScore.gamesOpponent) &&
    quickScore.gamesPlayer >= 0 && quickScore.gamesPlayer < quickScore.gamesOpponent
    ? { score: `${quickScore.gamesPlayer}–${quickScore.gamesOpponent}`, tactic: quickTactic } : undefined;

  const receivingDiagram = clubhouse ? pairPlan : undefined;
  // Only the V3 ordinary service law mirrors the far-side opening serve.
  // Naming the prepared receiving slot does not predict a contact.
  const mirroredOpening=mirroredServiceCareer&&!selectedVeteran&&!tour&&!isTitle&&!arenaEvent&&!selection.elite&&
    (live||crownLiveChoice);
  const projectedSide = freshMatchup ? freshMatchup.receivingSide
    : crownOpeningRead ? receivingSide : undefined;
  const firstReceiver = !isTitle && !arenaEvent && projectedSide
    ? receivesOpeningServe(projectedSide,mirroredOpening) ? t('You', 'Вы') : partner.name : undefined;
  const partnerFit = rivalProfileBrief && projectedSide
    ? partnerMatchupFit(partner.name, sporting?.setup.partnerGrowthV1?.axes ?? getPartnerGrowth(state.athlete, partner.id).effectiveAxes, rivalName, t)
    : undefined;
  const shownSide = pairPlan?.receivingSide ?? (crownOpeningRead ? receivingSide : undefined);
  const shownPartner = pairPlan?.partnerName ?? partner.name;
  const lanes = shownSide === 'left'
    ? t(`You on the left, ${shownPartner} on the right. Serve rotation stays the same.`, `Вы слева, ${shownPartner} справа. Порядок подачи не меняется.`)
    : shownSide === 'right'
      ? t(`You on the right, ${shownPartner} on the left. Serve rotation stays the same.`, `Вы справа, ${shownPartner} слева. Порядок подачи не меняется.`)
      : undefined;

  const frozenLivePreparation = clubhouse && matchProgram && draft && canPlayLive;
  const frozenKitCount = draft?.archiveLoadout
    ? Object.values(draft.archiveLoadout).filter(Boolean).length : 0;
  const matchdayH2h = clubhouse && living && !arenaEvent && !invalid && rivalName && recordedSets(rivalSeen, rivalName)
    ? meeting(rivalSeen, rivalName, ru) : undefined;
  const ordinaryRivalHistory = Boolean(clubhouse && matchProgram && state.world?.functional &&
    live && !draft && !invalid && !isTitle && !arenaEvent && !allCleared && !tour && !selection.elite &&
    !state.trialPartner);
  const inspectRival = ordinaryRivalHistory && !disabled && !pending &&
    ordinary.some(pair => pair.name === rivalName) ? onInspectRival : undefined;
  const meetingContents = matchdayH2h && <>
    <Swords size={15} aria-hidden="true" />
    <span className="matchday-h2h-copy">
      <span>{matchdayH2h.label}</span>
      <strong>{matchdayH2h.text}</strong>
      {matchdayH2h.answer && <em data-testid="wx-matchday-h2h-last">{matchdayH2h.answer}</em>}
    </span>
  </>;
  const frozenReceiving = draft?.courtSideV1 && canPlayLive ? (
    <p className="x2-small" data-testid="wx-side-locked">{lanes
      ? t('Return & recovery: ', 'Приём и возврат на позицию: ') + lanes
      : draft.courtSideV1 === 'left' ? t('This set · left side', 'В этом сете · слева') : t('This set · right side', 'В этом сете · справа')}</p>
  ) : null;

  const titleLabel = playtest && allCleared && !(matchProgram && draft) ? t('Arena final', 'Финал арены') : t('Title set', 'Титульный сет');
  const showMatch = !invalid || (matchProgram && Boolean(draft));
  const premiumScene = premiumVisual && clubhouse && matchProgram && showMatch;
  const premiumTitlePrep = premiumScene && isTitle && !arenaEvent && !draft && !tour && !invalid;

  const worldFormat = careerWorldPage() && showMatch && !selectedVeteran && !arenaEvent && (draft ? canPlayLive : live) ? nextFormat(state.matchSeq + 1, state.cleared, isTitle, draft ?? undefined) : undefined;
  /** What a win pays in this match, and what it would pay against another pair. An opened draft pays by its own terms. */
  const prizeAt = Date.now(), daily = state.archive?.dailyWinsV1;
  const dailyCap = !ru && daily?.day === dayOfClock(prizeAt) && daily.used === DAILY_WINS ? DAILY_WINS : undefined;
  const prizeOf = (champion: boolean, name: string) => careerWorldPage() ? winPrize(state, { champion, rivalName: name, ...(!champion && name === crownDue?.pair.name ? { callV1: crownDue.pair } : {}), ...(champion && arenaEvent ? { arenaEvent, ...(selection.elite ? { arenaElite: true as const } : {}) } : {}) },
    displayPlan, champion && arenaEvent ? 'set' : nextFormat(state.matchSeq + 1, state.cleared, champion), prizeAt) : undefined;
  const prize = showMatch && !draft && !selectedVeteran && rivalName ? prizeOf(isTitle || Boolean(arenaEvent), rivalName) : undefined;
  /** An opened set says itself where it is played; the next one follows the calendar of the clubs. */
  const ground = !groundCard || !showMatch ? undefined : draft ? draft.groundV1 : state.trialPartner ? undefined
    : groundOf(state, { rival: rivalName, ...(call ? { call: call.id } : {}), ...(selectedVeteran ? { revisit: selectedVeteran.club } : {}), ...(arenaEvent ? { event: arenaEvent } : {}) });
  /** What this set is for after the last club: the way to the next cup, or the tour it belongs to. */
  const step = careerWorldPage() && showMatch && !selectedVeteran ? arenaStep(state) : undefined;
  const arenaTag = matchdayArenaContext({ step, called: Boolean(call || calledDraft), tourActive: Boolean(tour), cupSelected: Boolean(arenaEvent) });
  const formatTitle = selectedVeteran ? t('Veteran club Live','Ветеранский сет Live') : !showMatch ? t('No match selected', 'Матч не выбран') : call || calledDraft ? isGuestId((call ?? calledDraft)!.id) ? 'Old friends' : listRow?.pair.id === (call ?? calledDraft)!.id ? 'Your list' : arenaCopy('Crown set') : arenaEvent
    ? ARENA_NAMES[lang][arenaEvent]
    : isTitle ? titleLabel : arenaTag && step?.tour ? step.tour.name : state.roadV1?.field && state.draft?.roadGameV1 ? state.draft.roadGameV1.kind === 'open' ? 'Knockout set' : 'Championship set' : living ? t('Club set', 'Клубный сет') : t('Club doubles', 'Клубная пара');

  // Venue art and the two actual pairs form one program on valid Clubhouse
  // club routes. Never use a club plate to depict Arena or an unknown save.
  const clubProgram = Boolean(clubhouse && matchProgram && showMatch && (!allCleared || revisitDraft || selectedVeteran) && !arenaEvent && displayedVenue);
  /** After the Crown the set still has one real court. The scene is that court, not the last club of the road. */
  const groundVenue = courtNoir && !ru && premiumScene && !clubProgram ? ground : undefined;
  const venueProgram = clubProgram || groundVenue !== undefined;
  const matchBackdrop = useDuetMatchdayBackdrop(groundVenue ?? displayedVenue?.index ?? frontier.index, WAVE_X_BACKDROPS.matchday, clubhouse);
  const unopenedRegional = clubProgram && displayedVenue?.index === 1 && state.cleared === 1 &&
    !draft && !pending && !invalid && live && !isTitle && !tour && !state.trialPartner && !selection.elite &&
    FRONTIERS[1]?.ordinaryRivals.some(pair=>pair.name===rivalName);
  const arenaBrief = !selectedVeteran && !revisitDraft && clubhouse && matchProgram && !invalid && !disabled && !pending &&
    releaseQuery && unifiedAlphaEnabled(location.pathname,location.hostname,releaseQuery)
    ? arenaMatchdayBrief(state,arenaEvent,intent,rivalName,t) : undefined;
  const sessionNote = (showSessionNote && <p className="x2-small" id="wx-live-session-note" data-testid="wx-live-session-note">
              {t('Pause and leave to continue later from the saved score.', 'Поставьте сет на паузу и выйдите, чтобы потом продолжить с сохранённого счёта.')}
            </p>);
  const programStakes = <>
    {(revisitDraft || selectedVeteran) && <p className="x2-small x2-match-stakes" data-testid="road8-revisit-frozen">
      {t('Revisit Live · Arena reward terms · no Cup qualification', 'Live в прежнем клубе · награды Арены · без зачёта отбора к кубкам')}
    </p>}
    {arenaBrief && <p className="x2-small x2-match-stakes" id="wx-arena-objective"
      data-testid="wx-arena-objective" aria-live="polite">{arenaBrief}</p>}
    {!selectedVeteran && clubStakes && <p className="x2-small x2-match-stakes" id="wx-club-match-stakes" aria-live="polite"
      data-testid="wx-club-match-stakes">{clubStakes}</p>}
    {!selectedVeteran && arenaWinGoal && <p className="x2-small x2-match-stakes" id="wx-arena-win-progress">{arenaWinGoal}
      {crownLiveChoice && <> · {t('A win in either mode counts toward Arena qualification.', 'Победа в любом режиме засчитывается в отборе на Арену.')}</>}
    </p>}
  </>;
  const firstLiveGuide = firstLiveHelp ? <details className="living-first-live-help" data-testid="wx-first-live-help">
      <summary data-testid="wx-first-live-help-toggle">{t('New to Live? Quick guide', 'Первый сет на корте? Краткая подсказка')}</summary>
      <ul data-testid="wx-first-live-help-body">
        <li>{t('Let Auto play while you watch. On court, Manual is optional.',
          'Начните с автоигры и наблюдайте. Ручное управление на корте необязательно.')}</li>
        <li>{t('In a rally, a ball that bounces on the court and then off the glass can still be returned before its second bounce.',
          'В розыгрыше мяч, отскочивший от корта, а затем от стекла, можно вернуть до второго отскока от корта.')}</li>
        {showSessionNote && <li>{t('Pause and leave if you need a break. You can resume from the saved score.',
          'Если нужно прерваться, поставьте сет на паузу и выйдите. Позже продолжите с сохранённого счёта.')}</li>}
      </ul>
    </details> : undefined;
  const partnerReview = (!selectedVeteran && clubhouse && matchProgram && state.cleared > 0 && (live || crownLiveChoice) && !draft && !isTitle && !arenaEvent &&
              !invalid && !disabled && !pending && !state.tour?.active && onReviewPartner && (
                <div className="match-program-partner-action"><button type="button" className="x2-btn is-small is-quiet"
                  data-testid="wx-matchday-review-partner" onClick={event => onReviewPartner(event.detail === 0)}>
                  {crownLiveChoice ? t('Review partners for Live', 'Посмотреть напарников для Live') : t('Review partners', 'Посмотреть напарников')}
                </button></div>
              ));
  const receiveSetup = (formation && (live || crownLiveChoice) && !draft && !invalid && (
        <section className="matchday-receive">
          <span className="x2-eyebrow">{rivalMemory ? t('Your side on return', 'Ваша сторона на приёме') : t('Receive & recover · next Live set', pairPlan ? 'Приём и возврат на позицию · следующий сет Live' : 'Приём и возврат · следующий сет Live')}</span>
          <div className={receivingDiagram ? "x2-seg matchday-receiving-diagram" : "x2-seg"} role="group"
            aria-label={t('Court side', 'Сторона корта')} aria-describedby={receivingDiagram ? 'matchday-receive-hint' : undefined}>
            {(['left', 'right'] as const).map(side => (
              <button key={side} type="button" className="x2-side-choice" style={{minHeight:44}} data-testid={'wx-side-' + side}
                disabled={disabled || pending || invalid} aria-pressed={formation.side === side}
                aria-label={receivingDiagram ? (side === 'left' ? t('Choose left receiving side', 'Выбрать приём слева')
                  : t('Choose right receiving side', 'Выбрать приём справа')) : undefined}
                onClick={() => formation.select(formation.side === side ? undefined : side)}>
                {careerWorldPage() && <SideCourt side={side} />}
                {receivingDiagram
                  ? <span>{side === 'left' ? t('Left', 'Слева') : t('Right', 'Справа')}</span>
                  : side === 'left' ? t('Left', 'Слева') : t('Right', 'Справа')}
                {receivingDiagram?.receivingSide && <span data-testid="wx-receive-occupant" className="x2-receive-occupant">
                  {receivingDiagram.receivingSide === side ? t('You', 'Вы') : receivingDiagram.partnerName}
                </span>}
              </button>
            ))}
          </div>
          <p className="x2-small" aria-live="polite" id={receivingDiagram ? "matchday-receive-hint" : undefined} data-testid="wx-receive-hint">
            {firstReceiver && <><strong data-testid="wx-first-return-position">
              {t(`First return position in their service games: ${firstReceiver}.`, `На первом приёме в геймах соперников: ${firstReceiver}.`)}
            </strong>{' '}</>}
            {lanes
              ? lanes + t(' Tap again to reset.', ' Нажмите ещё раз для сброса.') + (partnerFit ? ' ' + partnerFit : '')
              : receiveLabel
                ? t(`${receiveLabel}. Tap again to reset. Serve as usual.`, `${receiveLabel}. Нажми ещё раз для сброса. Подача как обычно.`)
              : t('Default formation. Pick a side or play as usual.', pairPlan
                  ? 'Обычная расстановка. Выберите сторону или оставьте как есть.' : 'Обычная расстановка. Выбери сторону или играй как есть.')}
          </p>
        </section>
      ));
  const sideRow = sideDoor && formation && (live || crownLiveChoice) && !draft && !invalid && <button type="button" className="cw-side-row" data-testid="cw-side-door" disabled={disabled || pending} onClick={e => sideDoor.go(e.detail === 0)}>
    {formation.side && <SideCourt side={formation.side} />}<span><small>{sideDoor.other ? 'For this set' : 'Your side'}</small><strong>{formation.side === 'left' ? 'Left' : formation.side === 'right' ? 'Right' : 'Choose left or right'}</strong></span><ChevronRight size={20} aria-hidden="true" /></button>;
  const paceSetup = (paceScope && !alone && <div className="x2-pace-choice" role="group"
              aria-label={t('Set pace', 'Темп сета')}>
              <button type="button" className="x2-btn is-quiet" data-testid="wx-pace-1" aria-pressed={!quicker}
                onClick={() => setPace({scope:paceScope,faster:false})}>{!quicker && <Check size={14} aria-hidden="true" />}{t('Standard · 1×', 'Обычный · 1×')}</button>
              <button type="button" className="x2-btn is-quiet" data-testid="wx-pace-3" aria-pressed={quicker}
                onClick={() => setPace({scope:paceScope,faster:true})}>{quicker && <Check size={14} aria-hidden="true" />}{t('Quicker Auto · 3×', 'Авто быстрее · 3×')}</button>
            </div>);
  const titlePick = (championReady && (
            <button
              type="button"
              className={premiumOrdinary ? "is-title x2-btn is-quiet pv-title-choice" : "is-title"}
              data-testid="wx-rival-champion"
              aria-pressed={mode === 'champion'}
              disabled={livePreparationBusy}
              onClick={() => choose({ kind: 'title' })}
            >
              {!premiumOrdinary && worldFirst ? <span className="wf-rival-art" aria-hidden="true"><X3PairArt name={frontier.champion.name} variant="chip" eager /></span> : <Trophy size={13} aria-hidden="true" />}
              {groundVenue !== undefined ? 'Arena cup' : allCleared ? t('Arena final', 'Финал арены') : careerWorldPage() && !ru ? `Title · ${frontier.champion.name}` : t('Title set', 'Титул')}
            </button>
          ));
  const opponentPreparation = (inNoirSheet = false) => <>
    {!draft && !careerWorldPage() && clubRevisitPicker}
      {!draft && (
        <div className={`x2-pick${worldFirst ? " wf-rival-selector" : ""}`} role="group" aria-label={t('Opponent', 'Соперник')} data-testid="wx-opponent-selector">
          {crownDue && <button type="button" data-testid="wx-rival-call" aria-pressed={Boolean(call)} disabled={livePreparationBusy} onClick={() => choose({ kind: 'call' })}>
            <span className="wf-rival-art" aria-hidden="true"><X3PairArt name={crownDue.pair.name} variant="chip" eager /></span>
            <span className="wf-rival-name">{crownDue.pair.name}</span>
            <small className="wf-rival-style">{crownDue.guest ? 'Old friends' : <>{alphaTest()?<Trophy size={12} aria-hidden="true"/>:<Crown size={12} aria-hidden="true"/>} {arenaCopy('Crown set')}</>}</small>
            <WinPrize prize={prizeOf(false, crownDue.pair.name)} />
          </button>}
          {listRow && <button type="button" data-testid="wx-rival-list" aria-pressed={Boolean(call)} disabled={livePreparationBusy} onClick={() => choose({ kind: 'call' })}>
            <span className="wf-rival-art" aria-hidden="true"><X3PairArt name={listRow.pair.name} variant="chip" eager /></span>
            <span className="wf-rival-name">{listRow.pair.name}</span>
            <small className="wf-rival-style">{`List · ${listRow.no}`}</small>
            <WinPrize prize={prizeOf(false, listRow.pair.name)} />
          </button>}
          {(playtest || !allCleared) && ordinary.map(r => {
            const record = ordinaryRivalHistory ? recordedSets(state, r.name) : undefined;
            return (
              <button
                key={r.name}
                type="button"
                data-testid={`wx-rival-${r.name}`}
                data-h2h-pill={Boolean(record) || undefined}
                aria-pressed={mode === 'ordinary' && !call && pickedName === r.name}
                disabled={livePreparationBusy}
                onClick={() => choose({ kind: 'ordinary', name: r.name })}
              >
                {worldFirst && <span className="wf-rival-art" aria-hidden="true"><X3PairArt name={r.name} variant="chip" eager /></span>}
                {worldFirst ? <span className="wf-rival-name">{r.name}</span> : r.name}
                {worldFirst && <small className="wf-rival-style" data-sheet-rival-style={inNoirSheet || undefined}>{inNoirSheet ? rivalTendency(r.name)?.label ?? styleTail(pairStyle(r.name), ru) : styleTail(pairStyle(r.name), ru)}</small>}
                {record && <span className="x2-pick-record x2-num" data-testid="wx-rival-h2h-pill"
                  aria-label={t(`Recorded sets: ${record.won} won, ${record.lost} lost`,
                    `Учтённые сеты: ${record.won} побед, ${record.lost} поражений`)}>{courtNoir && !ru ? `${record.won}W · ${record.lost}L` : `${record.won}–${record.lost}`}</span>}
                {rivalStars ? <span className="cw-pick-tags"><WinPrize prize={prizeOf(false, r.name)} />{courtNoir && !ru && rivalHistory ? <small className="road10-rival-stars" aria-label={`${starsOf(rivalHistory(r.name)).length} of ${STARS.length} rival stars`}>{starsOf(rivalHistory(r.name)).length}/{STARS.length} stars</small> : rivalStars(r.name)}</span> : <WinPrize prize={prizeOf(false, r.name)} />}
              </button>
            );
          })}
          {!premiumOrdinary && titlePick}
        </div>
      )}
      {matchdayH2h && (inspectRival ? (
        <button type="button" className="matchday-h2h is-interactive" data-testid="wx-matchday-h2h" data-tone={matchdayH2h.tone}
          aria-label={`${matchdayH2h.label}: ${matchdayH2h.text}. ${t('Open rival profile in Career', 'Открыть профиль соперников в карьере')}`}
          onClick={event => inspectRival(rivalName, event.detail === 0)}>
          {meetingContents}
          <ChevronRight size={15} aria-hidden="true" className="matchday-h2h-go" />
        </button>
      ) : (
        <aside className="matchday-h2h" data-testid="wx-matchday-h2h" data-tone={matchdayH2h.tone}
          aria-label={`${matchdayH2h.label}: ${matchdayH2h.text}`}>
          {meetingContents}
        </aside>
      ))}
  </>;
  const longerPrepCues = <>
        {clubhouse && !pending && !disabled && !state.trialPartner && !state.sportResearch &&
          (live || crownLiveChoice) && rivalPolicy &&
          livePairRpg?.sets === state.matchSeq && <MatchdayTechniqueStrip rpg={livePairRpg} ru={ru} t={t} />}
        {schoolPrepCue}
        {clubGoalNote && <p className="x2-small" data-testid="wx-matchday-club-goal">{clubGoalNote}</p>}
        {clubGoalChoice && !draft && live && !isTitle && !arenaEvent && !tour && !invalid && !disabled && !pending &&
          <button type="button" className="x2-btn is-small" style={{ minHeight:44 }}
            data-testid="wx-matchday-club-goal-choice" onClick={clubGoalChoice.select}>
            {t(`Club goal: prepare vs ${clubGoalChoice.rival}`, `Цель клуба: подготовка против ${clubGoalChoice.rival}`)}
          </button>}
        {playtest && living && liveOnly && !invalid && state.athlete.economy?.ledgerVersion === 2 &&
          <MatchdayTrainingCommitment state={state} ru={ru} t={t}
            earthRemainingMs={clubhouse && !disabled ? earthRemainingMs : undefined} />}
  </>;
  const presentRival = courtNoir && !ru && showMatch && !invalid && !arenaEvent && !tour && Boolean(rivalName);
  const generatedEncounter = isGeneratedRivalId(call?.id ?? worldIdOf(draft));
  const pairAccent = presentRival && !generatedEncounter ? rivalAccent(rivalName) : undefined;
  const encounter = presentRival && !draft
    ? rivalEncounter(rivalSeen, rivalName, rivalHistory?.(rivalName)?.last, generatedEncounter, Boolean(alphaTest() && state.roadV1?.field && !call && !selectedVeteran)) : undefined;
  const reply = encounter?.speech && encounter.history && !generatedEncounter
    ? preMatchReply(partner.id, state.athlete.story.pairHistory?.[partner.id]?.played ?? (state.matchSeq===0?0:undefined),
      rivalName, encounter.speech) : undefined;
  const matchupProgram = <>
      <header className={`x2-split${matchProgram ? " match-program" : ""}${firstLiveGuide && !premiumOrdinary ? " has-first-live-help" : ""}`} data-testid={matchProgram ? "wx-match-program" : undefined}>
        <div>
          <span className="x2-eyebrow club-venue-eyebrow">
            {groundVenue !== undefined ? <CareerArtImg className="club-venue-crest-sm" src={DUET_CLUB_EMBLEMS[groundVenue]!} alt="" width={18} height={18} decoding="async" fallback={null} />
            : clubhouse && displayedVenue && !(premiumScene && arenaEvent) && DUET_CLUB_EMBLEMS[displayedVenue.index] && (
              <CareerArtImg className="club-venue-crest-sm" src={DUET_CLUB_EMBLEMS[displayedVenue.index]!} alt="" width={18} height={18} decoding="async" fallback={null} />
            )}
            <span>{groundVenue !== undefined ? GROUND_NAME[groundVenue] : premiumScene && arenaEvent ? t('Arena', 'Арена') : displayedVenue ? venueName(displayedVenue.name, ru) : t('Saved match', 'Сохранённый матч')}{!venueProgram && !premiumScene && ` · ${t('Matchday', 'Матч')}`}</span>
          </span>
          <h2 className="x2-title" data-testid="wx-format-title">{formatTitle}</h2>
          {(worldFormat || prize || arenaTag) && <div className="cw-match-tags">{arenaTag && <p className="cw-format" data-testid="cw-arena-step">{arenaTag}</p>}{worldFormat && <p className="cw-format" data-testid="cw-match-format" data-format={worldFormat}>{FORMAT_NAME[worldFormat][ru ? 1 : 0]}</p>}<WinPrize prize={prize} dailyCap={dailyCap} /></div>}
          {premiumOrdinary && compactClubStakes && <p className="pv-match-purpose" data-testid="pv-match-purpose">{compactClubStakes}</p>}
          {!encounter?.history && premiumScene && !arenaEvent && !invalid && !selectedVeteran && (() => { const line = ticketRecord(rivalSeen, intent?.rivalName ?? draft?.rivalName, ru);
            return line && <p className="pv-match-record" data-testid="pv-match-record" data-tone={line.tone}>{line.text}</p>; })()}
          {!premiumOrdinary && !firstLiveGuide && programStakes}
        </div>
        {!premiumOrdinary && firstLiveGuide}
        {!premiumOrdinary && firstLiveGuide && programStakes}
        {premiumOrdinary && groundVenue === undefined && titlePick}
        {matchProgram ? (draft ? <span className="match-program-label">{careerWorldPage() && !ru && savedPhase === 'paused' ? 'Score saved' : t('Lineup saved', 'Состав сохранён')}</span> : null) : <span className="x2-chip x2-num" aria-label={t('Career wins and losses', 'Победы и поражения в карьере')}>
          <Trophy size={12} aria-hidden="true" />
          {state.wins}–{Math.max(0, state.matchSeq - state.wins)}
        </span>}
      </header>

      {showMatch && <section className={`x2-faceoff ${isX3 ? 'is-x3-faceoff' : ''}${matchProgram ? ' match-program-pairs' : ''}`} data-testid="wx-vs-stage" data-partner-id={partner.id}>
        <div className="x2-side is-ally">
          {matchProgram && !premiumScene && <span className="match-program-role">{t("Your pair", "Ваша пара")}</span>}
          <div className="x2-side-art">
            <div className={`x2-pair ${isX3 ? 'x3-bust-tile is-ally-bust' : ''}${athleteKitColor && athleteKitColor !== 'original' ? ' x2-athlete-accent-portrait' : ''}`}
              data-athlete-kit-color={athleteKitColor}>
              {isX3 ? <HeroFace full alt={athleteDisplayName ?? state.athlete.athleteName} decoding="async" /> : <img src={ALEX_PORTRAIT} alt={athleteDisplayName ?? state.athlete.athleteName} decoding="async" />}
            </div>
            <div className={`x2-pair ${isX3 ? 'x3-bust-tile is-ally-bust' : ''}`}>
              <img src={partnerPortrait(partner.id, playtest)} alt={partner.name} decoding="async" />
            </div>
          </div>
          <div>
            <div className="x2-side-name" data-testid="wx-matchday-athlete-pair"><span data-testid="wx-matchday-athlete-name">{athleteDisplayName ?? state.athlete.athleteName}</span>{premiumScene
              ? <span className="pv-match-partner">{t('with', 'с')} {partner.name.split(' ')[0]}</span>
              : <> & {partner.name.split(' ')[0]}</>}</div>
            <AthleteKitAccent color={athleteKitColor} t={t} />
            <div className="x2-side-sub">
              {pairPlan && draft ? t('Pair for this set', 'Пара на этот сет') : partner.id !== state.athlete.selectedPartnerId
                ? t('Trial partner', 'Пробный напарник')
                : matchProgram ? null : t('Your pair', 'Ваша пара')}
            </div>
          </div>
        </div>
        <span className="x2-vs-mark" aria-hidden="true">VS</span>
        <div className="x2-side is-rival" data-rival-identity={pairAccent ? rivalName : undefined} style={pairAccent}>
          {matchProgram && !premiumScene && <span className="match-program-role">{t("Opposing pair", "Соперники")}</span>}
          <div className="x2-side-art">
            {isX3 ? (
              <X3PairArt name={rivalName} style={living ? undefined : style} variant="faceoff" testId="wx-rival-art" />
            ) : (
              <PairArt name={rivalName} style={living ? undefined : style} className="is-wide" testId="wx-rival-art" />
            )}
          </div>
          <div>
            <div className="x2-side-name" data-testid="wx-selected-rival-name">{rivalName}</div>
            <div className="x2-side-sub">{courtNoir && !ru ? rivalTendency(rivalName, (call ?? calledDraft)?.style)?.label ?? style : premiumScene ? styleTail(style,ru) : style}</div>
          </div>
        </div>
        {!premiumOrdinary && partnerReview}
      </section>}
      {encounter && (encounter.speech || encounter.history) && <div className="rival-matchday-voice" style={pairAccent}>
        {encounter.speech && <RivalVoice name={rivalName} speech={encounter.speech} anonymous={generatedEncounter} reply={reply} testId="wx-rival-opening" />}
        {encounter.history && <span data-testid="wx-rival-encounter">{encounter.history}</span>}
      </div>}
      {groundVenue !== undefined ? <MatchStakes ground={groundVenue} call={call ? crownDue : undefined} list={call && listRow?.pair.id === call.id ? listRow : undefined} planReadout={listPlanCue}>{premiumOrdinary ? titlePick : crownDue && !call && !draft && !tour && <button type="button" className="x2-btn is-quiet pv-title-choice" data-testid="cn-stakes-crown" disabled={livePreparationBusy} onClick={() => choose({ kind: 'call' })}>{alphaTest()?<Trophy size={13} aria-hidden="true"/>:<Crown size={13} aria-hidden="true"/>}{arenaCopy('Crown set')}</button>}</MatchStakes> : <>
        {call && crownDue && <CrownBand call={crownDue} />}
        {call && listRow?.pair.id === call.id && <ListBand row={listRow} planReadout={listPlanCue}/>}
        {ground !== undefined && groundCard?.(rivalName, ground)}</>}
  </>;
  // Career World: the one choice of this screen comes first, what is known about the rivals right under it.
  const planFirst = careerWorldPage(), calm = planFirst && Boolean(rivalMemory), called = (Boolean(call) || groundVenue !== undefined) && calm, prepared = premiumOrdinary || premiumTitlePrep || called, scouting = !invalid && !draft && rivalName && rivalMemory?.(rivalName);
  const noirPlan = courtNoir && calm && showMatch;
  const v7PrepPlan = noirPlan && !ru && state.archive?.rarityPoolV1===7;
  // This is the same already-legal Live action as the ordinary Matchday
  // footer. A native modal must close before invoking it; no extra prepare,
  // alternate live mode, Quick result or draft recovery is introduced.
  const launchLive = () => onPlay(selection, quicker ? 3 : undefined);
  const preparePlay = noirPlan && !ru && !draft && live && !invalid && !quickRunning &&
    !selectedVeteran && !arenaEvent && !tour && (premiumOrdinary || premiumTitlePrep)
    ? <button type="button" className="x2-cta road11-prep-play" data-testid="road11-prep-play"
        disabled={disabled || pending || invalid} onClick={() => { prepareSheet.current?.close(); launchLive(); }}>
      <Play size={18} aria-hidden="true" /><span>{playLabel}{!pending && <small>{rivalName}{quicker ? ' · Quicker Auto 3×' : alone ? ' · Manual' : ''}</small>}</span>
    </button> : undefined;
  const scoutRead = careerWorldPage() && !ru && rivalName ? planMatchupRead(rivalName, displayPlan, rivalHistory?.(rivalName), (call ?? calledDraft)?.style) : undefined;
  const scoutNote = noirPlan ? scoutRead?.fitNote : scoutRead?.historyNote ?? scoutRead?.fitNote;
  const recommendedPlan = scoutRead?.tendency?.style === 'attacking' ? 'patient_defense'
    : scoutRead?.tendency?.style === 'defensive' ? 'net_pressure'
      : scoutRead?.tendency?.style === 'balanced' ? 'balanced' : undefined;
  // The red ordinary-match warning and the Scout panel read the same existing
  // recommendation. Keep it beside the selected radio; the player still picks.
  const visibleSuggestedPlan = noirPlan&&!ru&&!state.roadV1?.field&&!draft&&!invalid&&!disabled&&!pending&&!quickRunning&&
    !livePreparationBusy&&!selectedVeteran&&!isTitle&&!arenaEvent&&scoutRead&&scoutRead.fit<0&&recommendedPlan!==displayPlan
    ? recommendedPlan : undefined;
  const howToBeat = recommendedPlan === 'patient_defense' ? 'Lob deep to push them off the net.'
    : recommendedPlan === 'net_pressure' ? 'Move forward early and take the net.'
      : recommendedPlan === 'balanced' ? 'Hold the middle and mix your shots.' : undefined;
  const mayPractice = practiceOpen && careerWorldPage() && !quickRunning && !finished && Boolean(livePairRpg), hub = Boolean(noirPlan && mayPractice);
  const learningHref = typeof location==='undefined'?undefined:location.href;
  const learningMap = scenarioTestEnabled(learningHref,import.meta.env.DEV,hub&&!ru) || alphaAcademyEnabled(learningHref,import.meta.env.DEV,hub&&!ru&&Boolean(academySession),rating?.ledger.profile===ALPHA_RATING_PROFILE);
  const drillPlay = hub && !ru && live && !draft && !invalid && !disabled && !pending && !quickRunning && !finished && !selectedVeteran && !arenaEvent && !tour && (premiumOrdinary || premiumTitlePrep)
    ? {rival:rivalName,start:()=>{setShotDrill(undefined);launchLive();}} : undefined;
  const counterDrill = hub && !draft && !selectedVeteran && !arenaEvent && !tour ? counterPracticeFor(scoutRead?.tendency) : undefined;
  const scoutTechnical = noirPlan && scouting && scoutRead?.tendency ? <div className="cn-scout-technical cn-scout-hero" data-testid="cn-scout-hero">
    <div className="cn-scout-faces">
      <X3PairArt name={rivalName} variant="faceoff" eager />
      <div className="cn-scout-ident">
        <span className="road11-scout-type">{scoutRead.tendency.label}</span>
        {scoutRead.tendency.stats && <small className="cn-scout-habits">{scoutRead.tendency.stats}</small>}
      </div>
    </div>
    {recommendedPlan && howToBeat && <div className="cn-scout-strategy">
      <small>Suggested plan</small>
      <strong>{WORLD_PLAN[recommendedPlan][0]}</strong>
      <p className="cn-scout-beat" data-testid="cn-scout-beat">{howToBeat}</p>
      {!draft && !invalid && !disabled && !pending && !livePreparationBusy && !selectedVeteran && !arenaEvent && !tour && !called &&
        recommendedPlan !== displayPlan && <button type="button" className="cn-scout-apply" data-testid="cn-scout-apply" onClick={() => { onSelectPlan(recommendedPlan); rivalSheet.current?.close(); }}><Check size={17} aria-hidden="true" />Use {WORLD_PLAN[recommendedPlan][0]}</button>}
    </div>}
    {scoutRead.tendency.style && <div className="cn-scout-current" data-fit={scoutRead.fit}>
      <span>Your plan · <strong>{WORLD_PLAN[displayPlan][0]}</strong></span>
      <span>{scoutRead.fit > 0 ? 'Style edge' : scoutRead.fit < 0 ? 'Style pressure' : 'Even style'}</span>
    </div>}
    {scoutRead.historyNote && <small className="cn-scout-h2h">{scoutRead.historyNote}</small>}
      {counterDrill && <button type="button" data-testid="cn-scout-practice" className="cn-scout-practice" disabled={disabled || pending} onClick={() => { rivalSheet.current?.close(); onPracticeLook?.(); openShot(counterDrill); }}><Target size={16} aria-hidden="true" />Practice {SHOT_NAME[counterDrill].toLowerCase()}</button>}
  </div> : undefined;
  const compactQualificationTools = Boolean(noirPlan && titleQualification && !draft);
  const scoutButton = calm && scouting && <button type="button" data-testid="cw-rival-open" aria-haspopup="dialog" onClick={() => openSheet(rivalSheet.current)} aria-label={compactQualificationTools ? "Scout rivals" : undefined}>
    <BarChart3 size={18} aria-hidden="true" />{compactQualificationTools ? 'Scout' : noirPlan ? 'Scout rivals' : 'You and them'}</button>;
  const prepareButton = calm && prepared && <button type="button" data-testid="cw-prepare-open" aria-haspopup="dialog" onClick={() => openSheet(prepareSheet.current)} aria-label={compactQualificationTools ? "Match preparation" : undefined}>
    <Users size={18} aria-hidden="true" />{compactQualificationTools ? 'Prepare' : 'Match preparation'}</button>;
  const practiceAction = mayPractice && <button type="button" className="cw-practice-open" data-testid="cw-practice-open" ref={practiceButton} disabled={disabled || pending}
    aria-haspopup={hub ? 'dialog' : undefined} onClick={() => { onPracticeLook?.(); if (hub) { openSheet(practiceHub.current); const note=readShotProgress(state.athlete.createdAtMs);setPracticeTransfer(reviewPracticeTransfer(state,shotStars,note.after,lastLiveScouting,latestSetCredit)); } else openPractice(); }}>
    <Target size={18} aria-hidden="true" />{hub || ru ? 'Practice' : 'General practice'} {!compactQualificationTools && <small>{hub ? learningMap ? 'Academy · friendly set' : friendly?.pairs.length ? 'Shots · friendly set' : 'Shots · free rally' : '30 s · no score'}</small>}</button>;
  const scoutInTools = Boolean(noirPlan && titleQualification && !draft && !skillPoints?.count && scoutButton && (practiceAction || prepareButton));
  const matchTools = noirPlan && (practiceAction || prepareButton) && <div className="cn-match-tools">{practiceAction}{prepareButton}{scoutInTools && scoutButton}</div>;
  const earlyTools = noirPlan && Boolean(titleQualification || draft || groundVenue !== undefined);
  const frozenReview = Boolean(noirPlan && frozenLivePreparation);
  const matchupScoutLine = scoutRead && <p className="cw-matchup-scout" data-testid="cw-matchup-scout" data-fit={scoutRead.fit} aria-live="polite">
    {!noirPlan && !scoutTechnical && scoutRead.tendency && <strong>{scoutRead.tendency.label}</strong>}
    {!noirPlan && !scoutTechnical && scoutRead.tendency?.stats && <span>{scoutRead.tendency.stats}</span>}
    {titlePlanAdvice && !draft && !disabled && !pending && isTitle ? <em data-testid="cw-title-plan-suggestion">Try {PLAN_LABELS.en[titlePlanAdvice.plan]} · {titlePlanAdvice.why[0]}</em> : scoutNote && <em>{scoutNote}</em>}
  </p>;
  // The newly enrolled ordinary Home career retains the first-fold tactical
  // controls. The optional next-title requirements follow them in the same flow.
  const qualifyAfterTools = Boolean(noirPlan && state.livingEnrolledV1===1 && titleQualification && !draft && live && !isTitle && !arenaEvent && !tour && !call && !selectedVeteran);
  const qualification = titleQualification && <div className="cn-match-qualification" data-testid="cn-match-qualification" data-follow-tools={qualifyAfterTools || undefined}>{titleQualification}</div>;
  const tacticAction = (premiumOrdinary || premiumTitlePrep && careerWorldPage()) && <p className="pv-tactic-action" aria-live="polite" data-testid="pv-tactic-action">
    {careerWorldPage() ? WORLD_PLAN_HINT[lang][displayPlan] : displayPlan === 'net_pressure' ? t('Look to move up and take the net.', 'Старайтесь занять позицию у сетки.')
      : displayPlan === 'patient_defense' ? t('Stay deeper and work the rally.', 'Оставайтесь глубже и держите мяч в игре.')
      : t('Split time between net and baseline.', 'Чередуйте игру у сетки и задней линии.')}
  </p>;

  const notesOwnTactic = Boolean(noirPlan && !ru && scoutNote && prepared && tacticAction);
  // Some career profiles already use the same sentence in the extended matchup read.
  // Keep the actionable instruction exactly once, retaining any distinct Live or Quick read.
  const separatePlanRead = (hint: string) => !notesOwnTactic || hint !== WORLD_PLAN_HINT[lang][displayPlan];
  const fallbackPlanRead = ((draft ? canPlayLive : live && !invalid) ? LIVE_PLAN_HINT : PLAN_HINT)[lang][displayPlan];
  const preparationDetails = <>
        {compactScouting ? <div className="alpha-matchup" data-testid="wx-tactic-hint">
          <p className="x2-small" id="living-plan-hint" aria-live="polite">
            {separatePlanRead(LIVE_PLAN_HINT[lang][displayPlan]) && <><strong>{PLAN_LABELS[lang][displayPlan]}:</strong> {LIVE_PLAN_HINT[lang][displayPlan]}</>}
          </p>
          <details className="alpha-matchup-details" data-testid="wx-tactic-details">
            <summary>{t('Scouting & matchup read', 'Разбор пары и тактики')}<ChevronDown size={14} aria-hidden="true" /></summary>
            <div>
              <span data-testid="wx-live-pair-style">{otherPlan}</span>
              {prepRead && <span data-testid="wx-live-pair-strengths">{prepRead}</span>}
              <span><strong>{t('Watch the rally', 'В розыгрыше')}:</strong>{' '}
                <span data-testid="wx-live-matchup-read">{matchupRead(displayPlan, freshMatchup.rivalStyle, t, rivalPolicy)}</span></span>
              {alternateOpeningChoice}
              {quickRecall && <span data-testid="wx-live-quick-recall">
                {t(`Last Quick set: lost ${quickRecall.score} · ${PLAN_LABELS[lang][quickRecall.tactic]}.`,
                  `Последний быстрый сет: поражение ${quickRecall.score} · ${PLAN_LABELS[lang][quickRecall.tactic]}.`)}{' '}
                {quickRecall.tactic === displayPlan
                  ? t('Same plan, now in Live.', 'Тот же план, теперь в Live.')
                  : t('This Live plan is different.', 'План для Live отличается.')}
              </span>}
            </div>
          </details>
        </div> : <p className="x2-small" id={living ? 'living-plan-hint' : undefined} aria-live={living ? 'polite' : undefined} data-testid={living ? 'wx-tactic-hint' : undefined}>{freshMatchup ? <>
          {separatePlanRead(LIVE_PLAN_HINT[lang][displayPlan]) && <><strong>{t('Your pair', 'Ваша пара')}:</strong> {LIVE_PLAN_HINT[lang][displayPlan]}<br /></>}
          <span data-testid="wx-live-pair-style">{otherPlan}</span>
          {prepRead && <><br /><span data-testid="wx-live-pair-strengths">{prepRead}</span></>}
          <br /><strong>{t('Watch the rally', 'В розыгрыше')}:</strong> <span data-testid="wx-live-matchup-read">{matchupRead(displayPlan, freshMatchup.rivalStyle, t, rivalPolicy)}</span>
          {quickRecall && <><br /><span data-testid="wx-live-quick-recall">
            {t(`Last Quick set: lost ${quickRecall.score} · ${PLAN_LABELS[lang][quickRecall.tactic]}.`,
              `Последний быстрый сет: поражение ${quickRecall.score} · ${PLAN_LABELS[lang][quickRecall.tactic]}.`)}{' '}
            {quickRecall.tactic === displayPlan
              ? t('Same plan, now in Live.', 'Тот же план, теперь в Live.')
              : t('This Live plan is different.', 'План для Live отличается.')}
          </span></>}

          </> : <> {separatePlanRead(fallbackPlanRead) && fallbackPlanRead}
          {pairPlan && <span data-testid="wx-live-pair-style"> {otherPlan}</span>}
          {tourPlanConsequence && <span data-testid="wx-tour-plan-consequence" className="x2-tour-plan-consequence"> {tourPlanConsequence}</span>}
          </>}
        </p>}
        {integratedSporting && clubhouse && !draft && !invalid && !disabled && !pending && !isTitle && !arenaEvent && !tour &&
          intent?.ordinaryName === rivalName && (live || crownLiveChoice) && (()=>{
            const previous=rematchScoutingRecord(state,rivalName,lastLiveScouting,latestSetCredit);
            return previous ? <RematchScouting key={previous.matchId} record={previous} plan={displayPlan} select={onSelectPlan} t={t} ru={ru}/> : null;
          })()}
        {crownOpeningRead && !freshMatchup && <p className="x2-small">
          <strong>{t('In ordinary Live', 'На корте в обычном сете')}:</strong>{' '}
          <span data-testid="wx-live-matchup-read">{crownOpeningRead}</span>
          {crownTechnique && <><br /><span data-testid="wx-crown-equipped-technique">
            <strong>{crownTechnique.name}</strong>{' · '}{crownTechnique.cue}
          </span></>}
        </p>}
        {crownOpeningRead && !freshMatchup && alternateOpeningChoice &&
          <details className="alpha-matchup-details" data-testid="wx-crown-alternate-opening">
            <summary>{t('Compare another opening', 'Сравнить другой план')}<ChevronDown size={14} aria-hidden="true" /></summary>
            <div>{alternateOpeningChoice}</div>
          </details>}
        {previousArenaPlan && <p className="x2-small" data-testid="wx-arena-plan-recall">
          {t('Last loss with this pairing:', 'План в прошлом проигрыше этим составом:')} {PLAN_LABELS[lang][previousArenaPlan]}.
        </p>}
        {showShotRehearsal && <details className="matchday-shot-rehearsal" open={academyPractice && academyRematchCue || undefined} data-testid="wx-optional-shot-rehearsal">
          <summary>{t('Optional shot practice', 'Необязательная тренировка ударов')}</summary>
          <p className="x2-small">{t('Opens a separate tab with a practice athlete. Connection required; no rewards.',
            'Отдельная вкладка с тренировочным игроком. Нужен интернет; наград нет.')}</p>
          {academyPractice && academyRematchCue && <p className="x2-small" data-testid="wx-academy-rematch-cue">
            {t('In one rally against this pair, you didn’t return the ball after it came off your back glass. Try the Academy drill or play the rematch.',
              'В одном розыгрыше с этой парой вы не вернули мяч от заднего стекла. Можно попробовать упражнение Академии или сыграть реванш.')}
          </p>}
          <a href={practiceRehearsalHref('volley', lang)} target="_blank" rel="noopener noreferrer">{t('Volley', 'Удар с лёта')}</a>
          <a href={academyPractice ? academyHref(lang) : practiceRehearsalHref('glass', lang)} target="_blank" rel="noopener noreferrer"
            data-testid={academyPractice ? 'wx-glass-academy-link' : undefined}>
            {academyPractice ? t('Academy: Back-glass return', 'Академия: Возврат от заднего стекла') : t('Back-glass return', 'Возврат от заднего стекла')}
          </a>
          <a href={practiceRehearsalHref('overhead', lang)} target="_blank" rel="noopener noreferrer">{t('Overhead', 'Удар над головой')}</a>
          {warmup && <div>
            <button type="button" className="x2-btn is-small" data-testid="wx-own-warmup-open"
              aria-describedby="wx-own-warmup-scope" onClick={event=>{warmupOpener.current=event.currentTarget;setWarmupSession(warmupKey);}}>
              {t('Warm up with my athlete', 'Размяться своим атлетом')}
            </button>
            <p className="x2-small" id="wx-own-warmup-scope">{t('Your permanent attributes and worn kit on a high feed. No techniques, one-set boosts or rewards.',
              'Высокий мяч, ваши постоянные характеристики и экипировка. Без техник, разовой подготовки и наград.')}</p>
          </div>}
          {pairWarmup && pairWarmupKey && <div className="matchday-pair-warmup" data-receiving-side={pairWarmup.setup.courtSideV1}>
            <p className="x2-small" id="wx-partner-warmup-scope">{t(`Practice pair: Alex + ${warmupPartnerName}. Choose who receives and who covers. No rewards.`,
              `Тренировочная пара: Алекс + ${warmupPartnerName}. Выберите, кто принимает, а кто страхует. Без наград.`)}
              {pairWarmup.setup.courtSideV1 === 'right' ? t(' You play on the right.', ' Вы играете справа.')
                : pairWarmup.setup.courtSideV1 === 'left' ? t(' You play on the left.', ' Вы играете слева.') : null}{' '}
              <span data-testid="wx-partner-warmup-plan">{t(`Practice plan: ${pairWarmupPlan}.`, `План тренировки: ${pairWarmupPlan}.`)}</span></p>
            {(['return','cover'] as const).map(role=><button key={role} className="x2-btn is-small" type="button"
              data-testid={`wx-partner-warmup-${role}`} aria-describedby="wx-partner-warmup-scope"
              onClick={event=>{pairWarmupOpener.current=event.currentTarget;setPairWarmupSession({key:pairWarmupKey,role});}}>
              {role === 'return' ? t('I receive', 'Я принимаю') : t(`${warmupPartnerName} receives`, `${warmupPartnerName} принимает`)}
            </button>)}
          </div>}
          {pairWarmup && pairWarmupSession?.key === pairWarmupKey && pairWarmupSession &&
            <OwnWarmupDialog loaded={pairWarmup} locale={lang} close={closePairWarmup} partnerRole={pairWarmupSession.role}
              notice={t(`Your plan: ${pairWarmupPlan}. Standard practice serve, not your next opponents. No career credit or rewards.`,
                `Ваш план: ${pairWarmupPlan}. Стандартная тренировочная подача, не соперники матча. Без очков карьеры и наград.`)} />}
          {warmup && warmupSession && warmupSession === warmupKey &&
            <OwnWarmupDialog loaded={warmup} locale={lang} close={closeWarmup} />}

        </details>}
        {(freshMatchup || (ordinaryRacketTuning && crownLiveChoice) || projectedKit) && <MatchdayLiveKit integerGear={(state.archive?.rarityPoolV1===4||(state.archive?.rarityPoolV1===5||(state.archive?.rarityPoolV1===6||state.archive?.rarityPoolV1===7)))}
          racket={state.archive?.equipped.racket} equipped={projectedKit || kitBuild || ordinaryRacketTuning ? state.archive?.equipped : undefined}
          activeTuning={ordinaryRacketTuning} angle={projectedHero?Boolean(projectedAngle):equippedSoftAngle} build={projectedKit ?? kitBuild} ru={ru} t={t}
          practice={tuningKey && tuningWarmup ? <button type="button"
            className="x2-btn is-small" style={{minHeight:44}} data-testid="wx-practice-worn-racket"
            onClick={event=>{warmupOpener.current=event.currentTarget;setWarmupSession(tuningKey);}}>{t('Practice with this racket', 'Потренироваться с этой ракеткой')}</button> : undefined} />}
        {tuningWarmup && tuningKey && warmupSession === tuningKey &&
          <OwnWarmupDialog loaded={tuningWarmup.loaded} locale={lang} close={closeWarmup} notice={tuningNotice}
            {...(tuningWarmup.drill ? {contactDrill:tuningWarmup.drill} : {})} />}
        {standaloneControls && clubhouse && !draft && !invalid && !disabled && !pending && !arenaEvent && !tour &&
          ((!isTitle && (live || (standaloneControls.lateLive && crownLiveChoice))) || standaloneControls.neutralRestore) &&
          (!careerWorldPage() || standaloneControls.restore || standaloneControls.neutralRestore) && <details data-testid="wx-standalone-preparation">
          <summary style={{minHeight:44}}>{standaloneControls.neutralRestore ? t('Saved ordinary Live plan', 'Сохранённый план обычного Live')
            : t('Plan for later', 'План на потом')}</summary>
          <p className="x2-small">{t('Save the opponent, tactic and court side. Your current partner and worn kit still apply.',
            'Сохраняются соперник, тактика и сторона. Напарник и экипировка берутся из текущего состава.')}</p>
          {standaloneControls.restore && <button type="button" className="x2-btn is-small" style={{minHeight:44}}
            onClick={standaloneControls.restore.select} data-testid="wx-standalone-restore">
            {standaloneControls.lateLive ? t('Restore Live plan vs ', 'Восстановить план Live против ')
              : t('Restore vs ', 'Восстановить план против ')}{standaloneControls.restore.rival}
          </button>}
          {standaloneControls.save && <button type="button" className="x2-btn is-small is-quiet" style={{minHeight:44}}
            onClick={standaloneControls.save} data-testid="wx-standalone-save">{standaloneControls.lateLive
            ? t('Save this Live plan', 'Сохранить этот план Live') : t('Save this plan', 'Сохранить этот план')}</button>}
          {standaloneControls.message && <p role="status">{standaloneControls.message === 'saved'
            ? t('Plan saved on this device.', 'План сохранён на этом устройстве.')
            : standaloneControls.message === 'restored' ? t('Plan restored. No match started.', 'План восстановлен. Матч не начат.')
            : t('Saved plan is unavailable.', 'Сохранённый план недоступен.')}</p>}
        </details>}
        <div className={careerWorldPage() ? 'cw-tools' : undefined} style={careerWorldPage() ? undefined : { display: 'contents' }}>
        {onReviewTechniques && ((freshMatchup && !allCleared) || crownLiveChoice) && !pending && !disabled &&
          !isTitle && !arenaEvent && !tour &&
          <button type="button" className="x2-btn is-small is-quiet" style={{minHeight:44}}
            data-testid="wx-matchday-review-techniques" onClick={event => onReviewTechniques(event.detail === 0)}>
            {careerWorldPage() ? <><Sparkles size={22} aria-hidden="true" />{t('Techniques', 'Приёмы')}</> : t('Review techniques', 'Проверить приёмы')}
          </button>}
        {sporting && sportingKey && <>
          <button type="button" className="x2-btn is-small" style={{minHeight:44}} data-testid="wx-sporting-warmup"
            onClick={event=>{warmupOpener.current=event.currentTarget;setWarmupSession(sportingKey);}}>
            {careerWorldPage() ? <><Target size={22} aria-hidden="true" />{t('Try', 'Проба')}</> : t('Practice with my current build','Тренировка с текущей сборкой')}
          </button>
          {ordinarySporting && sportingCoverKey && <button type="button" className="x2-btn is-small is-quiet" style={{minHeight:44}} data-testid="wx-sporting-practice-cover"
            onClick={event=>{warmupOpener.current=event.currentTarget;setWarmupSession(sportingCoverKey);}}>{careerWorldPage() ? <><Shield size={22} aria-hidden="true" />{t('Cover', 'Страховка')}</> : t('Practice partner coverage','Тренировать страховку напарника')}</button>}
          <p className="x2-small">{ordinarySporting ? t('A legal practice serve with your worn kit, earned skills and selected pair. Try receiving or covering; the engine decides when a technique fits. No rewards or career changes.',
            'Тренировочная подача по правилам с вашей экипировкой, навыками и парой. Примите мяч или страхуйте напарника; приёмы применяются по ситуации. Без наград и изменений карьеры.') : t('Return of serve, back glass and high ball with your worn gear, earned skills and current plan. Try Manual preparation or let Auto show your equipped techniques. No rewards or changes to your career.',
            'Приём подачи, отскок от стекла и высокий мяч с вашей экипировкой, навыками и планом. Попробуйте ручную подготовку или Авто с оснащёнными приёмами. Без наград и изменений карьеры.')}</p>
          {techniqueDrills.length>0 && <div className="matchday-pair-warmup" data-testid="wx-equipped-technique-drills">
            <small>{manualServiceCareerV1===6 ? t('Start from a legal serve, then try your equipped technique when the ball fits.', 'Начните с подачи по правилам и попробуйте оснащённый приём на подходящем мяче.') : ordinarySporting ? t('Focus on an equipped technique with a legal first or second serve and a receiving or cover position. Auto chooses; Manual aim still takes priority.',
              'Отработайте оснащённый приём после первой или второй подачи, на приёме или страховке. Авто выбирает удар; ручной прицел имеет приоритет.') : t('Try an equipped technique in its usual situation. Auto chooses; your Manual aim still takes priority.',
              'Попробуйте оснащённый приём в подходящей ситуации. Авто выбирает удар; ручной прицел имеет приоритет.')}</small>
            {techniqueDrills.map(drill=><button key={drill.id} type="button" className="x2-btn is-small is-quiet" style={{minHeight:44}}
              data-testid={'wx-practice-technique-'+drill.id}
              onClick={event=>{warmupOpener.current=event.currentTarget;setWarmupSession(drill.key);}}>
              {ordinarySporting?t('Focus on','Отработать'):t('Try','Попробовать')} {ordinaryTechniqueName(drill.id,ru)}
              {ordinaryTechniqueContext(drill.loaded) && <small>{' · '}{ordinaryTechniqueContext(drill.loaded)!.attempt===1?t('first serve','первая подача'):t('second serve','вторая подача')}{' · '}
                {ordinaryTechniqueContext(drill.loaded)!.role==='return'?t('receive','приём'):t('cover','страховка')}</small>}
            </button>)}
          </div>}
          {focusedDrill && <OwnWarmupDialog loaded={focusedDrill.loaded} locale={lang} close={closeWarmup}
            notice={(() => {
              const context=ordinaryTechniqueContext(focusedDrill.loaded);
              const briefing=context ? t(
                `Starts with ${context.serverName}'s ${context.attempt===1?'first':'second'} serve · ${context.role==='return'?'you receive':'your partner receives; cover the open court'}. The target shot may not occur in this rally.`,
                `Начинаем с игрока ${context.serverName} · ${context.attempt===1?'первая':'вторая'} подача · ${context.role==='return'?'вы принимаете':'напарник принимает; страхуйте свободный корт'}. Целевой удар может не возникнуть в этом розыгрыше.`
              )+' ' : '';
              return briefing+(manualServiceCareerV1===6?sportingChoiceContactHint(focusedDrill.id,ru)??ordinaryTechniqueDescription(focusedDrill.id,ru).contact:ordinaryTechniqueDescription(focusedDrill.id,ru).contact)+' · '+t('No rewards.','Без наград.');
            })()}/>}
          {sportingCoverKey && warmupSession===sportingCoverKey && <OwnWarmupDialog loaded={{...sporting,sportingWarmupRole:'cover'}} locale={lang} close={closeWarmup}
            notice={t('Partner receives the legal serve. Cover the open space; no career credit or rewards.',
              'Напарник принимает подачу. Страхуйте свободную зону; без очков карьеры и наград.')}/>}
          {warmupSession===sportingKey && <OwnWarmupDialog loaded={ordinarySporting?{...sporting,sportingWarmupRole:'return'}:sporting} locale={lang} close={closeWarmup}
            notice={t('Practice point with the selected pair setup. Full starting stamina; no pending one-set boost, career credit or rewards.',
             'Тренировочное очко с выбранной парой. Полная стартовая выносливость; без разовой подготовки, очков карьеры и наград.')} />}
        </>}
        {rushWarmup && rushWarmupKey && <>
          <button type="button" className="x2-btn is-small is-quiet" style={{minHeight:44}}
            data-testid="wx-net-rush-practice" onClick={event=>{warmupOpener.current=event.currentTarget;setWarmupSession(rushWarmupKey);}}>
            {t('Practice Net Rush', 'Тренировать атаку у сетки')}
          </button>
          {warmupSession === rushWarmupKey && <OwnWarmupDialog loaded={rushWarmup} locale={lang}
            contactDrill="volley" close={closeWarmup}
            notice={t('Standard volley feed. Let Auto play to see when your equipped technique is used. Not your next opponents, no rewards.',
                      'Стандартный мяч с лёта. Оставьте Авто, чтобы увидеть, когда сработает оснащённый приём. Это не ваши следующие соперники. Без наград.')} />}
        </>}
        {onReviewTraining && clubhouse && !draft && live && !invalid && !disabled && !pending &&
          !isTitle && !arenaEvent && !tour &&
          <button type="button" className="x2-btn is-small is-quiet" style={{minHeight:44}}
            data-testid="wx-matchday-review-training" onClick={event => onReviewTraining(event.detail === 0)}>
            {careerWorldPage() ? <><Dumbbell size={22} aria-hidden="true" />{t('Train', 'Тренировка')}</> : t('Train before this set', 'Тренировка перед сетом')}
          </button>}
        </div>
        {matchBuilds && !draft && (live || (crownMasteryKit && crownLiveChoice)) && !invalid && !isTitle && !arenaEvent && !tour && matchBuilds}
        {matchdayKit && !draft && (live || (crownMasteryKit && crownLiveChoice)) && !invalid && !isTitle && !arenaEvent && !tour && <div data-testid="wx-matchday-kit"><MatchdayKitFittingScope value={{ warmup: (Boolean(sporting?.setup.a633CareerV1) && intent || ownWarmupAllowed) && livePairRpg ? {
          key: JSON.stringify([state.athlete.createdAtMs, state.matchSeq, state.cleared, rivalName, displayPlan, formation?.side]),
          project: (fitting: KitFitting) => Boolean(sporting?.setup.a633CareerV1) && intent ? sportingKitWarmup(state,livePairRpg,intent,displayPlan,receivingSide,fitting,sporting?.setup.a633CareerV1===2?'a633-v2':'a633',combinedSportingWarmup,premiumSportingProjection,manualServiceCareerV1) : kitWarmup(state, livePairRpg, rivalName, fitting),
        } : undefined }}>{matchdayKit}</MatchdayKitFittingScope></div>}
        {nextSetLedger && !draft && (live || crownLiveChoice) && !invalid && !isTitle && !arenaEvent && !tour && nextSetLedger}
        {!freshMatchup && equippedSoftAngle && <p className="x2-small" data-testid="wx-live-soft-angle">
          <strong>{t('Soft Angle equipped', '«Мягкий угол» оснащён')}</strong>{' · '}
          {t('On the court, look for a prepared short cross-court volley near the net. The technique can shorten that shot.',
            'У сетки ищите возможность сыграть подготовленный короткий диагональный удар с лёта. Приём может сделать этот удар ещё короче.')}
        </p>}
        {!freshMatchup && prepRead && <p className="x2-small" data-testid="wx-live-pair-strengths">{prepRead}</p>}
  </>;
  if (selectedVeteran) {
    // A deliberate earned rivalry choice replaces the entire ordinary Arena
    // launch surface. It is not a second weaker Play button or a saved draft.
    const blocked=disabled || pending;
    return <div className="x2-match x2-enter living-matchday" data-testid="wx-matchday-view"
      data-premium-matchday={premiumScene || undefined} data-veteran-selected="true" style={{'--x2-match-bg':`url(${matchBackdrop})`} as CSSProperties}>
      <button type="button" className="x2-btn is-quiet" style={{minHeight:44}} data-testid="road8-back-to-arena"
        disabled={blocked} onClick={selectedVeteran.onBack}>{t('Back to Arena','Назад на Арену')}</button>
      <div className="club-matchday-venue" data-testid="wx-venue-program">{matchupProgram}</div>
      {qualification}
      <section className="x2-card is-flat matchday-game-plan" style={{padding:0,border:0}}>
        {rivalMemory?.(selectedVeteran.rival)}
        <span className="x2-eyebrow">{t('Game plan','План на игру')}</span>
        <LivingPlans records={planRecords?.(selectedVeteran.rival)} plan={selectedVeteran.plan} labels={PLAN_LABELS[lang]}
          onSelect={selectedVeteran.onPlan} locked={blocked} t={t}/>
        <p className="x2-small">{LIVE_PLAN_HINT[lang][selectedVeteran.plan]}</p>
      </section>
      {formation && !(rivalMemory && sideDoor) && <section className="matchday-receive">
        <span className="x2-eyebrow">{rivalMemory ? t('Your side on return', 'Ваша сторона на приёме') : t('Receive & recover · next Live set','Приём и возврат · следующий сет Live')}</span>
        <div className="x2-seg" role="group" aria-label={t('Court side','Сторона корта')}>
          {(['left','right'] as const).map(side=><button key={side} type="button" className="x2-side-choice"
            style={{minHeight:44}} data-testid={'wx-side-'+side} disabled={blocked} aria-pressed={selectedVeteran.side===side}
            onClick={()=>selectedVeteran.onSide(selectedVeteran.side===side?undefined:side)}>
            {careerWorldPage() && <SideCourt side={side} />}{side==='left'?t('Left','Слева'):t('Right','Справа')}</button>)}
        </div>
      </section>}
      {(() => {
        const previous=selectedVeteran.fixedReview??veteranRematchScoutingRecord(state,selectedVeteran.club,selectedVeteran.rival,lastLiveScouting,latestSetCredit);
        return previous ? <RematchScouting key={previous.matchId} record={previous}
          plan={selectedVeteran.plan} select={selectedVeteran.onPlan} t={t} ru={ru}/> : null;
      })()}
      {matchdayKit && <div data-testid="wx-matchday-kit"><MatchdayKitFittingScope value={{}}>{matchdayKit}</MatchdayKitFittingScope></div>}
      {(selectedVeteran.onReviewGear || selectedVeteran.onReviewTechniques) && <div className="x2-pick">
        {selectedVeteran.onReviewGear && <button type="button" className="x2-btn is-quiet" style={{minHeight:44}}
          disabled={blocked} data-testid="road8-revisit-review-gear" onClick={event=>selectedVeteran.onReviewGear!(event.detail===0)}>
          {t('Review equipped gear','Проверить экипировку')}</button>}
        {selectedVeteran.onReviewTechniques && <button type="button" className="x2-btn is-quiet" style={{minHeight:44}}
          disabled={blocked} data-testid="road8-revisit-review-techniques" onClick={event=>selectedVeteran.onReviewTechniques!(event.detail===0)}>
          {t('Review equipped techniques','Проверить оснащённые приёмы')}</button>}
      </div>}
      <div className="x2-dock-action living-live-launch" data-testid="wx-play-actions">
        <p className="x2-small" data-testid="road8-revisit-preparation" aria-live="polite">
          {PLAN_LABELS[lang][selectedVeteran.plan]} · {selectedVeteran.side==='left'?t('Receive left','Приём слева'):
          selectedVeteran.side==='right'?t('Receive right','Приём справа'):t('Current court side','Текущая сторона')}
        </p>
        <button type="button" className="x2-cta is-block" data-testid="road8-club-play-live" disabled={blocked} ref={nextPlay}
          onClick={selectedVeteran.onPlay}><Play size={18} aria-hidden="true"/>
          {pending?t('Heading to court…','Выходим на корт…'):t('Play Live vs '+selectedVeteran.rival,'Играть Live: '+selectedVeteran.rival)}
        </button>
      </div>
    </div>;
  }
  // The same primary action sits beside the faceoff, never over the tactical
  // control area. Optional preparation and secondary actions remain in flow.
  const movePrimary = noirPlan && !quickRunning;
  const normalPrimary = live ? (
      <button type="button" className={premiumOrdinary ? "x2-cta is-block pv-primary" : "x2-cta is-block"} data-testid="wx-play-now" ref={nextPlay}
        aria-describedby={[clubStakes && 'wx-club-match-stakes', showSessionNote && 'wx-live-session-note', showTitleLiveNote && 'wx-title-live-note'].filter(Boolean).join(' ') || undefined}
        disabled={disabled || pending || invalid} onClick={launchLive}>
        <Play size={18} aria-hidden="true" />
        {!pending && launchPreparation
          ? <span>{playLabel}<small data-testid="wx-play-receive">{worldFormat && `${FORMAT_NAME[worldFormat][ru ? 1 : 0]} · `}{launchPreparation}</small></span>
          : playLabel}
      </button>
    ) : crownLiveChoice ? (
      <button type="button" className={premiumOrdinary ? "x2-cta is-block pv-primary" : "x2-cta is-block"} data-testid="wx-post-crown-live" ref={nextPlay}
        style={{ minHeight: 44 }} aria-describedby={[arenaWinGoal&&"wx-arena-win-progress",listPlanCue&&"cw-list-plan-consequence"].filter(Boolean).join(" ")||undefined}
        disabled={disabled || pending || invalid} onClick={() => onPlay(selection, undefined, true)}>
        <Play size={15} aria-hidden="true" />
        {pending ? t('Heading to court…', 'Выходим на корт…') : <>
          {careerWorldPage() ? t('Play on court', 'Играть на корте') : t('Play Live set', 'Играть сет на корте')}{receiveLabel && <> · {receiveLabel}</>}
        </>}
      </button>
    ) : lateLive ? (
      <button type="button" className="x2-cta is-block" data-testid="wx-late-live" ref={nextPlay} aria-describedby={cupNeedsCourt(intent) && arenaBrief ? 'wx-arena-objective' : undefined}
        disabled={disabled || pending || invalid} onClick={() => onPlay(selection, undefined, undefined, true)}>
        <Play size={18} aria-hidden="true" /> {pending ? t('Heading to court…', 'Выходим на корт…') : t('Play on court', 'Играть на корте')}
      </button>
    ) : null;
  const savedScoreLabel = useMemo(() => {
    if (!draft || !checkpoint?.attempts.length || finished || blockedSet) return undefined;
    const tryRestore = (rpg: RpgState | undefined) => {
      const setup = preparedLiveSetup(state, rpg);
      if (!setup) return undefined;
      const scale = checkpointScale(setup, checkpoint);
      if (!scale) return undefined;
      return restoreCheckpoint(checkpoint, setup, scale) ?? undefined;
    };
    let rec = tryRestore(livePairRpg);
    if (!rec && livePairRpg && 'techniqueCatalogueV2' in livePairRpg) {
      const { techniqueCatalogueV2: _omit, ...raw } = livePairRpg;
      void _omit;
      rec = tryRestore(raw);
    }
    if (!rec) return undefined;
    const { set } = rec;
    if (set.format === 'points3') return `${set.points.near}–${set.points.far}`;
    const games = `${set.games.near}–${set.games.far}`;
    if (set.tieBreak) return `${games} (${set.points.near}–${set.points.far})`;
    const pts = ['0', '15', '30', '40'] as const;
    const hasPoints = set.points.near > 0 || set.points.far > 0;
    return hasPoints ? `${games} · ${pts[set.points.near] ?? set.points.near}–${pts[set.points.far] ?? set.points.far}` : games;
  }, [draft, checkpoint, finished, blockedSet, state, livePairRpg]);
  const resumeLabel = savedPhase === 'blocked' ? t('Try resuming live set', 'Попробовать продолжить сет')
    : !ru && careerWorldPage() ? 'Resume set' : checkpoint?.attempts.length ? t('Resume live set', 'Продолжить сет') : careerWorldPage() ? t('Play set', 'Играть сет') : t('Play live set', 'Играть сет');
  const savedPrimary = canPlayLive && !finished && !blockedSet && (
      <button type="button" className="x2-cta is-block" data-testid="wx-play-live" ref={returnAction} disabled={disabled}
        onClick={event => { resumeFromKeyboard.current = event.detail === 0; onStartLive(); }}>
        <Play size={18} aria-hidden="true" />
        {savedScoreLabel
          ? <span className="cn-resume-label">{resumeLabel}<span className="cn-resume-score" data-testid="wx-saved-score">{savedScoreLabel}</span></span>
          : resumeLabel}
      </button>
    );
  const recoveredPrimary = finished ? (
      <button type="button" className="x2-cta is-block" data-testid="wx-recover-live" ref={returnAction} disabled={disabled} onClick={onRecover}>
        <RotateCcw size={18} aria-hidden="true" />
        {t('Recover live result', 'Восстановить результат')}
      </button>
    ) : null;
  const leadingPrimary = movePrimary && (draft ? savedPrimary || recoveredPrimary : normalPrimary);
  return (
    <div
      className={`x2-match x2-enter${living ? " living-matchday" : ""}`}
      data-testid="wx-matchday-view"
      data-court-noir-match={courtNoir && showMatch || undefined}
      data-premium-matchday={premiumScene || undefined}
      data-premium-ordinary-match={premiumOrdinary || undefined}
      data-club-biome={clubhouse && displayedVenue ? clubBiomeForStage(displayedVenue.index) : undefined}
      data-ordinary-mobile-flow={clubhouse && matchProgram && !invalid && !isTitle && !arenaEvent &&
        !selection.elite && !tour && !state.trialPartner && state.cleared < FRONTIERS.length &&
        (draft ? draft.frontierIndex === state.cleared : live) ? true : undefined}
      data-venue-program={venueProgram || undefined}
      data-match-qualification={Boolean(titleQualification) || undefined}
      onFocus={event => {
        // Keep keyboard preparation visible above the existing action and Career rails.
        const control = event.target;
        if (control instanceof HTMLElement && control.matches('button:not(:disabled), summary, a[href]') &&
          control.matches(':focus-visible') && !control.closest('dialog, .x2-dock-action')) {
          revealFocusedMatchdayControl(control);
        }
      }}
      style={{ '--x2-match-bg': `url(${matchBackdrop})`,
        // The established hall remains visible on the same plane while new
        // venue art streams in; neither loading nor errors move the pairs.
        ...(venueProgram && matchBackdrop !== WAVE_X_BACKDROPS.matchday
          ? { '--x2-match-underlay': `url(${WAVE_X_BACKDROPS.matchday})` } : {}),
      } as CSSProperties}
    >
      {venueProgram || premiumScene ? <div className="club-matchday-venue" data-testid={venueProgram ? "wx-venue-program" : undefined}
        data-regional-ordinary={unopenedRegional || undefined}>
        {matchupProgram}
      </div> : matchupProgram}

      {leadingPrimary && <div className="x2-dock-action cn-leading-play" data-testid={draft ? "wx-draft-actions" : "wx-play-actions"}>{leadingPrimary}</div>}
      {leadingPrimary && !ru && recentTraining && recentTraining.rival === rivalName && livePairRpg &&
        live && !isTitle && !draft && !arenaEvent && !tour && !call && !selectedVeteran && !invalid &&
        !quickRunning && !disabled && !pending && !earthRemainingMs &&
        <MatchdayTrainingPayoff state={state} rpg={livePairRpg} receipt={recentTraining.receipt} />}
      {!qualifyAfterTools && qualification}
      {!showMatch && <p role="status" className="x2-small">{t('That match is no longer available. Choose another opponent.', 'Этот матч больше недоступен. Выберите другого соперника.')}</p>}
      {!premiumOrdinary && !premiumTitlePrep && !called && opponentPreparation()}

      <section className="x2-card is-flat matchday-game-plan" style={noirPlan ? { border: 0 } : { padding: 0, border: 0 }}>
        {!premiumOrdinary && !called && longerPrepCues}
        {!planFirst && scouting}
        {noirPlan ? <div className="cn-plan-heading"><span className="cn-kicker">{frozenLivePreparation ? t('Saved for this set', 'План закреплён на этот сет') : t('Game plan', 'План на игру')}</span>
          {skillPoints && skillPoints.count > 0 && !ru && !draft && !quickRunning && <button type="button" className="cn-plan-points" data-testid="cn-match-skill-points"
            onClick={event => skillPoints.open(event.detail === 0)}><Award size={15} aria-hidden="true" />{skillPoints.count} skill {skillPoints.count === 1 ? 'point' : 'points'}</button>}
          {!scoutInTools && scoutButton}</div>
          : <span className={premiumOrdinary ? "x2-eyebrow pv-match-plan-label" : "x2-eyebrow"}>{frozenLivePreparation ? t('Saved for this set', 'План закреплён на этот сет') : t('Game plan', 'План на игру')}</span>}
        {frozenLivePreparation ? <div className="matchday-frozen-card" data-testid="wx-frozen-live-preparation">
          <strong>{PLAN_LABELS[lang][displayPlan]}</strong>
          <p className="x2-small" data-testid="wx-frozen-lineup">
            {t('Saved pair', 'Сохранённая пара')}: {state.athlete.athleteName} &amp; {partner.name}
            {frozenKitCount > 0 && <> · {t(`${frozenKitCount} gear item${frozenKitCount === 1 ? '' : 's'} locked`, `Предметов из коллекции: ${frozenKitCount}`)}</>}
          </p>
          {frozenReceiving ?? <p className="x2-small">{t('Default receiving formation', 'Обычная расстановка на приёме')}</p>}
        </div> : living ? <LivingPlans records={rivalName ? planRecords?.(rivalName) : undefined} plan={displayPlan} labels={PLAN_LABELS[lang]} onSelect={onSelectPlan} suggested={visibleSuggestedPlan} locked={Boolean(draft) || livePreparationBusy} t={t}/> :
        <div className="x2-seg" role="radiogroup" aria-label={t('Game plan', 'План на игру')}>
          {DELTA_PLANS.map(p => (
            <button
              key={p}
              type="button"
              role="radio"
              aria-checked={displayPlan === p}
              data-testid={`wx-plan-${p}`}
              disabled={Boolean(draft) || livePreparationBusy}
              onClick={() => onSelectPlan(p)}
            >
              {PLAN_LABELS[lang][p]}
            </button>
          ))}
        </div>}
        {lastTitleScouting && integratedSporting && clubhouse && live && isTitle && !arenaEvent && !draft && !tour && !invalid &&
          !disabled && !pending && !livePreparationBusy && !selectedVeteran && (()=>{
            const previous=titleRematchScoutingRecord(state,rivalName,lastTitleScouting,latestSetCredit);
            return previous?<TitleRematchScouting key={previous.matchId} record={previous} plan={displayPlan} select={onSelectPlan} t={t} ru={ru}/>:null;
          })()}
        {!compactQualificationTools && !frozenReview && matchupScoutLine}
        {courtNoir && !ru && sponsorChallenge?.status==='active' && !draft && !invalid && !disabled && !pending && live && !arenaEvent && !tour && !selectedVeteran && <p className="x2-small cw-matchup-scout" data-testid="wx-matchday-sponsor" aria-live="polite">{contractMatchHint(sponsorChallenge,displayPlan)}</p>}
        {!(noirPlan && scoutNote && prepared) && tacticAction}
        {planFirst && !calm && <>{!premiumOrdinary && receiveSetup}{scouting}</>}
        {calm && sideDoor?.other && sideRow}
        {!noirPlan && calm && (scouting || prepared) && <div className="cw-match-more">{scoutButton}{prepareButton}</div>}
        {calm && scouting && <Sheet ref={rivalSheet} id="cw-rival-sheet" title={rivalName}>{scoutTechnical}{groundVenue !== undefined && groundCard?.(rivalName, groundVenue)}{scouting}</Sheet>}
        {calm && prepared ? <Sheet ref={prepareSheet} id={premiumOrdinary ? 'pv-match-prepare' : 'pv-title-prepare'} title="Match preparation" footer={noirPlan && !ru ? undefined : preparePlay}>
          {!(noirPlan && !ru) && <>
            {noirPlan && scoutNote && tacticAction}
            {!premiumTitlePrep && <>{programStakes}{firstLiveGuide}{sessionNote}</>}
          </>}
          {v7PrepPlan && <div className="cn-prep-direct" data-testid="cw-prep-direct-plan">
            <div className="cn-prep-plan" data-fit={scoutRead?.fit}><strong>Game plan</strong>{scoutRead?.tendency?.style && <span>{scoutRead.fit > 0 ? 'Style edge' : scoutRead.fit < 0 ? 'Style pressure' : 'Even style'}</span>}</div>
            <LivingPlans plan={displayPlan} labels={PLAN_LABELS[lang]} onSelect={onSelectPlan} locked={Boolean(draft) || livePreparationBusy || disabled || pending}
              label="Game plan for this set" describedBy="cw-prep-plan-hint" testIdPrefix="wx-prep-plan" t={t}/>
            <p className="x2-small" id="cw-prep-plan-hint" aria-live="polite">{WORLD_PLAN_HINT[lang][displayPlan]}</p>
          </div>}
          {v7PrepPlan && preparePlay}
          {opponentPreparation(noirPlan && !ru)}
          {!v7PrepPlan && noirPlan && !ru && preparePlay}
          {noirPlan && !ru ? <>
            {!v7PrepPlan && scoutRead?.tendency?.style && <div className="cn-prep-plan" data-fit={scoutRead.fit}>
              <span>Your plan <strong>{WORLD_PLAN[displayPlan][0]}</strong></span>
              <span>{scoutRead.fit > 0 ? 'Style edge' : scoutRead.fit < 0 ? 'Style pressure' : 'Even style'}</span>
            </div>}
            {!premiumTitlePrep && paceSetup && <div className="cn-prep-pace-row" data-testid="cn-prep-pace">
              <span className="cn-prep-label">Set speed</span>
              {paceSetup}
            </div>}
            {((gearDoor && !draft && !invalid && !disabled && !pending) || (!premiumTitlePrep && partnerReview) || (!sideDoor?.other && sideRow)) && (
              <div className="cn-prep-quick-row" data-testid="cn-prep-quick-row">
                {gearDoor && !draft && !invalid && !disabled && !pending && <button type="button" className="cn-prep-quick-tile"
                  data-testid="cw-match-gear-door" onClick={e => gearDoor(e.detail === 0)}>
                  <Shirt size={16} aria-hidden="true" /><strong>Gear</strong><small>Review kit</small>
                </button>}
                {!premiumTitlePrep && !selectedVeteran && clubhouse && matchProgram && state.cleared > 0 && (live || crownLiveChoice) && !draft && !isTitle && !arenaEvent &&
                  !invalid && !disabled && !pending && !state.tour?.active && onReviewPartner && <button type="button" className="cn-prep-quick-tile"
                  data-testid="wx-matchday-review-partner" onClick={event => onReviewPartner(event.detail === 0)}>
                  <Users size={16} aria-hidden="true" /><strong>Partner</strong><small>{partner.name.split(' ')[0]}</small>
                </button>}
                {!sideDoor?.other && sideDoor && formation && (live || crownLiveChoice) && !draft && !invalid && <button type="button" className="cn-prep-quick-tile"
                  data-testid="cw-side-door" disabled={disabled || pending} onClick={e => sideDoor.go(e.detail === 0)}>
                  <Target size={16} aria-hidden="true" /><strong>Side</strong><small>{formation.side === 'left' ? 'Left' : formation.side === 'right' ? 'Right' : 'Default'}</small>
                </button>}
              </div>
            )}
            <MatchDisclosure id="road8-prep-notes" title="Tactics &amp; match notes">
              {!v7PrepPlan && notesOwnTactic && tacticAction}
              {!premiumTitlePrep && <>{programStakes}{firstLiveGuide}{sessionNote}{longerPrepCues}</>}{preparationDetails}{liveBuild}
            </MatchDisclosure>
          </> : <>
            {gearDoor && !draft && !invalid && !disabled && !pending && <button type="button" className="x2-btn is-quiet"
              data-testid="cw-match-gear-door" onClick={e => gearDoor(e.detail === 0)}>Review gear</button>}
            {!premiumTitlePrep && <>{longerPrepCues}{partnerReview}{paceSetup}</>}{!sideDoor?.other && sideRow}
            {preparationDetails}{liveBuild}
          </>}
        </Sheet> : premiumOrdinary ? <details className="pv-panel pv-disclosure pv-match-prepare" data-testid="pv-match-prepare">
          <summary>{t('Preparation', 'Подготовка')}<span className="pv-prep-rivals">{t('Rivals, lineup & kit', 'Соперники, состав и комплект')}</span><ChevronDown size={16} aria-hidden="true" /></summary>
          <div className="pv-match-prepare-body">
            <p className="x2-small pv-prep-note">{!alone && (crownLiveChoice || !liveOnly) ? t('Court or Quick result. Choose below without changing your plan.', 'Корт или быстрый результат. Выбор ниже не меняет ваш план.') : alone ? 'Court set, played by you.' : t('Court set. You can switch between Auto and Manual on court.', 'Сет на корте. Авто и ручное управление переключаются во время игры.')}</p>
            {programStakes}{firstLiveGuide}{sessionNote}
            {opponentPreparation()}{longerPrepCues}
            {partnerReview}{receiveSetup}{paceSetup}
            {preparationDetails}
          </div>
        </details> : premiumTitlePrep ? <details className="pv-panel pv-disclosure pv-match-prepare" data-testid="pv-title-prepare">
          <summary>{t('Opponents & preparation', 'Соперники и подготовка')}<ChevronDown size={16} aria-hidden="true" /></summary>
          <div className="pv-match-prepare-body">
            {opponentPreparation()}{preparationDetails}
          </div>
        </details> : frozenReview ? null : preparationDetails}
      </section>

      {!planFirst && !premiumOrdinary && receiveSetup}
      {!frozenLivePreparation && frozenReceiving}
      {earlyTools && matchTools}
      {qualifyAfterTools && qualification}
      {compactQualificationTools && matchupScoutLine}

      {!draft && (!living || arenaAvailable) && (
        <details ref={arenaRef} className="x2-details" data-testid="wx-arena-drawer">
          <summary data-testid="wx-arena-toggle">
            {living && <Trophy size={16} aria-hidden="true"/>}
            {t('Arena cups & tours', 'Кубки арены и туры')}
            <ChevronDown size={16} aria-hidden="true" />
          </summary>
          <div className="x2-details-body">
            <p className="x2-small">
              {playtest && !allCleared
                ? t('Cups open after all four stages.', 'Кубки откроются после четырёх этапов.')
                : championReady
                  ? groundCard && !state.trialPartner ? 'Each cup of a tour has its own club court.' : t('Cups use a quick result for their event goals.', 'Кубки считаются быстрым результатом по целям турнира.')
                  : t('Cups open when your title set is ready.', 'Кубки открываются, когда доступен титульный сет.')}
            </p>
            <div className="x2-row">
              {DELTA_ARENA_EVENTS.map(ev => (
                <button
                  key={ev}
                  type="button"
                  className={`x2-btn is-small ${mode === ev ? 'is-gold' : ''}`}
                  data-testid={`wx-arena-${ev}`}
                  aria-pressed={mode === ev}
                  disabled={disabled || !cupReady}
                  onClick={() => choose({ kind: 'cup', event: ev })}
                >
                  {ARENA_NAMES[lang][ev]}{groundCard && allCleared && !state.trialPartner && <small className="cw-cup-home">{GROUND_NAME[groundOf(state, { event: ev })!]}</small>}
                </button>
              ))}
            </div>
            {playtest && tour && (
              <p className="x2-small" data-testid="wx-tour-progress">
                {tour.elite && t('Elite · ', 'Элита · ')}
                {tour.format === 'styles' ? t('Styles tour', 'Тур стилей') : t('Mastery tour', 'Тур мастерства')}
                {' · '}{tour.rounds.length}/{DELTA_ARENA_EVENTS.length}
                {state.archive?.arenaWinTourTestV1!==1 && tourPlans && (tourPlans.length
                  ? ' · ' + t('Eligible plans', 'Подходящие планы') + ' — ' + tourPlans.map(p => PLAN_LABELS[lang][p]).join(', ')
                  : ' · ' + t('Already won', 'Уже выигран'))}
              </p>
            )}
            {returnTour && <div className="x2-active-tour-road" data-testid="wx-tour-return">
              {returnTour.completed.length > 0 && <p className="x2-small" data-testid="wx-tour-completed-cups">
                {t('Rounds won in this tour', 'Выигранные раунды этого тура')}: {returnTour.completed.map(event => ARENA_NAMES[lang][event]).join(' · ')}
              </p>}
              {returnTour.next && <>
                <p className="x2-small" data-testid="wx-tour-next-round">
                  {returnTour.next.selected ? t('Selected round can count', 'Выбранный раунд может засчитаться') : t('An available next round', 'Один из доступных следующих раундов')}: <strong>{ARENA_NAMES[lang][returnTour.next.event]}</strong> · {returnTour.next.rival}
                </p>
                <p className="x2-small" data-testid="wx-tour-next-condition">
                  {state.archive?.arenaWinTourTestV1===1 ? 'Win to advance. A loss ends this run.' : returnTour.format === 'styles'
                    ? <>{t('Win with an eligible plan', 'Победите с подходящим планом')}: {returnTour.next.plans.map(plan => PLAN_LABELS[lang][plan]).join(', ')}</>
                    : t('Win and meet this cup’s sporting objective.', 'Победите и выполните игровую цель этого кубка.')}
                </p>
              </>}
            </div>}
            {!returnTour?.next && currentTourRule && <p className="x2-small" data-testid="wx-tour-active-brief">{currentTourRule}</p>}
            {clubhouse && playtest && living && !canChooseTour && !tour && (
              <p className="x2-small" data-testid="wx-tour-locked-brief">
                {t('Win all three Arena cups to unlock both tours.', 'Выиграйте все три кубка арены, чтобы открыть оба тура.')}
              </p>
            )}
            {showTourBrief && !tour && <p className="x2-small" data-testid="wx-tour-shared-brief">
              {t('Three cups, two ways to compete. A regular tour completion unlocks Elite opponents.', 'Три кубка, два способа пройти тур. Завершите обычный тур, чтобы открыть элитных соперников.')}
            </p>}
            {deltaEliteUnlocked(state) && (!playtest || !tour) && (
              <label className="x2-row x2-muted" style={{ minHeight: 44 }}>
                <input type="checkbox" checked={elite} onChange={e => setElite(e.target.checked)} />
                {t('Elite difficulty', 'Элитная сложность')}
              </label>
            )}
            <div className="x2-row">
              {state.tour?.active ? (
                <button type="button" className="x2-btn is-small is-quiet" data-testid="wx-tour-cancel" disabled={disabled} onClick={onCancelTour}>
                  {t('Leave active tour', 'Покинуть тур')}
                </button>
              ) : (
                showTourBrief ? <div className="x2-tour-choices">
                  {DELTA_TOUR_FORMATS.map(fmt => <div key={fmt} className="x2-tour-choice">
                    <button type="button" className="x2-btn is-small" data-testid={`wx-tour-${fmt}`}
                      disabled={disabled || !canChooseTour} aria-describedby={`wx-tour-brief-${fmt}`}
                      onClick={() => onStartTour(fmt, elite)}>
                      {fmt === 'styles' ? t('Styles tour', 'Тур стилей') : t('Mastery tour', 'Тур мастерства')}
                    </button>
                    <p id={`wx-tour-brief-${fmt}`} className="x2-small" data-testid={`wx-tour-brief-${fmt}`}>{tourFormatBrief(fmt,t,state.archive?.arenaWinTourTestV1===1)}</p>
                  </div>)}
                  {elite && deltaEliteUnlocked(state) && <p className="x2-small" data-testid="wx-tour-elite-brief">
                    {t('Stronger rivals; Elite tour completions are recorded separately.', 'Соперники сильнее. Завершённые элитные туры учитываются отдельно.')}
                  </p>}
                </div> : DELTA_TOUR_FORMATS.map(fmt => (
                  <button
                    key={fmt}
                    type="button"
                    className="x2-btn is-small"
                    data-testid={`wx-tour-${fmt}`}
                    disabled={disabled || !deltaTourUnlocked(state)}
                    onClick={() => onStartTour(fmt, elite)}
                  >
                    {fmt === 'styles' ? t('Styles tour', 'Тур стилей') : t('Mastery tour', 'Тур мастерства')}
                  </button>
                ))
              )}
            </div>
          </div>
        </details>
      )}

      {!(calm && prepared) && liveBuild}
      <div className={`x2-dock-action${living && (live || crownLiveChoice) && !draft ? " living-live-launch" : ""}`} data-testid={leadingPrimary ? (draft ? "wx-draft-secondary-actions" : "wx-secondary-actions") : draft ? 'wx-draft-actions' : 'wx-play-actions'}>
        {quickRunning && careerWorldPage() ? (
          <button type="button" className="x2-cta is-block" data-testid="wx-quick-running" disabled aria-live="polite">
            <FastForward size={18} aria-hidden="true" /> {t('Playing the set…', 'Играем сет…')}
          </button>
        ) : !draft ? (
          <>
            {!premiumOrdinary && paceSetup}
            {!movePrimary && normalPrimary}
            {!live && !(lateLive && cupNeedsCourt(intent)) && !call && !(alone && (crownLiveChoice || lateLive)) && (
              <button type="button" className={crownLiveChoice || lateLive ? 'x2-btn is-quiet' : 'x2-cta is-block'}
                data-testid="wx-play-event" ref={crownLiveChoice || lateLive ? undefined : nextPlay}
                style={crownLiveChoice || lateLive ? { minHeight:44 } : undefined}
                aria-describedby={[arenaBrief ? "wx-arena-objective" : arenaWinGoal ? "wx-arena-win-progress" : undefined, quickOnlyReason && "wx-quick-only-reason"].filter(Boolean).join(" ") || undefined}
                disabled={disabled || pending || invalid} onClick={() => onQuick(selection)}>
                <FastForward size={18} aria-hidden="true" />
                {liveOnly && !rivalMemory ? t('Quick · classic rules', 'Быстрый · классические правила') : playtest ? t('Quick result', 'Быстрый результат') : arenaEvent ? t('Play cup', 'Играть кубок') : t('Play event set', 'Играть сет')}
              </button>
            )}
            {quickOnlyReason && <p className="x2-small matchday-mode-note" id="wx-quick-only-reason" data-testid="wx-quick-only-reason">{quickOnlyReason}</p>}
            {!premiumOrdinary && sessionNote}
            {showTitleLiveNote && <p className="x2-small" id="wx-title-live-note" data-testid="wx-title-live-note">
              {t('Played live in Auto (1×–3×) or Manual. Pause and leave anytime to resume from the saved score.',
                'Финал проходит на корте в Авто (1×–3×) или вручную. Пауза сохраняет счёт для продолжения.')}
            </p>}
            {live && !alone && !liveOnly && !(integratedSporting && titleFinalLive) && (
              <button type="button" className="x2-btn is-quiet" data-testid="wx-quick-result" disabled={disabled || pending || invalid} onClick={() => onQuick(selection)}>
                <FastForward size={15} aria-hidden="true" />
                {t('Quick result', 'Быстрый результат')}
              </button>
            )}
          </>
        ) : (
          <>
            {!movePrimary && savedPrimary}
            {!movePrimary && recoveredPrimary}
            {!finished && (
              <div className="x2-row">
                {!revisitDraft && !(alone && canPlayLive) && draft.lateLiveV1 !== 1 && ((!liveOnly && !(integratedSporting && titleFinalDraft)) || !canPlayLive) && <button type="button" className={canPlayLive ? 'x2-btn is-quiet' : 'x2-cta is-block'} data-testid="wx-canonical-result" aria-describedby={arenaBrief ? "wx-arena-objective" : undefined} disabled={disabled} onClick={onCanonical}>
                  <FastForward size={15} aria-hidden="true" />
                  {t('Quick result', 'Быстрый результат')}
                </button>}
                {/* A started rated set can only be resumed or forfeited. Saved points that cannot be read leave the free cancel. */}
                {rating?.ledger.open && !liveCheckpointProblem ? <ForfeitButton /> : <button type="button" className="x2-btn is-quiet" data-testid="wx-cancel-prep" disabled={disabled}
                  ref={blockedSet ? returnAction : undefined} aria-describedby={blockedSet ? 'wx-saved-set-status' : undefined}
                  onClick={event => {
                    if (needsDiscardConfirmation) discardDialog.current?.showModal();
                    else discard(event.detail === 0);
                  }}>
                  <X size={15} aria-hidden="true" />
                  {safeDraftExit ? needsDiscardConfirmation ? t('Discard set…', 'Удалить сет…') : t('Cancel set', 'Отменить сет') : t('Cancel', 'Отмена')}
                </button>}
              </div>
            )}
            {savedSet ? <p className="x2-small" id="wx-saved-set-status" data-testid="wx-saved-set-status">{savedSet.detail}</p>
              : checkpoint?.attempts.length ? (
              <p className="x2-small">{t('Played points are saved. The active point restarts.', 'Сыгранные очки сохранены. Текущий розыгрыш начнётся заново.')}</p>
            ) : null}
          </>
        )}
      </div>
      {/* The rest of the ways to play stand under the main button, so that it stays on the first screen. */}
      {!earlyTools && matchTools}
      {frozenReview && <div className="cn-frozen-notes" data-testid="cn-frozen-notes">{matchupScoutLine}{!prepared && preparationDetails}</div>}
      {careerWorldPage() && !draft && clubRevisitPicker}
      {!noirPlan && practiceAction}
      {hub && <PracticeHub ref={practiceHub} general={openPractice} stars={shotStars} recommended={counterDrill} transfer={practiceTransfer} onShot={openShot} learning={learningMap?{control:readLearningControl,progress:learningProgress,tiered:Boolean(academySession),storageProblem:academySession?.storageProblem,onStage:openLearningStage,onDemo:openLearningDemo}:undefined} pairs={friendly?.pairs ?? []} onPair={friendly?.start} />}
      {shotDrill && <OwnWarmupDialog loaded={shotDrill.loaded} locale={lang} contactDrill={shotDrill.drill} notice="" shotPlay={shotDrill.learning?undefined:drillPlay} shotStar={shotStars.includes(shotDrill.drill)} scenarioLearning={shotDrill.learning&&{...shotDrill.learning,done:completedStages(shotDrill.drill,shotStars,learningProgress),tierLimit:academySession?tierLimit(shotStars,learningProgress):undefined}}
        onShotStar={() => setShotStars(stars => addShotStar(state.athlete.createdAtMs, stars, shotDrill.drill, state.matchSeq))} close={() => { const returnMap=Boolean(shotDrill.learning&&learningMap);setShotDrill(undefined); requestAnimationFrame(() => {if(returnMap)openSheet(practiceHub.current);else practiceButton.current?.focus({ preventScroll: true });}); }} />}
      {practice && <OwnWarmupDialog loaded={practice} locale={lang} notice="" close={() => { setPractice(undefined); requestAnimationFrame(() => practiceButton.current?.focus({ preventScroll: true })); }} />}
      {draft && !finished && needsDiscardConfirmation && (
        <dialog ref={discardDialog} className="living-discard-set" data-testid="wx-discard-dialog"
          aria-labelledby="living-discard-title" aria-describedby="living-discard-note">
          <div className="living-discard-content">
            <h2 id="living-discard-title">{t('Discard this set?', 'Удалить этот сет?')}</h2>
            {(protectOrdinaryLiveDraft || protectTitleLiveDraft) && <p data-testid="wx-discard-preparation">
              {draft.rivalName} · {PLAN_LABELS[lang][draft.selected ?? draft.plan]} · {draft.courtSideV1 === 'left' ? t('Receive left', 'Приём слева')
                : draft.courtSideV1 === 'right' ? t('Receive right', 'Приём справа') : t('Default formation', 'Обычная расстановка')}
            </p>}
            <p id="living-discard-note">{(protectOrdinaryLiveDraft || protectTitleLiveDraft) && !liveCheckpointProblem && !checkpoint?.attempts.length
              ? t('The saved setup will be discarded. No point attempts are recorded.', 'Подготовка будет удалена. Сыгранных попыток пока не записано.')
              : t('Saved progress in this set will be lost.', 'Сохранённый прогресс в этом сете будет потерян.')}</p>
            <button type="button" autoFocus className="x2-cta is-block" data-testid="wx-discard-keep"
              onClick={() => discardDialog.current?.close()}>{t('Keep set', 'Сохранить сет')}</button>
            <button type="button" className="x2-btn" data-testid="wx-discard-confirm" disabled={disabled}
              onClick={event => discard(event.detail === 0)}>{t('Discard set', 'Удалить сет')}</button>
          </div>
        </dialog>
      )}
    </div>
  );
}
