import { claimedMasteryCopies,manualMergeProgress,visibleManualMergeCount } from '../bplus/manualMerge';
import { ManualMergeClaimPanel,type ClaimManualMerge } from './ManualMergePresentation';
import './manualMergePresentation.css';
import { CaseInside, CaseShopHero, seriesOwned } from '../careerWorld/CaseInside';
import { careerWorldPage } from '../careerWorld/flag';
import { unifiedAlphaEnabled } from '../athleteMastery9/techniqueMasteryFlag';
import { Pips, SideCourt } from '../careerWorld/MiniCourt';
import { usePremiumVisualPilot } from '../premiumVisualPilot/flag';
import './premiumWardrobe.css';
import './premiumAthleteJourney.css';
import type { WornTiers } from '../integratedMatch/wornEquipment';
import { PartnerCourtComparison, type PartnerComparisonContext } from './PartnerCourtComparison';
import { unifiedAlphaVisualWorldEnabled, visualWorldChestArt, type VisualWorldGrade } from '../visualWorld/visualWorldAssets';
import { AthleteShowcasePlate } from '../road7Experience/AthleteShowcasePlate';
import { road7ExperienceEnabled } from '../road7Experience/road7Flag';
import { CollectionItemArt, CollectionItemIdentity } from './CollectionItemIdentity';
import { ChestRevealStage, isPaidChestRevealFresh, paidChestRevealRequest } from '../rewardExperience/ChestRevealStage';
import { AthleteStageSpotlight } from '../artDirection/ClubhouseStageArt';
import { AthleteSpecializationCard, deriveAthleteArchetype } from '../athleteMastery9/AthleteSpecializationCard';
import { careerLifeEnabled } from '../livingCareer8/lifeModel';
import { activeAlphaOutfitStyle } from '../bplus/alphaOutfits';
import { outfitStyleLiveBonus } from '../liveSettlement/deltaAdapter';
import { OutfitInsigniaShelf } from './AlphaOutfitStyles';
import { masteryCopies, masteryLevel, masteryItemRate, MASTERY_ROMAN, EQUIPMENT_MASTERY_THRESHOLDS } from '../bplus/equipmentMastery';
import { GrowthComparison, growthComparison, growthComparisonScope } from './GrowthComparison';
import type { AthleteKitColor } from './athleteDisplayName';
import { focusKitFitting } from './kitFocus';
import { NoirDevelopment, NoirPointEntry } from '../athleteMastery9/noirDevelopmentContext';
import { DevelopmentJourney } from './JourneyGoalsCard';
import { BuildChoiceCard } from './BuildChoiceCard';
import type { BuildChoice } from './buildChoice';
import { availableSp, canTrainElementAtCap, permanentRank, type RpgState } from '../../lib/legacies/progression';
import { choiceCopy } from '../incrementalV02/choiceCopy';
import './maxAthlete.css';
import './freezeExperience.css';
import './em2Athlete.css';
import './clubhouseAthlete.css';
import './courtNoirAthlete.css';
import './road9Development.css';
import './road13AthleteDevelopment.css';
import './courtNoirCollection.css';
import { athleteTabFromKey } from './athleteTabNavigation';
import { LegacyGearSummary } from '../../components/LegacyGearSummary';
import '../careerWorld/screensPolish.css';
import { KitCourtReadout } from './KitCourtReadout';
import { BarChart3, Boxes, Check, ChevronDown, ClipboardList, Flame, Hourglass, IdCard, SlidersHorizontal, ChevronsUp, Dumbbell, Mountain, Zap, Footprints, Package, Pause, Play, Shirt, Sparkles, Target, Trophy, UserCheck, Users, X } from 'lucide-react';
import { useId, useLayoutEffect, useRef, useState, type ReactNode, type CSSProperties } from 'react';
import { PARTNERS_CATALOG } from '../../content/catalogs/gameCatalog';
import { formatCashCents } from '../../core/economy/ledger';
import {premiumSport4Enabled} from '../longTerm/flag';
import {veteranPartnerGrowth} from '../longTerm/partnerVeteranGrowth';
import {VeteranPartnerReadout} from '../longTerm/VeteranPartnerReadout';
import { getPartnerGrowth } from '../../core/progression/partnerGrowth';
import type { CourtSide, PrimaryAxisId } from '../../core/types';
import { UpgradeTargetPanel } from '../collectionMastery/UpgradeTargetPanel';
import { DuplicateFocusPanel } from '../bplus/DuplicateFocusPanel';
import { archiveModelName, archiveShortName, displayMasteryRate, archiveRarityName, archiveSeriesName } from '../bplus/archiveLabels';
import { ARCHIVE_SLOTS, archiveBonus, archiveFamilyId, archiveModel, archivePrice, archivePurchaseAllowed, archiveTier, upgradeTargetEligible, type ArchiveCase, type ArchiveSlot, type ArchiveRequest, type ArchiveTier } from '../bplus/archive';
import { buildEquipmentCoverageReport, mapNativeArchiveToEquipmentLoadout } from '../integratedMatch/contract';
import { DEVELOPMENT_CAP, COACH_CAP, COACH_MS, HOME_MS, FOCUSED_HOME_MS, EXTENDED_HOME_MS, creditEffort, effortProgress, HOME_EQUIPMENT_COST, homeCredit, homeEffort, startCoach, type EffortCurve } from '../v10c/development';
import { careerPartnerEligible } from '../v10d/career';
import { axisCost, DELTA_AXES, deltaTechniqueRank, effectiveAxes, PERK_NAMES, type DeltaState } from '../w19/deltaEngine';
import { WaveXAthleteHero } from '../waveX/WaveXAthleteHero';
import { resolveEquipmentSlotArt } from '../waveX/waveXAssets';
import { partnerForm } from '../careerWorld/courtNumbers';
import { PartnerLevel } from '../careerWorld/PartnerLevel';
import { DrillEffect, KitEffect } from '../careerWorld/CourtEffect';
import { gearStrength } from '../livingHome/demands';
import { GearTile } from '../careerWorld/GearTile';
import { RarityKitRoom } from './RarityKitRoom';
import { gearCompareContext, type LivingGearRequirement } from '../careerWorld/gearCompareContext';
import { closeSheets } from '../careerWorld/Sheet';
import { bringTool, MoreTools, Tool } from '../careerWorld/Tool';
import { attributeReadout } from './attributeReadout';
import { AthleteStrip, AXIS_ORDER } from './AthleteStrip';
import { AXIS_WORD } from '../livingHome/body';
import { TrainingCourtContext } from '../livingHome/trainingCourt';
import type { Door } from '../careerWorld/opening';
import { MergeShelf } from '../careerWorld/MergeShelf';
import { partnerFitNote } from '../careerWorld/matchupScout';
import { WaveX3AthleteHero } from '../waveX3/WaveX3AthleteHero';
import { HeroFace } from '../heroLook/HeroFace';
import { resolveX3EquipmentSlotArt } from '../waveX3/waveX3Assets';
import { KitIcon, kitSource, partnerPortrait } from './PlaytestKit';
import { partnerMatchupFit } from './partnerMatchupFit';
import { AXIS, trainingClock, type T } from './waveX2Model';
import { ParkedCoachReceipt, TrainingMatchHandoff, type TrainingMatchTarget } from './TrainingMatchHandoff';
import { AthleteTrainerBudget, type AthleteTrainerBudgetControls } from '../incrementalV02/AthleteTrainerBudget';
import type { DrillReceipt } from './drillProgress';
import { requestedTrainingAxis, type TrainingFocusRequest } from './trainingFocus';
import { trainingRankRoutes, type TrainingRankRoute } from './trainingRankRoutes';
import { TrainingChoice } from './TrainingChoice';
import { clubCoach, drillResult, trainingAxis } from './trainingChoiceModel';
import { pausedFocusCoachQuote } from './pausedFocusCoach';
import { purchasedKitReview } from './purchasedKitReview';
import { ReceiptCollectionPath, type CollectionReceiptTarget } from './ReceiptCollectionPath';
import { ReceiptDraws } from './GearDecision';
import { focusBlock, ppSetProgress, sportCaseReserve } from './economyCopy';
import { quickLobTrainingChoice } from './quickLobTrainingChoice';
import { AthletePlayingProfile, SavedAthleteCadence } from './AthletePlayingProfile';
import { EquippedKitSpotlight, KitComparisonStage, compareAppearanceNote } from './EquippedKitSpotlight';
import { AthleteRibbon } from './AthleteRibbon';
import { CollectionPanel, collectionCompareReturnTarget, collectionSummary } from './CollectionPanel';
import { collectionPlan } from '../bplus/collectionPlan';
import type { OpenPastSeriesCase } from './PastSeriesCasePanel';
import { KitFittingPanel } from './KitFittingPanel';
import { createKitFitting, type KitFitting } from './kitFitting';
import { StoryLink } from '../livingCareerV05/LivingCareerExtras';
import { partnerChapter } from '../livingCareerV05/livingV05';
import { useCollectionMastery } from '../collectionMastery/context';
import { displayGearPoints } from './statPointsDisplay';
import { AXIS_SHORT, SLOT, compareToEquipped, ordinaryKitBonus, gearDeltaText, gearReviewSlotContext, gearValue, gearVerdictShort, signedGear } from './gearCompare';

type ModelId = Parameters<typeof archiveModel>[0];
export type RewardGearMatch = TrainingMatchTarget & { model: ModelId; mode: 'live' | 'quick'; focusComparison?: boolean };
export type X2AthleteTab = 'equipment' | 'training' | 'talents' | 'partner';

const LEFT: readonly ArchiveSlot[] = ['racket', 'jersey', 'overgrip'];
const RIGHT: readonly ArchiveSlot[] = ['wristband', 'shorts', 'shoes'];
const PERK_RU: Record<PrimaryAxisId, string> = { power: 'Перехват у сетки', agility: 'Спасение от стекла', control: 'Точная свеча' };

/** What the court renderer actually draws for each visual layer (names of the authored variants). */
const ON_COURT: Record<'en' | 'ru', Record<string, string>> = {
  en: {
    'racket:northglass': 'Northglass frame', 'racket:backyard': 'Backyard frame', 'racket:graphite_pro': 'Graphite Pro frame',
    'jersey:starter': 'teal starter shirt', 'jersey:backyard': 'terracotta Backyard shirt', 'jersey:club_slate': 'slate club shirt',
    'overgrip:cream': 'cream grip', 'overgrip:coral': 'coral grip', 'overgrip:teal': 'teal grip',
    'wristband:navy': 'navy band', 'wristband:amber': 'amber band', 'wristband:teal': 'teal band',
  },
  ru: {
    'racket:northglass': 'рама Northglass', 'racket:backyard': 'рама Backyard', 'racket:graphite_pro': 'рама Graphite Pro',
    'jersey:starter': 'бирюзовая стартовая', 'jersey:backyard': 'терракотовая Backyard', 'jersey:club_slate': 'клубная графитовая',
    'overgrip:cream': 'кремовая обмотка', 'overgrip:coral': 'коралловая обмотка', 'overgrip:teal': 'бирюзовая обмотка',
    'wristband:navy': 'тёмно-синий', 'wristband:amber': 'янтарный', 'wristband:teal': 'бирюзовый',
  },
};

const bonusSum = (id?: ModelId) => (id ? DELTA_AXES.reduce((s, a) => s + archiveModel(id).bonus[a], 0) : 0);

/** A partner keeps their own ranking points, whoever they play with next. */
const PartnerRank = ({ rank, t }: { rank: Readonly<{ place: number; points: number }>; t: T }) => <span className="cw-chips" data-testid="cw-partner-rank"><span role="img" aria-label={t(`World place ${rank.place}, ${rank.points} points`, `Место в мире: ${rank.place}, очков: ${rank.points}`)}><Trophy size={15} aria-hidden="true" /><b className="x2-num">#{rank.place}</b><b className="x2-num">{rank.points}</b></span></span>;

export function WaveX2Athlete({
  isX3 = false,
  playtest = false,
  integrity = false,
  state, sealedCases,
  displayNameEditor, displayName, athleteKitColor, equipmentMasteryPanel, gearTiles = false, sectionOpen, door = () => true, openingStrip, gearEarnedCaseRow, partnerRanks, pairStory,
  ru,
  t,
  disabled,
  tab: requestedTab,
  focusSlot,
  gearMatch,
  caseReturn,
  onReviewPurchasedKit,
  focusAxis,
  trainingFocusRequest,
  onTrainingFocusApplied,
  beta = false,
  living = false,
  truthUi = false,
  liveReceivingSide = false,
  curve,
  experience = false,
  convergence = false,
  convergenceGearRanks,
  playingRpg,
  latestSetCredit,
  premiumAthlete,
  clubhouse = false,
  nextRivalName,
  partnerComparison,
  progressionPanel,
  talentWorkbench,
  gearFocusRecovery = false,
  detailedKitTotals = false,
  truthfulTrainingDraft = false,
  livingTraining,
  livingGearReq,
  drillReceipt,
  trainingMatch,
  developmentMatch,
  trainerBudget,
  earthTraining,
  elementTraining,
  elementActive = false,
  earthActive,
  onTab,
  onEquip,
  onEquipConfirmed,
  onConfirmKitFitting,
  ownedKitPresetNamespace,
  buildChoice,
  onBuildChoice,
  careerBuildCard, careerPlanLabel,
  preferKitAxis,
  onBuyCase, onClaimManualMerge, onRarityTarget,
  onOpenPastSeriesCase,
  onCommission,
  onTrainAxis,
  onToggleHomeProgram,
  onCancelHomeProgram,
  onBuyHomeEquipment,
  onStartCoach,
  onCoachPausedHome,
  onImproveAxis,
  onSelectSide, ownSide,
  onInviteTrial,
  onOpenTrial, trialMatchMode,
  onSwitchPartner,
  onOpenChapter,
  onChoosePerk,
}: {
  isX3?: boolean;
  playtest?: boolean;
  integrity?: boolean;
  state: DeltaState;
  /** Earned cases still sealed: display history and meters only. Never alter purchase/fitting inputs. */
  sealedCases?: readonly ArchiveCase[];
  equipmentMasteryPanel?: import('react').ReactNode;
  displayNameEditor?: ReactNode;
  displayName?: string;
  /** Career World TEST: owned gear as picture tiles with arrows instead of number lines. */ gearTiles?: boolean;
  /** A new career's tools open once there is something behind them. */ door?: (id: Door) => boolean;
  /** Career World TEST: which pages this career has met, and what opens next. */ sectionOpen?: (page: 'gear' | 'talents' | 'partner') => boolean; openingStrip?: ReactNode; gearEarnedCaseRow?: ReactNode;
  /** Career World TEST: a partner's manner and shared history. */ pairStory?: (id: string) => ReactNode;
  /** Career World TEST: everyone's own place and points in the world list. */ partnerRanks?: Readonly<Record<string, Readonly<{ place: number; points: number }>>>;
  athleteKitColor?: AthleteKitColor;
  ru: boolean;
  t: T;
  disabled: boolean;
  tab: X2AthleteTab;
  onTab: (tab: X2AthleteTab) => void;
  onEquip: (id: ModelId) => void;
  onEquipConfirmed?: (id: ModelId) => Promise<boolean>;
  ownedKitPresetNamespace?: string;
  /** Optional local build preference; omitted unless the career view supplies the scoped store. */
  buildChoice?: BuildChoice;
  onBuildChoice?: (choice: BuildChoice | undefined) => void;
  /** Optional career build card (careerBuild1); replaces the detached training-focus card when supplied. */
  careerBuildCard?: ReactNode;
  careerPlanLabel?: string;
  /** Axis the career build asked the kit fitting to list first. */
  preferKitAxis?: PrimaryAxisId;
  onConfirmKitFitting?: (fitting: KitFitting) => Promise<boolean>;
  onOpenPastSeriesCase?: OpenPastSeriesCase;
  onCommission?: (id: ModelId, revision:number) => Promise<boolean> | void;
  onBuyCase: (request: ArchiveRequest, revision?:number) => Promise<boolean> | void; onClaimManualMerge?:ClaimManualMerge; onRarityTarget?:(id:ModelId|null)=>Promise<boolean>;
  /** Slot to open first, e.g. the slot of an item just equipped from a reward. */
  focusSlot?: ArchiveSlot;
  gearMatch?: RewardGearMatch;
  caseReturn?: {rival:string;open:(keyboard:boolean)=>void};
  onReviewPurchasedKit?: (model: ModelId, keyboard: boolean) => void;
  focusAxis?: PrimaryAxisId | 'endurance';
  trainingFocusRequest?: TrainingFocusRequest;
  onTrainingFocusApplied?: (request: TrainingFocusRequest) => void;
  beta?: boolean;
  living?: boolean;
  truthUi?: boolean;
  /** Separate Live receiving-side choice exposed on Matchday. */
  liveReceivingSide?: boolean;
  /** V0.2: authoritative effort curve and trainer bonus for truthful previews. */
  curve?: EffortCurve;
  experience?: boolean;
  convergence?: boolean;
  premiumAthlete?: boolean;
  /** Drill first in the Clubhouse; the existing Result focus still opens allocation directly. */
  clubhouse?: boolean;
  nextRivalName?: string;
  partnerComparison?: PartnerComparisonContext;
  progressionPanel?: ReactNode;
  /** Opt-in V0.3 Talent & Specialization UX prototype (default off). */
  talentWorkbench?: ReactNode;
  gearFocusRecovery?: boolean;
  detailedKitTotals?: boolean;
  truthfulTrainingDraft?: boolean;
  /** Living Home TEST: the one training sheet of the career, in the place of drills, coach and XP. */ livingTraining?: ReactNode;
  /** Living Home TEST: next kit-strength requirement so Gear compare shows real gate impact. */ livingGearReq?: LivingGearRequirement;
  drillReceipt?: DrillReceipt;
  trainingMatch?: TrainingMatchTarget;
  developmentMatch?: TrainingMatchTarget;
  trainerBudget?: AthleteTrainerBudgetControls;
  earthTraining?: ReactNode;
  elementTraining?: ReactNode;
  elementActive?: boolean;
  earthActive?: boolean;
  convergenceGearRanks?: Partial<DeltaState['athlete']['axes']>;
  playingRpg?: RpgState;
  latestSetCredit?: string;
  onTrainAxis: (axis: PrimaryAxisId, extended?: boolean) => void;
  onToggleHomeProgram: () => void;
  onCancelHomeProgram: () => void;
  /** Omitted in the V0.2 slice, where Home trainers replace the one-off gear. */
  onBuyHomeEquipment?: (axis: PrimaryAxisId) => void;
  onStartCoach: (axis: PrimaryAxisId) => void;
  onCoachPausedHome?: (axis: PrimaryAxisId) => void;
  onImproveAxis: (axis: PrimaryAxisId) => void;
  onSelectSide: (side: CourtSide) => void; /** Career World: the side every set starts from. */ ownSide?: CourtSide;
  onInviteTrial: (id: string) => void;
  onOpenTrial?: () => void;
  trialMatchMode?: 'live' | 'quick';
  onSwitchPartner: (id: string) => void;
  onOpenChapter?: (chapter: number) => void;
  onChoosePerk: (axis: PrimaryAxisId) => void;
}) {
  const tab = requestedTab === 'talents' && !talentWorkbench ? 'equipment' : requestedTab;
  const tabId = useId();
  const lang = ru ? 'ru' : 'en';
  const premiumWardrobe = usePremiumVisualPilot();
  // Only the real unified Career World visual profile uses the new composition.
  // The ancestor data-court-noir is supplied by the shared shell; no save/profile flag is added.
  const courtNoir = gearTiles && premiumWardrobe && careerWorldPage() && typeof window !== 'undefined' &&
    unifiedAlphaEnabled(window.location.pathname, window.location.hostname, new URLSearchParams(window.location.search));
  const wardrobeCollectionRef = useRef<HTMLElement>(null);
  const [readyRequest, setReadyRequest] = useState(0);
  const wardrobeTargetRef = useRef<HTMLElement>(null);
  const openIfDetails = (node: HTMLElement | null) => {
    if (node instanceof HTMLDetailsElement) node.open = true;
  };
  const [selectedUpgradeTarget,setSelectedUpgradeTarget]=useState<ModelId>();
  const detailRef = useRef<HTMLElement>(null);
  const [compareChoice, setCompareId] = useState<ModelId | undefined>(() => {
    if (!gearMatch || tab !== 'equipment' || disabled || state.draft) return;
    const modelSlot = archiveModel(gearMatch.model).slot;
    if (modelSlot === focusSlot && state.archive?.owned.includes(gearMatch.model) && state.archive.equipped[modelSlot] !== gearMatch.model) return gearMatch.model;
  });
  const compareCommitted = Boolean(compareChoice &&
    state.archive?.equipped[archiveModel(compareChoice).slot] === compareChoice);
  const compareId = compareCommitted ? undefined : compareChoice;
  const equipInFlight = useRef<ModelId | undefined>(undefined);
  const [equipAttempt, setEquipAttempt] = useState<{ model: ModelId; phase: 'saving' | 'retry' }>();
  async function confirmComparedKit(model: ModelId, fitting?: KitFitting) {
    if (fitting && !onConfirmKitFitting) return;
    if (!fitting && (!onEquipConfirmed || !clubhouse)) {
      onEquip(model);
      return;
    }
    if (equipInFlight.current) return;
    equipInFlight.current = model;
    setEquipAttempt({model, phase:'saving'});
    try {
      const committed = fitting ? await onConfirmKitFitting!(fitting) : await onEquipConfirmed!(model);
      setEquipAttempt(committed ? undefined : {model, phase:'retry'});
    } catch {
      setEquipAttempt({model, phase:'retry'});
    } finally {
      equipInFlight.current = undefined;
    }
  }
  const comparePanel = useRef<HTMLDivElement>(null);
  const [workshopTab, setWorkshopTab] = useState<'target' | 'fit' | 'stats' | 'levels'>('levels');
  const [collectionReview, setCollectionReview] = useState<ModelId>();
  const [receiptTarget,setReceiptTarget]=useState<CollectionReceiptTarget>();
  const [seriesTarget,setSeriesTarget]=useState<ArchiveTier | {tier:ArchiveTier; grade:ReturnType<typeof archiveModel>['grade']; keyboard:boolean}>();
  const collectionOpener = useRef<HTMLButtonElement | undefined>(undefined);
  function clearCollectionReview() {
    setCollectionReview(undefined);
    collectionOpener.current = undefined;
  }
  function backToCollection() {
    if (equipInFlight.current) return;
    if (gearTiles) bringTool(collectionOpener.current ?? wardrobeCollectionRef.current);
    const target = collectionCompareReturnTarget(collectionOpener.current,
      athleteView.current?.querySelector<HTMLElement>('[data-testid="wx-collection-summary"], [data-testid="wx-collection"]') ?? null);
    setCompareId(undefined);
    clearCollectionReview();
    target?.scrollIntoView({block:'center', behavior:'instant'});
    target?.focus({preventScroll:true});
  }
  const focusComparison = (panel: HTMLDivElement | null) => {
    panel?.scrollIntoView({block:'center', behavior:'instant'});
    if (panel && !panel.contains(document.activeElement)) panel.focus({preventScroll:true});
  };
  const activeSlotButton = useRef<HTMLButtonElement>(null);
  const focusKitAfterCompare = useRef<ModelId | undefined>(undefined);
  useLayoutEffect(() => {
    if (!compareCommitted || !compareChoice) return;
    if (gearFocusRecovery && focusKitAfterCompare.current === compareChoice) {
      activeSlotButton.current?.scrollIntoView({ block: 'center', behavior: 'instant' });
      activeSlotButton.current?.focus({ preventScroll: true });
    }
    focusKitAfterCompare.current = undefined;
    if (collectionReview === compareChoice) clearCollectionReview();
    // A later loadout change must not reopen a review already acknowledged as saved.
    setCompareId(current => current === compareChoice ? undefined : current);
  }, [compareChoice, compareCommitted, gearFocusRecovery, collectionReview]);
  useLayoutEffect(() => {
    if (!compareId) return;
    const directReview = collectionReview === compareId || (gearMatch?.focusComparison && gearMatch.model === compareId);
    const strip = comparePanel.current?.closest<HTMLElement>('.cw-gear'), card = comparePanel.current?.closest<HTMLElement>('.x2-card');
    if (strip && card) strip.scrollLeft += card.getBoundingClientRect().left - strip.getBoundingClientRect().left;
    if (courtNoir && !ru) {
      (card ?? comparePanel.current)?.scrollIntoView({block:'start', behavior:'instant'});
    } else if (premiumAthlete || directReview) {
      comparePanel.current?.scrollIntoView({block:courtNoir ? 'nearest' : 'center', behavior:'instant'});
    }
    if (directReview && comparePanel.current !== document.activeElement &&
      !comparePanel.current?.contains(document.activeElement)) comparePanel.current?.focus({ preventScroll: true });
  }, [compareId, premiumAthlete, gearMatch?.focusComparison, gearMatch?.model, collectionReview, courtNoir]);
  const [slot, setSlot] = useState<ArchiveSlot>(() => focusSlot ?? (courtNoir && !ru ? ARCHIVE_SLOTS.find(s => state.archive?.equipped[s]) ?? ARCHIVE_SLOTS.find(s => state.archive?.owned.some(id => archiveModel(id).slot === s)) : undefined) ?? 'racket');
  const [chosenAxis, setAxis] = useState<PrimaryAxisId | 'endurance'>(earthActive && !elementActive ? 'endurance' : (clubhouse && tab === 'training' ? state.development?.coach?.axis : undefined)
    ?? state.development?.home?.axis ?? focusAxis ?? (courtNoir && !ru && tab === 'training' ? trainingAxis(state, curve, trainerBudget?.inc.world) : undefined) ?? 'power');
  const training = playtest && tab === 'training' && Boolean(state.development);
  const athleteView = useRef<HTMLDivElement>(null);
  const attributesRequested = useRef(false);
  // Skill Web owns point allocation in its enrolled TEST. Opening the old
  // Attributes shell would only show a second link to this same page.
  const skillWebDestination = Boolean(playingRpg?.skillWebV1 && talentWorkbench);
  function openAttributes() {
    if (skillWebDestination) { closeSheets(); onTab('talents'); return; }
    const control = athleteView.current?.querySelector<HTMLElement>('[data-testid="wx-athlete-progression"]');
    if (!control) return;
    const details = control.closest('details');
    if (!details) return;
    bringTool(details);
    details.open = true;
    if (courtNoir) for (let outer = details.parentElement?.closest('details'); outer; outer = outer.parentElement?.closest('details')) outer.open = true;
    control.focus();
  }
  useLayoutEffect(() => {
    if (tab !== 'training' || !attributesRequested.current) return;
    attributesRequested.current = false;
    openAttributes();
  }, [tab]);
  const addressed = training ? requestedTrainingAxis(trainingFocusRequest, state, Boolean(earthActive)) : undefined;
  const axis = addressed ?? chosenAxis;
  useLayoutEffect(() => {
    if (!addressed || !trainingFocusRequest || !onTrainingFocusApplied) return;
    setAxis(addressed);
    onTrainingFocusApplied(trainingFocusRequest);
    if (trainingFocusRequest.keyboard) {
      athleteView.current?.querySelector<HTMLElement>(`[data-testid="wx-axis-${addressed}"]`)?.focus();
    }
  }, [addressed, trainingFocusRequest, onTrainingFocusApplied]);
  const pairing = playtest && tab === 'partner';
  const featuredTrial = clubhouse && pairing && onOpenTrial && !disabled && !state.draft && state.cleared > 0 &&
    state.trialPartner !== state.athlete.selectedPartnerId && state.trialPartner &&
    careerPartnerEligible(state, state.trialPartner) ? state.trialPartner : undefined;
  const partnerDisplayRank = (id: string) => id === state.athlete.selectedPartnerId ? 2 : id === featuredTrial ? 1 : 0;
  const kit = playtest && tab === 'equipment';
  const archive = state.archive;
  const equipped = archive?.equipped ?? {};
  const owned = archive?.owned ?? [];
  const gearReview = kit && !disabled && gearMatch ? gearReviewSlotContext(state, gearMatch.model, focusSlot, slot) : undefined;
  const gearReturn = gearReview ? gearMatch : undefined;
  const casesRef = useRef<HTMLElement>(null);
  const tier = archiveTier(state.cleared);
  const sportReq = { kind: 'sport' as const };
  const focusReq = { kind: 'focus' as const, slot };
  const sportCost = archivePrice(tier, sportReq, archive);
  const focusCost = archivePrice(tier, focusReq);
  const pp = archive ? archive.ppHalf / 2 : 0;
  const caseReserve = curve && !disabled ? sportCaseReserve(state) : undefined;
  const canSport = Boolean(archive && archivePurchaseAllowed(state, tier, sportReq, archive.revision));
  const collection = collectionSummary(state);
  // Career World: when the current case is out of reach, a series already passed still sells its own at its lower price.
  const olderCases = gearTiles && kit && living && clubhouse && convergence && !gearReturn && !gearMatch && !state.draft && !state.tour?.active &&
    onOpenPastSeriesCase && archive?.mode === 'sport-stable' && pp < sportCost ? collectionPlan(state).filter(plan => plan.tier < tier && plan.newChance > 0) : [];
  const olderCase = olderCases.filter(plan => plan.price <= pp).sort((a, b) => b.newChance - a.newChance)[0] ?? olderCases[0];
  const canFocus = Boolean(archive && archivePurchaseAllowed(state, tier, focusReq, archive.revision));
  const perm = state.athlete.axes;
  const eff = effectiveAxes(state);
  // Idle post-cap alternatives must not displace a real ordinary rank-up.
  const elementFirst = !premiumWardrobe || elementActive ||
    (axis !== 'endurance' && perm[axis] >= DEVELOPMENT_CAP);
  /** Career World: at the ceiling the maxed attribute has nothing to train, so its element is the page's one drill, right under it. */
  const elementLast = gearTiles && training && !elementActive && Boolean(elementTraining) && axis !== 'endurance' && perm[axis] >= DEVELOPMENT_CAP;
  const loadout = mapNativeArchiveToEquipmentLoadout(equipped);
  const wearableKey=JSON.stringify(equipped);
  const [shownWearable,setShownWearable]=useState<{key:string;tiers:WornTiers}>();
  const coverage = buildEquipmentCoverageReport(loadout,shownWearable?.key===wearableKey?shownWearable.tiers:{});
  const visible = (s: ArchiveSlot) => coverage.find(c => c.channel === s)?.renderMode !== 'unsupported';
  const onCourt = (s: ArchiveSlot) => {
    const v = (loadout as unknown as Record<string, string>)[s];
    return ON_COURT[lang][`${s}:${v}`];
  };

  // The purchase receipt stays visible until the next set, so its draws and duplicate Cash are never silent.
  const setsPP = ppSetProgress(state);
  const focusWhy = focusBlock(state, slot);
  const sideMode = liveReceivingSide
    ? t('This preference is for Quick Result only. For your next Live set, choose your receiving side on Matchday before preparing.',
      'Этот выбор действует только в режиме «Быстрый результат». Перед подготовкой к следующему живому сету сторону приёма можно выбрать на экране «Матч».')
    : t('Live assigns sides automatically. Your choice applies only where Quick Result is available.',
      'В живом сете стороны назначаются автоматически. Выбор действует только в режиме «Быстрый результат».');
  const unavailableFocusMode = kit && truthUi && focusWhy === 'mode';
  const lastCase = archive?.cases.at(-1);
  const lastBought = lastCase && (lastCase.kind==='sport'||lastCase.kind==='focus') && lastCase.seq === state.matchSeq ? lastCase : undefined;
  const equippedId = equipped[slot];
  const alphaPresentation = clubhouse && typeof window !== 'undefined' && careerLifeEnabled(window.location);
  const [paidReveal, setPaidReveal] = useState<ReturnType<typeof paidChestRevealRequest>>();
  const paidRevealEpoch = useRef(0);
  useLayoutEffect(() => {
    if (tab === 'equipment' && !state.draft) return;
    paidRevealEpoch.current++;
    setPaidReveal(undefined);
  }, [tab, state.draft]);
  async function buyCase(request: Parameters<typeof onBuyCase>[0]) {
    const epoch = ++paidRevealEpoch.current;
    const pending = alphaPresentation ? paidChestRevealRequest(state, request, request.kind==='sport'&&(request.mergeTarget??request.upgradeTarget)?archiveModel((request.mergeTarget??request.upgradeTarget)!).tier:tier) : undefined;
    setPaidReveal(undefined);
    if (await onBuyCase(request,request.kind==='sport'&&(request.mergeTarget||request.upgradeTarget)?state.archive?.revision:undefined) === true && epoch === paidRevealEpoch.current && pending) {
      setPaidReveal(pending);
      // A Workshop purchase has the same committed receipt as one in Cases.
      // Move the existing sheet only AFTER the existing authority confirms.
      if (courtNoir) bringTool(casesRef.current);
    }
  }

  const canOpenTarget=(id:ModelId)=>Boolean(archive?.upgradeTargetV1 && !gearReturn && !gearMatch &&
    !disabled && !state.draft && !state.tour?.active && !equipInFlight.current && upgradeTargetEligible(archive,id,archiveModel(id).tier));
  function openUpgradeTarget(id:ModelId) {
    if(!canOpenTarget(id))return;
    setSelectedUpgradeTarget(id);
    setWorkshopTab('target');
    bringTool(wardrobeTargetRef.current);
    openIfDetails(wardrobeTargetRef.current);
    requestAnimationFrame(()=>{
      const control=wardrobeTargetRef.current?.querySelector<HTMLElement>('[data-testid="cn-target-identity"], [data-testid="upgrade-target-select"], [data-testid="upgrade-target-locked"]');
      control?.scrollIntoView({block:'center',behavior:'instant'});
      control?.focus({preventScroll:true});
    });
  }
  function reviewOwnedItem(id:ModelId,opener:HTMLButtonElement) {
    const pickedSlot=archiveModel(id).slot;
    if(disabled || equipInFlight.current || state.draft || !owned.includes(id) || equipped[pickedSlot]===id ||
      (gearMatch && archiveModel(gearMatch.model).slot!==pickedSlot))return;
    collectionOpener.current=opener;
    closeSheets();
    if(compareId===id && collectionReview===id) { focusComparison(comparePanel.current); return; }
    setSlot(pickedSlot);
    setCompareId(id);
    setCollectionReview(id);
  }
  useLayoutEffect(()=>{
    // Career World: the receipt waits in the Cases sheet, wherever the case was bought.
    if(!paidReveal || (!gearTiles && (paidReveal.request.kind!=='sport' || !paidReveal.request.upgradeTarget)) || !isPaidChestRevealFresh(state,paidReveal,lastBought))return;
    const receipt=casesRef.current?.querySelector<HTMLElement>('[data-testid="wx-case-receipt"]');
    bringTool(receipt);
    receipt?.scrollIntoView({block:'start',behavior:'instant'});
    receipt?.focus({preventScroll:true});
  },[paidReveal,lastBought]);
  const mastery = archive?.equipmentMastery === 1 ? archive : undefined;
  const collectionMastery = useCollectionMastery();
  // The drawer can browse only opened receipts. Never pass this display ledger to buy/equip.
  const seenCases = archive && sealedCases?.length ? archive.cases.filter(c => !sealedCases.includes(c)) : archive?.cases;
  const copies = mastery ? (mastery.manualMergeV1?claimedMasteryCopies(mastery):masteryCopies(seenCases ?? mastery.cases)) : undefined;
  const readyUpgrades=visibleManualMergeCount(archive,seenCases);
  const styleArchive = alphaPresentation && mastery?.outfitStyles === 1 ? mastery : undefined;
  const wornStyle = styleArchive ? activeAlphaOutfitStyle(styleArchive) : undefined;
  const styleBonus = wornStyle ? outfitStyleLiveBonus(styleArchive) : undefined;
  const ordinaryWardrobe = (premiumWardrobe || mastery?.rarityOverlapV1===1) && kit && Boolean(mastery);
  const wornBonus = kit && archive && (alphaPresentation || ordinaryWardrobe)
    ? ordinaryWardrobe ? ordinaryKitBonus(archive, equipped) : archiveBonus(equipped) : undefined;
  const choicePriority = (id: ModelId) => {
    const v = compareToEquipped(equipped, id, mastery).verdict;
    return {equipped:0,starter:1,upgrade:1,mixed:2,equal:3,weaker:4}[v];
  };

  const slotItems = owned
    .map(id => archiveModel(id))
    .filter(m => m.slot === slot)
    .sort((a, b) => (ordinaryWardrobe ? choicePriority(a.id) - choicePriority(b.id) : 0) || b.tier - a.tier || bonusSum(b.id) - bonusSum(a.id));

  const alternatives = slotItems.filter(item => item.id !== equippedId).length;
  function compareOwnedFromCard(keyboard:boolean) {
    const options=slotItems.filter(item=>item.id!==equippedId);
    if(!options.length)return;
    clearCollectionReview();
    if(options.length===1){
      const id=options[0]!.id;
      if(compareId===id)comparePanel.current?.scrollIntoView({block:'nearest',behavior:'instant'});
      else setCompareId(id);
      if(keyboard)requestAnimationFrame(()=>comparePanel.current?.querySelector<HTMLButtonElement>('button[data-testid^="wx-equip-"]')?.focus({preventScroll:true}));
    } else {
      setCompareId(undefined);
      requestAnimationFrame(()=>{const first=detailRef.current?.querySelector<HTMLButtonElement>('.cw-gear .cw-gear-tile');first?.scrollIntoView({block:'center',behavior:'instant'});if(keyboard)first?.focus({preventScroll:true});});
    }
  }

  const slotArt = (s: ArchiveSlot, id?: ModelId) =>
    kit ? { src: undefined, pilotPixelArt: Boolean(kitSource({ slot: s, id })) } :
    isX3 ? resolveX3EquipmentSlotArt(s, id) : { src: resolveEquipmentSlotArt(s, id), pilotPixelArt: false };

  // Reuse the same attainable-upgrade verdict as the wardrobe slot marker.
  // `state` is the visible (veiled) inventory, so unopened case items never
  // appear here. Count empty equipment slots, not item copies.
  const ownedUpgradeForSlot = (s: ArchiveSlot) => owned.some(model => {
    if (archiveModel(model).slot !== s || model === equipped[s]) return false;
    if (mastery && !createKitFitting(state,{[s]:model},'ordinary-collection')) return false;
    const verdict = compareToEquipped(equipped, model, mastery).verdict;
    return verdict === 'starter' || verdict === 'upgrade';
  });
  const fitReadySlots = courtNoir && !ru && clubhouse && playtest && !disabled && !state.draft && !state.tour?.active &&
    !state.trialPartner && !state.sportResearch && state.cleared < 3
    ? ARCHIVE_SLOTS.filter(s=>!equipped[s] && ownedUpgradeForSlot(s)).length : 0;
  const worldFirst = clubhouse && road7ExperienceEnabled();
  const slotTile = (s: ArchiveSlot) => {
    const id = equipped[s];
    const grade = id ? archiveModel(id).grade : undefined;
    const wornLevel = (alphaPresentation || premiumWardrobe) && kit && id && copies ? (ru ? MASTERY_ROMAN[masteryLevel(copies.get(id) ?? 0) - 1] : String(masteryLevel(copies.get(id) ?? 0))) : undefined;
    const glanceCard = courtNoir && !ru && gearTiles && kit && Boolean(copies);
    const manualCopy=id&&mastery?.manualMergeV1?manualMergeProgress(mastery,id,seenCases??mastery.cases):undefined;
    const copyCount = manualCopy?manualCopy.copies:id && copies ? copies.get(id) ?? 0 : undefined;
    const copyLevel = manualCopy?.level??(copyCount === undefined ? undefined : masteryLevel(copyCount));
    const copyNext = manualCopy?(manualCopy.level===5?undefined:manualCopy.next):copyLevel === undefined || copyLevel === 5 ? undefined : EQUIPMENT_MASTERY_THRESHOLDS[copyLevel];
    const copyLabel = copyCount === undefined ? undefined : copyNext === undefined ? 'Maximum level' : `${copyCount}/${copyNext} exact copies`;
    const art = slotArt(s, id);
    const hasOwnedUpgrade = Boolean(clubhouse && kit && !disabled && !state.draft && !state.tour?.active && ownedUpgradeForSlot(s));
    const upgradeLabel = mastery
      ? t('Owned ordinary Live upgrade available', 'Есть улучшение для обычного Live')
      : t('Owned upgrade available', 'Есть улучшение в коллекции');
    return (
      <button
        key={s}
        type="button"
        className={`x2-slot ${grade ? `x2-r-${grade}` : ''} ${slot === s ? 'is-selected' : ''} ${art.pilotPixelArt ? 'is-pixel-icon' : ''}`}
        data-testid={`wx-slot-${s}`}
        ref={gearFocusRecovery && slot === s ? activeSlotButton : undefined}
        style={convergence ? {minHeight:44,minWidth:44} : undefined}
        data-equipped-model={id ?? 'starter'}
        data-cn-slot-card={glanceCard || undefined}
        data-owned-upgrade={hasOwnedUpgrade || undefined}
        data-mm-ready={manualCopy?.ready || undefined}
        data-pilot-icon={art.pilotPixelArt ? 'yes' : undefined}
        aria-pressed={slot === s}
        aria-label={`${SLOT[lang][s]}: ${id ? archiveModelName(t, id) : t('starter', 'стартовый')}${wornLevel ? ' · ' + t('Level', 'Уровень') + ' ' + wornLevel : ''}${glanceCard && copyLabel ? ' · ' + copyLabel : ''}${hasOwnedUpgrade ? ' · ' + upgradeLabel : ''}`}
        onClick={() => {
          setSlot(s);
          setCompareId(undefined);
          clearCollectionReview();
          if (beta) requestAnimationFrame(() => {
            const detail = detailRef.current;
            const choice = detail?.querySelector('.x2-item:not(.is-on)');
            (choice ?? detail)?.scrollIntoView({block:'nearest'});
          });
        }}
      >
        {wornLevel && (glanceCard || wornLevel !== 'I' && wornLevel !== '1') && <span className="rx-slot-lv-pill x2-num" aria-hidden="true">{glanceCard ? `Lv${wornLevel}` : wornLevel}</span>}
        {kit && id && <span className="alpha-slot-tier" aria-hidden="true">{t('T', 'У')}{archiveModel(id).tier}</span>}
        {kit ? worldFirst && id ? <span className="wf-slot-art" data-testid={`wf-worn-art-${s}`}><CollectionItemArt id={id} compact /></span> : <KitIcon slot={s} id={id} /> : <img src={art.src} alt="" aria-hidden="true" />}
        {hasOwnedUpgrade && <span className="collection-owned-upgrade" aria-hidden="true">▲</span>}
        {kit && id && <Check className="x6-worn" size={13} aria-hidden="true" />}
        {glanceCard ? <span className="cn-slot-caption">
          <span className="x2-slot-name">{s==='wristband'?'Band':SLOT[lang][s]}</span>
          {id && copyCount !== undefined ? <span className="cn-slot-copy" data-cn-copy-progress={copyNext === undefined ? 'max' : `${copyCount}/${copyNext}`} aria-hidden="true">{copyNext === undefined ? 'MAX' : `${copyCount}/${copyNext}`}</span> : <span className="cn-slot-starter" aria-hidden="true">Starter</span>}
        </span> : <span className="x2-slot-name">{SLOT[lang][s]}</span>}
        {convergence && <span className="x2-small" data-testid={`wx-owned-${s}`}
          hidden={premiumAthlete && !owned.some(m => archiveModel(m).slot === s)}>{gearTiles ? `×${owned.filter(m => archiveModel(m).slot === s).length}` : <>{owned.filter(m => archiveModel(m).slot === s).length} {t('owned', 'есть')}</>}</span>}
        {!premiumWardrobe && <span className={`x2-slot-flag ${visible(s) ? 'is-visible' : ''}`}>{visible(s) ? t('COURT', 'КОРТ') : t('STATS', 'СТАТЫ')}</span>}
      </button>
    );
  };

  const program = state.development?.home;
  const activeCoach = state.development?.coach;
  const offerPausedCoach = clubhouse && training && !disabled && !earthActive && onCoachPausedHome;
  const focusExistingDrill = (selected: PrimaryAxisId) => {
    setAxis(selected);
    athleteView.current?.querySelector<HTMLElement>(`[data-testid="wx-axis-${selected}"]`)?.focus();
  };
  const creditedAxis = clubhouse && training && !disabled && !state.draft &&
    !state.training && !program && !activeCoach && !earthActive && drillReceipt?.axis !== 'endurance'
    ? drillReceipt?.axis : undefined;
  const creditedProgress = creditedAxis && perm[creditedAxis] < DEVELOPMENT_CAP
    ? effortProgress(state, creditedAxis, curve) : undefined;
  const creditedContinuation = creditedAxis && creditedProgress && creditedProgress.goal > creditedProgress.effort
    ? {remaining: creditedProgress.goal - creditedProgress.effort, open: () => focusExistingDrill(creditedAxis)}
    : undefined;
  const visibleDrillClock = (drill: NonNullable<typeof program>) => {
    const clock = trainingClock(state, drill, t);
    if (!clubhouse || (!drill.paused && !state.draft && !(drill === program && activeCoach))) return clock;
    const seconds = Math.ceil(drill.remainingMs / 1000);
    return `${clock} · ${t(`${seconds}s left`, `осталось ${seconds} с`)}`;
  };
  const completion = program ? program.effort + (curve?.bonus(program, 'home') ?? 0) : 0;
  const currentPartner = Object.hasOwn(PARTNERS_CATALOG, state.athlete.selectedPartnerId)
    ? PARTNERS_CATALOG[state.athlete.selectedPartnerId] : undefined;
  const partnerNow = curve && truthUi && pairing && (!clubhouse || currentPartner)
    ? getPartnerGrowth(state.athlete, state.athlete.selectedPartnerId) : undefined;

  const lastQuickDrill = clubhouse && training && axis !== 'control' && curve && !disabled && !earthActive &&
    !state.development?.home && !state.development?.coach && !state.training && state.athlete.axes.control < DEVELOPMENT_CAP
    ? quickLobTrainingChoice(state, latestSetCredit) : undefined;

  const everyTab: readonly X2AthleteTab[] = talentWorkbench
    ? ['equipment', 'training', 'talents', 'partner']
    : ['equipment', 'training', 'partner'];
  const subTabs = sectionOpen ? everyTab.filter(k => k === tab || k === 'training' || sectionOpen(k === 'equipment' ? 'gear' : k)) : everyTab;

  const panelSpacing = training || kit ? 7 : 12;
  const wardrobeDisclosure = (label:string, contents:ReactNode, ref?: React.Ref<HTMLDetailsElement>) =>
    premiumWardrobe && !gearReturn && !gearMatch ? <details className="pv-wardrobe-disclosure" ref={ref}>
      <summary>{label}</summary><div className="pv-wardrobe-disclosure-body">{contents}</div>
    </details> : contents;


  const playingProfile = (hideCadence = courtNoir && !ru && training) => clubhouse && convergence && detailedKitTotals && convergenceGearRanks && <AthletePlayingProfile
        state={state} ranks={convergenceGearRanks} ru={ru} t={t} rpg={playingRpg} compact={alphaPresentation} hideCadence={hideCadence}
        openAttributes={!disabled && progressionPanel ? () => {
          if (tab === 'training' || skillWebDestination) openAttributes();
          else {
            attributesRequested.current = true;
            onTab('training');
          }
        } : undefined}
        openTalents={!disabled && talentWorkbench && tab !== 'talents' ? () => onTab('talents') : undefined}
        openTraining={tab !== 'training' ? () => onTab('training') : undefined}
        openPartner={tab !== 'partner' ? () => onTab('partner') : undefined}
        openGear={tab !== 'equipment' ? () => onTab('equipment') : undefined} />;
  const athleteProfileCard = playingProfile();
  const athleteMatchCard = developmentMatch && !disabled && !state.draft && !state.training && !state.development?.home &&
        !state.development?.coach && !earthActive && !pairing && !gearReturn && !(training && drillReceipt && (trainingMatch || creditedContinuation)) &&
        <div className="x2-row">
          <small>{developmentMatch.rival}</small>
          <button type="button" className="x2-btn is-small is-quiet" style={{minHeight:44}}
            data-testid="athlete-match-setup" disabled={premiumWardrobe && kit && equipAttempt?.phase === 'saving'}
            onClick={event => { if (!premiumWardrobe || !kit || !equipInFlight.current) developmentMatch.open(event.detail === 0); }}>
            {developmentMatch.mode === 'quick' ? t('Quick set setup', 'Подготовка к быстрому сету') : t('Match setup', 'Подготовка к матчу')}
          </button>
        </div>;
  const freeSp = !disabled && !state.draft && playingRpg ? availableSp(playingRpg) : 0;
  const attributesTool = progressionPanel && (door('attributes') || freeSp > 0) && (skillWebDestination
    ? <button type="button" data-testid="cw-skill-web-shortcut" aria-label={`Open Skill Web${freeSp > 0 ? `, ${freeSp} skill ${freeSp === 1 ? 'point' : 'points'} available` : ''}`} onClick={openAttributes}><i><Sparkles size={22} aria-hidden="true" /></i><span>Skill Web</span>{freeSp>0&&<em>+{freeSp}</em>}</button>
    : <Tool id="cw-tool-attributes" label={courtNoir && !ru && freeSp > 0 ? 'Spend points' : 'Attributes'} title="Attributes" icon={SlidersHorizontal} badge={freeSp > 0 ? `+${freeSp}` : undefined} hint={freeSp > 0 ? `${freeSp} to invest` : undefined}><NoirDevelopment.Provider value={courtNoir && !ru}>{progressionPanel}</NoirDevelopment.Provider></Tool>);
  const ordinaryTree = !skillWebDestination && tab === 'talents' && playingRpg?.techniqueProfileV1 === 'ordinary-techniques-v1';
  const noirDevelop = courtNoir && !ru;
  /** Living Home training: the four attributes and what they do on court are the first thing on the page, and the one way into them. */
  const athleteStrip = noirDevelop && training && livingTraining && playingRpg && progressionPanel && (door('attributes') || freeSp > 0)
    ? attributeReadout(state, playingRpg) : undefined;
  const journey = playtest && convergence && training && !livingTraining && <DevelopmentJourney state={state} t={t} ru={ru} curve={curve} noir={noirDevelop}
    onTrain={disabled || earthActive || state.draft || state.tour?.active || state.training || !state.development || state.development.home || state.development.coach ? undefined : axis => onTrainAxis(axis, false)}/>;
  const plan = playtest && convergence && training && (careerBuildCard || (onBuildChoice && <BuildChoiceCard choice={buildChoice} onChoose={onBuildChoice} ru={ru} t={t}
    onTrain={disabled || earthActive || state.draft || state.tour?.active || state.training || !state.development || state.development.home || state.development.coach || (buildChoice && state.athlete.axes[buildChoice] >= DEVELOPMENT_CAP) ? undefined : axis => onTrainAxis(axis, false)}
    onGear={buildChoice && onConfirmKitFitting && focusKitFitting(state, buildChoice) ? () => onTab('equipment') : undefined}/>));
  const trainingContext = <>{journey}{plan}</>;
  // Both plan providers are deliberately withheld during an active Arena tour.
  // Keep the Goals tool only when its sheet actually has content in this layout.
  const trainingGoalsAvailable = Boolean(plan || journey || (noirDevelop ? state.development?.home : courtNoir && !elementFirst && elementTraining));
  const specialization = training && clubhouse && playingRpg?.techniqueProfileV1 === 'ordinary-techniques-v1' && <AthleteSpecializationCard rpg={playingRpg} delta={state} ru={ru} t={t} />;
  const trainingIdentity = noirDevelop && training ? <div className="r8-identity">
    <div className="r8-profile-heading road14-profile-identity"><HeroFace alt="" width={54} height={54}/><div><strong>{displayName || state.athlete.athleteName}</strong>{athleteProfileCard && playingRpg && <SavedAthleteCadence rpg={playingRpg} t={t} state={state}/>}</div></div>
    {specialization}{talentWorkbench && subTabs.includes('talents') && <button type="button" className="x2-btn cn-primary r9-profile-cta" data-testid="r9-profile-techniques" onClick={()=>{closeSheets();onTab('talents');}}>Manage techniques</button>}{displayNameEditor && <details className="r8-fold"><summary>Name &amp; appearance</summary>{displayNameEditor}</details>}</div>
    : <>{training && displayNameEditor}{specialization}</>;
  /** Career World keeps the page for the choice at hand: everything else is a round picture that opens a sheet. */
  const clubPosterStyle = { '--club-poster-bg': `url("/assets/career-art/stages/stage-club-${Math.min(3,state.cleared)}.webp")` } as CSSProperties;
  const posterExtra = <>{talentWorkbench && subTabs.includes('talents') && tab!=='talents' && <button type="button" className="x2-btn is-quiet" data-testid="r9-profile-techniques" onClick={()=>{closeSheets();onTab('talents');}}>Manage techniques</button>}
    {displayNameEditor && <details className="r8-fold"><summary>Name &amp; appearance</summary>{displayNameEditor}</details>}
    {state.archive?.rarityPoolV1 !== 7 && playingProfile(true)}</>;
  const posterProfile = noirDevelop && playingRpg && (training || athleteProfileCard) ? <div className="cn-club-profile">
    <section className="cn-profile-poster" data-testid="cn-profile-poster" style={clubPosterStyle}>
      <HeroFace full alt="" className="cn-profile-poster-face" width={160} height={160}/>
      <div className="cn-profile-poster-info"><strong>{displayName || state.athlete.athleteName}</strong>
        <span data-testid="cn-profile-archetype">{deriveAthleteArchetype(playingRpg,false).title}</span>
        <SavedAthleteCadence rpg={playingRpg} t={t} state={state}/>
        {equipped.racket && <small className="cn-profile-racket" aria-label={archiveModelName(t,equipped.racket,true)}><CollectionItemArt id={equipped.racket} compact/> <span>{archiveShortName(t,equipped.racket).join(' ')}</span></small>}
      </div>
    </section>
    <button type="button" className="x2-cta is-block cn-profile-primary" data-testid="cn-profile-primary" onClick={()=>{
      closeSheets();
      if(freeSp>0 && progressionPanel){if(tab==='training'||skillWebDestination)openAttributes();else{attributesRequested.current=true;onTab('training');}}
      else if(tab!=='training')onTab('training');
    }}>{freeSp>0 && progressionPanel ? `Review ${freeSp} skill ${freeSp===1?'point':'points'}` : 'Back to training'}</button>
    {playingRpg.techniqueProfileV1==='ordinary-techniques-v1' ? <AthleteSpecializationCard rpg={playingRpg} delta={state} ru={false} t={t} poster posterDetails={posterExtra}/> : <details className="r8-fold"><summary>Profile details</summary>{posterExtra}</details>}
    {state.archive?.rarityPoolV1 === 7 && playingProfile(true)}
  </div> : undefined;
  const profileTool = () => (athleteProfileCard || training) && <Tool id="cw-tool-profile" label="Profile" title="Athlete profile" icon={IdCard}><NoirDevelopment.Provider value={noirDevelop}>{posterProfile ?? <>{trainingIdentity}{athleteProfileCard}</>}</NoirDevelopment.Provider></Tool>;
  const unfoldContext = (node: HTMLDetailsElement) => {
    if (!node.open) return;
    for (const fold of node.querySelectorAll<HTMLDetailsElement>(':scope > div > details')) fold.open = true;
  };
  const profileDetail = (athleteProfileCard || training) && <details className="cn-athlete-fold" onToggle={event => { if (event.target === event.currentTarget) unfoldContext(event.currentTarget); }}><summary data-testid="cw-tool-profile"><IdCard size={19} aria-hidden="true" />Profile</summary><div><NoirDevelopment.Provider value={noirDevelop}>{trainingIdentity}{athleteProfileCard}</NoirDevelopment.Provider></div></details>;
  const attributesDetail = progressionPanel && <details className="cn-athlete-fold" onToggle={event => { if (event.target === event.currentTarget) unfoldContext(event.currentTarget); }}><summary data-testid="cw-tool-attributes"><SlidersHorizontal size={19} aria-hidden="true" />Attributes{freeSp > 0 && <b>+{freeSp}</b>}</summary><div><NoirDevelopment.Provider value={noirDevelop}>{progressionPanel}</NoirDevelopment.Provider></div></details>;
  const locker = kit && gearTiles && courtNoir && !ru && !gearReturn && !gearMatch;
  const lockerItem = locker && (() => {
    const model=equippedId?archiveModel(equippedId):undefined;
    const singleAlternative=alternatives===1?slotItems.find(item=>item.id!==equippedId):undefined;
    const count=equippedId&&copies?copies.get(equippedId)??0:undefined;
    const level=count===undefined?undefined:masteryLevel(count);
    const next=level===undefined||level===5?undefined:EQUIPMENT_MASTERY_THRESHOLDS[level];
    const manualQuote=equippedId&&mastery?.manualMergeV1?manualMergeProgress(mastery,equippedId,seenCases??mastery.cases):undefined;
    const copiesAction=Boolean(equippedId&&canOpenTarget(equippedId));
    const setHave=model&&archive?ARCHIVE_SLOTS.filter(s=>archive.owned.some(id=>archiveFamilyId(id)===`${model.tier}:${s}:${model.grade}`)).length:undefined;
    return <section className="cn-locker-selection" data-testid="cn-locker-selection">
      <div className="cn-locker-item-name"><strong>{equippedId?archiveShortName(t,equippedId).join(' '):`Starter ${SLOT.en[slot]}`}</strong>
        <span>{model?`${SLOT.en[slot]} · T${model.tier} · ${archiveRarityName(t,model.grade)}`:'No item bonus yet'}</span></div>
      {manualQuote&&mastery&&equippedId&&<ManualMergeClaimPanel compact key={equippedId} archive={mastery} id={equippedId} visibleCases={seenCases??mastery.cases} claim={onClaimManualMerge} disabled={disabled||Boolean(state.draft)||Boolean(state.tour?.active)}/>}
      {!manualQuote&&level!==undefined&&<div className="cn-locker-copy" data-testid="pv-wardrobe-merge">
        <strong>Level {level}</strong><span>{next===undefined?'Maximum level':`${count}/${next} copies to Level ${level+1}`}</span>
        {next!==undefined&&<progress className="cn-merge-progress" data-testid="cn-merge-progress" aria-label="Copies toward the next item level" value={Math.min(count??0,next)} max={next}/>}
      </div>}
      <div className="cn-locker-actions">
        {manualQuote?.ready ? null : alternatives>0 ? <button type="button" className="x2-cta is-block" data-testid="cn-compare-owned" aria-label={`Compare ${alternatives} owned ${alternatives===1?'option':'options'} for ${SLOT.en[slot]}`} onClick={e=>compareOwnedFromCard(e.detail===0)}>{singleAlternative?<span className="cn-locker-one-option" data-testid="cn-locker-one-option">
            <CollectionItemArt id={singleAlternative.id} compact/><span><strong>Compare</strong><small>{archiveShortName(t,singleAlternative.id).join(' ')}</small></span>
          </span>:<>Compare {alternatives} owned</>}</button>
          : equippedId&&copiesAction?<button type="button" className="x2-cta is-block" data-testid="wx-gear-upgrade-target" data-model={equippedId} onClick={()=>openUpgradeTarget(equippedId)}>Find copies</button>
          : !model?<button type="button" className="x2-cta is-block" data-testid="cn-starter-open-cases" onClick={()=>{bringTool(casesRef.current);casesRef.current?.focus({preventScroll:true});}}>Find gear</button>
          : <span className="cn-locker-status">{level===5?'Maximum level':'Equipped'}</span>}
        {model&&setHave!==undefined&&<button type="button" className="cn-locker-set" data-testid="cn-set-progress" aria-haspopup="dialog" aria-label={`View ${archiveSeriesName(t,model.tier)} ${archiveRarityName(t,model.grade)} collection, ${setHave} of 6 slots`} onClick={e=>{
          setSeriesTarget({tier:model.tier,grade:model.grade,keyboard:e.detail===0});bringTool(wardrobeCollectionRef.current);
        }}><strong>{archiveSeriesName(t,model.tier)} · {archiveRarityName(t,model.grade)}</strong><span>{setHave}/6 slots <ChevronDown size={14} aria-hidden="true"/></span></button>}
      </div>
    </section>;
  })();
  const lockerItemDetails = locker && <details className="cn-locker-item-details" data-testid="cn-locker-item-details"><summary>Item details</summary>
    <EquippedKitSpotlight slot={slot} id={equippedId} ru={ru} t={t} mode={coverage.find(report=>report.channel===slot)?.renderMode} compact/>
    {equippedId&&alternatives>0&&canOpenTarget(equippedId)&&<button type="button" className="x2-btn is-quiet" data-testid="wx-gear-upgrade-target" data-model={equippedId} onClick={()=>openUpgradeTarget(equippedId)}>Find copies</button>}
  </details>;
  /** What is worn in the chosen slot. Career World shows the other choices first: the worn item is already on the figure above. */
  const wornItem = <>
            {experience && kit ? <EquippedKitSpotlight slot={slot} id={equippedId} ru={ru} t={t}
              mode={coverage.find(report => report.channel === slot)?.renderMode} compact={courtNoir&&!ru} compareCount={alternatives} onCompare={compareOwnedFromCard}
              onOpenCases={courtNoir && !ru && !equippedId ? () => { bringTool(casesRef.current); casesRef.current?.focus({ preventScroll: true }); } : undefined} /> : <div className="club-worn-item">
              <span className="x2-eyebrow">{SLOT[lang][slot]} · {t('equipped', 'надето')}</span>
              <h3 className="x2-h3 x2-rarity" style={{ marginTop: 4 }}>
                {equippedId ? archiveModelName(t, equippedId, true) : t('Starter kit', 'Стартовый комплект')}
              </h3>
              <p className="x2-small" style={{ marginTop: 4 }} data-testid="wx-slot-honesty">
                {experience ? (visible(slot) ? t('Changes court appearance','Виден на корте') : t('Stats only','Только характеристики')) : <>

                {visible(slot)
                  ? t(`On court: ${onCourt(slot) ?? 'starter look'}.`, `На корте: ${onCourt(slot) ?? 'стартовый вид'}.`)
                  : t('Stats only: this slot is not drawn on court yet.', 'Только характеристики: на корте этот слот пока не рисуется.')}
                {' '}
                {kit && equippedId && <b className="x6-bonus">{DELTA_AXES.filter(a => archiveModel(equippedId).bonus[a] > 0)
                  .map(a => `+${gearValue(archiveModel(equippedId).bonus[a])} ${AXIS_SHORT[lang][a]}`).join(' · ')}</b>}
                {kit ? (!slotArt(slot, equippedId).pilotPixelArt && t('Slot icon', 'Значок слота')) : slotArt(slot, equippedId).pilotPixelArt
                  ? t('Card art matches this item.', 'Картинка соответствует предмету.')
                  : t('Card art shows the slot type.', 'Картинка показывает тип слота.') }</>}
              </p>
            </div>}

            {!locker&&premiumWardrobe&&kit&&equippedId&&mastery?.manualMergeV1&&<ManualMergeClaimPanel key={equippedId} archive={mastery} id={equippedId} visibleCases={seenCases??mastery.cases} claim={onClaimManualMerge} disabled={disabled||Boolean(state.draft)||Boolean(state.tour?.active)}/>}
            {premiumWardrobe && kit && equippedId && copies && !mastery?.manualMergeV1 && (() => {
              const count=copies.get(equippedId)??0, level=masteryLevel(count), next=level === 5 ? undefined : EQUIPMENT_MASTERY_THRESHOLDS[level];
              const wornRate = !ru && !courtNoir && level > 1 && mastery ? masteryItemRate(mastery, equippedId, count) : 0;
              const MergeReadout = courtNoir ? 'div' : 'p';
              const model = archiveModel(equippedId);
              const setHave = courtNoir && !ru && archive
                ? ARCHIVE_SLOTS.filter(s => archive.owned.some(id => archiveFamilyId(id) === `${model.tier}:${s}:${model.grade}`)).length
                : undefined;
              const setTitle = `${archiveSeriesName(t, model.tier)} ${archiveRarityName(t, model.grade)} collection`;
              const mergeBlock = <MergeReadout className="pv-wardrobe-merge" data-testid="pv-wardrobe-merge">
                <strong>{ru ? (careerWorldPage() ? 'Слияние ' : 'Merge ') + MASTERY_ROMAN[level-1] : 'Level ' + level}{wornRate > 0 ? ` · +${displayMasteryRate(wornRate, false)}%` : ''}</strong>
                <span>{next === undefined ? t('Maximum level','Максимальный уровень') :
                  t(`${count}/${next} copies to Level ${Math.min(level+1,5)}`, `${count}/${next} копий до ${MASTERY_ROMAN[Math.min(level,4)]}`)}</span>
                {courtNoir && next !== undefined && <progress className="cn-merge-progress" data-testid="cn-merge-progress" aria-label="Copies toward the next item level" value={Math.min(count,next)} max={next} />}
              </MergeReadout>;
              if (courtNoir && !ru && setHave !== undefined) {
                return <div className="cn-item-progress-grid">
                  {canOpenTarget(equippedId) ? <button type="button" className="cn-copies-action" data-testid="wx-gear-upgrade-target" data-model={equippedId}
                    aria-label={`Find copies of ${archiveModelName(t,equippedId,true)} · ${count}/${next}`} onClick={()=>openUpgradeTarget(equippedId)}>
                    <span className="cn-copy-head"><strong>Level {level}</strong><span className="cn-progress-action-text">Find copies</span></span>
                    <span>{next === undefined ? 'Maximum level' : `${count}/${next} copies to Level ${Math.min(level+1,5)}`}</span>
                    {next !== undefined && <progress className="cn-merge-progress" data-testid="cn-merge-progress" aria-label="Copies toward the next item level" value={Math.min(count,next)} max={next} />}
                  </button> : mergeBlock}
                  <button type="button" className="cn-set-progress" data-testid="cn-set-progress" aria-haspopup="dialog" aria-label={`View ${setTitle}, ${setHave} of 6 slots`} onClick={event=>{
                    setSeriesTarget({tier:model.tier,grade:model.grade,keyboard:event.detail===0});
                    bringTool(wardrobeCollectionRef.current);
                  }}>
                    <strong>{archiveSeriesName(t,model.tier)} · {archiveRarityName(t,model.grade)}</strong>
                    <span className="x2-num">{setHave}/6 slots</span>
                    <progress className="cn-set-bar" aria-label={`${setTitle} completion`} value={setHave} max={6} />
                  </button>
                </div>;
              }
              return mergeBlock;
            })()}
            {equippedId && !(courtNoir && !ru && copies) && canOpenTarget(equippedId) && <button type="button" className="x2-btn is-small is-quiet" style={{minHeight:44}}
              data-testid="wx-gear-upgrade-target" data-model={equippedId} onClick={()=>openUpgradeTarget(equippedId)}>
              {t('Upgrade this item','Улучшить этот предмет')}
            </button>}
  </>;
  const fittingPanel = onConfirmKitFitting && <KitFittingPanel state={state} disabled={disabled || equipAttempt?.phase === 'saving'} ru={ru} t={t}
              courtNoir={courtNoir && !ru} embedded={courtNoir && !ru && gearTiles} explainUnavailable={gearTiles} target={developmentMatch} presetNamespace={developmentMatch?.mode === 'live' ? ownedKitPresetNamespace : undefined} confirm={onConfirmKitFitting} preferAxis={preferKitAxis ?? buildChoice}
              effect={careerWorldPage() ? kit => <KitEffect state={state} rpg={playingRpg} kit={kit} ru={ru} t={t} compactDecision={courtNoir&&!ru&&gearTiles} decisionPart={courtNoir&&!ru&&gearTiles?'glance':'all'} /> : undefined}
              effectDetails={careerWorldPage()&&courtNoir&&!ru&&gearTiles ? kit=><KitEffect state={state} rpg={playingRpg} kit={kit} ru={ru} t={t} compactDecision decisionPart="details"/> : undefined} />;
  const duplicatePanel = <DuplicateFocusPanel state={state} t={t} disabled={disabled} buy={id=>void buyCase({kind:'sport',mergeTarget:id})}/>;
  const targetPanel = <UpgradeTargetPanel openedCases={seenCases} courtNoir={courtNoir && !ru} state={state} t={t} ru={ru} disabled={disabled||equipAttempt?.phase==='saving'} picked={selectedUpgradeTarget}
            onPick={setSelectedUpgradeTarget} reviewFit={clubhouse&&convergence&&onConfirmKitFitting?reviewOwnedItem:undefined}
            buy={id=>void buyCase({kind:'sport',upgradeTarget:id})}/>;
  const collectionPanel = <CollectionPanel readyRequest={readyRequest} onReadyRequestApplied={()=>setReadyRequest(0)} onClaimManualMerge={onClaimManualMerge} openedCases={seenCases} living reveal courtNoir={courtNoir} initialOpen={courtNoir} receiptTarget={receiptTarget} onReceiptTargetApplied={()=>setReceiptTarget(undefined)} seriesTarget={seriesTarget} onSeriesTargetApplied={()=>setSeriesTarget(undefined)} recordedHistory={clubhouse} state={state} ru={ru} t={t} disabled={disabled} onEquip={onEquip}
            openPastSeriesCase={!gearReturn && clubhouse && convergence ? onOpenPastSeriesCase : undefined}
            onCommission={!gearReturn && clubhouse && convergence ? onCommission : undefined}
            onFitCollection={!gearReturn && !gearMatch && clubhouse && convergence && !equipInFlight.current &&
              equipAttempt?.phase !== 'saving' ? onConfirmKitFitting : undefined}
            reviewSlot={gearMatch ? archiveModel(gearMatch.model).slot : undefined}
            onReviewOwned={clubhouse&&convergence?reviewOwnedItem:undefined}
            onUpgradeTarget={archive?.upgradeTargetV1&&!gearReturn&&!gearMatch?(id)=>openUpgradeTarget(id):undefined}
            onSeeCases={convergence ? () => {
              const panel = casesRef.current;
              if (courtNoir) bringTool(panel);
              panel?.focus({preventScroll:true});
              panel?.scrollIntoView({block:'nearest'});
            } : undefined} />;
  const casualCase=Boolean(courtNoir&&!ru&&gearTiles&&mastery);
  const caseDescription=[casualCase?'cn-case-contents-note':curve?'inc2-case-note':undefined,caseReserve?'inc2-case-reserve':undefined].filter(Boolean).join(' ')||undefined;
  const casesPanel = <section className="x2-card" data-court-noir-shop={courtNoir || undefined} data-testid="wx-cases" ref={casesRef} tabIndex={-1}
            aria-label={t('Equipment cases', 'Кейсы снаряжения')}>
            {courtNoir ? <CaseShopHero tier={tier} series={archiveSeriesName(t,tier)} pp={pp} price={sportCost} casual={casualCase} showPrice/> : <>
            <div className="x2-split">
              <div>
                <span className="x2-eyebrow">{t('Equipment cases', 'Кейсы снаряжения')}</span>
                <span className="x2-muted x2-num">{gearTiles ? `${pp % 1 === 0 ? pp : pp.toFixed(1)} / ${sportCost} PP` : <>{t('Balance', 'Баланс')}: {pp % 1 === 0 ? pp : pp.toFixed(1)} PP</>}</span>
              </div>
              {clubhouse && road7ExperienceEnabled() ? (() => {
                const chestGrade: VisualWorldGrade = tier >= 4 ? 'legendary' : tier === 3 ? 'epic' : tier === 2 ? 'rare' : 'common';
                return (
                  <img
                    className="r7-proshop-chest"
                    src={visualWorldChestArt(chestGrade, 'anticipation')}
                    alt=""
                    width={44}
                    height={44}
                    decoding="async"
                    draggable={false}
                    aria-hidden="true"
                    data-testid="r7-proshop-chest"
                  />
                );
              })() : <Package size={20} color="var(--x2-r-rare)" aria-hidden="true" />}
            </div>
            <div className="x2-meter"><span style={{ width: `${Math.min(100, (pp / sportCost) * 100)}%`, background: 'var(--x2-r-rare)' }} /></div>
            </>}
            {gearTiles && archive && <CaseInside archive={archive} tier={tier} series={archiveSeriesName(t, tier)} courtNoir={courtNoir} casual={casualCase} contentsId={casualCase?'cn-case-contents-note':undefined}/>}
            {curve && !casualCase && <p className="x2-small" id="inc2-case-note">{courtNoir && !ru && mastery ? '1 random item + Cash. Bonus PP possible.' : mastery?.manualMergeV1?'One random item + Cash. Exact copies saved. Bonus PP possible.':mastery?t('One random item, guaranteed Cash and a chance of bonus PP. Exact copies upgrade items automatically.', 'Один случайный предмет, гарантированные деньги и шанс бонусных PP. Точные дубликаты развивают предмет до максимума.'):t(...choiceCopy.draw)}</p>}
            {caseReserve && <p className="x2-small" id="inc2-case-reserve">{t(
              `Buying leaves ${caseReserve.afterPP} PP. If you save, you already have the ${caseReserve.nextCost} PP needed once Tier ${caseReserve.nextTier} unlocks.`,
              `После покупки останется ${String(caseReserve.afterPP).replace('.', ',')} PP. Если сохранить PP, уже хватит ${caseReserve.nextCost} PP на кейс, когда откроется уровень ${caseReserve.nextTier}.`,
            )}</p>}
            <div className="x2-row">
              <button type="button" className={courtNoir ? "x2-btn cn-primary" : "x2-btn"} aria-describedby={caseDescription} data-testid="wx-buy-case" disabled={disabled || !canSport} onClick={() => void buyCase(sportReq)}>
                <Package size={15} aria-hidden="true" />
                {gearTiles && state.draft && pp >= sportCost ? t('Finish the saved set first', 'Сначала завершите сохранённый сет') : <>{courtNoir ? 'Buy & open' : t('Sport case', 'Спорт-кейс')} · {sportCost} PP</>}
              </button>
              {(!courtNoir || !unavailableFocusMode) && <button type="button" className="x2-btn is-quiet" data-testid="wx-buy-targeted-case" aria-describedby={unavailableFocusMode ? 'wx-focus-mode-description' : undefined} disabled={disabled || !canFocus} onClick={() => void buyCase(focusReq)}>
                <Target size={15} aria-hidden="true" />
                {unavailableFocusMode ? t('Focus case', 'Целевой кейс') : <>{kit && t('Focus · ', 'Фокус · ')}{SLOT[lang][slot]} · {focusCost} PP</>}
              </button>}
            </div>
            {olderCase && <button type="button" className="x2-btn is-quiet" style={{minHeight:44}} data-testid="wx-older-case" data-affordable={courtNoir && !ru && olderCase.price <= pp ? 'true' : undefined} onClick={() => {
              if (courtNoir) bringTool(wardrobeCollectionRef.current);
              openIfDetails(wardrobeCollectionRef.current);
              setSeriesTarget(olderCase.tier);
            }}>{courtNoir ? <><img src="/assets/career-art/cases/common-closed.webp" alt="" width={44} height={44}/><span><strong>{archiveSeriesName(t, olderCase.tier)} case{!ru && olderCase.price <= pp && <em className="cn-ready-pill">Ready</em>}</strong><small>Earlier series · {olderCase.price} PP{archive&&` · ${(([have,all])=>all-have)(seriesOwned(archive,olderCase.tier))} missing`}</small></span><span aria-hidden="true">›</span></> : <><Package size={15} aria-hidden="true" /> {archiveSeriesName(t, olderCase.tier)} case · {olderCase.price} PP</>}</button>}
            {olderCase && gearTiles && archive && !courtNoir && <p className="cw-older-case">An older series: cheaper, a little weaker, {(([have, all]) => all - have)(seriesOwned(archive, olderCase.tier))} things you do not have yet.</p>}
            {kit && lastBought && (
              <div className="x2-case-receipt" data-testid="wx-case-receipt" tabIndex={-1}>
                {!courtNoir&&<span className="x2-eyebrow" role="status">{lastBought.kind==='sport'&&lastBought.upgradeTarget ? t('Targeted Sport case opened','Спорт-кейс цели открыт') : lastBought.kind === 'focus' || lastBought.kind==='sport'&&lastBought.mergeTarget ? t('Focus case opened', 'Целевой кейс открыт') : t('Sport case opened', 'Спорт-кейс открыт')}{!lastBought.masteryChest && ` · ${lastBought.ppHalf / 2} PP`}</span>}
                <ChestRevealStage receipt={lastBought} archive={archive} enabled={alphaPresentation} compact courtNoirPaid={courtNoir}
                  fresh={isPaidChestRevealFresh(state, paidReveal, lastBought)} ru={ru} t={t}
                  title={lastBought.kind==='sport'&&lastBought.upgradeTarget ? t('Targeted Sport case','Спорт-кейс цели') : lastBought.kind === 'focus' || lastBought.kind==='sport'&&lastBought.mergeTarget ? t('Focused Sport case', 'Целевой спорт-кейс') : t('Sport case', 'Спорт-кейс')}>
                <ReceiptDraws receipt={lastBought} archive={state.archive} equipped={equipped} ru={ru} t={t} compact casualReceipt={courtNoir&&!ru}
                  action={!disabled && (onReviewPurchasedKit || (collectionMastery?.variant === 2 && onConfirmKitFitting)) ? draw => {
                    if (draw.id === gearReturn?.model || equipped[archiveModel(draw.id).slot] === draw.id ||
                      purchasedKitReview(state, draw.id) === undefined) return null;
                    // Wearing an owned receipt is independent of preparing a specific next opponent.
                    // A frozen ordinary-collection fitting still enforces career, sequence, revision and worn-kit authority.
                    const fitting = collectionMastery?.variant === 2 && clubhouse && onConfirmKitFitting &&
                      ['upgrade','starter'].includes(compareToEquipped(equipped, draw.id, mastery).verdict)
                      ? createKitFitting(state,{[archiveModel(draw.id).slot]:draw.id},'ordinary-collection') : undefined;
                    return <>{fitting &&
                          <button type="button" className="x2-btn is-gold" style={{minHeight:44}} data-testid="cm-wear-now"
                            disabled={equipAttempt?.phase === 'saving'} onClick={() => void confirmComparedKit(draw.id, fitting)}
                            aria-label={t(`Wear now · ${archiveModelName(t, draw.id, true)}`, `Надеть сейчас · ${archiveModelName(t, draw.id, true)}`)}>
                            {equipAttempt?.model === draw.id && equipAttempt.phase === 'saving' ? t('Putting it on…', 'Надеваю…') : t('Wear now', 'Надеть сейчас')}
                          </button>}
                        {equipAttempt?.model === draw.id && equipAttempt.phase === 'retry' && <small role="status">{t('Not saved. Try again or compare your kit.', 'Не сохранено. Повторите или сравните комплект.')}</small>}
                        {onReviewPurchasedKit && <button type="button" className="x2-btn is-quiet" style={{minHeight:44}}
                          data-testid="wx-review-purchased-kit"
                          aria-label={`${draw.duplicate?t('Compare upgraded gear','Сравнить улучшенный предмет'):t('Compare purchased gear', 'Сравнить покупку')} · ${archiveModelName(t, draw.id, true)}`}
                          onClick={event => onReviewPurchasedKit(draw.id, event.detail === 0)}>
                          {t('Compare purchased gear', 'Сравнить покупку')}
                        </button>}</>;
                    } : undefined} />
                  {!gearReturn && living && <ReceiptCollectionPath state={state} receipt={lastBought} t={t} ru={ru} disabled={disabled||equipAttempt?.phase==='saving'} confirm={!gearMatch&&!equipInFlight.current&&clubhouse&&convergence?onConfirmKitFitting:undefined} inspect={target=>{if(courtNoir)bringTool(wardrobeCollectionRef.current);openIfDetails(wardrobeCollectionRef.current); setReceiptTarget(target);}}/>}
                </ChestRevealStage>
              </div>
            )}
            {caseReturn&&!gearReturn&&<button type="button" className="x2-btn is-small is-quiet" style={{minHeight:44}}
              data-testid="wx-case-return-matchday" disabled={disabled||Boolean(state.draft)||(premiumWardrobe&&equipAttempt?.phase==='saving')}
              onClick={event=>{if(!premiumWardrobe||!equipInFlight.current)caseReturn.open(event.detail===0);}}>
              {t(`Return to ${caseReturn.rival} setup`,`К подготовке матча: ${caseReturn.rival}`)}
            </button>}
            {courtNoir && ru && unavailableFocusMode && <details className="cn-case-options"><summary>Focus cases</summary>
              <button type="button" className="x2-btn is-quiet" data-testid="wx-buy-targeted-case" aria-describedby="wx-focus-mode-description" disabled>{t('Focus case', 'Целевой кейс')}</button>
              <p className="x2-small" id="wx-focus-mode-description" data-testid="wx-focus-reason" data-reason={focusWhy}>{t('Focus cases are unavailable. Find gear in Sport cases and match rewards.', 'Целевые кейсы недоступны. Экипировку можно получить из спорт-кейсов и за матчи.')}</p>
            </details>}
            {kit && !canFocus && !(courtNoir && unavailableFocusMode) && (
              <p className="x2-small" data-testid="wx-focus-reason" id={unavailableFocusMode ? 'wx-focus-mode-description' : undefined} data-reason={focusWhy ?? 'none'}>
                {focusWhy === 'mode' ? t('Focus cases are unavailable. Find gear in Sport cases and match rewards.', 'Целевые кейсы недоступны. Экипировку можно получить из спорт-кейсов и за матчи.')
                  : focusWhy === 'owned' ? t(`You already own the Match ${SLOT.en[slot].toLowerCase()} for this tier.`, `Модель «Матч» для слота «${SLOT.ru[slot]}» этого уровня уже есть.`)
                  : focusWhy === 'draft' ? t('Finish the saved set first.', 'Сначала завершите сохранённый сет.')
                  : t(`Focus needs ${focusCost} PP.`, `Для целевого кейса нужно ${focusCost} PP.`)}
              </p>
            )}
            {kit && setsPP && (
              <div className="x2-pp-sets" data-testid="wx-pp-sets" data-remainder={setsPP.remainder}>
                {gearTiles && <>{courtNoir&&!ru && <span className="cn-counted-sets" data-testid="cn-counted-sets" aria-hidden="true">Counted sets · {setsPP.remainder}/{setsPP.blockSize??8}</span>}<Pips done={setsPP.remainder} of={setsPP.blockSize??8} /><b className="x2-num" aria-hidden="true">+{setsPP.nextBlockPP} PP</b></>}
                <span className={gearTiles ? 'cw-sr' : 'x2-small x2-num'}>
                  {t(`Counted sets ${setsPP.remainder}/${setsPP.blockSize??8} · next +${setsPP.nextBlockPP} PP at Tier ${setsPP.tier}`,
                    `Зачётные сеты ${setsPP.remainder}/${setsPP.blockSize??8} · затем +${setsPP.nextBlockPP} PP на уровне ${setsPP.tier}`)}
                </span>
                {!gearTiles && <div className="x2-meter is-thin" aria-hidden="true"><span style={{ width: `${(setsPP.remainder / (setsPP.blockSize??8)) * 100}%` }} /></div>}
              </div>
            )}
            {kit && (
              <details className="x2-axis-more" data-testid="wx-pp-help">
                <summary>{t('Where Padel Points (PP) come from', 'Откуда берутся PP')}</summary>
                <ul className="x2-small x2-pp-list">
                  {(state.archive?.comparableEconomyV1?.v??0)>=2 ? <li>PP comes from case bonuses, eligible task rewards and specific earned sporting prizes. Playing more sets alone gives no PP.</li> : curve ? <>
                    <li>{t('Some milestone wins open a case with a random item and bonus PP. The bonus amount varies.', 'За некоторые победы в важных матчах открывается кейс: случайный предмет и бонус PP. Размер бонуса меняется.')}</li>
                    <li>{state.archive?.comparableEconomyV1?'First 16 counted sets: PP every 8; then every 16. Honest rated rematches count. Eligible titles keep their existing terms.':t('Every 8 counted sets award PP. Win or take a game in an eligible match. Rematches can count while qualifying for a title.', 'Каждые 8 зачётных сетов дают PP. Выиграйте сет или возьмите гейм в подходящем матче. Реванши могут засчитываться до допуска к титулу.')}</li>
                    <li>{t('Scoreless losses do not count. Eligible title and Arena Cup sets can count.', 'Сухие поражения не засчитываются. Подходящие титульные сеты и сеты Кубка арены могут засчитываться.')}</li>
                  </> : <>
                    <li>{mastery?t('Milestone wins open an earned case: gear, Cash and a chance of bonus PP.', 'Победы-вехи открывают кейс: предмет, деньги и шанс бонусных PP.'):t('Milestone wins open an earned case: gear plus PP.', 'Победы-вехи открывают заработанный кейс: снаряжение и PP.')}</li>
                    <li>{t('Every 8 counted sets pay PP. A set counts against a rival, title or cup you still need, if you win or take a game.', 'Каждые 8 зачётных сетов дают PP. Сет засчитывается против ещё нужного соперника, титула или кубка, если вы выиграли или взяли гейм.')}</li>
                    <li>{t('Replays and scoreless sets still pay Cash and XP, but no PP.', 'Повторы и сухие поражения дают Cash и XP, но не PP.')}</li>
                  </>}
                  <li>{mastery?t(`Sport case: one Tier ${tier} item for ${sportCost} PP, plus guaranteed Cash and a chance of bonus PP.`, `Спорт-кейс: один предмет уровня ${tier} за ${sportCost} PP, гарантированные деньги и шанс бонусных PP.`):t(`Sport case: one Tier ${tier} item for ${sportCost} PP. A duplicate pays Cash instead.`, `Спорт-кейс: один предмет уровня ${tier} за ${sportCost} PP. Дубликат приносит Cash.`)}</li>
                  {courtNoir && !ru && unavailableFocusMode && <li data-testid="wx-focus-reason" data-reason={focusWhy}>Focus cases are unavailable in this mode; gear comes from Sport cases and match rewards.</li>}
                </ul>
              </details>
            )}
            {kit && !(courtNoir && !ru) && !canSport && pp < sportCost && (
              <p className="x2-small" data-testid="wx-pp-short">{t(`${(sportCost - pp).toFixed(pp % 1 ? 1 : 0)} PP more for a sport case.`, `До спорт-кейса не хватает ${(sportCost - pp).toFixed(pp % 1 ? 1 : 0)} PP.`)}</p>
            )}
            {!kit && !canSport && pp < sportCost && (
              <p className="x2-small">{(state.archive?.comparableEconomyV1?.v??0)>=2?`${(sportCost-pp).toFixed(pp % 1 ? 1 : 0)} PP more for a sport case. Earn PP from case bonuses, eligible tasks and sporting prizes.`:t(`${(sportCost - pp).toFixed(pp % 1 ? 1 : 0)} PP more for a sport case. PP comes from wins and every 8 sets.`, `До спорт-кейса не хватает ${(sportCost - pp).toFixed(pp % 1 ? 1 : 0)} PP. PP дают победы и каждые 8 сетов.`)}</p>
            )}
          </section>;
  const targetOpen = !gearReturn && !gearMatch && state.archive?.upgradeTargetV1;
  // A variable length shelf cannot bury the three labeled gear destinations.
  const gearTools = <div className={`cw-launch-row cw-tool-row${courtNoir&&!ru?' cn-gear-quick-tools':''}`} data-testid={courtNoir&&!ru?'cn-gear-quick-tools':undefined}>
            <Tool id="cw-tool-cases" label={locker?"Case shop":"Cases"} title="Equipment cases" icon={Package} ring={pp / sportCost} hint={`${pp % 1 === 0 ? pp : pp.toFixed(1)} of ${sportCost} PP`}
              mark={!disabled && !state.draft && (canSport || Boolean(olderCase && olderCase.price <= pp))}>{casesPanel}</Tool>
            {living && <Tool id="wx-collection-shortcut" label="Collection" icon={Boxes} ring={collection.owned / collection.total} hint={`${collection.owned} of ${collection.total}`}>
              {courtNoir && !ru ? <div className="cn-collection-shell" ref={wardrobeCollectionRef as React.RefObject<HTMLDivElement>}>{collectionPanel}</div>
                : <details className={`pv-wardrobe-disclosure${courtNoir?' cn-collection-shell':''}`} ref={wardrobeCollectionRef as React.RefObject<HTMLDetailsElement>}><summary>Collection</summary>{collectionPanel}</details>}
              <OutfitInsigniaShelf state={state} t={t} /></Tool>}
            {courtNoir ? <Tool id="cw-tool-upgrade" label={ru ? 'Workshop' : 'Upgrades'} title={ru ? 'Kit & upgrades' : 'Kit & upgrades'} icon={ChevronsUp}>
              <div className="cn-athlete-workshop" data-testid="cn-gear-workshop" data-cn-library-workshop={!ru||undefined} ref={!ru ? (wardrobeTargetRef as unknown as React.RefObject<HTMLDivElement>) : undefined}>
                {equippedId && ru && <div className="cn-workshop-focus" data-testid="cn-workshop-focus">
                  <CollectionItemArt id={equippedId} compact/>
                  <div><small>Selected worn item</small><strong>{archiveModelName(t,equippedId,true)}</strong>
                    {copies&&<span>{'Level ' + masteryLevel(copies.get(equippedId)??0)}</span>}
                  </div></div>}
                {!ru ? (() => {
                  const canFit = Boolean(clubhouse && convergence && onConfirmKitFitting && !gearReturn);
                  const canLevels = Boolean(equipmentMasteryPanel || (!gearReturn && !gearMatch));
                  const activeTab = workshopTab === 'target' && !targetOpen
                    ? (canLevels ? 'levels' : 'stats')
                    : workshopTab === 'fit' && !canFit
                      ? 'stats'
                      : workshopTab === 'levels' && !canLevels
                        ? 'stats'
                        : workshopTab;
                  return <>
                    <div className="cn-workshop-tabs" role="tablist" aria-label="Kit and upgrades sections">
                      {canFit && <button type="button" role="tab" aria-selected={activeTab === 'fit'} data-testid="cw-tool-fit" onClick={() => setWorkshopTab('fit')}><Shirt size={14} aria-hidden="true" /><span>Fit kit</span></button>}
                      <button type="button" role="tab" aria-selected={activeTab === 'stats'} data-testid="cw-tool-stats" onClick={() => setWorkshopTab('stats')}><BarChart3 size={14} aria-hidden="true" /><span>Stats</span></button>
                      {canLevels && <button type="button" role="tab" aria-selected={activeTab === 'levels'} data-testid="cw-tool-item-levels" onClick={() => setWorkshopTab('levels')}><ChevronsUp size={14} aria-hidden="true" /><span>Levels</span></button>}
                      {targetOpen && <button type="button" role="tab" aria-selected={activeTab === 'target'} data-testid="cw-tool-target" onClick={() => setWorkshopTab('target')}><Target size={14} aria-hidden="true" /><span>Copies</span></button>}
                    </div>
                    {targetOpen && <div className="cn-workshop-panel" role="tabpanel" hidden={activeTab !== 'target'}>{targetPanel}</div>}
                    {canFit && <div className="cn-workshop-panel" role="tabpanel" hidden={activeTab !== 'fit'}>{fittingPanel}</div>}
                    <div className="cn-workshop-panel" role="tabpanel" hidden={activeTab !== 'stats'}>
                      <KitCourtReadout state={state} rpg={playingRpg} mode="versus" rival={nextRivalName} />
                      <details className="cn-library-more"><summary>Base attributes &amp; athlete profile</summary>
                        {convergence && <LegacyGearSummary state={state} ru={ru} ranks={convergenceGearRanks} showTotals={detailedKitTotals} />}
                        {athleteProfileCard}
                      </details>
                    </div>
                    {canLevels && <div className="cn-workshop-panel" role="tabpanel" hidden={activeTab !== 'levels'}>
                      {equippedId && !targetOpen && <div className="cn-workshop-focus" data-testid="cn-workshop-focus">
                        <CollectionItemArt id={equippedId} compact/>
                        <div><small>Worn gear</small><strong>{archiveModelName(t,equippedId,true)}</strong>
                          {copies&&<span>{'Level ' + masteryLevel(copies.get(equippedId)??0)}</span>}
                        </div></div>}
                      {equipmentMasteryPanel && (archive?.equipmentMastery === 1 ? <MergeShelf courtNoir selected={equippedId} onClaimManualMerge={onClaimManualMerge} openedCases={seenCases} archive={archive.manualMergeV1?archive:seenCases && seenCases !== archive.cases ? {...archive,cases:seenCases} : archive} t={t} ru={ru} canFindCopies={canOpenTarget} onFindCopies={openUpgradeTarget} /> : equipmentMasteryPanel)}
                      {!gearReturn && !gearMatch && duplicatePanel}
                    </div>}
                  </>;
                })() : <>
                {targetOpen && <details className="cn-athlete-fold" ref={wardrobeTargetRef as React.RefObject<HTMLDetailsElement>}><summary><Target size={19} aria-hidden="true" />Upgrade target</summary><div>{targetPanel}</div></details>}
                {(equipmentMasteryPanel || (!gearReturn && !gearMatch)) && <details className="cn-athlete-fold">
                  <summary><ChevronsUp size={19} aria-hidden="true" />Upgrade levels &amp; copies</summary><div>
                    {!gearReturn && !gearMatch && duplicatePanel}
                    {equipmentMasteryPanel && (archive?.equipmentMastery === 1 ? <MergeShelf courtNoir={false} selected={equippedId} archive={archive} t={t} ru={ru} /> : equipmentMasteryPanel)}
                  </div>
                </details>}
                {clubhouse && convergence && onConfirmKitFitting && !gearReturn && <details className="cn-athlete-fold" onToggle={event => { if (event.target === event.currentTarget) unfoldContext(event.currentTarget); }}><summary data-testid="cw-tool-fit"><Shirt size={19} aria-hidden="true" />Fit kit</summary><div>{fittingPanel}</div></details>}
                <details className="cn-athlete-fold"><summary data-testid="cw-tool-stats"><BarChart3 size={19} aria-hidden="true" />Kit &amp; athlete</summary><div>
                  {wornBonus && DELTA_AXES.some(key => wornBonus[key]) && <KitEffect state={state} rpg={playingRpg} ru={ru} t={t} />}
                  {convergence && <LegacyGearSummary state={state} ru={ru} ranks={convergenceGearRanks} showTotals={detailedKitTotals} />}
                  {athleteProfileCard}
                </div></details>
                </>}
              </div>
            </Tool> : <>
            {(equipmentMasteryPanel || targetOpen) && <Tool id="cw-tool-upgrade" label="Upgrade" title="Upgrade gear" icon={ChevronsUp}>
              {targetOpen && <details className="pv-wardrobe-disclosure" ref={wardrobeTargetRef as React.RefObject<HTMLDetailsElement>}><summary>Upgrade target</summary>{targetPanel}</details>}
              {!gearReturn && !gearMatch && duplicatePanel}
              {equipmentMasteryPanel && (archive?.equipmentMastery === 1 ? <MergeShelf archive={archive} t={t} ru={ru} /> : equipmentMasteryPanel)}</Tool>}
            {clubhouse && convergence && onConfirmKitFitting && !gearReturn && <Tool id="cw-tool-fit" label="Fit kit" icon={Shirt}>{fittingPanel}</Tool>}
            <Tool id="cw-tool-stats" label="Stats" title="Kit and athlete" icon={BarChart3}>
              {wornBonus && DELTA_AXES.some(key => wornBonus[key]) && <KitEffect state={state} rpg={playingRpg} ru={ru} t={t} />}
              {convergence && <LegacyGearSummary state={state} ru={ru} ranks={convergenceGearRanks} showTotals={detailedKitTotals} />}
              {athleteProfileCard}</Tool>
            </>}
          </div>;
  return (
    <div ref={athleteView} className={pairing ? 'x2-enter x6 x7-pairing' : training || kit ? 'x2-enter x6' : 'x2-enter'} style={{ display: 'flex', flexDirection: 'column', gap: panelSpacing }} data-testid="wx-equipment-view" data-athlete-tab={tab} data-premium-wardrobe={premiumWardrobe && tab === 'equipment' ? 'true' : undefined} data-premium-athlete={premiumWardrobe || undefined} data-court-noir-athlete={courtNoir || undefined} lang={lang}>
      {!premiumWardrobe && athleteProfileCard}
      <div className={`x2-seg${worldFirst && talentWorkbench ? " wf-athlete-tabs" : ""}`} role="tablist" aria-label={t('Athlete', 'Атлет')}>
        {subTabs.map(k => {
          const spFree = clubhouse && !disabled && !state.draft && playingRpg ? availableSp(playingRpg) : 0;
          const caseReady = clubhouse && !disabled && !state.draft && canSport;
          const fitCue = k === 'equipment' && !caseReady && fitReadySlots > 0;
          const fitLabel = fitCue ? `${fitReadySlots} owned gear slot${fitReadySlots === 1 ? '' : 's'} ready to fit` : undefined;
          // Away from Gear, the dot on the Athlete tab has to lead somewhere. On Gear the count over the athlete says it.
          const upgradeCue = k === 'equipment' && tab !== 'equipment' && readyUpgrades > 0 && !disabled && Boolean(onClaimManualMerge) && !state.draft && !state.tour?.active && !state.trialPartner;
          const cueLabel = upgradeCue ? `${readyUpgrades} gear upgrade${readyUpgrades === 1 ? '' : 's'} ready` : fitLabel;
          const cue = k === 'training' && spFree > 0 ? `+${spFree}`
            : upgradeCue ? 'Up' : k === 'equipment' && caseReady ? t('Case', 'Кейс') : fitCue ? 'Fit' : undefined;
          return (
          <button key={k} type="button" role="tab" id={`${tabId}-${k}`} aria-controls={`${tabId}-panel`}
            aria-selected={tab === k} tabIndex={tab === k ? 0 : -1} data-testid={`wx-subtab-${k}`}
            aria-label={cueLabel ? `Gear · ${cueLabel}` : undefined}
            onKeyDown={event => {
              const next = athleteTabFromKey(subTabs, k, event.key);
              if (!next) return;
              event.preventDefault();
              onTab(next);
              event.currentTarget.parentElement?.querySelector<HTMLButtonElement>(`[data-testid="wx-subtab-${next}"]`)?.focus();
            }}
            onClick={() => onTab(k)}>
            {gearTiles && (k === 'equipment' ? <Shirt size={19} aria-hidden="true" /> : k === 'training' ? <Dumbbell size={19} aria-hidden="true" /> : k === 'talents' ? <Sparkles size={19} aria-hidden="true" /> : <Users size={19} aria-hidden="true" />)}
            <span>{k === 'equipment'
              ? t('Gear', talentWorkbench && !gearTiles ? 'Снаряж.' : 'Снаряжение')
              : k === 'training'
                ? t('Training', gearTiles ? 'Тренировка' : talentWorkbench ? 'Тренир.' : 'Тренировки')
                : k === 'talents'
                  ? t('Talents', 'Таланты')
                  : t('Partner', 'Напарник')}</span>
            {cue && <small className="club-subtab-cue x2-num" data-testid={`wx-subtab-cue-${k}`} aria-label={cueLabel} style={fitCue || upgradeCue ? {left: "auto", right: 2, paddingInline: 4} : undefined}>{cue}</small>}
          </button>
          );
        })}
      </div>

      {!locker && !archive?.rarityPoolV1 && gearEarnedCaseRow}
      {!(noirDevelop && training && subTabs.length === 1) && openingStrip}
      <div role="tabpanel" id={`${tabId}-panel`} aria-labelledby={`${tabId}-${tab}`}
        style={{ display: 'flex', flexDirection: 'column', gap: panelSpacing }}>
      {!premiumWardrobe && trainingIdentity}
      {!premiumWardrobe && athleteMatchCard}
      {gearTiles && developmentMatch?.chosen && athleteMatchCard}
      {/* The same allocation authority and confirmation as Training, without a tab detour. */}
      {premiumWardrobe && !gearTiles && tab === 'talents' && talentWorkbench &&
        playingRpg?.techniqueProfileV1 === 'ordinary-techniques-v1' && progressionPanel}
      {tab === 'talents' && talentWorkbench ? gearTiles ? <NoirPointEntry.Provider value={noirDevelop && ordinaryTree && freeSp > 0 ? attributesTool : undefined}><MoreTools.Provider value={ordinaryTree ? courtNoir ? <>{(!noirDevelop || !freeSp) && attributesDetail}{profileDetail}</> : <>{attributesTool}{profileTool()}</> : undefined}>{talentWorkbench}</MoreTools.Provider></NoirPointEntry.Provider> : talentWorkbench : (experience && kit) || (premiumAthlete && pairing) || livingTraining && training ? null : beta && archive && !training ? <AthleteRibbon state={state} t={t} ru={ru}/> :
      <div className={training && earthTraining ? "x2-stats max-rpg-axes" : "x2-stats"} data-testid="wx-stat-ribbon" aria-label={noirDevelop && training ? "Base plus development ranks, before gear" : undefined}>
        {DELTA_AXES.map(a => {
          if (training) {
            const Icon = { power: Zap, agility: Footprints, control: Target }[a];
            return (
              <button key={a} type="button" className="x6-axis" data-axis={courtNoir ? a : undefined} aria-pressed={axis === a}
                data-testid={`wx-axis-${a}`} onClick={() => setAxis(a)}>
                <Icon size={16} aria-hidden="true" /> <span className="club-axis-name">{AXIS[lang][a]}</span>
                {courtNoir && <strong className="cn-stat-value x2-num">{gearValue(perm[a] + (convergenceGearRanks?.[a] ?? 0))}</strong>}
                {!premiumAthlete && !courtNoir && <strong>{beta ? <><small>{t('Base','База')}</small> {gearValue(perm[a] + (convergenceGearRanks?.[a] ?? 0))}</> : perm[a].toFixed(1)}</strong>}
              </button>
            );
          }
          const bonus = eff[a] - perm[a];
          return (
            <div key={a} className="x2-stat">
              <div className="x2-stat-top">
                <span>{AXIS_SHORT[lang][a]}</span>
                <strong>{(archive?.rarityPoolV1===4||(archive?.rarityPoolV1===5||(archive?.rarityPoolV1===6||archive?.rarityPoolV1===7)))?<>{perm[a]+(convergenceGearRanks?.[a]??0)}<em>+{displayGearPoints(ordinaryKitBonus(archive,equipped)[a],archive)} gear pts</em></>:<>{kit ? gearValue(eff[a]) : eff[a].toFixed(1)}{bonus > (kit ? 0 : 0.05) && <em>+{kit ? gearValue(bonus) : bonus.toFixed(1)}</em>}</>}</strong>
              </div>
              <div className="x2-meter"><span style={{ width: `${Math.min(100, (eff[a] / 24) * 100)}%` }} /></div>
            </div>
          );
        })}
        {training && earthTraining && <button type="button" className="x6-axis" data-axis={courtNoir ? 'endurance' : undefined}
          aria-pressed={axis === 'endurance'} data-testid="wx-axis-endurance" onClick={() => setAxis('endurance')}>
          <Mountain size={16} aria-hidden="true"/> <span className="club-axis-name">{t('Endurance','Выносливость')}</span>
          {courtNoir && playingRpg && <strong className="cn-stat-value x2-num">{permanentRank(playingRpg,'endurance')}</strong>}
        </button>}
      </div>}

      {noirDevelop && training && !livingTraining && Boolean(playingRpg && DELTA_AXES.some(key=>permanentRank(playingRpg,key)>0)) && <small className="cn-stat-source" data-testid="cn-stat-source">Base + development · no gear</small>}
      {!premiumWardrobe && trainingContext}

      {lastQuickDrill && <div className="x2-row" data-testid="wx-quick-lob-training-choice">
        <small>{t(
          `Last Quick vs ${lastQuickDrill.rival}: ${lastQuickDrill.succeeded}/${lastQuickDrill.attempts} evaluated pair lobs succeeded.`,
          `Быстрый сет против ${lastQuickDrill.rival}: успешных свечей пары среди оценённых — ${lastQuickDrill.succeeded}/${lastQuickDrill.attempts}.`,
        )}</small>
        <button type="button" className="x2-btn is-small is-quiet" style={{minHeight:44}} onClick={() => {
          setAxis('control');
          athleteView.current?.querySelector<HTMLButtonElement>('[data-testid="wx-axis-control"]')?.focus();
        }}>{t('Review Control drills', 'К тренировкам контроля')}</button>
      </div>}

      {tab === 'equipment' && (archive?.rarityPoolV1 ? <RarityKitRoom rentalPresentation={courtNoir} kitColor={athleteKitColor} archive={archive} visibleCases={seenCases??archive.cases} disabled={disabled||Boolean(state.draft||state.tour?.active||state.trialPartner)} canBuy={canSport} onBuyCase={onBuyCase} onEquip={onEquip} onEquipConfirmed={onEquipConfirmed} onClaim={onClaimManualMerge} onRarityTarget={onRarityTarget} earnedRow={gearEarnedCaseRow} focusSlot={focusSlot} review={gearMatch} caseReturn={caseReturn} tourActive={Boolean(state.tour?.active)} titleGate={livingGearReq?{state,requirement:livingGearReq}:undefined} court={noirDevelop&&!state.draft?{state,rpg:playingRpg}:undefined}/> : <>
          {gearTiles ? <h2 className="cw-sr">{displayName || state.athlete.athleteName}, match kit</h2> : premiumWardrobe ? <div className="pv-wardrobe-heading">
            <h2>{displayName || state.athlete.athleteName}<small>{t('Match kit', 'Комплект на матч')}</small></h2>
            <button type="button" className="x2-btn is-quiet" onClick={() => {
              casesRef.current?.focus({preventScroll:true});
              casesRef.current?.scrollIntoView({block:'start'});
            }}>{t('Cases', 'Кейсы')} · {pp % 1 === 0 ? pp : pp.toFixed(1)}/{sportCost} PP</button>
          </div> : premiumAthlete && <h2 className="freeze-gear-head">{t('Match kit','Комплект на матч')}</h2>}
          {!premiumWardrobe && experience && !premiumAthlete && <div className="freeze-gear-head"><strong>{t('Match kit','Комплект на матч')}</strong><small>{t('Choose a slot to compare','Выберите слот для сравнения')}</small></div>}
          <section className={`x2-hero ${experience ? 'freeze-hero' : ''} ${isX3 ? 'is-x3-stage' : ''}`} data-testid="wx-paperdoll" data-cn-locker={locker||undefined} data-club-stage={clubhouse && unifiedAlphaVisualWorldEnabled() ? Math.min(3, state.cleared) : undefined}>
            <div className="x2-hero-court" aria-hidden="true" />
            {courtNoir && (locker ? <div className="cn-wardrobe-ident"><div>{readyUpgrades>0?<button type="button" className="mm-ready-open" data-testid="mm-ready-open" onClick={()=>{setReadyRequest(n=>n+1);bringTool(wardrobeCollectionRef.current);}}><ChevronsUp size={15} strokeWidth={3} aria-hidden="true"/>{readyUpgrades} upgrade{readyUpgrades===1?'':'s'}</button>:<span>{t('Match kit','Комплект на матч')}</span>}<strong>{displayName || state.athlete.athleteName}</strong></div>{gearEarnedCaseRow&&<div className="cn-locker-earned">{gearEarnedCaseRow}</div>}</div> : <div className="cn-wardrobe-ident"><span>{t('Match kit','Комплект на матч')}</span><strong>{displayName || state.athlete.athleteName}</strong></div>)}
            {clubhouse && !premiumWardrobe && <AthleteShowcasePlate state={state} displayName={displayName} kitColor={athleteKitColor} rpg={playingRpg} ru={ru} t={t} />}
            <div className="x2-hero-grid">
              <div className="x2-hero-col">{LEFT.map(slotTile)}</div>
              <div className="x2-hero-figure" data-athlete-kit-color={athleteKitColor}>
                {clubhouse && <AthleteStageSpotlight />}
                {isX3 ? (
                  <WaveX3AthleteHero equipped={equipped} pose="showcase" className="" testId="wx-hero-athlete" onRenderedWorn={tiers=>setShownWearable({key:wearableKey,tiers})} />
                ) : (
                  <WaveXAthleteHero equipped={equipped} showRacket className="" testId="wx-hero-athlete" />
                )}
              </div>
              <div className="x2-hero-col">{RIGHT.map(slotTile)}</div>
            </div>
            {wornBonus && <>
              <p className="x2-small" data-testid={ordinaryWardrobe ? "pv-worn-ordinary-bonus" : undefined}>{gearTiles ? t('Kit bonuses', 'Бонусы комплекта') : ordinaryWardrobe ? t('Ordinary Live · kit bonuses (upgrades & outfit)', 'Обычный Live · бонусы комплекта (Merge и стиль)')
                : premiumWardrobe ? t('Base kit bonuses', 'Базовые бонусы') : t('Worn gear · base item bonuses', 'Надетое снаряжение · базовые бонусы вещей')}</p>
              <div className="mega-athlete-compact-stats" data-testid="mega-athlete-compact-stats" data-pv-ordinary-bonus={ordinaryWardrobe || undefined}>
                {DELTA_AXES.map(key => <div className="mega-athlete-stat-pill" key={key} aria-label={AXIS[lang][key]}>
                  <span>{AXIS_SHORT[lang][key]}</span><strong className="x2-num">+{gearValue(wornBonus[key])}</strong>
                </div>)}
              </div>
              {!premiumWardrobe && playingRpg && <small className="x2-small" data-testid="rx-athlete-endurance-rank">
                {t('Permanent Endurance rank', 'Постоянный ранг выносливости')} · {permanentRank(playingRpg, 'endurance')}
              </small>}
            </>}
            {alphaPresentation && kit && styleArchive && <p className={`rx-athlete-outfit-status${wornStyle ? '' : ' is-mixed'}`} data-testid="rx-athlete-outfit-status">
              <strong>{wornStyle
                ? wornStyle.id === 'movement' ? t('Movement outfit', 'Комплект «Подвижность»') : t('Precision outfit', 'Комплект «Точность»')
                : t('Mixed kit · no outfit-style bonus', 'Смешанный комплект · без бонуса стиля')}</strong>
              {wornStyle && styleBonus && <small>{' · '}{wornStyle.id === 'movement'
                ? t(`+${gearValue(styleBonus.agility)} Agility`, `+${gearValue(styleBonus.agility)} к ловкости`)
                : t(`+${gearValue(styleBonus.control)} Control`, `+${gearValue(styleBonus.control)} к контролю`)}
                {' · '}{t('eligible ordinary Live only', 'только в допущенных обычных Live-сетах')}</small>}
            </p>}
          </section>

          {lockerItem}
          {gearTiles && courtNoir && !ru && gearTools}
          <section className={`x2-card ${equippedId ? `x2-r-${archiveModel(equippedId).grade}` : ''}`} data-testid="wx-slot-detail" data-club-kit={experience && kit ? (alternatives > 0 ? 'alternatives' : 'worn') : undefined} ref={detailRef} key={kit ? slot : undefined}>
            {locker ? lockerItemDetails : (!gearTiles || (courtNoir && (!ru || alternatives === 0))) && wornItem}
            {courtNoir&&alternatives>0?<p className="cn-owned-alternatives" data-testid="wx-owned-list-title">Other owned options · {alternatives}</p>
            : !courtNoir&&convergence && slotItems.length > 0 && <p className="x2-eyebrow club-owned-list-title" data-testid="wx-owned-list-title">
              <span className="club-owned-total">{t('Owned options', 'В коллекции')} · {slotItems.length}</span>
              {experience && kit && alternatives > 0 && <span className="club-other-kit">
                {t('Other owned options', 'Другие в коллекции')} · {alternatives}
              </span>}
            </p>}
            {convergence && state.draft && <p role="status" className="x2-muted">{t('Finish or cancel this set before changing your kit.', 'Завершите или отмените сет, чтобы сменить экипировку.')}</p>}
            {slotItems.length === 0 ? (
              <p className="x2-muted">{kit ? t('No other items yet.', 'Других предметов пока нет.') : t('Nothing earned for this slot yet. Wins and cases bring new gear.', 'Для этого слота пока ничего нет. Победы и кейсы приносят снаряжение.')}</p>
            ) : (
              <div className={gearTiles ? "cw-gear" : experience && kit ? "x2-list club-owned-list" : "x2-list"}>
                {slotItems.map(m => {
                  const on = equippedId === m.id;
                  if (gearTiles && on) return null; // The worn item is shown in full right above.
                  const diff = bonusSum(m.id) - bonusSum(equippedId);
                  const comparison = compareToEquipped(equipped, m.id);
                  const ordinaryComparison = ordinaryWardrobe ? compareToEquipped(equipped, m.id, mastery) : undefined;
                  const proposed={...equipped,[m.slot]:m.id};
                  const trialComparison=mastery && compareId===m.id && !state.draft && !state.tour?.active && !state.trialPartner;
                  const level=copies?masteryLevel(copies.get(m.id)??0):undefined;
                  const rate=copies?masteryItemRate(mastery,m.id,copies.get(m.id)??0):0;
                  const wornLevel=copies&&equippedId?masteryLevel(copies.get(equippedId)??0):undefined;
                  const ordinaryTotals=trialComparison ? [equipped,proposed].map(items=>ordinaryKitBonus(mastery,items)):undefined;
                  // Commit the exact reviewed whole kit atomically where this
                  // existing ordinary fitting authority is admitted.
                  const reviewedFitting=ordinaryComparison && compareId===m.id && onConfirmKitFitting
                    ? createKitFitting(state,{[m.slot]:m.id},'ordinary-collection') : undefined;
                  const showWholeKit = clubhouse && detailedKitTotals && convergenceGearRanks && compareId === m.id && !state.draft;
                  const currentKit = showWholeKit ? archiveBonus(equipped) : undefined;
                  const comparedKit = showWholeKit ? archiveBonus({...equipped, [m.slot]: m.id}) : undefined;
                  if (convergence && !on) {
                    const showWardrobeArt = clubhouse && road7ExperienceEnabled();
                    const shown = ordinaryComparison ?? comparison, open = compareId === m.id;
                    const toggle = () => { clearCollectionReview(); setCompareId(open ? undefined : m.id); };
                    return <div key={m.id} className={`x2-card x2-r-${m.grade}${showWardrobeArt ? ' r7-owned-card' : ''}`} data-open={(gearTiles && open) || undefined}>
                    {gearTiles ? <GearTile id={m.id} grade={m.grade} name={archiveModelName(t,m.id,true).split(' · ')[0]!} level={level ? (ru ? MASTERY_ROMAN[level-1] : String(level)) : undefined} comparison={shown} open={open} minimalOpen={courtNoir && !ru} onToggle={toggle} t={t} ru={ru} /> : <>
                    {showWardrobeArt ? (
                      <div className="r7-owned-card-head" data-testid={`r7-owned-art-${m.id}`}>
                        <span className="r7-owned-card-art" aria-hidden="true"><CollectionItemArt id={m.id} compact /></span>
                        <div className="r7-owned-card-copy">
                          <strong>{archiveModelName(t,m.id,true)}</strong>
                          <CollectionItemIdentity id={m.id} t={t} />
                          {level&&<p className="x2-small" data-testid="wx-merge-item-level">{t('Level','Уровень')} {t(String(level),MASTERY_ROMAN[level-1]!)}{rate>0?' · +'+displayMasteryRate(rate,ru)+'%':''}</p>}
                        </div>
                      </div>
                    ) : <>
                      <strong>{archiveModelName(t,m.id,true)}</strong>
                      {level&&<p className="x2-small" data-testid="wx-merge-item-level">{t('Level','Уровень')} {t(String(level),MASTERY_ROMAN[level-1]!)}{rate>0?' · +'+displayMasteryRate(rate,ru)+'%':''}</p>}
                    </>}
                    {ordinaryComparison ? <p className="x2-small pv-owned-ordinary-delta" data-testid="pv-owned-ordinary-delta" data-verdict={ordinaryComparison.verdict}>
                      <strong>{gearVerdictShort(ordinaryComparison,t)}</strong> · {gearDeltaText(ordinaryComparison,ru)}
                      <small>{t('Eligible ordinary Live · includes upgrades and outfit','Допустимый обычный Live · с Merge и стилем')}</small>
                    </p> : <p className="x2-small">{mastery ? <>{t('Base comparison','Сравнение базовых бонусов')} · {gearDeltaText(comparison,ru)}</>
                      : premiumAthlete && compareId===m.id ? gearVerdictShort(comparison,t) : <>{gearVerdictShort(comparison,t)} · {gearDeltaText(comparison,ru)}</>}</p>}
                    <button type="button" className="x2-btn" style={{minHeight:44}} aria-expanded={compareId===m.id}
                      data-testid={`wx-compare-${m.id}`} onClick={() => {
                        clearCollectionReview();
                        setCompareId(compareId === m.id ? undefined : m.id);
                      }}>{t('Compare','Сравнить')}</button>
                    </>}
                    {(!gearTiles || (open && !(courtNoir && !ru)))&&canOpenTarget(m.id)&&<button type="button" className="x2-btn is-small is-quiet" style={{minHeight:44}}
                      data-testid="wx-gear-upgrade-target" data-model={m.id} onClick={()=>openUpgradeTarget(m.id)}>
                      {t('Upgrade this item','Улучшить этот предмет')}
                    </button>}
                    {compareId===m.id && <div ref={comparePanel} className={premiumAthlete ? "em2-compare" : undefined}
                      {...((collectionReview === m.id || (gearMatch?.focusComparison && gearMatch.model === m.id)) ? {
                        tabIndex: -1, role: 'group', 'aria-label': archiveModelName(t, m.id, true),
                      } : {})}>
                      {clubhouse && kit && <KitComparisonStage slot={m.slot} worn={equippedId} alternative={m.id} t={t} compact={courtNoir && !ru} wornMerge={wornLevel?String(wornLevel):undefined} alternativeMerge={level?String(level):undefined} />}
                      {courtNoir && !ru && (() => {
                        const gains = DELTA_AXES.filter(a => shown.deltas[a] > 0).map(a => AXIS.en[a]);
                        const losses = DELTA_AXES.filter(a => shown.deltas[a] < 0).map(a => AXIS.en[a]);
                        const label = shown.verdict === 'upgrade' || shown.verdict === 'starter'
                          ? 'Upgrade · no stat loss'
                          : shown.verdict === 'weaker'
                            ? 'Weaker than worn'
                            : shown.verdict === 'equal'
                              ? 'Same court stats as worn'
                              : `More ${gains.join(', ')} · Less ${losses.join(', ')}`;
                        return <div className={`cn-compare-verdict is-${shown.verdict}`} data-testid="cn-compare-verdict" data-verdict={shown.verdict}>{label}</div>;
                      })()}
                      {gearTiles && (courtNoir && !ru
                        ? <KitCourtReadout state={state} rpg={playingRpg} kit={proposed} mode="compare" />
                        : <KitEffect state={state} rpg={playingRpg} kit={proposed} ru={ru} t={t} />)}
                      {!ru && gearTiles && state.livingV1 && archive && (() => {
                        const ctx = gearCompareContext(state, m.id, shown, livingGearReq);
                        const beforeStr = gearStrength(state);
                        const afterStr = gearStrength({ ...state, archive: { ...archive, equipped: proposed } });
                        const diffStr = afterStr - beforeStr;
                        return <p className="cw-living-kit-delta x2-num" data-testid="cw-living-kit-delta" data-dir={diffStr > 0 ? 'up' : diffStr < 0 ? 'down' : 'same'}>
                          <strong>Kit strength</strong>
                          <span>{beforeStr} → <b>{afterStr}</b>{diffStr > 0 ? ` (+${diffStr})` : diffStr < 0 ? ` (${diffStr})` : ' (same)'}{ctx?.livingGateNote ? ` · ${ctx.livingGateNote}` : ''}</span>
                        </p>;
                      })()}
                      {!ru && gearTiles && !courtNoir && (() => {
                        const ctx = gearCompareContext(state, m.id, shown, livingGearReq);
                        return <>
                          {ctx?.roleNote && <p className="x2-small cw-gear-context" data-testid="cw-gear-role-note">{ctx.roleNote}</p>}
                          {ctx?.mergeValueNote && <p className="x2-small cw-gear-context" data-testid="cw-gear-merge-note">{ctx.mergeValueNote}</p>}
                        </>;
                      })()}
                      {!gearTiles && ordinaryComparison && ordinaryTotals && <div className="x2-small" data-testid="pv-ordinary-kit-choice">
                        <strong>{t('Whole kit if equipped','Комплект после замены')}</strong>
                        <dl className="pv-kit-choice-values" aria-label={t('Ordinary Live kit bonuses: worn to proposed','Бонусы обычного Live: надето и примерка')}>
                          {DELTA_AXES.map(a=><div key={a}><dt>{AXIS[lang][a]}</dt><dd>{gearValue(ordinaryTotals[0]![a])} → <b>{gearValue(ordinaryTotals[1]![a])}</b></dd></div>)}
                        </dl>
                      </div>}
                      {!(courtNoir && !ru) && ordinaryComparison ? <details className="pv-wardrobe-disclosure"><summary>{gearTiles ? t('Base bonuses · Quick sets','Базовые бонусы · быстрые сеты') : t('Base bonuses · Quick and protected sets','Базовые бонусы · быстрые и защищённые сеты')}</summary>
                      <p className="x2-small">{gearDeltaText(comparison,ru)}</p></details> : null}
                      {!ordinaryComparison && showWholeKit && <p className="x2-small" data-testid="wx-compare-kit-label">{state.archive?.equipmentMastery
                        ? t('Base gear comparison before upgrades. Item upgrades are counted in ordinary Live setup.', 'Сравнение базовой экипировки до улучшений. Бонус улучшений учтён в подготовке обычного Live.')
                        : t('Live inputs: worn → if equipped', 'Параметры для Live: надето → если надеть')}. {growthComparisonScope(t)}</p>}
                      {!ordinaryComparison && <dl data-testid="wx-compare-values" style={{ display:'grid', gridTemplateColumns:'repeat(3,minmax(0,1fr))', gap:4, marginBlock:8 }}>
                        {DELTA_AXES.map(a => {
                          const build = currentKit && comparedKit ? growthComparison({
                            axis: a, base: perm[a], beforeRank: convergenceGearRanks?.[a] ?? 0,
                            beforeKit: currentKit[a], afterKit: comparedKit[a],
                          }) : undefined;
                          const before = equippedId ? archiveModel(equippedId).bonus[a] : 0;
                          return <div key={a}><dt>{AXIS[lang][a]}</dt><dd>
                            {build ? <GrowthComparison comparison={build} t={t} compact /> : <>{gearValue(before)} → <b>{gearValue(m.bonus[a])}</b></>}
                            {detailedKitTotals && <small style={{display:'block'}} data-testid={`wx-compare-delta-${a}`}>{signedGear(comparison.deltas[a])}</small>}
                          </dd></div>;
                        })}
                      </dl>}
                      {!ordinaryComparison && ordinaryTotals&&<div className="x2-small" data-testid="wx-merge-compare">
                        <strong>{t('Eligible ordinary Live: total kit bonuses (upgrades and outfit)','Допустимый обычный Live: бонусы комплекта (Merge и стиль)')}</strong>
                        <p>{t('Worn','Надето')}{wornLevel?' · '+t('Level','Уровень')+' '+t(String(wornLevel),MASTERY_ROMAN[wornLevel-1]!):''}
                        {' → '}{t('If equipped','Если надеть')}{level?' · '+t('Level','Уровень')+' '+t(String(level),MASTERY_ROMAN[level-1]!):''}</p>
                        <p>{DELTA_AXES.map(axis=>AXIS[lang][axis]+': '+(ordinaryTotals[0]![axis]).toLocaleString(lang)+' → '+(ordinaryTotals[1]![axis]).toLocaleString(lang)).join(' · ')}</p>
                        <p>{ordinaryTotals.every(x=>DELTA_AXES.every(axis=>x[axis]===ordinaryTotals[0]![axis]))
                          ? t('Same rounded totals. Keep your current kit if you prefer.','Одинаково после округления. Можно оставить текущий комплект.')
                          : t('Keep your current kit or equip this item. Quick and title sets use base gear.','Оставьте текущий комплект или наденьте этот предмет. В быстрых и титульных сетах действуют базовые бонусы.')}</p>
                      </div>}
                      <button type="button" className="x2-cta" style={{minHeight:44}} data-testid={`wx-equip-${m.id}`}
                        data-verdict={courtNoir && !ru ? shown.verdict : undefined}
                        data-fitting-scope={reviewedFitting?.scope}
                        disabled={disabled || Boolean(state.draft) || equipAttempt?.phase === 'saving'} onClick={event => {
                          // Do not say Equip succeeded here; the visible kit still derives from committed state.
                          focusKitAfterCompare.current = gearFocusRecovery && event.detail === 0 ? m.id : undefined;
                          void confirmComparedKit(m.id,reviewedFitting);
                        }}>
                        {equipAttempt?.model === m.id && equipAttempt.phase === 'saving'
                          ? t('Saving…','Сохраняется…') : t('Equip','Надеть')}</button>
                      {!ru && gearTiles && <button type="button" className="x2-btn is-small is-quiet" style={{minHeight:44}}
                        data-testid="cw-gear-keep" data-verdict={courtNoir ? shown.verdict : undefined} disabled={equipAttempt?.phase === 'saving'} onClick={() => setCompareId(undefined)}>
                        Keep worn
                      </button>}
                      {courtNoir && !ru && (() => {
                        const ctx = gearCompareContext(state, m.id, shown, livingGearReq);
                        const look = compareAppearanceNote(m.slot, equippedId, m.id, t);
                        return <details className="pv-wardrobe-disclosure cn-compare-details" data-testid="cn-compare-details">
                          <summary>Details &amp; Quick-set stats</summary>
                          <div className="cn-compare-details-body">
                            {canOpenTarget(m.id) && <button type="button" className="x2-btn is-small is-quiet cn-compare-upgrade" style={{minHeight:44}}
                              data-testid="wx-gear-upgrade-target" data-model={m.id} onClick={()=>openUpgradeTarget(m.id)}>
                              Find copies
                            </button>}
                            {look && <p className="x2-small cw-gear-context" data-testid="wx-compare-new-live-look">Court look: {look}</p>}
                            {ctx?.roleNote && <p className="x2-small cw-gear-context" data-testid="cw-gear-role-note">{ctx.roleNote}</p>}
                            {ctx?.mergeValueNote && <p className="x2-small cw-gear-context" data-testid="cw-gear-merge-note">{ctx.mergeValueNote}</p>}
                            {ordinaryComparison && <p className="x2-small cw-gear-context">Base bonuses (Quick sets): {gearDeltaText(comparison, ru)}</p>}
                          </div>
                        </details>;
                      })()}
                      {collectionReview === m.id && <button type="button" className="x2-btn is-small is-quiet" style={{minHeight:44}}
                        data-testid="wx-back-to-collection" disabled={disabled || equipAttempt?.phase === 'saving'} onClick={backToCollection}>
                        {t('Back to collection','Обратно в коллекцию')}
                      </button>}
                      {equipAttempt?.model === m.id && <small className="x2-small" role="status">
                        {equipAttempt.phase === 'saving'
                          ? t('Waiting for the saved kit.', 'Ожидаем сохранения комплекта.')
                          : t('Not saved. Check the worn kit or try again.', 'Не сохранено. Проверьте комплект или повторите.')}
                      </small>}
                    </div>}
                  </div>;
                  }
                  return (
                    <button
                      key={m.id}
                      type="button"
                      className={`x2-item x2-r-${m.grade} ${on ? 'is-on' : ''}`}
                      data-testid={`wx-equip-${m.id}`}
                      disabled={disabled || on || Boolean(state.draft)}
                      onClick={() => onEquip(m.id)}
                    >
                      {kit ? <KitIcon slot={m.slot} id={m.id} /> : <img src={slotArt(m.slot, m.id).src} alt="" aria-hidden="true" />}
                      <div>
                        <strong className="x2-rarity">{archiveModelName(t, m.id, true)}</strong>
                        <span>
                          {(!beta || Boolean(equippedId)) && DELTA_AXES.filter(a => m.bonus[a] > 0).map(a => `+${kit ? gearValue(m.bonus[a]) : m.bonus[a].toFixed(1)} ${AXIS_SHORT[lang][a]}`).join(' · ')}
                          {kit && !on && (() => {
                            const c = compareToEquipped(equipped, m.id);
                            return <b className="x6-bonus" data-testid="wx-if-equipped" data-verdict={c.verdict}>
                              {t('If equipped', 'При замене')} · {gearVerdictShort(c, t)}{c.verdict !== 'equal' && <> · {gearDeltaText(c, ru)}</>}
                            </b>;
                          })()}
                          {!kit && !on && Math.abs(diff) > 0.05 && (
                            <b style={{ color: diff > 0 ? 'var(--x2-good)' : 'var(--x2-rival)', marginLeft: 6 }}>
                              {diff > 0 ? '▲' : '▼'}{Math.abs(diff).toFixed(1)}
                            </b>
                          )}
                        </span>
                      </div>
                      <span className="x2-item-act">{on ? <><Check size={13} aria-hidden="true" /> {t('On', 'Надето')}</> : t('Equip', 'Надеть')}</span>
                    </button>
                  );
                })}
              </div>
            )}
            {gearReturn && gearReview && <div className="x2-row">
              {!gearReview.viewingReview ? (
                <small data-kit-status="other-slot">{t('Worn in this slot:', 'Надето в этом слоте:')} {gearReview.worn
                  ? archiveModelName(t, gearReview.worn, true) : t('Starter kit', 'Стартовый комплект')}</small>
              ) : gearReview.applied ? (
                <small role="status" data-kit-status="equipped">{t('Equipped:', 'Надето:')} {archiveModelName(t, gearReturn.model, true)}</small>
              ) : (
                <small data-kit-status="review">{t('Review only. Currently equipped:', 'Предмет только сравнивается. Сейчас надето:')} {equippedId
                  ? archiveModelName(t, equippedId, true) : t('Starter kit', 'Стартовый комплект')}</small>
              )}
              <small>{t(`Next: ${gearReturn.rival}`, `Далее: ${gearReturn.rival}`)}</small>
              <button type="button" className="x2-btn is-small" style={{ minHeight: 44 }}
                data-testid="gear-return-matchday" disabled={equipAttempt?.phase === 'saving'}
                onClick={event => { if (!equipInFlight.current) gearReturn.open(event.detail === 0); }}>
                {gearReturn.mode === 'quick' ? t('Quick set setup', 'Подготовка к быстрому сету') : t('Match setup', 'Подготовка к матчу')}
              </button>
            </div>}
            {gearTiles && (!courtNoir || (ru && alternatives > 0)) && wornItem}
          </section>
          {premiumWardrobe && !gearTiles && !caseReturn && athleteMatchCard}

          {gearTiles ? (!(courtNoir&&!ru) && gearTools) : <>
          {kit && clubhouse && convergence && onConfirmKitFitting && !gearReturn && wardrobeDisclosure(t('Fit equipment', 'Подбор экипировки'),
            fittingPanel)}
          {kit && convergence && wardrobeDisclosure(t('Kit attributes and totals', 'Характеристики комплекта'), <LegacyGearSummary state={state} ru={ru} ranks={convergenceGearRanks} showTotals={detailedKitTotals} />)}
          {kit && equipmentMasteryPanel && wardrobeDisclosure(t('Equipment mastery', 'Мастерство экипировки'),equipmentMasteryPanel)}
          {kit&&!gearReturn&&!gearMatch&&duplicatePanel}
          {kit&&!gearReturn&&!gearMatch&&state.archive?.upgradeTargetV1&&wardrobeDisclosure(t('Upgrade target', 'Цель улучшения'),targetPanel,wardrobeTargetRef as React.RefObject<HTMLDetailsElement>)}
          {kit && <OutfitInsigniaShelf state={state} t={t} />}
          {kit && living && wardrobeDisclosure(t('Collection', 'Коллекция') + ` · ${owned.length}`, collectionPanel, wardrobeCollectionRef as React.RefObject<HTMLDetailsElement>)}
          {casesPanel}
          </>}
          {kit && !living && <CollectionPanel reveal={beta} state={state} ru={ru} t={t} disabled={disabled} onEquip={onEquip} />}
        </>
      )}

      {athleteStrip && (skillWebDestination ? <button type="button" className="cn-athlete-strip" data-testid="cw-skill-web-shortcut"
        data-ready={freeSp>0||undefined} aria-label={`${AXIS_ORDER.map(a=>`${AXIS_WORD[a]} level ${athleteStrip[a].level}`).join(', ')}. Open Skill Web${freeSp>0?`, ${freeSp} skill ${freeSp===1?'point':'points'} available`:''}`}
        onClick={openAttributes}><AthleteStrip readout={athleteStrip} free={freeSp} skillWeb/></button>
        : <Tool id="cw-tool-attributes" label="Attributes" title="Attributes" icon={SlidersHorizontal} badge={freeSp > 0 ? `+${freeSp}` : undefined}
        face={{ className: 'cn-athlete-strip', content: <AthleteStrip readout={athleteStrip} free={freeSp}/>,
          label: `${AXIS_ORDER.map(a => `${AXIS_WORD[a]} level ${athleteStrip[a].level}${athleteStrip[a].rank ? `, rank ${athleteStrip[a].rank}` : ''}`).join(', ')}. ${freeSp > 0 ? `${freeSp} skill ${freeSp === 1 ? 'point' : 'points'} to invest. ` : ''}Open attributes` }}>
        <NoirDevelopment.Provider value={true}>{progressionPanel}</NoirDevelopment.Provider></Tool>)}
      {!athleteStrip && premiumWardrobe && training && playingRpg && availableSp(playingRpg)>0 && progressionPanel && !disabled && !state.draft &&
        <button type="button" className="x2-btn pv-primary" data-testid="pv-review-points" onClick={openAttributes}>
          {noirDevelop ? `Review ${freeSp} earned skill ${freeSp===1?'point':'points'}` : <>{t('Invest skill points', 'Вложить очки развития')} · {availableSp(playingRpg)}</>}
        </button>}
      {tab === 'training' && livingTraining && <TrainingCourtContext.Provider value={playingRpg && !state.draft ? { rpg: playingRpg,
        ...(developmentMatch && !developmentMatch.chosen && !disabled ? { match: { rival: developmentMatch.rival, open: developmentMatch.open } } : {}) } : undefined}>{livingTraining}</TrainingCourtContext.Provider>}
      {tab === 'training' && !livingTraining && (
        <section className={training ? 'x6-training' : 'x2-card'} data-testid="wx-training-panel">
          {truthfulTrainingDraft && state.draft && <p className="x2-small" data-testid="wx-training-match-block">
            {t('Finish this match to train.', 'Завершите матч для тренировки.')}
          </p>}
          {premiumAthlete && !clubhouse && progressionPanel}
          {!training && <div className="x2-split">
            <div>
              <span className="x2-eyebrow">{t('Permanent growth', 'Постоянный рост')}</span>
              <h3 className="x2-h3">{t('Drills and coach', 'Тренировки и тренер')}</h3>
            </div>
            <span className="x2-chip is-good x2-num"><Sparkles size={12} aria-hidden="true" />{state.xp} XP</span>
          </div>}
          {training && drillReceipt && !state.draft && !state.development?.home && !state.development?.coach && !earthActive && (
            !state.training && !disabled && (trainingMatch || creditedContinuation)
              ? <TrainingMatchHandoff result={noirDevelop ? drillResult(state, playingRpg, curve, drillReceipt) : undefined} receipt={drillReceipt} target={trainingMatch} continuation={creditedContinuation} ru={ru} t={t} /> :
            <p className="x2-small" role="status" data-testid="wx-training-receipt">
              {t('Training complete', 'Занятие завершено')} · {drillReceipt.axis === 'endurance' ? t('Endurance', 'Выносливость') : AXIS[lang][drillReceipt.axis]}: {t(
                `+${drillReceipt.effort} effort`, `+${drillReceipt.effort} усилий`,
              )}{drillReceipt.gain > 0 && t(` · rank +${drillReceipt.gain}`, ` · ранг +${drillReceipt.gain}`)}
            </p>
          )}
          {training && activeCoach && noirDevelop ? <div className="x2-axis-card club-active-drill cn-active-drill" data-axis={activeCoach.axis} data-testid="wx-active-coach">
            <div className="cn-active-head">
              <div className="cn-active-title tc-coach-run">
                <img src={clubCoach(state).src} alt="" width={40} height={40} decoding="async" />
                <div><strong>{clubCoach(state).name}: {AXIS[lang][activeCoach.axis]}</strong>
                  <p className="x2-small x2-num">+{activeCoach.effort} effort on completion</p></div>
              </div>
              <span className="cn-active-clock x2-num" role="status">{integrity ? visibleDrillClock(activeCoach) : Math.ceil(activeCoach.remainingMs / 1000) + 's'}</span>
            </div>
            {clubhouse && axis !== activeCoach.axis && <div className="cn-active-actions"><button type="button" className="x2-btn is-small cn-active-jump"
              data-testid="wx-view-coach-drill" onClick={() => focusExistingDrill(activeCoach.axis)}>View coach drill</button></div>}
          </div> : training && activeCoach && <div className="x2-row">
            <strong role="status">
              {t('Coach', 'Тренер')} · {AXIS[lang][activeCoach.axis]} · {integrity ? visibleDrillClock(activeCoach) : Math.ceil(activeCoach.remainingMs / 1000) + 's'}
            </strong>
            {clubhouse && axis !== activeCoach.axis && <button type="button" className="x2-btn is-small" style={{minHeight:44}}
              data-testid="wx-view-coach-drill" onClick={() => focusExistingDrill(activeCoach.axis)}>{t('View coach drill', 'К занятию с тренером')}</button>}
          </div>}
          {program && (
            <div className={noirDevelop ? 'x2-axis-card club-active-drill cn-active-drill' : 'x2-axis-card club-active-drill'}
              data-axis={noirDevelop ? program.axis : undefined}
              data-paused={noirDevelop && program.paused ? 'true' : undefined}
              data-testid="wx-active-home-program"
              style={noirDevelop ? undefined : { borderColor: 'rgba(74,222,128,.4)' }}>
              {noirDevelop ? <>
                <div className="cn-active-head">
                  <div className="cn-active-title">
                    <span className="cn-live-dot" aria-hidden="true" />
                    <div>
                      <strong>Drilling: {AXIS[lang][program.axis]}</strong>
                      <p className="x2-small x2-num">+{completion} effort on completion</p>
                    </div>
                  </div>
                  <span className="cn-active-clock x2-num">{integrity ? visibleDrillClock(program) : program.paused ? 'Paused' : `${Math.ceil(program.remainingMs / 1000)}s`}</span>
                </div>
                {clubhouse && training && !earthActive && <ParkedCoachReceipt state={state} receipt={drillReceipt} t={t} ru={ru} />}
                <div className="cn-active-actions">
                  <button type="button" className="x2-btn is-small cn-active-toggle" data-testid="wx-home-toggle" disabled={disabled || (training && Boolean(state.draft || state.development?.coach))} onClick={onToggleHomeProgram} aria-label={program.paused ? 'Resume' : 'Pause'}>
                    {program.paused ? <Play size={14} aria-hidden="true" /> : <Pause size={14} aria-hidden="true" />}
                    <span>{program.paused ? 'Resume' : 'Pause'}</span>
                  </button>
                  <button type="button" className="x2-btn is-small is-quiet cn-active-stop" data-testid="wx-home-cancel" disabled={disabled || (training && Boolean(state.draft || state.development?.coach))} onClick={onCancelHomeProgram} aria-label="Stop drill">
                    <X size={14} aria-hidden="true" />
                    <span>Stop drill</span>
                  </button>
                  {clubhouse && training && axis !== program.axis && <button type="button" className="x2-btn is-small cn-active-jump"
                    data-testid="wx-view-home-drill" onClick={() => focusExistingDrill(program.axis)}>View saved home drill</button>}
                </div>
                {convergence && <small className="x2-small cn-active-note" data-testid="wx-drill-stop-disclosure">Stopping discards only this unfinished drill. Earned effort stays.</small>}
                {offerPausedCoach && DELTA_AXES.some(a => pausedFocusCoachQuote(state, a)) &&
                  <small className="x2-small cn-active-note" data-testid="wx-parked-focus-coach">
                    Choose another skill to use a free coach visit. This drill stays paused.
                  </small>}
              </> : <>
              <div>
                <strong>{t('Drilling', 'Тренировка')}: {AXIS[lang][program.axis]}</strong>
                <p className="x2-small x2-num">{integrity ? visibleDrillClock(program) : program.paused ? t('Paused', 'Пауза') : `${Math.ceil(program.remainingMs / 1000)}s`} · {convergence ? t(`+${completion} effort on completion`, `+${completion} усилий по завершении`) : <>+{completion}{playtest && t(' effort', ' усилий')}</>}</p>
              </div>
              {clubhouse && training && !earthActive && <ParkedCoachReceipt state={state} receipt={drillReceipt} t={t} ru={ru} />}
              <div className="x2-row">
                <button type="button" className="x2-btn is-small" data-testid="wx-home-toggle" style={convergence ? {minHeight:44,minWidth:44} : undefined} disabled={disabled || (training && Boolean(state.draft || state.development?.coach))} onClick={onToggleHomeProgram} aria-label={program.paused ? t('Resume', 'Продолжить') : t('Pause', 'Пауза')}>
                  {program.paused ? <Play size={14} aria-hidden="true" /> : <Pause size={14} aria-hidden="true" />}
                </button>
                <button type="button" className="x2-btn is-small is-quiet" data-testid="wx-home-cancel" style={convergence ? {minHeight:44,minWidth:44} : undefined} disabled={disabled || (training && Boolean(state.draft || state.development?.coach))} onClick={onCancelHomeProgram} aria-label={t('Stop drill', 'Остановить')}>
                  <X size={14} aria-hidden="true" />
                  {convergence && t('Stop drill', 'Остановить')}
                </button>
              </div>
              {clubhouse && training && axis !== program.axis && <button type="button" className="x2-btn is-small" style={{minHeight:44}}
                data-testid="wx-view-home-drill" onClick={() => focusExistingDrill(program.axis)}>{t('View saved home drill', 'К сохранённой домашней тренировке')}</button>}
              {convergence && <small className="x2-small" data-testid="wx-drill-stop-disclosure">{t('Stopping discards only this unfinished drill. Earned effort stays.', 'Остановка отменит только это занятие. Накопленные усилия сохранятся.')}</small>}
              {offerPausedCoach && DELTA_AXES.some(a => pausedFocusCoachQuote(state, a)) &&
                <small className="x2-small" data-testid="wx-parked-focus-coach">
                  {t('Choose another skill to use a free coach visit. This drill stays paused.',
                    'Выберите другой навык для бесплатного занятия с тренером. Эта тренировка останется на паузе.')}
                </small>}
              </>}
            </div>
          )}

          {training && elementFirst && !elementLast && <NoirDevelopment.Provider value={noirDevelop}>{elementTraining}</NoirDevelopment.Provider>}
          {axis === 'endurance' && <NoirDevelopment.Provider value={noirDevelop}>{earthTraining}</NoirDevelopment.Provider>}
          {training && earthActive && !elementActive && axis !== 'endurance' && <div className="x2-row">
            <p className="x2-small" role="status">{t('Endurance training is already active.', 'Уже идёт тренировка выносливости.')}</p>
            <button type="button" className="x2-btn is-small" style={{minHeight:44}} data-testid="wx-open-active-earth"
              onClick={() => setAxis('endurance')}>{t('Open active session', 'Открыть занятие')}</button>
          </div>}
          <div className="x2-list">
            {DELTA_AXES.map(a => {
              if (training && axis !== a) return null;
              const capped = training && perm[a] >= 30;
              const developmentRank = convergenceGearRanks?.[a] ?? 0;
              const shownRank = perm[a] + developmentRank;
              const cost = axisCost(state, a);
              const { effort, goal } = effortProgress(state, a, curve);
              const busy = earthActive || capped || (training && Boolean(state.training)) || Boolean(state.development?.home || state.development?.coach || state.draft);
              const gear = Boolean(state.development?.equipment.includes(a));
              const regularCoach = Boolean(state.development && state.development.appointments > 0 && !busy);
              const pausedCoach = offerPausedCoach ? pausedFocusCoachQuote(state, a) : undefined;
              const canCoach = regularCoach || Boolean(pausedCoach);
              const coachQuote = pausedCoach ?? (convergence && regularCoach ? startCoach(state, a).development?.coach : undefined);
              const currentEffort = homeCredit(state, a, false, curve);
              const trainer = training && convergence && curve && !onBuyHomeEquipment;
              const focusEffort = homeCredit(state, a, true, curve);
              const shortBonus = currentEffort - homeEffort(state, a);
              const focusBonus = focusEffort - homeEffort(state, a) * 5;
              const pendingCoach = state.development?.coach;
              const pending = program?.axis === a ? completion : pendingCoach?.axis === a ? pendingCoach.effort : null;
              const preview = trainer && !capped && (!busy || pending !== null)
                ? creditEffort(state, a, pending ?? currentEffort, curve) : null;
              function impact(projected: DeltaState | null) {
                if (!projected || projected === state) return undefined;
                const { goal, effort } = effortProgress(projected, a, curve);
                const rank = projected.athlete.axes[a] + developmentRank;
                return rank === shownRank
                  ? t(`${Math.max(0, goal - effort)} effort left`, `осталось усилий: ${Math.max(0, goal - effort)}`)
                  : goal > 0
                    ? t(`rank ${rank} · ${effort}/${goal} effort toward the next rank`, `ранг ${rank} · усилия к следующему рангу: ${effort}/${goal}`)
                    : t(`rank ${rank} · MAX`, `ранг ${rank} · МАКС`);
              }
              const selectedImpact = impact(preview);
              const earnedWidth = capped ? 100 : goal > 0 ? Math.min(100, effort / goal * 100) : 0;
              const pendingWidth = clubhouse && pending !== null && goal > 0 && !capped && !state.draft
                ? Math.min(100, (effort + pending) / goal * 100) : 0;
              // Read-only choices. Keep the shared coach visit unless spending one actually saves time.
              const routes = clubhouse && trainer && curve && !busy && !disabled
                ? trainingRankRoutes(state, a, curve, regularCoach) : undefined;
              const describeRoute = ({short, focus, coach, ms}: TrainingRankRoute) => {
                const actions = [coach ? t('Coach', 'Тренер') : '',
                  short ? t(`Short ×${short}`, `Короткая ×${short}`) : '',
                  focus ? t(`Focus ×${focus}`, `Фокус ×${focus}`) : ''].filter(Boolean).join(' + ');
                const seconds = ms / 1_000, mins = Math.floor(seconds / 60), rest = seconds % 60;
                const time = [mins ? t(`${mins} min`, `${mins} мин`) : '',
                  rest ? t(`${rest}s`, `${rest} с`) : ''].filter(Boolean).join(' ');
                return `${actions} · ${time}`;
              };
              const canPreviewChoices = trainer && !busy && !disabled && focusEffort > 0;
              const focusImpact = canPreviewChoices ? impact(creditEffort(state, a, focusEffort, curve)) : undefined;
              const coachImpact = (canPreviewChoices || pausedCoach) && coachQuote ? impact(creditEffort(state, a, coachQuote.effort, curve)) : undefined;
              const improvedEffort = state.development ? homeEffort({
                ...state, development: {...state.development, equipment: [...state.development.equipment, a]}
              }, a) : currentEffort;
              const canGear = Boolean(state.development && !gear && !state.draft && state.athlete.economy.cashCents >= HOME_EQUIPMENT_COST);
              const gearButton = !gear && onBuyHomeEquipment && (
                <button type="button" className="x2-btn is-small is-quiet" data-testid={`wx-home-gear-${a}`} disabled={disabled || !canGear}
                  aria-label={playtest ? t(`Upgrade ${formatCashCents(HOME_EQUIPMENT_COST)} · ${AXIS.en[a]} gear`, `Улучшить ${formatCashCents(HOME_EQUIPMENT_COST)} · ${AXIS.ru[a]}`) : undefined}
                  onClick={() => onBuyHomeEquipment(a)}>
                  {playtest ? t('Upgrade', 'Улучшить') : t('Home gear', 'Инвентарь')} {formatCashCents(HOME_EQUIPMENT_COST)}
                </button>
              );
              const rankRoutePlan = routes && <p className="x2-small" data-testid="wx-training-rank-plan">
                      <strong>{noirDevelop ? `Time to ${AXIS.en[a]} ${routes.nextBaseRank + developmentRank}` : t(`Next base rank ${routes.nextBaseRank} · training time`, `Базовый ранг ${routes.nextBaseRank} · время занятий`)}</strong><br />
                      {t('At Home:', 'Дома:')} {describeRoute(routes.home)}
                      {routes.oneVisit && <span data-testid="wx-training-rank-plan-coach"><br />
                        {t('Use 1 free visit:', 'Один бесплатный визит:')} {describeRoute(routes.oneVisit)}
                      </span>}
                    </p>;
              const otherDrillChoices = <>
                {trainer && trainerBudget?.inc.version === 2 && !busy ? <AthleteTrainerBudget
                  axis={a} state={state} controls={trainerBudget} disabled={disabled} ru={ru} t={t} />
                : trainer ? !capped && <div className="x2-small" data-testid={`wx-drill-gear-yield-${a}`}>
                  {shortBonus || focusBonus
                    ? t(`Trainer bonus included · Short +${shortBonus} · Focus +${focusBonus}`, `Бонус тренажёра учтён · Короткое +${shortBonus} · Фокус +${focusBonus}`)
                    : t('Upgrade the trainer at Home for more effort per session.', 'Улучшите тренажёр дома, чтобы получать больше усилий за занятие.')}
                </div> : <div className="x2-drill-gear" data-testid={`wx-drill-gear-${a}`}>
                  <Dumbbell size={24} aria-hidden="true" />
                  <div>
                    <strong>{earthTraining ? t('Training equipment','Тренажёр') : t('Home gear','Инвентарь')} · {AXIS[lang][a]}</strong>
                    <div className="x2-small" data-testid={`wx-drill-gear-yield-${a}`}>{convergence
                      ? gear ? t(`Now +${currentEffort} effort per short session`, `Теперь +${currentEffort} усилий за короткое занятие`)
                        : t(`Short session · ${currentEffort} → ${improvedEffort} effort`, `Короткое занятие · ${currentEffort} → ${improvedEffort} усилий`)
                      : t('60s · 12 → 18 effort', '60 с · 12 → 18 усилий')}</div>
                  </div>
                  {gear ? <span role="status" className="x2-chip is-good"><Check size={14} aria-hidden="true" />{t('Owned', 'Куплено')}</span> : gearButton}
                </div>}
                <div className="x6-options club-drill-alternatives" role="group" aria-label={t('Other training options', 'Другие варианты тренировки')}>
                  <button type="button" className="x2-btn" data-testid={`wx-train-ext-${a}`} aria-describedby={focusImpact ? `wx-focus-impact-${a}` : undefined} disabled={disabled || busy} onClick={() => onTrainAxis(a, true)}>
                    {(state.world?.functional ? FOCUSED_HOME_MS : EXTENDED_HOME_MS) / 60000} {t('min focus', 'мин фокус')} · +{focusEffort}{convergence && t(' effort', ' усилий')}
                  </button>
                  <button type="button" className="x2-btn" data-testid={`wx-coach-${a}`} aria-describedby={coachImpact ? `wx-coach-impact-${a}` : undefined} disabled={disabled || !canCoach} onClick={() => pausedCoach ? onCoachPausedHome?.(a) : onStartCoach(a)}>
                    {coachQuote
                      ? t(`Coach ${COACH_MS / 1000}s · +${coachQuote.effort} effort`, `Тренер ${COACH_MS / 1000} с · +${coachQuote.effort} усилий`)
                      : <>{t('Coach', 'Тренер')} {state.development?.appointments ?? 0}/{COACH_CAP}</>}
                    {pausedCoach && <small>{t('1 free visit · Home drill stays paused', '1 бесплатный визит · домашняя тренировка останется на паузе')}</small>}
                  </button>
                </div>
                {(focusImpact || coachImpact) && <p className="x2-small">
                  {focusImpact && <span id={`wx-focus-impact-${a}`} data-testid={`wx-focus-impact-${a}`}>{t('Focus: ', 'Фокус: ')}{focusImpact}</span>}
                  {focusImpact && coachImpact && <br/>}
                  {coachImpact && <span id={`wx-coach-impact-${a}`} data-testid={`wx-coach-impact-${a}`}>{t('Coach: ', 'Тренер: ')}{coachImpact}</span>}
                </p>}
                {!convergence && <div className="x6-options">
                  <strong>{t('Available', 'Доступно')} · {state.xp} XP</strong>
                  <button type="button" className="x2-btn is-quiet" data-testid={`wx-improve-${a}`}
                    disabled={disabled || capped || state.xp < cost || Boolean(state.draft)} onClick={() => onImproveAxis(a)}>
                    {t('Raise', 'Поднять')} +1 · {cost} XP
                  </button>
                </div>}
                {!capped && <p className="x2-small x2-train-note" data-testid="wx-train-explain">
                  {convergence ? t('Training raises this attribute when the effort bar is full.', 'Когда шкала усилий заполнится, характеристика вырастет.') : t(`Same permanent +1 two ways: Raise spends ${cost} XP now, or free effort fills ${effort}/${goal}.`,
                    `Один и тот же постоянный +1: «Поднять» тратит ${cost} XP сразу, бесплатные усилия копят ${effort}/${goal}.`)}
                  {' '}
                  {convergence
                    ? t(`Free coach visits: ${state.development?.appointments ?? 0}/${COACH_CAP}, shared across skills; one returns each hour.`,
                        `Бесплатные визиты: ${state.development?.appointments ?? 0}/${COACH_CAP} на все навыки; один возвращается за час.`)
                    : t(`Coach is free: ${COACH_MS / 1000}s, +24 effort, ${COACH_CAP} visits shared by all skills, one back each hour.`,
                        `Тренер бесплатный: ${COACH_MS / 1000} с, +24 усилия, ${COACH_CAP} визита на все навыки, один восстанавливается за час.`)}
                </p>}
              </>;

              const focusMinutes = (state.world?.functional ? FOCUSED_HOME_MS : EXTENDED_HOME_MS) / 60000;
              const coachVisits = state.development?.appointments ?? 0;
              /** Court Noir: one chooser shows every free session with its result, so the sheet below keeps only the trainer and the rules. */
              const desk = noirDevelop && gearTiles && trainer && !capped;
              const noirDrillSheet = noirDevelop ? <div className="cn-drills-sheet" data-axis={a} data-testid="cn-drills-sheet">
                {rankRoutePlan && <div className="cn-rank-route-banner">{rankRoutePlan}</div>}
                {!desk && <div className="cn-drill-choice-grid" role="group" aria-label="Other training options">
                  <div className="cn-drill-choice-card is-focus">
                    <div className="cn-choice-top">
                      <span className="cn-choice-ico" aria-hidden="true"><Hourglass size={16} /></span>
                      <div className="cn-choice-head">
                        <strong>{focusMinutes} min focus</strong>
                        <small>Longer free home drill</small>
                      </div>
                      <span className="cn-choice-pill x2-num">+{focusEffort} effort</span>
                    </div>
                    {focusImpact && <p className="cn-choice-impact" id={`wx-focus-impact-${a}`} data-testid={`wx-focus-impact-${a}`}>Focus: {focusImpact}</p>}
                    <button type="button" className="x2-btn cn-choice-cta is-focus" data-testid={`wx-train-ext-${a}`} aria-describedby={focusImpact ? `wx-focus-impact-${a}` : undefined} disabled={disabled || busy} onClick={() => onTrainAxis(a, true)}>
                      <Play size={15} aria-hidden="true" />
                      <span>Start {focusMinutes} min focus · +{focusEffort} effort</span>
                    </button>
                  </div>
                  <div className="cn-drill-choice-card is-coach">
                    <div className="cn-choice-top">
                      <span className="cn-choice-ico is-gold" aria-hidden="true"><Sparkles size={16} /></span>
                      <div className="cn-choice-head">
                        <strong>Coach {COACH_MS / 1000}s</strong>
                        <small>{pausedCoach ? '1 free visit · Home drill stays paused' : 'Fast free effort boost'}</small>
                      </div>
                      <span className="cn-choice-visits" aria-label={`${coachVisits} of ${COACH_CAP} free coach visits`}>
                        <span className="cn-visit-pips" aria-hidden="true">{Array.from({ length: COACH_CAP }, (_, i) => <i key={i} data-filled={i < coachVisits || undefined} />)}</span>
                        <span className="x2-num">{coachVisits}/{COACH_CAP}</span>
                      </span>
                    </div>
                    {coachImpact && <p className="cn-choice-impact" id={`wx-coach-impact-${a}`} data-testid={`wx-coach-impact-${a}`}>Coach: {coachImpact}</p>}
                    <button type="button" className="x2-btn cn-choice-cta is-coach" data-testid={`wx-coach-${a}`} aria-describedby={coachImpact ? `wx-coach-impact-${a}` : undefined} disabled={disabled || !canCoach} onClick={() => pausedCoach ? onCoachPausedHome?.(a) : onStartCoach(a)}>
                      {coachQuote
                        ? `Coach ${COACH_MS / 1000}s · +${coachQuote.effort} effort`
                        : `Coach ${coachVisits}/${COACH_CAP}`}
                    </button>
                  </div>
                </div>}
                {trainer && trainerBudget?.inc.version === 2 && !busy ? <div className="cn-trainer-budget-wrap">
                  <AthleteTrainerBudget noir axis={a} state={state} controls={trainerBudget} disabled={disabled} ru={ru} t={t} />
                </div> : trainer ? !capped && <div className="x2-small" data-testid={`wx-drill-gear-yield-${a}`}>
                  {shortBonus || focusBonus
                    ? `Trainer bonus included · Short +${shortBonus} · Focus +${focusBonus}`
                    : 'Upgrade the trainer at Home for more effort per session.'}
                </div> : <div className="x2-drill-gear" data-testid={`wx-drill-gear-${a}`}>
                  <Dumbbell size={24} aria-hidden="true" />
                  <div>
                    <strong>{earthTraining ? 'Training equipment' : 'Home gear'} · {AXIS[lang][a]}</strong>
                    <div className="x2-small" data-testid={`wx-drill-gear-yield-${a}`}>{convergence
                      ? gear ? `Now +${currentEffort} effort per short session`
                        : `Short session · ${currentEffort} → ${improvedEffort} effort`
                      : '60s · 12 → 18 effort'}</div>
                  </div>
                  {gear ? <span role="status" className="x2-chip is-good"><Check size={14} aria-hidden="true" />Owned</span> : gearButton}
                </div>}
                {!capped && <details className="cn-drill-rules-fold">
                  <summary>Drill &amp; free coach rules</summary>
                  <p className="x2-small x2-train-note" data-testid="wx-train-explain">
                    Training raises this attribute when the effort bar is full. Free coach visits: {coachVisits}/{COACH_CAP}, shared across skills; one returns each hour.
                  </p>
                </details>}
              </div> : null;

              return (
                <div key={a} data-axis={noirDevelop ? a : undefined} className={training ? `x2-axis-card club-selected-drill${premiumWardrobe ? ' pv-base-drill' : ''}` : "x2-axis-card"}>
                  {training ? <>
                    {desk ? <TrainingChoice axis={a} state={state} rpg={playingRpg} developed={developmentRank} curve={curve} world={trainerBudget?.inc.world} idle={!busy} pausedCoach={Boolean(pausedCoach)}
                      pending={pending ?? undefined} disabled={disabled} quiet={Boolean(trainingMatch && drillReceipt?.gain)} start={kind => kind !== 'coach' ? onTrainAxis(a, kind === 'focus') : pausedCoach ? onCoachPausedHome?.(a) : onStartCoach(a)}
                      ids={{ pick: { coach: `wx-pick-coach-${a}`, home: `wx-pick-home-${a}`, focus: `wx-pick-focus-${a}` }, start: { coach: `wx-coach-${a}`, home: `wx-train-${a}`, focus: `wx-train-ext-${a}` }, effort: 'wx-drill-effort' }} />
                    : <div className={premiumAthlete ? "x6-stage em2-drill-stage" : "x6-stage"} data-axis={noirDevelop ? a : undefined} data-athlete-kit-color={athleteKitColor} data-club-stage={clubhouse && unifiedAlphaVisualWorldEnabled() ? Math.min(3, state.cleared) : undefined}>
                      {courtNoir ? <span className="tc-exercise-art" data-axis={a} aria-hidden="true"><img data-testid="cn-drill-art" className="cn-drill-art" src={`/assets/career-art/home/${{ power: 'pushups', agility: 'footwork', control: 'wall' }[a]}.webp`} alt="" width={320} height={320} decoding="async" draggable={false} /></span> : <WaveX3AthleteHero equipped={equipped} pose="showcase" className="" testId="wx-drill-athlete" />}
                      <div>
                        <span className="x2-eyebrow">{noirDevelop ? 'Next base rank' : earthTraining ? ({power:t('Shot pace','Скорость удара'),agility:t('Court coverage','Движение по корту'),control:t('Shot placement','Точность удара')}[a]) : t('Permanent', 'Навык')}</span>
                        <h3>{AXIS[lang][a]} <span className="club-drill-ranks">{noirDevelop ? <span data-testid="road13-drill-base-rank">Base {perm[a]}{capped ? ' · MAX' : ` → ${perm[a]+1}`}</span>
                          : capped ? t('MAX', 'МАКС') : beta ? `${shownRank} → ${shownRank+1}` : '+1'}</span></h3>
                        {noirDevelop ? <div className="cn-drill-effort-row">
                          {!capped && <strong className="x2-num">{effort}/{goal} effort</strong>}
                          {routes && routes.home.focus === 0 && routes.home.short > 0 && <small className="cn-drill-rank-count" data-testid="cn-drill-rank-count">{routes.home.short === 1 ? 'Next rank after this drill' : `Next rank in ${routes.home.short} short drills`}</small>}
                          {developmentRank > 0 && <small className="road13-drill-development" data-testid="road13-drill-permanent">Development +{developmentRank} · separate</small>}
                        </div> : !capped && <strong className="x2-num">{earthTraining ? t('Effort for +1','Усилия для +1') : t('Effort','Усилие')} {effort}/{goal}</strong>}
                        <div className="x2-meter" role="progressbar" aria-label={t('Earned effort', 'Накопленные усилия')}
                          aria-valuemax={goal || 1} aria-valuenow={capped ? goal || 1 : Math.min(effort, goal)}
                          style={pendingWidth > earnedWidth ? {position:'relative'} : undefined}>
                          <span style={{width: `${earnedWidth}%`}} />
                          {pendingWidth > earnedWidth && <span aria-hidden="true" style={{
                            position:'absolute', insetBlock:0, insetInlineStart:`${earnedWidth}%`, width:`${pendingWidth - earnedWidth}%`,
                            background:'repeating-linear-gradient(135deg, #e7bc81 0 2px, #624f38 2px 4px)',
                          }} />}
                        </div>
                        {gearTiles && !capped && <DrillEffect state={state} rpg={playingRpg} axis={a} ru={ru} t={t} />}
                        {convergence && !gearTiles && (premiumWardrobe || developmentRank > 0) && <small className="x2-small" data-testid="wx-drill-development-contribution">{t(
                          premiumWardrobe ? `Base ${perm[a]} · Development +${developmentRank} · Gear separate` : `${perm[a]} base rank + ${developmentRank} development rank. Gear is separate.`,
                          premiumWardrobe ? `База ${perm[a]} · Развитие +${developmentRank} · Экипировка отдельно` : `${perm[a]} базовый ранг + ${developmentRank} ранг развития. Экипировка отдельно.`,
                        )}</small>}
                      </div>
                    </div>}
                    {/* Career World: the bar above already says how much is left. */}
                    {convergence && !capped && !gearTiles && <p className="x2-small" data-testid="wx-drill-remaining">
                      {t('Effort to next rank', 'Усилий до повышения')} · {Math.max(0,goal-effort)}
                      {selectedImpact && <span data-testid="wx-training-impact"><br/>
                        {pending !== null ? t('On completion: ', 'По завершении: ') : t('Short session: ', 'Короткое занятие: ')}
                        {selectedImpact}
                      </span>}
                      {!preview && program?.axis===a && <> · {t('On completion', 'По завершении')} +{completion}</>}
                    </p>}
                    {!premiumWardrobe && rankRoutePlan}
                    {!desk && !(elementLast && capped) && <button type="button" className="x2-cta club-drill-primary" style={convergence ? {minHeight:44}:undefined} data-testid={`wx-train-${a}`} disabled={disabled || busy} onClick={() => onTrainAxis(a, false)}>
                      <Play size={16} aria-hidden="true" />
                      {t('Train', 'Тренировка')} {HOME_MS / 1000}{t('s', ' с')} · {t('Free', 'Бесплатно')} +{homeCredit(state, a, false, curve)} {t('effort', 'усилий')}
                    </button>}
                    {gearTiles ? !(elementLast && capped) && (!desk || door('trainer') || Boolean(state.development?.home)) && <div className={noirDevelop ? 'cw-drill-more cn-drill-more' : 'cw-drill-more'}><Tool id="cw-tool-drills" label={desk ? 'Trainer and rank plan' : 'Longer drill or coach'} title={desk ? 'Trainer and rank plan' : 'Focus, coach and time to rank'} badge={noirDevelop && !desk && state.development ? `Coach ${coachVisits}/${COACH_CAP}` : undefined} icon={Hourglass}>{noirDrillSheet ?? <>{rankRoutePlan}{otherDrillChoices}</>}</Tool></div>
                    : premiumWardrobe ? <details className="pv-panel pv-disclosure pv-drill-options" data-testid="pv-training-options">
                      <summary>{t('Focus, coach & time to rank', 'Фокус, тренер и время до ранга')}</summary>
                      {rankRoutePlan}
                      {otherDrillChoices}
                    </details> : otherDrillChoices}
                  </> : <>
                    <div>
                      <strong>{AXIS[lang][a]} <span className="x2-num">{perm[a].toFixed(1)}</span></strong>
                      <p className="x2-small x2-num">{t('Effort', 'Усилие')} {effort}/{goal}</p>
                    </div>
                    <button type="button" className="x2-btn" data-testid={`wx-train-${a}`} disabled={disabled || busy} onClick={() => onTrainAxis(a, false)}>
                      <Dumbbell size={14} aria-hidden="true" />
                      {t('Drill', 'Тренировка')} +{homeCredit(state, a, false, curve)}
                    </button>
                    <div className="x2-meter"><span style={{ width: `${goal ? Math.min(100, (effort / goal) * 100) : 0}%`, background: 'var(--x2-good)' }} /></div>
                    {state.xp >= cost && !state.draft ? (
                      <button type="button" className="x2-btn is-small is-good" data-testid={`wx-improve-${a}`} disabled={disabled} onClick={() => onImproveAxis(a)}>
                        <Sparkles size={13} aria-hidden="true" />{t('Raise', 'Поднять')} +1 · {cost} XP
                      </button>
                    ) : (
                      <p className="x2-small x2-num x2-axis-next">{t(`Next +1 at ${cost} XP`, `Следующий +1 за ${cost} XP`)}</p>
                    )}
                    <details className="x2-axis-more">
                      <summary data-testid={`wx-more-${a}`}>{t('More', 'Ещё')}</summary>
                      <div className="x2-axis-more-row">
                        <button type="button" className="x2-btn is-small is-quiet" data-testid={`wx-train-ext-${a}`} disabled={disabled || busy} onClick={() => onTrainAxis(a, true)}>
                          {t('5 min focus', '5 мин фокус')}
                        </button>
                        <button type="button" className="x2-btn is-small is-quiet" data-testid={`wx-coach-${a}`} disabled={disabled || !canCoach} onClick={() => onStartCoach(a)}>
                          {coachQuote
                          ? t(`Coach ${COACH_MS / 1000}s · +${coachQuote.effort} effort`, `Тренер ${COACH_MS / 1000} с · +${coachQuote.effort} усилий`)
                          : <>{t('Coach', 'Тренер')} {state.development?.appointments ?? 0}/{COACH_CAP}</>}
                        </button>
                        {gearButton}
                      </div>
                    </details>
                  </>}
                </div>
              );
            })}
          </div>
          {elementLast && <div className="cw-element-drill"><NoirDevelopment.Provider value={noirDevelop}>{elementTraining}</NoirDevelopment.Provider></div>}
          {training && !gearTiles && !elementFirst && elementTraining && <details className="pv-panel pv-disclosure pv-advanced-drill" data-testid="pv-idle-element-training">
            <summary>{t('Post-cap element training', 'Тренировка стихий после лимита')}</summary>
            {elementTraining}
          </details>}
          {premiumAthlete && clubhouse && !gearTiles && progressionPanel}
        </section>
      )}

      {tab === 'partner' && (
        <>
          <section className="x2-card" data-testid="wx-partner-panel">
            {!premiumAthlete && <>
            <div className="x2-split">
              <div>
                <span className="x2-eyebrow">{t('Doubles pair', 'Пара')}</span>
                <h3 className="x2-h3">{playtest ? t('Your side', 'Ваша сторона') : t('Partner and side', 'Напарник и сторона')}</h3>
              </div>
              <div className="x2-seg" data-testid="wx-side-choice" role="radiogroup" aria-label={t('Court side', 'Сторона корта')} aria-describedby={truthUi ? 'wx-side-mode' : undefined}>
                {(['left', 'right'] as const).map(side => (
                  <button
                    key={side}
                    type="button"
                    role="radio"
                    aria-checked={state.athlete.preferredSide === side}
                    aria-describedby={truthUi ? 'wx-side-mode' : undefined}
                    data-testid={`wx-side-${side}`}
                    disabled={disabled || !state.cleared || Boolean(state.draft)}
                    onClick={() => onSelectSide(side)}
                  >
                    {side === 'left' ? t('Left', 'Лево') : t('Right', 'Право')}
                  </button>
                ))}
              </div>
            </div>
            {truthUi && <p className="x2-small" id="wx-side-mode" data-testid="wx-side-mode">
              {sideMode}
            </p>}
            {!state.cleared && <p className="x2-small">{t('Partner changes open after your first club title.', 'Смена напарника откроется после первого клубного титула.')}</p>}
</>}
            {(() => {
              const partners = Object.values(PARTNERS_CATALOG)
                .sort((a, b) => playtest ? partnerDisplayRank(b.id) - partnerDisplayRank(a.id) : 0);
              const renderPartner = (p: (typeof partners)[number]) => {
                  const selected = state.athlete.selectedPartnerId === p.id;
                  const storyLink = onOpenChapter && <StoryLink state={state} ru={ru} chapter={partnerChapter(state, p.id)}
                    onOpen={onOpenChapter} testId={`living5-story-partner-${p.id}`} />;
                  const trial = state.trialPartner === p.id;
                  const played = Boolean(state.athlete.story.pairHistory?.[p.id]?.played);
                  const growth = truthUi ? getPartnerGrowth(state.athlete, p.id) : undefined;
                  const form = gearTiles && state.archive ? partnerForm(state, playingRpg, p.id) : undefined; // Career World: the partner at the level the court gives them.
                  const axes = form?.axes ?? growth?.effectiveAxes ?? p.axes, nowAxes = form ? partnerForm(state, playingRpg, state.athlete.selectedPartnerId).axes : partnerNow?.effectiveAxes ?? axes;
                  const veteranForm=!form&&selected&&typeof location!=='undefined'&&premiumSport4Enabled(new URLSearchParams(location.search))?(state.draft?state.draft.partnerGrowthV1:veteranPartnerGrowth(state,p.id)):undefined;
                  const chem = growth?.chemistry ?? state.athlete.partnerChemistry[p.id] ?? p.baseChemistry;
                  const axisBreakdown = growth && !form && <details className="x2-axis-more" data-testid={`wx-partner-breakdown-${p.id}`} style={{gridColumn:'1 / -1',padding:'0 8px 4px'}}>
                    <summary>{t('Base + earned growth', 'База + рост')}</summary>
                    <p className="x2-small x2-num">{DELTA_AXES.map(a =>
                      `${AXIS_SHORT[lang][a]} ${growth.baseAxes[a]} + ${growth.bonusAxes[a]} = ${axes[a]}`
                    ).join(' · ')}</p>
                  </details>;
                  const locked = disabled || !state.cleared || Boolean(state.draft);
                  const matchupFit = clubhouse && nextRivalName && (selected || state.cleared > 0)
                    ? partnerMatchupFit(p.name, axes, nextRivalName, t) : undefined;
                  const comparisonAvailable = partnerNow && !selected && state.cleared > 0 &&
                    careerPartnerEligible(state, p.id) && (!clubhouse || !locked);
                  const compactComparison = premiumWardrobe && comparisonAvailable && partnerNow && currentPartner;
                  const otherVitals = <p className="x2-small x2-num">
                    {t('Chemistry', 'Сыгранность')} {chem} · {truthUi && t('Current: ', 'Сейчас: ')}{AXIS_SHORT[lang].power} {axes.power} · {AXIS_SHORT[lang].agility} {axes.agility} · {AXIS_SHORT[lang].control} {axes.control}
                  </p>;
                  const matchupNote = matchupFit && <p className="x2-small" data-testid={`wx-partner-matchup-fit-${p.id}`}>{matchupFit}</p>;
                  const fitNote = noirDevelop && pairing ? partnerFitNote(p.id,state.athlete.axes) : undefined;
                  const fitRole = fitNote?.split(' — ')[0];
                  if (noirDevelop && pairing && (selected || comparisonAvailable)) {
                    const name = p.name;
                    const rank = partnerRanks?.[p.id];
                    const detailBody = <div>
                      {rank && <PartnerRank rank={rank} t={t}/>}
                      {form && <PartnerLevel step={form.step} ru={false}/>}
                      {pairStory?.(p.id)}
                      <span className="r9-pair-numbers">{!selected && <b>Chemistry {chem}</b>}{DELTA_AXES.map(axis=><span key={axis}>{AXIS.en[axis]} <b data-testid={selected && truthUi ? `wx-partner-axis-${axis}` : undefined}>{axes[axis]}</b></span>)}</span>
                      {growth?.nextMilestone && <p>Next duo rank: chemistry {Math.min(chem,growth.nextMilestone.chemistry)}/{growth.nextMilestone.chemistry}, sets {Math.min(growth.played,growth.nextMilestone.played)}/{growth.nextMilestone.played}{growth.nextMilestone.wins > 0 && <>, wins {Math.min(growth.wins,growth.nextMilestone.wins)}/{growth.nextMilestone.wins}</>}.</p>}
                      {axisBreakdown}{matchupNote}{storyLink}
                      {fitNote && <p data-testid={`cw-partner-fit-${p.id}`}>{fitNote}</p>}
                    </div>;
                    if(selected) return <details className="r9-pair-card r9-current r9-current-summary-card r9-duo-poster" key={p.id} data-testid={`wx-partner-${p.id}`}>
                      <summary className="r9-current-summary" aria-label={`Current pair ${displayName ?? state.athlete.athleteName} & ${name}. Pair details and story`}>
                        <div className="r9-duo-scene" data-testid="cn-duo-poster" style={clubPosterStyle}>
                          <div className="r9-duo-players"><HeroFace full alt=""/><img src={partnerPortrait(p.id,playtest)} alt=""/></div>
                          <div className="r9-duo-caption"><small>Current pair · Details</small><strong>{displayName ?? state.athlete.athleteName} &amp; {name}</strong>
                            {fitRole && <span className="r9-duo-role">{fitRole}</span>}
                            <span className="r9-current-meta" data-testid="wx-current-partner-growth"><span>Chemistry <b>{chem}</b></span>{growth && <span>Duo <b>{growth.rank}/4</b></span>}</span>
                            {growth && <span className="r9-duo-rank" data-testid="cn-duo-rank-name">{growth.rankLabel}</span>}
                          </div>
                        </div><ChevronDown size={16} aria-hidden="true"/>
                      </summary>
                      <div className="r9-pair-more r9-current-detail">{detailBody}</div>
                    </details>;
                    return <article className="r9-pair-card r9-candidate-poster" key={p.id} data-testid={`wx-partner-${p.id}`} data-featured-trial={featuredTrial === p.id || undefined}>
                      <div className="r9-candidate-stage">
                        <div className="r9-candidate-art"><img src={partnerPortrait(p.id,playtest)} alt=""/></div>
                        <div className="r9-candidate-name">
                          <small className="r9-pair-role" data-testid={trial?undefined:`wx-partner-role-${p.id}`}>{fitRole ?? (played ? 'Ready to pair up' : 'Trial partner')}</small>
                          <strong>{name}</strong>
                        </div>
                        <div className="r9-pair-compare r9-candidate-compare" data-testid={`inc2-compare-${p.id}`} aria-label={`Current → candidate: ${currentPartner?.name} to ${name}`}>
                          <small className="r9-chemistry-compare" data-testid={`cn-partner-chemistry-${p.id}`}>Chemistry <b>{partnerNow?.chemistry ?? chem} → {chem}</b>{played && <span> · Played together</span>}</small>
                          {DELTA_AXES.map(axis=><span key={axis} className={`r9-delta-chip${axes[axis]===nowAxes[axis]?' is-even':''}`} data-up={axes[axis]>nowAxes[axis] || undefined} data-even={axes[axis]===nowAxes[axis] || undefined} data-testid={`pv-partner-tradeoff-${axis}`}><small>{AXIS.en[axis]}</small><b>{nowAxes[axis]} → {axes[axis]}</b></span>)}
                        </div>
                      </div>
                      {!selected && <div className="r9-pair-actions">
                        {trial && onOpenTrial && !locked && <button type="button" className="x2-btn is-small is-gold r9-primary-action" data-testid="wx-open-trial-match" onClick={onOpenTrial}>{trialMatchMode === 'quick' ? 'Quick trial setup' : 'Trial setup'} · {name.split(' ')[0]}</button>}
                        <button type="button" className={`x2-btn is-small ${played ? 'r9-pair-up' : trial ? 'is-quiet' : 'r9-trial r9-primary-action'}`} data-testid={`wx-${played?'switch':'trial'}-${p.id}`}
                          disabled={locked} aria-pressed={played ? undefined : trial} onClick={()=>played?onSwitchPartner(p.id):onInviteTrial(p.id)}>
                          {played ? 'Pair up' : trial ? 'Cancel trial' : 'Queue trial set'}</button>
                      </div>}
                      {trial && <p className="r9-trial-note" data-testid="wx-queued-trial">Next regular set: {name.split(' ')[0]}. Title sets: {currentPartner?.name.split(' ')[0] ?? 'current partner'}.</p>}
                      <details className="r9-pair-more"><summary>Player details</summary>{detailBody}</details>
                      {partnerComparison && !selected && played && !locked && <PartnerCourtComparison key={`${state.matchSeq}:${state.txSeq}:${state.athlete.selectedPartnerId}:${partnerComparison.target.rival}:${partnerComparison.side}:${partnerComparison.plan}:${JSON.stringify(partnerComparison.rpg)}`} context={partnerComparison} id={p.id} t={t}/>}
                    </article>;
                  }
                  if (noirDevelop && pairing && !selected && !comparisonAvailable) {
                    const rank = partnerRanks?.[p.id];
                    const unlockLabel = !careerPartnerEligible(state, p.id)
                      ? (state.world && p.id === 'partner_lucas' ? 'Unlocks after second club title' : 'Unlocks after first club title')
                      : !state.cleared ? 'Unlocks after first club title' : state.draft ? 'Finish current set' : 'Unavailable right now';
                    return <article className="r9-pair-card r9-future" key={p.id} data-testid={`wx-partner-${p.id}`} data-noir-future-partner="true">
                      <div className="r9-pair-person">
                        <div className="r9-pair-portraits"><img src={partnerPortrait(p.id, playtest)} alt={p.name}/></div>
                        <div>
                          <span className="r9-future-badge">{unlockLabel}</span>
                          <strong>{p.name}</strong>
                          {fitRole && <small className="r9-pair-role" data-testid={`wx-partner-role-${p.id}`}>{fitRole}</small>}
                          {form && <span className="r9-future-role"><PartnerLevel step={form.step} ru={false}/></span>}
                        </div>
                      </div>
                      <div className="r9-future-stats" aria-label="Partner court stats preview">
                        {DELTA_AXES.map(axis => <span key={axis} className="r9-delta-chip is-stat">{AXIS.en[axis]} <b>{axes[axis]}</b></span>)}
                        <span className="r9-delta-chip is-stat">Chemistry <b>{chem}</b></span>
                      </div>
                      <details className="r9-pair-more">
                        <summary>Player details</summary>
                        <div>
                          {rank && <PartnerRank rank={rank} t={t}/>}
                          {fitNote && <p data-testid={`cw-partner-fit-${p.id}`}>{fitNote}</p>}
                          {pairStory?.(p.id)}
                          {matchupNote}{storyLink}
                        </div>
                      </details>
                    </article>;
                  }
                  if (playtest && selected) return (
                    <div key={p.id} className="x7-duo" data-testid={`wx-partner-${p.id}`}>
                      <div className="x3-duo-stack" aria-hidden="true">
                        <img className="x3-duo-back" src={partnerPortrait(p.id, playtest)} alt="" />
                        <HeroFace className="x3-duo-front" alt="" />
                      </div>
                      <div className="club-current-pair">
                        <span className="x2-eyebrow"><UserCheck size={14} aria-hidden="true" /> {t('Current pair', 'В паре')}</span>
                        <h3 className="x2-h3">{displayName ?? state.athlete.athleteName} &amp; {p.name}</h3>
                        {partnerRanks?.[p.id] && <PartnerRank rank={partnerRanks[p.id]!} t={t} />}
                        {form && <PartnerLevel step={form.step} ru={ru} />}
                        {pairStory?.(p.id)}
                        <strong>{t('Chemistry', 'Сыгранность')} {chem}</strong>
                        {clubhouse && growth && <div className="x2-small" data-testid="wx-current-partner-growth">
                          <strong>{t(`Duo rank ${growth.rank}/4`, `Уровень пары ${growth.rank}/4`)}</strong>
                          {growth.nextMilestone ? <details>
                            <summary>{t('Next duo rank', 'Следующий уровень пары')}</summary>
                            <p>{t('Chemistry', 'Сыгранность')}: {Math.min(chem, growth.nextMilestone.chemistry)}/{growth.nextMilestone.chemistry}
                              {' · '}{t('Sets together', 'Сеты вместе')}: {Math.min(growth.played, growth.nextMilestone.played)}/{growth.nextMilestone.played}
                              {growth.nextMilestone.wins > 0 && <> · {t('Wins together', 'Победы вместе')}: {Math.min(growth.wins, growth.nextMilestone.wins)}/{growth.nextMilestone.wins}</>}</p>
                          </details> : gearTiles ? null : <p>{veteranForm?t('Base duo rank complete · Live form continues','Базовый уровень пары максимален · форма Live растёт дальше'):t('Highest duo rank reached', 'Достигнут высший уровень пары')}</p>}
                        </div>}
                        {veteranForm&&<VeteranPartnerReadout profile={veteranForm} t={t} plain={gearTiles} frozen={Boolean(state.draft)}/>}
                        {onOpenChapter && storyLink}
                      </div>
                      <div className="x7-axes">
                        <b>{veteranForm?t('Standard form','Обычная форма'):truthUi ? t('Current', 'Сейчас') : p.name.split(' ')[0]}</b>
                        {DELTA_AXES.map(a => <span key={a}>{AXIS[lang][a]} <b data-testid={truthUi ? `wx-partner-axis-${a}` : undefined}>{axes[a]}</b></span>)}
                      </div>
                      {matchupFit && <p className="x2-small" style={{ gridColumn: '1 / -1', margin: 0 }} data-testid={`wx-partner-matchup-fit-${p.id}`}>{matchupFit}</p>}
                      {axisBreakdown}
                    </div>
                  );
                  return (
                    <div key={p.id} className={`x2-partner ${selected ? 'is-on' : ''}${featuredTrial === p.id ? ' club-trial-pair' : ''}`}
                      data-testid={`wx-partner-${p.id}`} data-featured-trial={featuredTrial === p.id || undefined}>
                      {featuredTrial === p.id ? <div className="club-trial-lineup" aria-hidden="true">
                        <HeroFace alt="" />
                        <img src={partnerPortrait(p.id, playtest)} alt="" />
                      </div> : <img src={partnerPortrait(p.id, playtest)} alt={p.name} />}
                      <div>
                        <strong>{featuredTrial === p.id ? `${displayName ?? state.athlete.athleteName} & ${p.name}` : p.name}</strong>
                        {playtest && !state.cleared && <span className="x2-small"> · {t('Locked', 'Закрыто')}</span>}
                        {partnerRanks?.[p.id] && <PartnerRank rank={partnerRanks[p.id]!} t={t} />}
                        {form && state.cleared > 0 && <PartnerLevel step={form.step} ru={ru} />}
                        {pairStory?.(p.id)}
                        {compactComparison && partnerNow && currentPartner ? <>
                          {courtNoir && !ru ? <div className="cn-partner-contrast" data-testid={`inc2-compare-${p.id}`}>
                            <small>{played ? 'Pair up' : 'Trial'} vs {currentPartner.name}</small>
                            <div>{DELTA_AXES.every(axis => axes[axis] === nowAxes[axis]) ? <span>Same court stats</span> :
                              DELTA_AXES.filter(axis => axes[axis] !== nowAxes[axis]).map(axis => <span key={axis}
                                data-up={axes[axis] > nowAxes[axis] || undefined} data-testid={`pv-partner-tradeoff-${axis}`}>
                                {AXIS.en[axis]} <b>{signedGear(axes[axis] - nowAxes[axis])}</b>
                              </span>)}</div>
                          </div> : <div className="pv-pair-tradeoff" data-testid={`inc2-compare-${p.id}`}>
                            <small>{played ? t('Switch vs','Замена вместо') : t('Trial vs','Проба вместо')} {currentPartner.name}</small>
                            <div>{DELTA_AXES.map(key => <span key={key} data-testid={`pv-partner-tradeoff-${key}`}>
                              {AXIS_SHORT[lang][key]} {signedGear(axes[key] - nowAxes[key])}
                            </span>)}
                              <span>{t('Chemistry','Сыгранность')} {gearTiles ? `${chem}/100` : signedGear(chem - partnerNow.chemistry)}</span>
                            </div>
                          </div>}
                          <details className="pv-disclosure pv-pair-detail">
                            <summary>{gearTiles ? t('Details','Подробнее') : t('Player details','Подробнее о напарнике')}</summary>
                            {!ru && courtNoir && !selected && state.cleared > 0 && careerPartnerEligible(state, p.id) && !played && !trial && <p className="x2-small cn-partner-trial-note">Play one regular trial set before pairing up.</p>}
                            {!ru && gearTiles && partnerFitNote(p.id, state.athlete.axes) && <p className="x2-small" data-testid={`cw-partner-fit-${p.id}`}>{partnerFitNote(p.id, state.athlete.axes)}</p>}
                            {otherVitals}{matchupNote}{storyLink}
                          </details>
                        </> : <>{otherVitals}{matchupNote}{storyLink}</>}
                        {!compactComparison && comparisonAvailable && partnerNow && (
                          <p className="x2-small x2-num" data-testid={`inc2-compare-${p.id}`}>{clubhouse && currentPartner
                            ? (played ? t('Switch vs', 'Замена вместо') : t('Trial vs', 'Проба вместо')) + ' ' + currentPartner.name
                            : t(...choiceCopy.versus)} · {DELTA_AXES.map(key => {
                            const diff = axes[key] - nowAxes[key];
                            return `${AXIS_SHORT[lang][key]} ${diff > 0 ? '+' : ''}${diff}`;
                          }).join(' · ')}{clubhouse && <> · {t('Chemistry', 'Сыгранность')} {signedGear(chem - partnerNow.chemistry)}</>}</p>
                        )}
                        {partnerComparison && played && !selected && !locked && <PartnerCourtComparison
                          key={`${state.athlete.createdAtMs}:${state.matchSeq}:${state.txSeq}:${state.athlete.selectedPartnerId}:${partnerComparison.target.rival}:${partnerComparison.plan}:${partnerComparison.side}:${JSON.stringify(partnerComparison.rpg)}`}
                          context={partnerComparison} id={p.id} t={t}/>}
                        {truthUi && playtest && !selected && state.cleared > 0 && careerPartnerEligible(state, p.id) && !played && (!courtNoir || ru || trial) && (
                          <p className="x2-small cn-partner-trial-note" data-testid={trial ? 'wx-queued-trial' : undefined}>
                            {trial
                              ? t('Queued for your next regular set. Title sets keep your usual partner.', 'Запланирован на следующий обычный сет. В титульном сете — ваш постоянный напарник.')
                              : premiumWardrobe
                                ? t('One regular trial before pairing.', 'Один обычный пробный сет перед выбором.')
                                : t('Play a regular trial set before choosing this partner.', 'Сыграйте обычный пробный сет, прежде чем выбрать напарника.')}
                          </p>
                        )}
                        {trial && onOpenTrial && !locked && careerPartnerEligible(state, p.id) && <button type="button" className="x2-btn is-small is-quiet"
                          data-testid="wx-open-trial-match" onClick={onOpenTrial}>
                          {trialMatchMode === 'quick' ? t('Open Quick set', 'К быстрому сету') : t('Open regular set', 'К обычному сету')}
                        </button>}
                      </div>
                      {selected ? (
                        <span className="x2-chip is-ally"><UserCheck size={12} aria-hidden="true" />{t('Pair', 'В паре')}</span>
                      ) : playtest && state.cleared > 0 && !careerPartnerEligible(state, p.id) ? (
                        <span className="x2-small">{t('After stage 2', 'После этапа 2')}</span>
                      ) : played ? (
                        <button type="button" className="x2-btn is-small" data-testid={`wx-switch-${p.id}`} disabled={locked} onClick={() => onSwitchPartner(p.id)}>
                          {t('Pair up', 'Выбрать')}
                        </button>
                      ) : (
                        <button type="button" className={`x2-btn is-small ${trial ? 'is-gold' : 'is-quiet'}`} aria-pressed={playtest ? trial : undefined} data-testid={`wx-trial-${p.id}`} disabled={locked} onClick={() => onInviteTrial(p.id)}>
                          {trial ? t('Cancel trial', 'Отменить') : t('Trial set', 'Пробный сет')}
                        </button>
                      )}
                    </div>
                  );
              };
              if (!premiumWardrobe || !pairing) return <div className="x2-list">{partners.map(renderPartner)}</div>;
              const active = partners.filter(p => p.id === state.athlete.selectedPartnerId);
              const alternatives = partners.filter(p => p.id !== state.athlete.selectedPartnerId);
              const available = state.cleared > 0 ? alternatives.filter(p => careerPartnerEligible(state,p.id)) : [];
              const future = alternatives.filter(p => !available.includes(p));
              return <div className="x2-list pv-pair-path">
                {active.map(renderPartner)}
                {gearTiles && <section className="cw-own-side" data-testid="cw-own-side" data-noir-side={noirDevelop || undefined}>
                  <div className="cn-own-side-head">
                    <h3 id="cw-own-side-title">Your side</h3>
                    {noirDevelop && <small className="cn-own-side-state" data-testid="cn-own-side-state">
                      {ownSide
                        ? (ownSide === 'left' ? 'Pinned: Left' : 'Pinned: Right')
                        : `Default: ${state.athlete.preferredSide === 'left' ? 'Left' : 'Right'}`}
                    </small>}
                  </div>
                  <div role="radiogroup" aria-labelledby="cw-own-side-title">{(['left', 'right'] as const).map(side => <button key={side} type="button" role="radio" aria-checked={ownSide === side}
                    data-default-side={noirDevelop && !ownSide && state.athlete.preferredSide === side ? 'true' : undefined}
                    data-testid={`wx-side-${side}`}
                    disabled={disabled || Boolean(state.draft)} onClick={() => onSelectSide(side)}><SideCourt side={side} /><span>{side === 'left' ? 'Left' : 'Right'}</span></button>)}</div>
                </section>}
                {available.length > 0 && <strong className="pv-pair-available">{noirDevelop && available.every(p=>!state.athlete.story.pairHistory?.[p.id]?.played) ? 'Try one set · then choose' : t('Available partners','Доступные напарники')}</strong>}
                {gearTiles && available.length > 0 ? <div className="cw-partner-row" role="group" aria-label={t('Available partners','Доступные напарники')}>{available.map(renderPartner)}</div> : available.map(renderPartner)}
                {future.length > 0 && !gearTiles && <details className="pv-panel pv-disclosure pv-later-partners" data-testid="pv-later-partners">
                  <summary>{state.cleared === 0
                    ? t('Partners unlock after your first club title','Напарники откроются после первого клубного титула')
                    : t('Later partners','Будущие напарники')}</summary>
                  <div className="x2-list">{future.map(renderPartner)}</div>
                </details>}
                {gearTiles && <div className="cw-launch-row cw-tool-row">
                  {future.length > 0 && <Tool id="cw-tool-later" label="Later partners" title={state.cleared === 0 ? 'Partners open after your first club title' : 'Later partners'} icon={Users}><div className="x2-list">{future.map(renderPartner)}</div></Tool>}
                  {profileTool()}
                </div>}
              </div>;
            })()}
            {premiumAthlete && <>
              {!premiumWardrobe && !state.cleared && <p className="x2-small">{t('New partners after your first club title.', 'Новые напарники после первого клубного титула.')}</p>}
              {state.cleared > 0 && !gearTiles && <details className="em2-partner-side">
                <summary>{t('Side · Quick Result', 'Сторона · Быстрый результат')}</summary>
            <div className="x2-split">
              <div>
                <span className="x2-eyebrow">{t('Doubles pair', 'Пара')}</span>
                <h3 className="x2-h3">{playtest ? t('Your side', 'Ваша сторона') : t('Partner and side', 'Напарник и сторона')}</h3>
              </div>
              <div className="x2-seg" data-testid="wx-side-choice" role="radiogroup" aria-label={t('Court side', 'Сторона корта')} aria-describedby={truthUi ? 'wx-side-mode' : undefined}>
                {(['left', 'right'] as const).map(side => (
                  <button
                    key={side}
                    type="button"
                    role="radio"
                    aria-checked={state.athlete.preferredSide === side}
                    aria-describedby={truthUi ? 'wx-side-mode' : undefined}
                    data-testid={`wx-side-${side}`}
                    disabled={disabled || !state.cleared || Boolean(state.draft)}
                    onClick={() => onSelectSide(side)}
                  >
                    {side === 'left' ? t('Left', 'Лево') : t('Right', 'Право')}
                  </button>
                ))}
              </div>
            </div>
            {truthUi && <p className="x2-small" id="wx-side-mode" data-testid="wx-side-mode">
              {sideMode}
            </p>}
              </details>}
            </>}
          </section>

          {!convergence && <section className="x2-card" data-testid="wx-perks-panel">
            <div>
              <span className="x2-eyebrow">{t('Signature shot', 'Фирменный удар')} · 1 {t('slot', 'слот')}</span>
              <h3 className="x2-h3">{playtest ? t('Choose a technique', 'Выберите приём') : t('Active technique', 'Активный приём')}</h3>
            </div>
            {playtest && (
              <div className="x2-small" id="wx-signature-rules">
                <strong>{t('Live sets: no effect.', 'В живом сете приём не действует.')}</strong>{' '}
                {t('In Quick result, the equipped technique can help your pair on matching shots when ready.',
                  'В режиме «Быстрый результат» выбранный приём может помочь паре на подходящем ударе, когда приём готов.')}
                <p>{t('Separate from minor talents. No stat gain. For permanent +1, Raise with XP or train that stat.',
                  'Приём не относится к малым талантам и не меняет параметры. Для постоянного +1 потратьте XP на повышение или тренируйте параметр.')}</p>
                <strong>{state.xp} XP{!state.cleared ? t(' · First title required', ' · Нужен первый титул')
                  : state.draft ? t(' · Locked during a set', ' · Выбор закрыт на время сета') : ''}</strong>
              </div>
            )}
            <div className="x2-list">
              {DELTA_AXES.map(a => {
                const rank = deltaTechniqueRank(state, a);
                const learned = state.learned.includes(a);
                const on = state.equipped === a;
                const req = a === 'control' ? 6 : 5;
                const can = Boolean(state.cleared && !state.draft && (learned || (perm[a] >= req && state.xp >= 30)));
                const name = ru ? PERK_RU[a] : PERK_NAMES[a];
                const action = on ? t('Active', 'Активен') : learned ? t('Use', 'Взять') : t('Learn', 'Изучить');
                const shot = a === 'power' ? t('Volley', 'С лёта') : a === 'agility' ? t('Glass return', 'От стекла') : t('Lob', 'Свеча');
                return (
                  <div key={a} className={`x2-partner ${on ? 'is-on' : ''}`} style={{ gridTemplateColumns: '1fr auto' }} data-testid={`wx-perk-${a}`}>
                    <div>
                      <strong>{name}</strong>
                      {playtest ? (
                        <p className="x2-small" id={`wx-shot-${a}`}>
                          {shot}{truthUi && t(' · Quick only', ' · Только быстрый результат')} · {learned ? `${t('Rank', 'Ранг')} ${rank.level}` : '30 XP'}
                        </p>
                      ) : <p className="x2-small">{learned ? `${t('Rank', 'Ранг')} ${rank.level}` : `${t('Needs', 'Нужно')} ${AXIS[lang][a]} ${req} · 30 XP`}</p>}
                    </div>
                    <button type="button" className="x2-btn is-small" data-testid={`wx-equip-perk-${a}`} aria-label={playtest ? `${action} · ${name}` : undefined}
                      aria-describedby={playtest ? `wx-shot-${a} wx-signature-rules wx-base-${a}` : undefined}
                      disabled={disabled || on || !can} onClick={() => onChoosePerk(a)}>
                      {action}
                    </button>
                    {playtest && (
                      <div id={`wx-base-${a}`} className="x2-small x2-num" style={{ gridColumn: '1 / -1' }}>
                        <strong>{AXIS[lang][a]} {t('without gear', 'без экипировки')} {perm[a]} · {t('Need', 'Нужно')} {req}</strong>
                        {perm[a] >= 30 ? t(' · Max', ' · Максимум') : (
                          <div>
                            {t('Raise', 'Поднять')} +1 · {axisCost(state, a)} XP
                            {state.development && t(` or ${effortProgress(state, a, curve).goal - effortProgress(state, a, curve).effort} more effort`,
                              ` или ещё ${effortProgress(state, a, curve).goal - effortProgress(state, a, curve).effort} ед. усилия`)}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>}
        </>
      )}
      {premiumWardrobe && <>
        {!kit && !gearTiles && athleteMatchCard}
        {gearTiles && !kit && !pairing && !ordinaryTree && <div className="cw-launch-row cw-tool-row">
          {training && !courtNoir && !elementFirst && elementTraining && <Tool id="cw-tool-elements" label="Elements" title="Element training" icon={Flame}>{elementTraining}</Tool>}
          {training && !athleteStrip && attributesTool}
          {training && noirDevelop && !elementFirst && elementTraining && playingRpg && canTrainElementAtCap(playingRpg) &&
            <Tool id="cw-tool-elements" label="Mastery" title="Mastery training" icon={Sparkles}><NoirDevelopment.Provider value={true}>{elementTraining}</NoirDevelopment.Provider></Tool>}
          {training && door('goals') && trainingGoalsAvailable && <Tool id="cw-tool-goals" label="Goals" title="Training goals and plans" icon={ClipboardList}>{noirDevelop ? <div className="r8-goals-sheet">
            {state.development?.home && <p role="status" className="r8-kicker" data-testid="r8-active-drill">{state.development.home.axis} drill · {state.development.home.paused ? 'paused' : 'in progress'}</p>}
            {plan && (!careerPlanLabel && state.archive?.rarityPoolV1 === 7 ? <NoirDevelopment.Provider value={true}>{plan}</NoirDevelopment.Provider> : <details className="r8-fold" open={careerPlanLabel ? true : undefined} onToggle={event=>{if(event.target===event.currentTarget)unfoldContext(event.currentTarget);}}>
              <summary data-testid="r8-change-plan">{careerPlanLabel ? <>Training plan · <span>{careerPlanLabel}</span></> : "Choose training focus"}</summary><div><NoirDevelopment.Provider value={true}>{plan}</NoirDevelopment.Provider></div></details>)}
            {!careerPlanLabel && journey}{careerPlanLabel && journey && <details className="r8-fold"><summary>Other career goals</summary>{journey}</details>}
          </div> : <>{trainingContext}{courtNoir && !elementFirst && elementTraining && <details className="cn-athlete-fold"><summary data-testid="cw-tool-elements"><Flame size={19} aria-hidden="true" />Element training</summary><div>{elementTraining}</div></details>}</>}</Tool>}
          {door('profile') && profileTool()}
        </div>}
        {noirDevelop && training && subTabs.length === 1 && openingStrip}
        {!gearTiles && training && (plan||journey) && <details className="pv-panel pv-disclosure pv-athlete-more">
          <summary>{t('Training goals and plans', 'Цели и планы тренировок')}</summary>
          {trainingContext}
        </details>}
        {!gearTiles && (athleteProfileCard || training) && <details className="pv-panel pv-disclosure pv-athlete-more">
          <summary>{t('Athlete profile & specialization', 'Профиль и специализация')}</summary>
          {trainingIdentity}{athleteProfileCard}
        </details>}
      </>}
      </div>
    </div>
  );
}
