import { startHomeProgram, homeEffort } from '../v10c/development';
import { TalentTree, RpgDefeatFeedback, rpgDefeatObservation } from '../v10i/RpgPanel';
import { accessory } from '../v10h/athleteKit';
import { AthleteKitPanel } from '../v10h/AthleteKitPanel';
import { createArchiveCareer, createSportFirst } from '../v10g/sportFirst';
import { ArchiveLocker, ArchiveReceipt, ArchiveShop, ExperienceReceipt, ArchiveSetFeedback } from '../bplus/ArchivePanels';
import { FunctionalStory } from '../v10f/FunctionalStory';
import '../v10e/product.css';
import { PlanContext } from '../bplus/SportingContext';
import { worldRivalProfile } from '../v10d/rivals';
import { careerPartnerEligible, CLUBS, ELITE_CASE_CAP, initializeCareerWorld, initializeIntegratedWorld, initializeFunctionalWorld, usesTitleSeries } from '../v10d/career';
import { CareerRoad, careerGoal } from '../v10d/CareerRoad';
import { initializeDevelopment } from '../v10c/development';
import { DevelopmentPanel } from '../v10c/DevelopmentPanel';
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowRight, Dumbbell, House, Swords, Trophy, Volume2, VolumeX, Wrench } from 'lucide-react';
import { DeltaLocation } from './DeltaLocation';
import { DeltaStory } from './DeltaStory';
import { MasterclassResourceStrip, MasterclassGoalRibbon } from './visual/MasterclassHud';
import { MasterclassRewardFeedback } from './visual/MasterclassRewardFeedback';
import { PARTNERS_CATALOG } from '../../content/catalogs/gameCatalog';
import { DELTA_SAVE_KEY as V7_SAVE_KEY, deserializeDelta, serializeDelta } from './deltaStorage';
import { deserializeLoot, enableLoot, lootSaveKey, lootState } from '../v8b/earnedLoot';
import { EarnedPrizePanel, LootIdentity } from '../v8b/LootPanels';
import { GuidedDevelopment, LivingHome } from '../v8a/ProgressionHome';
import { homeQuote, V8A_SAVE_KEY } from '../v8a/progression';
import { earnedFrames, enableEarnedFrames, settleCareerAwards, validEarnedFrames } from '../v9a/earnedFrames';
import { careerAppearance, CLUB_FRAMES } from '../v9a/equipment';
import { EarnedFrameReceipt, EquipmentKit, FrameOpportunity } from '../v9a/EquipmentKit';
import { CareerObjective, MatchDay, ReviewBatchButton } from '../v10a/SunnyUi';
import { RewardInbox, VisualKit, VisualReward } from '../v10a/VisualKit';
import type { RacketSelection } from '../v10a/racketProjection';
import '../v10a/sunny.css';
import '../bplus/finalUx.css';
import '../bplus/artSlice.css';
import '../bplus/verticalSlice.css';
import { archiveBonus } from '../bplus/archive';
import { artKit } from '../bplus/ArtSlice';
import { MasterclassAthlete } from './visual/MasterclassAthlete';
import { isPremiumCareer, PremiumHeader, PremiumObjective, GrowthPanel, RewardStage, AmbitionGallery, QuickActions, IdentityStrip, ReturnCard } from '../premiumCareer';
import '../premiumCareer/premium.css';
import { heroArt } from '../../game/assets/livingAthleteArt';
import { BasicFrameOffer, CaseCard, CaseInbox, EquipmentGoal, EquipmentLocker, FrameArt } from '../v10b/EquipmentPanels';
import { FRAMES } from '../v10b/catalog';
import { initializeEquipment } from '../v10b/rewards';
import { withEquipmentWriteLock } from '../v10b/writeLock';
import { careerVariant, isIntegratedMatchRoute, PR40_KEY, PR41_KEY, PR42_KEY, PR43_KEY, PR44_KEY } from '../v8c/variant';
import { soundFx } from '../../adapters/audio/soundFx';
import { formatCashCents } from '../../core/economy/ledger';
import { getPartnerGrowth } from '../../core/progression/partnerGrowth';
import { getRivalProfile } from '../../core/match/rivalProfiles';
import { careerRivalStyle, defeatEvidence, russianCount } from './playerFeedback';
import type { MatchPlan } from '../../core/match/rallyTrace';
import { HOME_ART } from '../../game/assets/housingArt';
import { PracticeMatchView } from '../../ui/components/PracticeMatchView';
import { RacketThumbnail } from '../../ui/components/RacketThumbnail';
import { RivalPairPortrait } from '../../ui/components/RivalPairPortrait';
import { NpcPortrait } from '../../ui/components/NpcPortrait';
import {
  advanceDelta, axisCost, buyDeltaCoaching, buyDeltaGear, cancelDeltaGear, cancelDeltaStudy, cancelDeltaTour, canPlayChampion,
  chooseDeltaPerk, collectDelta, createDelta, DELTA_ARENA_EVENTS, DELTA_ARENA_RIVALS, DELTA_AXES, DELTA_CAP_MS, DELTA_CHAPTERS,
  DELTA_COACH_COST_CENTS, DELTA_EDITIONS, DELTA_TIER_ENTRY_CENTS, DELTA_TIER_MAX, deltaChapterCount, deltaCupObjective, deltaEditionName,
  deltaEliteUnlocked, deltaTechniqueRank, deltaFrontier, deltaRival, deltaTierCost, deltaTourAllowedPlans, deltaTourFeatured, deltaTourUnlocked, effectiveAxes, equipDeltaEdition, gearClass,
  gearCost, gearLimit, housingCost, improveDeltaAxis, improveDeltaEdition, improveDeltaHome, incomeCapacity,
  inviteDeltaTrial, quoteDeltaEdition, quoteDeltaGear, respecDeltaAxes,
  incomeRate, lockDeltaTactic, nextIncomeRate, pauseDeltaStudy, PERK_NAMES, queueDeltaReviews, DELTA_REVIEW_BATCH, playDeltaMatch, prepareDeltaMatch,
  selectDeltaSide, settleDeltaMatch, startDeltaStudy, startDeltaTraining, startDeltaTour, switchDeltaPartner, toggleDeltaManager,
  type DeltaArenaEvent, type DeltaState,
} from './deltaEngine';

const button = 'min-h-[44px] rounded-lg padel-control px-3 py-2 text-sm font-semibold disabled:opacity-45';
const primaryButton = button + ' !bg-[#E8A449] !text-[#14131A]';
const panel = 'rounded-xl padel-panel border p-3 flex flex-col gap-2';
const money = formatCashCents;
const suggestedCup = (s: DeltaState): DeltaArenaEvent => {
  if (s.tour?.active) {
    const next = DELTA_ARENA_EVENTS.find(event => !s.tour?.active?.rounds.some(round => round.event === event));
    if (next) return next;
  }
  const legacy = s.titles % 2 === 0 ? 'glass' : 'overhead';
  return !s.arenaMedals?.includes(legacy) ? legacy : DELTA_ARENA_EVENTS.find(event => !s.arenaMedals?.includes(event)) ?? DELTA_ARENA_EVENTS.find(event => !s.arenaMastery?.includes(event)) ?? legacy;
};
const progressStyle = 'block h-2 w-full overflow-hidden rounded-full [&::-webkit-progress-bar]:bg-[#332A34] [&::-webkit-progress-value]:bg-[#E8A449] [&::-moz-progress-bar]:bg-[#E8A449]';
const CAREER_TABS = [
  { id: 'court', label: 'Court', ru: 'Корт', Icon: Swords },
  { id: 'workshop', label: 'Workshop', ru: 'Мастерская', Icon: Wrench },
  { id: 'home', label: 'Home', ru: 'Дом', Icon: House },
  { id: 'athlete', label: 'Athlete', ru: 'Спортсмен', Icon: Dumbbell },
] as const;
const SCENARIOS = [
  'Fresh start', 'Accumulated income', 'First investment', 'Equipment milestone',
  'Parallel projects', 'Strong rival', 'Defeat and preparation', 'Victory and income',
  'Qualitative unlock', 'Partner and story', 'Simulated 8h return', 'Carbon workshop', 'Arena invitations',
] as const;

function initial(key: string, { mode, preparation, earned, reveal, equipment, importFoundation, development, importPR41, world, importPR42, product, importPR43, functional, importPR44, sportFirst, sportRewards, athleteKit, causal, calibrated, net, rpg, archiveMode }: ReturnType<typeof careerVariant>) {
  const fresh = () => {
    if (archiveMode) return createArchiveCareer(Date.now(), archiveMode);
    if(sportFirst)return createSportFirst(Date.now(),sportRewards,athleteKit,rpg?'causal_v4':net?'causal_v3':calibrated?'causal_v2':causal);
    const start = createDelta(Date.now());
    const s = mode ? enableLoot(start, mode) : start;
    return functional ? initializeFunctionalWorld(initializeDevelopment(initializeEquipment(s))) : product ? initializeIntegratedWorld(initializeDevelopment(initializeEquipment(s))) : world ? initializeCareerWorld(initializeDevelopment(initializeEquipment(s))) : development ? initializeDevelopment(initializeEquipment(s)) : equipment ? initializeEquipment(s) : earned ? enableEarnedFrames(s,reveal) : s;
  };
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      const saved = mode ? deserializeLoot(raw, mode) : deserializeDelta(raw);
      if (saved && saved.archive?.mode === archiveMode && Boolean(saved.eliteCalibration)===sportFirst && Boolean(saved.equipment?.rewardPolicy)===sportRewards && Boolean(saved.athleteKit)===athleteKit && (!rpg||saved.rpg?.model==='A'&&saved.rpg.allocation==='T1') && saved.sportingEngine===(rpg?'causal_v4':net?'causal_v3':calibrated?'causal_v2':causal?'causal_v1':undefined) && (!sportFirst || saved.equipment?.research?.protectRare===true) && (preparation || saved.queuedReviews === undefined) &&
          (equipment ? saved.equipment !== undefined && Boolean(saved.development) === development && Boolean(saved.world) === world && Boolean(saved.world?.integrated) === product && Boolean(saved.world?.functional)===functional : !saved.equipment && validEarnedFrames(saved,earned ? reveal : undefined))) {
        return { state: saved, error: '', raw };
      }
      return { state: fresh(), error: 'Delta save could not be verified. Existing data was preserved; use a preview or restart explicitly.', raw };
    }
    if (importPR44) {
      const raw=localStorage.getItem(PR44_KEY),old=raw?deserializeDelta(raw):null;
      if(old?.world?.integrated&&!old.world.functional)return {state:initializeFunctionalWorld(old),error:'',raw:null};
      return {state:fresh(),error:'PR44 career could not be verified. Existing saves were preserved.',raw:null};
    }
    if (importPR43) {
      const raw=localStorage.getItem(PR43_KEY), old=raw&&deserializeDelta(raw);
      if(old&&old.world&&!old.world.integrated)return {state:initializeIntegratedWorld(old),error:'',raw:null};
      return {state:fresh(),error:'PR43 career could not be verified. Existing saves were preserved.',raw:null};
    }
    if (importPR42) {
      const oldRaw = localStorage.getItem(PR42_KEY);
      const old = oldRaw && deserializeDelta(oldRaw);
      if (old && old.equipment && old.development && !old.world) return { state: initializeCareerWorld(old), error: '', raw: null };
      return { state: fresh(), error: 'PR42 career is unavailable or could not be verified. Existing saves were preserved.', raw: null };
    }
    if (importPR41) {
      const oldRaw = localStorage.getItem(PR41_KEY);
      const old = oldRaw && deserializeDelta(oldRaw);
      if (old && old.equipment && !old.development) return { state: initializeDevelopment(old), error: '', raw: null };
      return { state: fresh(), error: 'PR41 career is unavailable or could not be verified. Existing saves were preserved.', raw: null };
    }
    if (importFoundation) {
      const oldRaw = localStorage.getItem(PR40_KEY);
      const old = oldRaw && deserializeLoot(oldRaw, 'choice');
      if (old && !old.equipment && validEarnedFrames(old, 'bag')) {
        return { state: initializeEquipment(old,earnedFrames(old)?.prizes), error: '', raw: null };
      }
      return { state: fresh(), error: 'PR40 career is unavailable or could not be verified. Existing saves were preserved.', raw: null };
    }
  } catch { return { state: fresh(), error: 'Delta storage unavailable. Preview mode only.', raw: null }; }
  return { state: fresh(), error: '', raw: null };
}
/** Presets are clearly labeled disposable fixtures, never persisted to the career. */
function scenario(index: number, now: number): DeltaState {
  const away = index === 10 ? DELTA_CAP_MS : index === 1 ? 4 * 3600000 : 0;
  const fresh = createDelta(now - away);
  if (index === 0 || index === 2) return fresh;
  // Fixture-only high base stats establish genuine earned sporting history quickly.
  let s: DeltaState = { ...fresh, athlete: { ...fresh.athlete, axes: { power: 30, agility: 30, control: 30 } } };
  const desiredWins = index >= 5 ? 2 : 1;
  for (let i=0; i<24 && s.localWins<desiredWins; i++) s = playDeltaMatch(s,false,'balanced');
  if (index >= 7) {
    const target = index === 12 ? 4 : index === 11 ? 2 : 1;
    for (let i = 0; i < 16 * target + 16 && s.cleared < target; i++) s = playDeltaMatch(s, canPlayChampion(s), 'balanced');
  }
  s = { ...s, xp: Math.max(130,s.xp),
    athlete: { ...s.athlete, axes: index === 12 ? { power: 24, agility: 24, control: 24 } : index === 6 ? { power: 3, agility: 3, control: 3 } : { power: 6, agility: 6, control: 6 } } };
  if (index === 6) {
    for (let i=0; i<8 && s.last?.match.winner !== 'opponent_pair'; i++) s = playDeltaMatch(s,false,'balanced');
  }
  if (index === 3 || index === 4) {
    s = buyDeltaGear(s,4);
    if (index === 4) s = startDeltaStudy(buyDeltaGear(s,1));
  }
  if (index === 9) s = { ...s, seenChapters: Math.min(2,deltaChapterCount(s)) };
  if (index === 10) s = startDeltaStudy(s);
  return advanceDelta(s,now);
}
export interface UnifiedCareerView {
  state: DeltaState;
  disabled: boolean;
  change: (change: (state: DeltaState) => DeltaState) => Promise<DeltaState | undefined>;
  prepare: (...args: Parameters<typeof prepareDeltaMatch> extends [unknown, ...infer Args] ? Args : never) => Promise<void>;
  preparation: ReactNode;
  result: ReactNode;
  showReward: boolean;
  returnHome: () => void;
  languageHref: string;
}

export function DeltaView({ onBack, playerEntry = false, unified }: {
  onBack: () => void; playerEntry?: boolean; unified?: UnifiedCareerView;
}) {
  const search = unified ? '?sportfirst=bplus-sport-hybrid-art&premium=1' : window.location.search;
  const sportRoute = new URLSearchParams(search).get('sportfirst') ?? '';
  const [variant] = useState(() => careerVariant(playerEntry ? search : ''));
  const kitIdentity=playerEntry&&['bplus-sport-representative-kit','bplus-sport-athlete-identity','bplus-sport-hybrid-art','bplus-sport-integrated-match'].includes(sportRoute);
  const compactIdentity=kitIdentity&&['bplus-sport-athlete-identity','bplus-sport-hybrid-art','bplus-sport-integrated-match'].includes(sportRoute);
  const canonicalHome=playerEntry&&['bplus-sport-canonical-home','bplus-sport-premium-equipment','bplus-sport-premium-racket','bplus-sport-collection-identity','bplus-sport-shoes-art','bplus-sport-representative-kit','bplus-sport-athlete-identity','bplus-sport-hybrid-art','bplus-sport-integrated-match'].includes(sportRoute);
  const premiumDiorama=canonicalHome||playerEntry&&sportRoute==='bplus-sport-premium-diorama';
  const livingWorld=premiumDiorama||playerEntry&&sportRoute==='bplus-sport-living-world';
  const roomStudy=new URLSearchParams(window.location.search).get('room');
  const roomVariant=canonicalHome?'canonical':premiumDiorama?(roomStudy==='control'?'control':roomStudy==='large'?'large':'small'):undefined;
  const artAcceptance=livingWorld||playerEntry&&sportRoute==='bplus-sport-art-acceptance';
  const slice=artAcceptance||playerEntry&&sportRoute==='bplus-sport-vertical-slice';
  const premium = playerEntry && isPremiumCareer(search);
  const { integrated, guided, mode, preparation, v9a, earned, visual, challenger, homeproof, equipment, development, world, product, functional, sportFirst, sportRewards, athleteKit } = variant;
  const IdentityPanel = visual ? 'details' : 'div';
  const DefeatContext = variant.archiveCareer ? 'details' : 'div';
  const IdentityLabel = visual ? 'summary' : 'strong';
  const primary = visual ? button + ' sunny-primary' : primaryButton;
  const DELTA_SAVE_KEY = integrated ? variant.key : guided ? V8A_SAVE_KEY : mode ? lootSaveKey(mode) : V7_SAVE_KEY;
  const [boot] = useState(() => unified ? undefined : initial(DELTA_SAVE_KEY, variant));
  const russian = playerEntry && new URLSearchParams(window.location.search).get('lang') === 'ru';
  const t = (en: string, ru: string) => russian ? ru : en;
  const carbonClass = (level: number) => (russian ? ['Базовый карбон','Точный баланс','Настроенная жёсткость','Турнирная сборка','Фирменная сборка'] : ['Academy stock','Matched balance','Calibrated flex','Competition layup','Signature layup'])[Math.floor(level / 3)];
  const stepsLabel = (n: number) => n + ' ' + t(n === 1 ? 'step' : 'steps', russianCount(n, 'шаг', 'шага', 'шагов'));
  const titlesLabel = (n: number) => n + ' ' + t(n === 1 ? 'title' : 'titles', russianCount(n, 'титул', 'титула', 'титулов'));
  const frameClass = (level: number) => russian ? ['Одолженная ракетка','Клубная ракетка','Карбон тура','Турнирная ракетка','Фирменная сборка','Мастерская сборка','Наследие'][Math.floor((level + 5) / 10)] : gearClass(level);
  const editionName = (edition: typeof DELTA_EDITIONS[number]) => russian ? edition === 'placement' ? 'Карбон Контроль' : 'Карбон Атака' : deltaEditionName(edition);
  useEffect(() => {
    if (!russian) return;
    const root = document.documentElement;
    const previous = root.lang;
    root.lang = 'ru';
    return () => { root.lang = previous; };
  }, [russian]);
  const [localState, setState] = useState(boot?.state);
  const state = unified?.state ?? localState!;
  const [error, setError] = useState(boot?.error ?? '');
  const [stale, setStale] = useState(false);
  const [discardConfirm,setDiscardConfirm]=useState(false);
  const [preview, setPreview] = useState<number | null>(null);
  const [athleteView,setAthleteView] = useState<'stats'|'gear'|'collection'|'talents'|'partner'>(slice?'stats':'gear');
  const [tab, setTab] = useState<'court' | 'workshop' | 'home' | 'athlete' | 'career'>(unified?.state.draft ? 'court' : 'home');
  const [originalMuted] = useState(() => soundFx.isMuted());
  const [muted, setMuted] = useState(originalMuted);
  const [plan, setPlan] = useState<MatchPlan>('balanced');
  const [chosenRival,setChosenRival]=useState<string>();
  const [chosenCup, setChosenCup] = useState<DeltaArenaEvent>();
  const [resumeAtChangeover, setResumeAtChangeover] = useState(Boolean(boot?.state.draft?.selected));
  const reviewRef = useRef<HTMLDivElement>(null);
  const matchPreparationRef = useRef<HTMLDivElement>(null);
  const preparedSeq = unified?.state.draft?.seq;
  const [reviewRequested, setReviewRequested] = useState(false);
  const [journeyPrepOpen, setJourneyPrepOpen] = useState(false);
  const [resumedOpening,setResumedOpening] = useState(Boolean(boot?.state.draft && !boot.state.draft.selected));
  const [historicalReplay,setHistoricalReplay] = useState(false);
  const kitRef = useRef<HTMLDivElement>(null);
  const [comparedRacket,setComparedRacket] = useState<RacketSelection>();
  const [kitRequested,setKitRequested] = useState(false);
  const [storyRequested, setStoryRequested] = useState(false);
  const [replay, setReplay] = useState(Boolean(boot?.state.draft));
  const [earnedCue, setEarnedCue] = useState<{ text: string; tone: 'routine' | 'milestone' } | null>(null);
  const [purchaseCue, setPurchaseCue] = useState<{ id: string; message: string } | null>(null);
  useEffect(() => {
    if (!purchaseCue) return;
    const timeout = window.setTimeout(() => setPurchaseCue(null), 5000);
    return () => window.clearTimeout(timeout);
  }, [purchaseCue]);
  useEffect(()=>{if(variant.refinement){setPurchaseCue(null);setEarnedCue(null);}},[tab,replay,variant.refinement]);
  useEffect(()=>{if(!variant.refinement||!earnedCue)return;const id=window.setTimeout(()=>setEarnedCue(null),3500);return()=>window.clearTimeout(id);},[earnedCue,variant.refinement]);
  useLayoutEffect(() => {
    if (replay) return;
    if (tab === 'athlete' && kitRequested && kitRef.current) {
      kitRef.current.scrollIntoView({behavior:'instant'});
      kitRef.current.focus({preventScroll:true});
      setKitRequested(false);
      return;
    }
    if (tab === 'home' && reviewRequested && reviewRef.current) {
      reviewRef.current.scrollIntoView({ behavior: 'instant' });
      reviewRef.current.focus({ preventScroll: true });
      setReviewRequested(false);
      return;
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [tab, replay]);
  useLayoutEffect(() => {
    if (tab !== 'court' || preparedSeq === undefined || !matchPreparationRef.current) return;
    matchPreparationRef.current.scrollIntoView({ block: 'start', behavior: 'instant' });
    matchPreparationRef.current.focus({ preventScroll: true });
  }, [tab, preparedSeq]);
  // Same-tab object inspection must not depend on a navigation change.
  useLayoutEffect(() => {
    if (!homeproof || !reviewRequested || tab !== 'home' || replay || !reviewRef.current) return;
    reviewRef.current.scrollIntoView({ behavior: 'instant', block: 'start' });
    reviewRef.current.focus({ preventScroll: true });
    setReviewRequested(false);
  }, [homeproof, reviewRequested, tab, replay]);
  const [returnCash, setReturnCash] = useState(() => {
    if (!boot?.raw || Date.now() - boot.state.clockMs < 60_000) return 0;
    const settled = advanceDelta(boot.state, Date.now());
    return settled.bankCents - boot.state.bankCents
      + settled.athlete.economy.cashCents - boot.state.athlete.economy.cashCents;
  });
  const [returnGrowth,setReturnGrowth]=useState(()=>{
    if(!variant.refinement||!boot?.raw||Date.now()-boot.state.clockMs<60000)return null;
    const after=advanceDelta(boot.state,Date.now());
    const gains=DELTA_AXES.filter(a=>after.athlete.axes[a]>boot.state.athlete.axes[a]).map(a=>({axis:a,from:boot.state.athlete.axes[a],to:after.athlete.axes[a]}));
    const xp=after.xp-boot.state.xp;
    const effort=DELTA_AXES.some(a=>(after.development?.effort[a]??0)>(boot.state.development?.effort[a]??0));
    return gains.length||xp>0||effort?{gains,xp,effort}:null;
  });
  useEffect(() => {
    soundFx.setMuted(muted);
    return () => soundFx.setMuted(originalMuted);
  }, [muted, originalMuted]);
  const current = useRef(state);
  const previewRef = useRef<number | null>(null);
  const blocked = useRef(Boolean(boot?.error));
  const lastWritten = useRef<string | null>(boot?.raw ?? null);
  const session = useRef(0);
  const markStale = () => {
    blocked.current = true;
    setStale(true);
    setError('Delta changed in another tab. Reopen this career to refresh its save.');
  };
  const commit = (next: DeltaState, origin?: string, previous?: DeltaState) => {
    if (!unified && previewRef.current === null) {
      if (blocked.current) return;
      try {
        const existing = localStorage.getItem(DELTA_SAVE_KEY);
        if (existing !== lastWritten.current) {
          markStale();
          return;
        }
        const raw = serializeDelta(next);
        localStorage.setItem(DELTA_SAVE_KEY, raw);
        lastWritten.current = raw;
      } catch {
        blocked.current = true;
        setError('Could not save Delta. Further career changes are blocked.');
        return;
      }
    }
    // UI-only acknowledgment after the career write succeeds. Never run on
    // load/replay or disposable scenario switches; it cannot award anything.
    const old = previous ?? current.current;
    if (origin) {
      const improved = DELTA_AXES.find(axis => next.athlete.axes[axis] > old.athlete.axes[axis]);
      const frame = DELTA_EDITIONS.find(edition => next.workshop?.[edition] !== old.workshop?.[edition]);
      const message = improved ? axisName(improved) + ' ' + old.athlete.axes[improved] + ' → ' + next.athlete.axes[improved]
        : next.housing > old.housing ? nextHomeName + ' · +' + homeQuote(next).current + ' XP ' + t('per future review','за будущий разбор')
        : frame ? editionName(frame) + ' · ' + (old.workshop?.[frame] === undefined ? t('Added to your kit','Добавлено в экипировку') : t('Tuning','Настройка') + ' ' + next.workshop?.[frame] + '/' + DELTA_TIER_MAX)
        : next.pending && next.pending !== old.pending && !old.pending ? t('Fitting ordered','Настройка заказана') + ' · ' + frameClass(next.pending.level)
        : next.gearLevel > old.gearLevel ? t('Tuning installed','Настройка завершена') + ' · ' + next.gearLevel + '/' + gearLimit(next)
        : '';
      if (message) setPurchaseCue({ id: origin, message: improved&&variant.refinement?message+' · '+(improved==='power'?t('Better overhead finishing','Сильнее завершение сверху'):improved==='agility'?t('Better court coverage','Лучше движение по корту'):t('Better placement and lobs','Точнее направление и свечи')):message });
    }
    if (previewRef.current === null) {
      const carbon = DELTA_EDITIONS.find(edition => (next.workshop?.[edition] ?? -1) > (old.workshop?.[edition] ?? -1));
      const milestone = DELTA_AXES.find(a => { const rank=deltaTechniqueRank(next,a).level; return (rank===3||rank===5)&&rank>deltaTechniqueRank(old,a).level; });
      const permanent = development && DELTA_AXES.find(a=>next.athlete.axes[a]>old.athlete.axes[a]);
      const completed = development && ((old.development?.coach && !next.development?.coach) || (old.development?.home && !next.development?.home));
      if (development && (next.development?.equipment.length ?? 0) > (old.development?.equipment.length ?? 0)) { setEarnedCue({tone:'milestone',text:t('Training equipment installed.','Тренировочный инвентарь установлен.')}); soundFx.playTone('level_up'); }
      else if (permanent && !(variant.refinement&&(origin||returnGrowth&&old===boot?.state))) { setEarnedCue({tone:'milestone',text:axisName(permanent)+' '+old.athlete.axes[permanent]+' → '+next.athlete.axes[permanent]}); soundFx.playTone('level_up'); }
      else if (variant.refinement&&!old.development?.home&&next.development?.home) {setEarnedCue({tone:'routine',text:t('Training started. You can still play; training pauses during a set.','Тренировка началась. Можно играть; на время сета тренировка приостановится.')});}
      else if (variant.refinement&&next.rpg&&old.rpg&&next.rpg.learned.length>old.rpg.learned.length) {setEarnedCue({tone:'milestone',text:t('Technique learned permanently. Activation is free between sets.','Приём изучен навсегда. Активация между сетами бесплатна.')});soundFx.playTone('unlock');}
      else if (completed && DELTA_AXES.some(a=>(next.development?.effort[a]??0)>(old.development?.effort[a]??0))) { setEarnedCue({tone:'routine',text:t('Permanent training progress earned.','Получен прогресс постоянного развития.')}); soundFx.playTone('chime'); }
      else if (milestone) setEarnedCue({tone:'milestone',text:t('Permanent technique mastery advanced: ','Мастерство приёма выросло: ') + axisName(milestone) + ' · ' + (deltaTechniqueRank(next,milestone).level >= 5 ? t('Signature','Фирменный') : deltaTechniqueRank(next,milestone).level >= 3 ? t('Tactical','Тактический') : t('Basic','Базовый'))});
      else if (!origin && next.housing > old.housing) setEarnedCue({tone:'milestone',text:t('Your home has improved. Future film reviews now earn more XP.','Ваш дом стал лучше. Разборы теперь приносят больше опыта.')});
      else if (!origin && carbon) setEarnedCue({tone:(next.workshop?.[carbon] ?? 0) >= DELTA_TIER_MAX ? 'milestone' : 'routine',text:deltaEditionName(carbon) + ' · ' + t('Tuning','Настройка') + ' ' + (next.workshop?.[carbon] ?? 0) + '/' + DELTA_TIER_MAX});
      else if (old.training && !next.training && next.preparedAxis) setEarnedCue({tone:'routine',text:t('Drill complete. +24 XP and next-set preparation ready.','Тренировка завершена. +24 XP и бонус к следующему сету.') + (old.learned.includes(next.preparedAxis) && deltaTechniqueRank(old,next.preparedAxis).level < 5 ? ' '+t('Mastery +1.','Мастерство +1.') : '')});
      else if (old.study && !next.study && next.xp > old.xp) setEarnedCue({tone:'routine',text:t('Film review complete.','Разбор завершён.')});
      else if (old.pending && !next.pending && next.gearLevel > old.gearLevel) setPurchaseCue({id:'original',message:t('New racket class fitted','Ракетка нового класса готова') + ' · ' + frameClass(next.gearLevel)});
    }
    if (next.archive && old.archive && next.archive.cases.length > old.archive.cases.length) {
      const award = next.archive.cases.at(-1)!;
      soundFx.playTone(award.draws.some(d => !d.duplicate && d.id.endsWith(':rare')) ? 'level_up' : 'chime');
    }
    if (next.equipment && old.equipment && next.equipment !== old.equipment) {
      const revealed = next.equipment.cases.find(entry => entry.receipt &&
        !old.equipment?.cases.some(previous => previous.id === entry.id && previous.receipt));
      if (revealed?.receipt) soundFx.playTone(FRAMES[revealed.receipt.item].rarity === 'rare' && !revealed.receipt.duplicate ? 'level_up' : 'chime');
      else if (next.equipment.equipped !== old.equipment.equipped) soundFx.playTone('chime');
    }
    if (old.pending && next.gearLevel > old.gearLevel && !next.pending) soundFx.playTone('level_up');
    if (old.training && next.preparedAxis) soundFx.playTone('chime');
    if (next.housing > old.housing) soundFx.playTone('level_up');
    if (old.study && !next.study && next.xp > old.xp) soundFx.playTone('chime');
    if (!unified) {
      current.current = next;
      setState(next);
    }
  };
  const write = async (run: () => void) => {
    if (previewRef.current !== null || (!equipment && !navigator.locks)) {
      run();
      return;
    }
    const revision = session.current;
    const writeCurrent = () => { if (session.current === revision) run(); };
    try {
      if (navigator.locks) await navigator.locks.request(DELTA_SAVE_KEY,writeCurrent);
      else await withEquipmentWriteLock(DELTA_SAVE_KEY,writeCurrent);
    } catch {
      blocked.current = true;
      setError(t('Career storage is unavailable. Reopen the career to try again.','Хранилище карьеры недоступно. Откройте карьеру заново.'));
      setStale(true);
    }
  };
  const action = async (fn: (s: DeltaState) => DeltaState, origin?: string) => {
    if (unified) {
      const next = await unified.change(fn);
      if (next) commit(next, origin, state);
      return;
    }
    return write(() => {
      const before = advanceDelta(current.current, Date.now());
      const result = fn(before);
      const next = previewRef.current === null && !equipment ? settleCareerAwards(before, result) : result;
      if (next !== current.current) commit(next, result !== before ? origin : undefined);
    });
  };
  useEffect(() => {
    if (unified) return;
    const tick = () => { if (previewRef.current !== null || !blocked.current) void action(s => s); };
    tick();
    const timer = window.setInterval(tick, 1000);
    const otherTab = (event: StorageEvent) => {
      if (event.key === DELTA_SAVE_KEY && previewRef.current === null) {
        markStale();
      }
    };
    window.addEventListener('storage', otherTab);
    return () => { session.current++; window.clearInterval(timer); window.removeEventListener('storage', otherTab); };
  // All mutable clock, preview and write state is held in refs.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const openPreview = (index: number) => {
    session.current++;
    setEarnedCue(null);
    previewRef.current = index; setPreview(index); setChosenCup(undefined);
    setTab(index === 3 || index === 4 || index === 2 || index === 11 ? 'workshop' : index === 9 || index === 8 ? 'athlete' : 'court');
    const disposable = scenario(index, Date.now());
    commit(functional ? initializeFunctionalWorld(initializeDevelopment(initializeEquipment(disposable))) : product ? initializeIntegratedWorld(initializeDevelopment(initializeEquipment(disposable))) : world ? initializeCareerWorld(initializeDevelopment(initializeEquipment(disposable))) : development ? initializeDevelopment(initializeEquipment(disposable)) : equipment ? initializeEquipment(disposable) : disposable);
    setReplay(false);
  };
  const returnCareer = () => {
    session.current++;
    const loaded = initial(DELTA_SAVE_KEY, variant);
    setEarnedCue(null);
    previewRef.current = null; setPreview(null); setChosenCup(undefined); blocked.current = Boolean(loaded.error);
    setStale(false); setDiscardConfirm(false); setError(loaded.error); current.current = loaded.state; setState(loaded.state);
    lastWritten.current = loaded.raw;
    setTab('home'); setReplay(Boolean(loaded.state.draft));
  };
  const restart = () => write(() => {
    try {
      if (localStorage.getItem(DELTA_SAVE_KEY) !== lastWritten.current) {
        markStale();
        return;
      }
      localStorage.removeItem(DELTA_SAVE_KEY);
    } catch { return; }
    returnCareer();
  });
  const play = async (champion: boolean, normalCup = false, ordinaryName?: string, rematchCup?: DeltaArenaEvent) => {
    setResumeAtChangeover(false);
    setResumedOpening(false);
    setHistoricalReplay(false);
    const args = (s: DeltaState) => [
      champion, plan, champion && s.cleared === 4 ? rematchCup ?? chosenCup ?? suggestedCup(s) : undefined,
      champion && !normalCup && s.tour?.active?.elite === true, ordinaryName,
    ] as const;
    if (unified) {
      setTab('court');
      await unified.prepare(...args(state));
      return;
    }
    const revision = session.current;
    await action(s => prepareDeltaMatch(s, ...args(s)));
    if (session.current === revision && current.current.draft) {
      setReplay(true);
      if (equipment) window.scrollTo({ top: 0, behavior: 'instant' });
    }
  };
  const buyGear = (count: number) => action(s => {
    const next = buyDeltaGear(s, count);
    if (next !== s) soundFx.playTone('chime');
    return next;
  }, 'original');
  const frontier = deltaFrontier(state);
  const arenaEvent = state.cleared === 4 ? state.draft?.arenaEvent ?? chosenCup ?? suggestedCup(state) : undefined;
  const ordinaryOptions=frontier.ordinaryRivals.map(r=>deltaRival(state,false,'club',undefined,false,r.name));
  const chosenOrdinary=functional?ordinaryOptions.find(r=>r.name===chosenRival):undefined;
  const ordinary = chosenOrdinary??deltaRival(state,false);
  const rival = state.draft ? {name:state.draft.rivalName, axes:state.draft.rivalAxes, } : canPlayChampion(state)?deltaRival(state,true,'club',arenaEvent,state.tour?.active?.elite===true):ordinary;
  const cupName = (event: DeltaArenaEvent) => event === 'glass' ? t('Glass Cup','Кубок стекла') : event === 'overhead' ? t('Overhead Cup','Кубок атак сверху') : t('Precision Cup','Кубок точности');
  const cupHint = (event: DeltaArenaEvent) => event === 'glass' ? t('Long rallies and glass recovery','Длинные розыгрыши и защита от стекла') : event === 'overhead' ? t('Volleys and overhead pressure','Воллеи и давление сверху') : t('Placement and controlled tempo','Точность и контроль темпа');
  const masteryHint = (event: DeltaArenaEvent) => event === 'glass' ? variant.causal ? t('Win the set with 3 won points after successful glass recovery.','Выиграйте сет с 3 выигранными очками после спасения от стекла.') : t('Win the set with at least 3 glass-return winners.','Выиграйте сет с минимум 3 очками, завершёнными ударом от стекла.') : event === 'overhead' ? t('Win the set with 3 or more smash or vibora winners.','Выиграйте сет с минимум 3 очками, завершёнными смэшем или виборой.') : variant.causal ? t('Win the set with 4 won points after deep lobs or bandeja winners; at most 2 unforced errors.','Выиграйте сет с 4 очками после глубоких лобов или виннеров бандехой и максимум 2 невынужденными ошибками.') : t('Win the set with at least 4 lob or bandeja winners and at most 2 unforced errors.','Выиграйте сет с минимум 4 очками, завершёнными свечой или бандехой, и не более 2 невынужденными ошибками.');
  const masteryLabel = (event: DeltaArenaEvent) => event === 'glass' ? t('Endurance master','Мастер длинных розыгрышей') : event === 'overhead' ? t('Overhead master','Мастер ударов сверху') : t('Precision master','Мастер точности');
  // Always show progress toward the current objective, even for an older attempt.
  const lastMasteryAttempt = arenaEvent && state.last?.arenaEvent === arenaEvent
    ? deltaCupObjective(arenaEvent, state.last.match) : undefined;

  const cash = state.athlete.economy.cashCents;
  const axes = effectiveAxes(state);
  const active = (preview !== null || !error) && !unified?.disabled;
  const allCups = (state.arenaMedals?.length ?? 0) === DELTA_ARENA_EVENTS.length;
  const allMastery = (state.arenaMastery?.length ?? 0) === DELTA_ARENA_EVENTS.length;
  const tourActive = state.tour?.active;
  const eliteActive = tourActive?.elite === true;
  const featured = state.tour && tourActive?.format === 'styles' ? deltaTourFeatured(state.tour) : undefined;
  const tourPlans = state.tour && tourActive && arenaEvent ? deltaTourAllowedPlans(state.tour, arenaEvent) : [];
  const strandedTour = Boolean(state.tour && tourActive?.format === 'styles' && DELTA_ARENA_EVENTS.some(event =>
    !tourActive.rounds.some(round => round.event === event) && !deltaTourAllowedPlans(state.tour!, event).length));
  const nextGoal = state.cleared >= 4 ? (tourActive ? 'Complete your optional Arena tour.' : allMastery ? 'All Arena distinctions earned. Choose another tour.' : allCups ? 'Earn the three optional Arena mastery distinctions.' : 'Earn all three Arena cups with your own style')
    : state.cleared === 1 ? (equipment ? 'Win the regional title to unlock the Circuit case pool' : 'Win the regional title to enter the carbon workshop')
    : state.cleared >= 2 ? 'Earn your invitation to Champions Arena'
    : state.wins ? 'Win the club title to unlock drills and partner trials'
    : 'Win your first doubles set to earn a club contract';
  const buyReady = !sportFirst && quoteDeltaGear(state, 1).total > 0;
  const displayedGoal = world ? careerGoal(state,t) : !state.wins
    ? t(nextGoal, 'Выиграйте первый парный сет и получите клубный контракт')
    : state.cleared === 0 ? t(nextGoal, 'Выиграйте клубный титул и откройте тренировки и пробные пары')
    : state.cleared === 1 ? t(nextGoal, equipment ? 'Выиграйте региональный титул, чтобы открыть кейсы тура' : 'Возьмите региональный титул и откройте карбоновую мастерскую')
    : state.cleared < 4 ? t(nextGoal, 'Заработайте приглашение на Арену чемпионов')
    : t(nextGoal, tourActive ? 'Завершите необязательный тур Арены.' : allMastery ? 'Все награды Арены получены. Выберите новый тур.' : allCups ? 'Завоюйте три дополнительных звания мастера Арены.' : 'Завоюйте три кубка Арены в своём стиле');
  const kit = state.cleared >= 2 ? 3 : state.gearLevel >= 5 ? 2 : 1;
  const existingAppearance = careerAppearance(state,kit,lootState(state)?.championShirt ?? false);
  const equipmentFrame = state.equipment?.equipped;
  const appearance = equipmentFrame ? { ...existingAppearance, racketId: equipmentFrame,
    racketStyle: FRAMES[equipmentFrame].visual, equippedItems: { ...existingAppearance.equippedItems, racket: equipmentFrame } } : existingAppearance;
  const visualKit = variant.artDirection ? artKit(state.archive?.equipped) : undefined;
  const lockerProps = { state, action, active, t, experience:variant.archiveRefinement, finalUx:variant.finalUx, artDirection:variant.artDirection };
  const latestCases = state.equipment?.cases.filter(entry => entry.seq === state.matchSeq) ?? [];
  const latestArchiveAward = state.archive?.cases.find(entry => entry.kind === 'earned' && entry.seq === state.matchSeq);
  const latestFrame = earnedFrames(state)?.prizes.find(prize=>prize.seq === state.matchSeq);
  const openKit = (item?:RacketSelection) => { if(variant.archiveCareer)setAthleteView('gear'); setComparedRacket(item); setReplay(false); setKitRequested(true); setTab('athlete'); };
  const inspectHomeDesk = () => { setJourneyPrepOpen(true); setReviewRequested(true); };
  const venue = state.cleared >= 3 ? 'arena' : state.cleared >= 1 ? 'coastal' : 'municipal';
  const homeName = [
    t('Borrowed room', 'Съёмная комната'), t('Study corner', 'Уголок для разбора'),
    t('Rental studio', 'Студия'), t('Loft', 'Лофт'),
  ][state.housing] ?? 'Home';
  const partner = PARTNERS_CATALOG[state.athlete.selectedPartnerId];
  const matchPartner = state.draft ? PARTNERS_CATALOG[state.draft.partnerId] ?? partner : !canPlayChampion(state) && state.trialPartner ? PARTNERS_CATALOG[state.trialPartner] ?? partner : partner;
  const signed = (value: number) => (value >= 0 ? '+' : '') + value.toFixed(2);
  const nextGearCost = state.gearLevel < gearLimit(state) ? gearCost(state.gearLevel) : 0;
  const nextHomeCost = housingCost(state);
  const nextHomeName = [t('Study corner','Уголок для разбора'), t('Rental studio','Студия'), t('Loft','Лофт')][state.housing];
  const titleTrail = world ? CLUBS.map(c=>t(c.name[0],c.name[1])) : [t('Club','Клуб'), t('Regional','Регион'), t('Masters','Мастерс'), t('Arena','Арена')];
  const profileFor = world ? worldRivalProfile : getRivalProfile;
  const scouting = profileFor(rival.name, rival.axes);
  const planName = (value: MatchPlan) => value === 'net_pressure' ? t('Press the net','Давить у сетки') : value === 'patient_defense' ? t('Defend deep','Защита сзади') : t('Balanced','Баланс');
  const workshopOrders = [1, 100].map(count => ({ count, quote: quoteDeltaGear(state, count) }))
    .filter(({quote}, i, orders) => quote.total > 0 && (i === 0 || quote.level !== orders[0]!.quote.level));
  const milestoneLevel = state.gearLevel + ((15 - state.gearLevel % 10) % 10 || 10);
  const milestoneGap = milestoneLevel <= gearLimit(state)
    ? Array.from({ length: milestoneLevel - state.gearLevel }, (_, i) => gearCost(state.gearLevel + i))
      .reduce((sum, cost) => sum + cost, 0) - cash : 0;
  const roomArt = state.housing < 2 ? HOME_ART.spare_room : state.housing === 2 ? HOME_ART.rental : HOME_ART.loft;
  const recent = state.last;
  const comebackRival = recent ? profileFor(recent.match.opponentName, recent.rivalAxes) : undefined;
  const comeback = recent?.match.winner === 'opponent_pair' && comebackRival ? defeatEvidence(recent.match, comebackRival) : undefined;
  const recommendedAxis = (state.rpg?rpgDefeatObservation(state)?.focus:undefined)??comeback?.focus ?? 'control';
  const focusAxis = sportRewards && state.athlete.axes[recommendedAxis]>=30 ? [...DELTA_AXES].sort((a,b)=>state.athlete.axes[a]-state.athlete.axes[b])[0]! : recommendedAxis;
  const drillReady = !development && state.cleared > 0 && !state.training && !state.preparedAxis && !state.draft;
  const rematchRival = recent && comeback && !state.draft && (recent.champion
    ? canPlayChampion(state) && (!recent.arenaEvent || state.cleared===4 && (!recent.arenaElite || state.tour?.active?.elite))
      ? deltaRival(state,true,'club',recent.arenaEvent,Boolean(recent.arenaElite)) : undefined
    : ordinaryOptions.find(r=>r.name===recent.match.opponentName));
  const rematchAvailable = Boolean(variant.consolidation && recent && rematchRival && rematchRival.name===recent.match.opponentName && DELTA_AXES.every(a=>rematchRival.axes[a]===recent.rivalAxes[a]));
  const nextPreparation = functional&&state.development ? (state.development.home||state.development.coach?t('Training already underway. You can play now.','Тренировка уже идёт. Можно играть сейчас.'):t('Try free targeted practice or review, or play again now.','Выберите бесплатную тренировку или разбор либо играйте снова.')) : drillReady ? t('Try a focused court drill.','Попробуйте целевую тренировку.')
    : state.preparedAxis ? t('Your next-set boost is ready.','Бонус к следующему сету готов.')
    : state.study ? t('Your film review is already underway.','Разбор матча уже начат.')
    : t('Start a free film review.','Начните бесплатный разбор.');
  const purchaseStatus = (id: string) => <p className={purchaseCue?.id === id ? 'text-sm font-semibold text-[#62BF94]' : 'sr-only'}
    role="status" data-testid={'purchase-confirmation-' + id}>{purchaseCue?.id === id ? purchaseCue.message : ''}</p>;
  const axisName = (a: typeof DELTA_AXES[number]) => a === 'power' ? t('Power','Сила') : a === 'agility' ? t('Agility','Ловкость') : t('Control','Контроль');
  const openingStory = playerEntry && state.seenChapters === 0 && state.wins === 0 && !state.draft;
  const rewardCategoryLabel = (champion:boolean, normal=false, name=ordinary.name, event=arenaEvent) => {
    if(!variant.archiveRefinement)return '';
    const relevant=champion ? state.cleared<4||Boolean(event&&!state.arenaMedals?.includes(event)) : !canPlayChampion(state)||!state.world?.rivals[name]?.won;
    const conditional=champion&&event&&(!state.arenaMastery?.includes(event)||Boolean(state.tour?.active&&Boolean(state.tour.active.elite)===Boolean(!normal&&eliteActive)&&deltaTourAllowedPlans(state.tour,event).length));
    return relevant?t('Career · win a game to count','Карьера · выиграйте гейм для зачёта'):conditional?t('Cup · career reward conditional on objective','Кубок · награда зависит от цели'):t('Practice · reduced Cash/XP, no renewable PP','Практика · меньше Cash/XP, без возобновляемых PP');
  };
  const rewardCategory = (champion:boolean, normal=false, name=ordinary.name, event=arenaEvent) => variant.archiveRefinement?<span className="block text-xs font-normal break-words" data-testid="archive-launch-category">{rewardCategoryLabel(champion,normal,name,event)}</span>:null;
  const courtPlay = state.draft ? unified ? null : <button data-testid="delta-resume-match" className={primary} onClick={()=>resumeDraft()}>
        {state.draft.selected ? t('Continue from changeover','Продолжить со смены сторон') : t('Return to set opening','Вернуться к началу сета')}</button> :
        <>
          {canPlayChampion(state) && <button data-testid="delta-champion" className={primary} disabled={!active} onClick={() => play(true)}>{eliteActive ? t('Elite challenge','Элитный вызов') : world && state.cleared<4 ? unified ? t('Prepare title set vs','Подготовить титульный сет против') : t('Title set vs','Титульный сет против') : t('Challenge', 'Вызвать')} {rival.name}{rewardCategory(true)}</button>}
          {canPlayChampion(state) && eliteActive && <button type="button" data-testid="delta-normal-cup" className={button} disabled={!active} onClick={() => play(true, true)}>{t('Play normal cup instead','Сыграть обычный кубок')}{rewardCategory(true,true)}</button>}
          <button data-testid="delta-play" className={canPlayChampion(state) ? button : primary} disabled={!active} onClick={() => play(false,false,functional?ordinary.name:undefined)}>{unified ? t('Prepare set vs', 'Подготовить сет против') : t('Play club set vs', 'Сыграть против')} {ordinary.name}{rewardCategory(false)}</button>
        </>;
  const courtAction = <button data-testid={product?"v10e-home-play":undefined} disabled={product&&!state.draft&&!active} className={primary + (visual ? ' flex w-full items-center justify-center gap-2' : '')}
    onClick={() => { setTab('court'); if (unified) return; if (state.draft) resumeDraft(); else if(product) play(canPlayChampion(state),false,functional&&!canPlayChampion(state)?ordinary.name:undefined); }}>
    <span className="min-w-0 break-words">{state.draft ? t('Return to your set','Вернуться в матч') : unified ? t('Go to the club','В клуб') : product ? (canPlayChampion(state)?t('Challenge ','Вызов: ')+rival.name:t('Play vs ','Играть против ')+ordinary.name) : t('Head to court','На корт')}{!state.draft&&rewardCategory(canPlayChampion(state))}</span>{visual && <ArrowRight size={18} className="shrink-0" aria-hidden="true"/>}
  </button>;
  const liveQuery = new URLSearchParams({ entry: 'career', plan });
  if (russian) liveQuery.set('lang', 'ru');
  if (!canPlayChampion(state)) liveQuery.set('rival', ordinary.name);
  else if (arenaEvent) {
    liveQuery.set('cup', arenaEvent);
    if (eliteActive) liveQuery.set('elite', '1');
  }
  const resumeDraft = () => {
    if (unified) { setTab('court'); return; }
    if (!state.draft) return;
    setResumedOpening(!state.draft.selected);
    setResumeAtChangeover(Boolean(state.draft.selected));
    setHistoricalReplay(false);
    setReplay(true);
  };
  const chapters = DELTA_CHAPTERS.slice(0,deltaChapterCount(state)).map((chapter,index) => {
    if (world) {
      const lines = [
        ['The Backyard', 'Задний двор', 'Elena has put your name on the practice board. Mia and Leo keep the court tidy; Inez and Dani guard the club shield. Your story starts with one set.', 'Елена записала тебя на доску тренировок. Миа и Лео следят за кортом, Инес и Дани защищают клубный щит. История начинается с одного сета.'],
        ['A place on the board', 'Имя на доске', 'Elena laughs: “A contract buys you time, not a trophy.” Two club wins earn your invitation. Inez and Dani will not give the shield away.', 'Елена смеётся: «Контракт даёт время, а не трофей». Две победы дают допуск. Инес и Дани не отдадут щит просто так.'],
        ['Northglass calls', 'Зов Северного стекла', 'The shield is yours. Northglass sends an invitation. Sofia says she can return anything except a missed dinner. Meet new partners or stay with your own.', 'Щит ваш. Северное стекло прислало приглашение. София говорит, что вернёт любой мяч, кроме пропущенного ужина. Знакомьтесь с напарниками или оставайтесь со своим.'],
        ['Saltline Academy', 'Академия Солтлайн', 'Lucas studies the gaps between players, not the racket labels. Elena says every pair finds its own rhythm. Circuit rackets and the academy now await.', 'Лукас изучает промежутки между игроками, а не марки ракеток. Елена говорит, что у каждой пары свой ритм. Вас ждут академия и ракетки тура.'],
        ['The Crown invitation', 'Приглашение Короны', 'Elena folds her old photograph into your journal. “I never won that final. You do not owe me one.” Helena and Marco wait at Crown Arena.', 'Елена вкладывает старую фотографию в ваш дневник: «Я не выиграла тот финал. Ты не обязан выигрывать его за меня». Хелена и Марко ждут на Арене Короны.'],
        ['Your own name', 'Своё имя', 'The Crown trophy is yours. Three pairs have invited you to their cups. Your home and all your achievements remain yours.', 'Трофей Короны ваш. Три пары приглашают вас в свои кубки. Дом и все достижения остаются вашими.'],
        ['An open calendar', 'Открытый календарь', 'Elena has no new checklist. Play a Styles or Mastery tour, earn new distinctions, or simply enjoy a set.', 'У Елены нет нового списка обязательств. Сыграйте тактический тур или тур мастерства, завоюйте награды или просто сыграйте сет.'],
      ][index]!;
      return {...chapter,title:lines[0]!,ruTitle:lines[1]!,text:lines[2]!,ruText:lines[3]!};
    }
    if (equipment && index === 3) return { ...chapter,
      text: 'At the academy, Elena tells you how she covered the glass while her partner finished overhead. They chose rackets for different jobs. There are new models in your racket locker to work toward.',
      ruText: 'В академии Елена рассказывает, как защищалась у стекла, пока напарник завершал атаки сверху. Они выбирали ракетки под разные задачи. Теперь в шкафу есть новые модели, к которым можно стремиться.' };
    return chapter;
  });
  const athleteKitView = state.archive ? <div ref={kitRef} id="sunny-kit" tabIndex={-1}><ArchiveLocker {...lockerProps} collectionAccessibility={variant.collectionAccessibility} careerView={variant.archiveCareer?(athleteView==='collection'?'collection':'gear'):undefined}/></div> : athleteKit?<div ref={kitRef} id="sunny-kit" tabIndex={-1}><AthleteKitPanel {...lockerProps} consolidatedPresentation={variant.consolidation} refinedPresentation={variant.refinement}/></div>:<DeltaLocation artDirection={variant.artDirection} visualKit={visualKit} product={product} clubIndex={Math.min(state.cleared,3)} art={'/assets/w13/' + venue + '-training.png'} venue={venue} drill={!state.draft ? state.training?.axis : undefined} title={state.athlete.athleteName}
        detail={state.training ? t('Court drill','Тренировка на корте') : t('Player development','Подготовка спортсмена')}
        kit={kit} pose={state.training && !state.draft ? state.training.axis === 'agility' ? 'run' : state.training.axis === 'power' ? 'ready' : 'swing' : 'ready'}
        racketStyle={appearance.racketStyle}
        championShirt={(mode || equipment) && preview === null ? lootState(state)?.championShirt : undefined} />;
  const storyView = functional ? <FunctionalStory state={state} russian={russian} active={active} action={action}/> : <DeltaStory chapters={chapters}
    compact={v9a} seen={state.seenChapters} requested={storyRequested} russian={russian} active={active}
    onRead={() => { setStoryRequested(false); void action(s => ({...s, seenChapters: deltaChapterCount(s)})); }} openingAction={openingStory ? courtAction : undefined} />;
  if (replay && (!unified && state.draft || state.last && !state.draft)) {
    const d = state.draft;
    const r = state.last;
    const match = d ? d.choices[d.selected ?? d.plan] : r!.match;
    const archiveRacket = (d ? d.archiveLoadout : r?.archiveLoadout)?.racket;
    const matchFrame = state.archive ? (archiveRacket ? 'club-drive' : 'borrowed') : d?.equipmentFrame ?? (!d ? r?.equipmentFrame : undefined);
    const matchAppearance = matchFrame ? { ...appearance, racketId: matchFrame,
      racketStyle: FRAMES[matchFrame].visual, equippedItems: { ...appearance.equippedItems, racket: matchFrame } } : appearance;
    const frozenKit = d?.kitLoadout ?? (!d ? r?.kitLoadout : undefined);
    const matchKitColors = !state.archive && variant.consolidation && frozenKit ? {shirt:accessory(frozenKit.apparel).color,shoes:accessory(frozenKit.shoes).color,wrist:accessory(frozenKit.wristband).color,grip:accessory(frozenKit.overgrip).color}:undefined;
    const rivalAxes = d?.rivalAxes ?? r!.rivalAxes;
    const athleteAxes = d?.athleteAxes ?? r!.athleteAxes;
    const champion = d?.champion ?? r!.champion;
    const matchCup = d?.arenaEvent ?? r?.arenaEvent;
    const matchElite = d ? d.arenaElite === true : r?.arenaElite === true;
    // Preserve the venue of a just-completed title match when the frontier advances.
    const matchFrontier = d?.frontierIndex ?? Math.min(3, state.cleared - Number(Boolean(r?.advanced)));
    const presentationTier = matchFrontier >= 3 ? 'champion' : matchFrontier >= 1 ? 'regional' : 'local';
    const profile = profileFor(match.opponentName, rivalAxes);
    const lost = !d && match.winner === 'opponent_pair';
    const firstRecognition = !d && match.winner === 'player_pair' && state.wins === 1 && state.seenChapters < 2;

    const newCup = variant.archiveCareer && !d && r?.arenaEvent && latestArchiveAward?.kind==='earned' && latestArchiveAward.milestone==='milestone:cup:'+r.arenaEvent;
    const title = newCup && r?.arenaEvent ? cupName(r.arenaEvent)+' · '+t('Won!','Победа!') : r?.advanced && !d ? world ? t(CLUBS[state.cleared-1]!.event[0],CLUBS[state.cleared-1]!.event[1])+' · '+t('Won!','Победа!') : [t('Club champions!','Чемпионы клуба!'), t('Regional champions!','Чемпионы региона!'),
      t('Coastal Masters champions!','Чемпионы Прибрежного мастерса!'), t('Arena champions!','Чемпионы Арены!')][state.cleared - 1] : undefined;
    const integratedMatchActive = isIntegratedMatchRoute(window.location.search);
    return <div data-premium-diorama={premiumDiorama||undefined} data-living-world={livingWorld||undefined} data-art-acceptance={artAcceptance||undefined} data-vertical-slice={slice||undefined} data-art-slice={variant.artDirection} data-final-ux={variant.finalUx||undefined} data-refinement={variant.refinement||undefined} data-consolidation={variant.consolidation||undefined} data-v10e={product||undefined} data-v10a={visual || undefined} data-v10a2={challenger || undefined} data-v10b={equipment || undefined} className={`min-h-[100dvh] bg-[var(--padel-ink)] text-[var(--padel-paper)] max-w-[460px] mx-auto ${integratedMatchActive ? 'p-1' : 'p-2'}`}>
      <PracticeMatchView artDirection={variant.artDirection} integratedMatch={integratedMatchActive} key={match.seed} finalUx={variant.finalUx} consolidatedPresentation={variant.consolidation} refinedPresentation={variant.refinement} visual={visual} match={match} presentationTier={presentationTier} productClub={product?matchFrontier:undefined} kitStage={kit}
        careerConsolidation={variant.archiveCareer} fixturePreview={variant.archiveCareer && matchCup ? (matchElite ? t('Elite · ','Элита · ') : '') + cupName(matchCup) : state.world?.legacyTitleSeq===d?.seq && d ? t('Imported PR42 title · one set','Импортированный титул PR42 · один сет') : world && champion && matchFrontier<4 ? t(CLUBS[matchFrontier]!.event[0],CLUBS[matchFrontier]!.event[1]) + ' · ' + (product&&usesTitleSeries(state)?t('Imported title series','Начатая титульная серия'):t('Title set','Титульный сет')) : matchCup ? (matchElite ? t('Elite · ','Элита · ') : '') + cupName(matchCup) : champion ? t('Champion challenge', 'Матч за титул') : t('Club doubles', 'Клубный парный сет')} locale={russian ? 'ru' : 'en'}
        muted={muted} onToggleMute={() => setMuted(value => !value)}
        reducedMotion={window.matchMedia('(prefers-reduced-motion: reduce)').matches}
        athleteAxes={athleteAxes} rivalAxes={rivalAxes}
        careerPlayback={d ? active ? 'pending' : 'blocked' : 'saved'} resumeAtChangeover={resumeAtChangeover}
        careerStyle={careerRivalStyle(profile, russian)}
        resumedOpening={v9a && resumedOpening && Boolean(d && !d.selected)}
        careerReplay={v9a ? historicalReplay : undefined}
        heroEquipment={variant.artDirection ? artKit(d?d.archiveLoadout:r?.archiveLoadout) : earned || equipment ? {...matchAppearance,...(matchKitColors?{kitColors:matchKitColors}:{})} : undefined}
        experimentalReceipt={!d && r ? { compact: true, title, cashCents:equipment && r.equipmentFrame ? r.cashCents : r.cashCents - (lootState(state)?.prizes.find(p=>p.seq===state.matchSeq)?.spent ?? 0)
          - (earnedFrames(state)?.prizes.find(p=>p.seq===state.matchSeq)?.exchangedCents ?? 0), xp:r.xp,
          purse: visual && latestFrame ? {gross:r.cashCents,exchange:latestFrame.exchangedCents} : undefined,
          featuredReward: visual && (Boolean(latestArchiveAward) || latestCases.length > 0 || Boolean(!equipment && latestFrame && !latestFrame.duplicate)),
          priorityReward: variant.archiveRefinement && Boolean(latestArchiveAward),
           extra: history => <>{latestArchiveAward && (variant.archiveRefinement?!history&&premium?<RewardStage key={state.matchSeq} receipt={latestArchiveAward} state={state} t={t}><ExperienceReceipt receipt={latestArchiveAward} {...lockerProps}/></RewardStage>:<ExperienceReceipt key={state.matchSeq} receipt={latestArchiveAward} {...lockerProps} history={history}/>:<ArchiveReceipt receipt={latestArchiveAward} t={t} state={state} onKit={()=>{setReplay(false);openKit();}}/>)}{latestCases.map(entry => <CaseCard key={entry.id} {...lockerProps} entry={entry} history={history} consolidatedPresentation={variant.consolidation} refinedPresentation={variant.refinement}/>)}{!equipment && latestFrame && (visual
            ? <VisualReward prize={latestFrame} t={t} action={action} active={active} onCompare={openKit} history={history}/>
            : <EarnedFrameReceipt prize={latestFrame} t={t} action={action} active={active} onKit={()=>openKit()}/>)}
            {mode && <EarnedPrizePanel state={state} t={t} onChange={action} disabled={!active} latestOnly compact={integrated}
              compactLabel={earned ? visual ? t('Career keepsakes · cosmetic','Памятные награды · внешний вид') : t('Career keepsake','Памятная награда') : undefined}
              feedback={purchaseStatus('prize')} history={visual && history} />}</>,
          awardKind:newCup?'cup':undefined,
          celebration:r.advanced || newCup ? 'title' : r.arenaMastered ? 'mastery' : firstRecognition ? 'first' : undefined,
          detail: r.arenaMastered && r.arenaEvent ? t('Mastery earned: ','Звание получено: ') + masteryLabel(r.arenaEvent) : r.arenaEvent && match.winner === 'player_pair' ? (variant.archiveCareer&&!newCup?t('Cup set won: ','Сет кубка выигран: '):t('Cup won: ','Кубок завоёван: ')) + cupName(r.arenaEvent)
            : r.advanced ? (state.cleared === 1 ? (functional?t('Northglass and new partner trials are open.','Открыты Северное стекло и пробные пары.'):t('Regional circuit, court drills and partner trials are open.','Открыты региональный тур, тренировки и пробные пары.'))
            : state.cleared === 2 ? (state.archive ? t('Tier 3 equipment shop is open.','Открыт магазин экипировки 3-го уровня.') : equipment ? t('Circuit rackets are now in the PP exchange.','Ракетки тура появились в обмене за PP.') : t('The academy carbon workshop is open.','Открыта карбоновая мастерская академии.'))
            : state.cleared === 3 ? t('Your Arena invitation has arrived.','Получено приглашение на Арену.')
            : t('Three Arena cups are open.','Открыты три кубка Арены.')) + ' · ' + money(incomeRate(state)) + '/' + t('h contract','ч по контракту')
            : world && state.world?.lastSeries?.seq===state.matchSeq ? t('Title series: ','Титульная серия: ')+state.world.lastSeries.won+' : '+state.world.lastSeries.lost+(state.world.lastSeries.lost===2?t(' · Invitation retained.',' · Допуск сохранён.'): '') : firstRecognition ? t('You earned your first club contract.','Вы заработали первый клубный контракт.') : '' } : undefined}
        rivalProfile={profile}
        priorityFeedback={variant.archiveRefinement&&!d?<ArchiveSetFeedback state={state} t={t}/>:undefined}
        careerFeedback={<>{slice&&!d&&r&&<div className="flex flex-col gap-2"><button className={button} data-testid="slice-choose-opponent" onClick={()=>{setReplay(false);setTab('court');}}>{t('Choose opponent','Выбрать соперника')}</button><button className={button} data-testid="slice-develop" onClick={()=>{setAthleteView('stats');setReplay(false);setTab('athlete');}}>{t('Improve athlete','Развивать спортсмена')} · {state.xp} XP</button>{lost&&state.development&&<button className={button} data-testid="slice-free-practice" disabled={!active||!!(state.draft||state.development.home||state.development.coach||state.training)||state.athlete.axes[focusAxis]>=30} onClick={()=>action(s=>startHomeProgram(s,focusAxis,sportRewards))}>{artAcceptance&&state.development.home?t('Practice active','Тренировка активна'):t('Free targeted practice','Бесплатная целевая тренировка')} · {axisName(artAcceptance&&state.development.home?state.development.home.axis:focusAxis)}</button>}</div>}{(!variant.archiveRefinement && !d && state.archive?.mode==='sport-stable' && r?.archiveReward && r.archiveReward!=='career') ? <div className="my-2 rounded-xl padel-inset p-2 text-sm" data-testid="archive-practice-feedback">{r.archiveReward==='shutout' ? t('Experience earned. Free practice can help you win a game next time.','Опыт заработан. Бесплатная тренировка поможет побороться за гейм.') : t('Practice set · Cash and XP earned. Pursue the next career objective to earn renewable PP.','Тренировочный сет · Cash и XP заработаны. Для новых PP продолжайте карьерное испытание.')}</div> : null}{lost && comeback && <section data-testid="comeback-playbook" className="my-2 rounded-xl padel-inset border p-3 text-sm">
          <h4 className="font-bold text-[#F7D496]">{comeback.close ? t('A close set','Упорный сет') :
            comeback.decisive ? t('A decisive loss','Уверенная победа соперников') : t('Review the set','Разбор сета')}</h4>
          {variant.archiveCareer&&<p>{comeback.close?t('Try the same rival again, or prepare first.','Попробуйте реванш или сначала подготовьтесь.'):(t('Possible focus: ','Возможный акцент: ')+axisName(focusAxis)+'. '+nextPreparation)}</p>}
          {variant.archiveCareer?<details className="mt-1"><summary className="min-h-[44px] cursor-pointer">{t('Set observations','Наблюдения сета')}</summary><p>{t('Your pair won','Ваша пара выиграла')} {comeback.won}/{comeback.total} {t('points','очков')} · {t('Unforced errors','Невынужденные ошибки')}: {comeback.errors}.</p>{comeback.overheads>=2&&<p>{t('Points conceded to smashes or viboras','Очки, проигранные на смэшах или виборах')}: {comeback.overheads}.</p>}{comeback.longLosses>=3&&<p>{t('Long rallies lost','Проиграно длинных розыгрышей')}: {comeback.longLosses}.</p>}<p>{t('Plan used','Тактика в концовке')}: {planName(comeback.usedPlan)}</p></details>:<>
          <p>{t('Your pair won','Ваша пара выиграла')} {comeback.won}/{comeback.total} {t('points','очков')} · {t('Unforced errors','Невынужденные ошибки')}: {comeback.errors}.</p>
          {comeback.overheads >= 2 && <p>{t('Points conceded to smashes or víboras','Очки, проигранные на смэшах или виборах')}: {comeback.overheads}.</p>}
          {comeback.longLosses >= 3 && <p>{t('Long rallies lost','Проиграно длинных розыгрышей')}: {comeback.longLosses}.</p>}
          <p className="mt-1">{t('Plan used','Тактика в концовке')}: {planName(comeback.usedPlan)}. {!variant.refinement && comeback.usedPlan === profile.recommendedPlan &&
            t('That plan already suits this rival style.','Эта тактика подходит против такого стиля.')}</p></>}
        </section> || (functional&&!d&&!historicalReplay&&state.world!.functional!.storyRead<deltaChapterCount(state) && <button type="button" data-testid="v10f-new-chapter-link" className={button} onClick={()=>{setReplay(false);setTab('home');}}>{t('New chapter in your journal','Новая глава в дневнике')}</button>)}</>}
        nextStep={slice && !d && r ? {
          label: premium && state.cleared === 4
            ? t('Choose an Arena challenge', 'Выбрать испытание Арены')
            : t('Play next eligible set', 'Сыграть следующий доступный сет'),
          detail: premium ? displayedGoal : canPlayChampion(state) ? rival.name : ordinary.name,
          tone: 'emerald',
          onAction: () => {
            if (premium && state.cleared === 4) {
              setReplay(false);
              setTab('court');
              return;
            }
            void play(canPlayChampion(state), false, functional && !canPlayChampion(state) ? ordinary.name : undefined);
          },
        } : lost && state.archive?.mode==='sport-stable' && comeback?.close && rematchAvailable && recent ? {
          label: t('Rematch now','Реванш сейчас'),
          detail: recent.match.opponentName + (variant.archiveRefinement ? ' · '+rewardCategoryLabel(recent.champion,!recent.arenaElite,recent.match.opponentName,recent.arenaEvent) : ''),
          tone: 'emerald',
          onAction: () => { void play(recent.champion,!recent.arenaElite,recent.champion?undefined:recent.match.opponentName,recent.arenaEvent); },
        } : lost ? {
          label: t('Prepare for the next set', 'Подготовиться к следующему сету'),
          detail: nextPreparation,
          tone: 'amber',
          onAction: () => { if(variant.archiveCareer)setAthleteView('talents'); setReplay(false); setTab('athlete'); },
        } : !d && equipment ? {
          label: variant.refinement&&r?.advanced?t('Continue to the next challenge','К следующему спортивному вызову'):t('Play the next set','Сыграть следующий сет'),
          detail: (canPlayChampion(state) ? rival.name : ordinary.name) + (variant.archiveRefinement ? ' · '+rewardCategoryLabel(canPlayChampion(state)) : ''),
          tone: 'emerald',
          onAction: () => { void play(canPlayChampion(state),false,functional&&!canPlayChampion(state)?ordinary.name:undefined); },
        } : !d ? {
          label: r?.advanced ? t('Celebrate your title','Отпраздновать титул') : firstRecognition ? t('Meet Elena at home','Встретиться с Еленой дома') : buyReady ? t('Visit the workshop', 'В мастерскую') : t('Meet your next rivals', 'Следующие соперники'),
          detail: r?.advanced ? displayedGoal : firstRecognition ? t('Elena is waiting with news of your club contract.','Елена ждёт с новостями о клубном контракте.') : buyReady ? t('Tune your racket','Настройте ракетку') : displayedGoal,
          tone: r?.advanced ? 'gold' : 'emerald',
          onAction: () => {
            const opensStory = Boolean(r?.advanced || firstRecognition);
            setStoryRequested(opensStory);
            if (opensStory) setEarnedCue(null);
            setReplay(false);
            setTab(r?.advanced || firstRecognition ? 'home' : buyReady ? 'workshop' : 'court');
          },
        } : undefined}
        onTactic={d && !d.selected ? async choice => {
          await action(s => s.draft?.seq === d.seq ? lockDeltaTactic(s, choice) : s);
          const saved = current.current.draft;
          return saved?.seq === d.seq && saved.selected === choice && saved.choices[choice].events.length;
        } : undefined}
        onPlaybackComplete={d?.selected && active ? () => {
          const selected = d.selected;
          if (selected) void action(s => s.draft?.seq === d.seq ? settleDeltaMatch(s, selected) : s);
        } : undefined}
        onClose={() => { setReplay(false); setTab('court'); }} />
    </div>;
  }
  const navigation = slice ? <nav className="sunny-nav grid grid-cols-4 gap-1" aria-label={t('Career','Карьера')}>{([{id:'home',label:t('Home','Дом'),Icon:House},{id:'court',label:unified ? t('Club','Клуб') : t('Play','Играть'),Icon:Swords},{id:'athlete',label:unified ? t('Equipment','Экипировка') : t('Athlete','Спортсмен'),Icon:Dumbbell},{id:'career',label:t('Career','Карьера'),Icon:Trophy}] as const).map(({id,label,Icon})=><button key={id} type="button" data-testid={'slice-nav-'+id} className={button+' min-w-0 flex flex-col items-center justify-center gap-1'} aria-pressed={tab===id} onClick={()=>{if(id==='athlete')setAthleteView(unified ? 'gear' : 'stats');setTab(id);}}><Icon size={18} aria-hidden="true"/>{label}</button>)}</nav> : <nav className={"grid grid-cols-4 gap-1"+(visual?" sunny-nav":"")} aria-label={playerEntry ? t('Career','Карьера') : 'Delta career'}>
      {(visual ? [CAREER_TABS[2],CAREER_TABS[0],CAREER_TABS[3],CAREER_TABS[1]] : CAREER_TABS).map(({id,label,ru,Icon}) => <button key={id} type="button" aria-pressed={tab === id}
        className={(tab === id && !visual ? primary : button) + ' !px-1 !text-xs !transition-none min-w-0 flex flex-col items-center justify-center gap-1'} onClick={() => setTab(id)}>
        <Icon size={15} aria-hidden="true" />{sportFirst && id==='workshop' ? t('Shop','Магазин') : t(label, ru)}
      </button>)}
    </nav>;
  return <div data-premium-career={premium||undefined} data-premium-diorama={premiumDiorama||undefined} data-living-world={livingWorld||undefined} data-art-acceptance={artAcceptance||undefined} data-vertical-slice={slice||undefined} data-art-slice={variant.artDirection} data-final-ux={variant.finalUx||undefined} data-refinement={variant.refinement||undefined} data-consolidation={variant.consolidation||undefined} data-v10e={product||undefined} data-v10a={visual || undefined} data-v10a2={challenger || undefined} data-journey-tab={challenger ? tab : undefined} data-homeproof={homeproof || undefined} data-v10b={equipment || undefined} data-testid="w19-delta" className="min-h-[100dvh] max-w-[460px] mx-auto bg-[var(--padel-ink)] text-[var(--padel-paper)] flex flex-col gap-3 p-3">
    {premium ? <PremiumHeader name={state.athlete.athleteName} cash={money(cash)} xp={state.xp} pp={state.archive ? state.archive.ppHalf / 2 : undefined} muted={muted} onToggleSound={() => setMuted(value => !value)} onShop={() => setTab('workshop')} t={t} /> : <header className="flex items-center justify-between gap-2">
      {!playerEntry && <button className={button} onClick={onBack}>{t('Back', 'Назад')}</button>}
      <button className={button + ' !px-2 !text-xs'} type="button" aria-pressed={muted} aria-label={visual ? t('Game sound muted','Звук игры выключен') : t('Mute game sound', 'Выключить звук')}
        onClick={() => setMuted(value => !value)}>{visual ? muted ? <VolumeX size={17} aria-hidden="true"/> : <Volume2 size={17} aria-hidden="true"/> :
          muted ? t('Sound off','Без звука') : t('Sound on','Со звуком')}</button>
      {slice&&<button type="button" className={button} data-testid="slice-shop" onClick={()=>setTab('workshop')}>{t('Shop','Магазин')}</button>}
      {visual ? <div className="sunny-brand order-first">
        <span className="sunny-brand-mark" aria-hidden="true"><Swords size={22}/></span>
        <div><h1>Padel: Road to Glory</h1>{(!variant.finalUx||tab==='home')&&<p>{state.athlete.athleteName} · {t('Doubles career','Парная карьера')}</p>}</div>
      </div> : <div className={playerEntry ? "min-w-0 flex-1 order-first" : "min-w-0 text-right"}><h1 className="font-bold text-lg text-[#F7D496]">{playerEntry ? 'Padel: Road to Glory' : 'Road to Glory: Delta'}</h1>
        <p className="text-xs text-[var(--padel-muted)]">{playerEntry ? state.athlete.athleteName + ' · ' + t('Doubles career','Парная карьера') : 'Experimental career · separate save'}</p></div>}
    </header>}
    {preview !== null && <p className="rounded-lg bg-[#302514] px-3 py-2 text-sm text-[#F7D496]">Owner preview · disposable scenario</p>}
    {error && <div role="alert" className={panel}>{variant.finalUx?(stale?t('Career changed in another tab. Reopen to refresh.','Карьера изменилась в другой вкладке. Откройте её заново.'):t('Career data could not be accessed or verified. Changes are blocked; restarting discards this career save.','Не удалось открыть или проверить данные карьеры. Изменения заблокированы; перезапуск удалит это сохранение.')):error}{variant.finalUx&&!stale?<><button className={button} onClick={returnCareer}>{t('Try reopening','Попробовать открыть заново')}</button>{discardConfirm?<><p>{t('This permanently deletes this career save.','Это безвозвратно удалит данное сохранение карьеры.')}</p><button className={button} onClick={()=>{setDiscardConfirm(false);void restart();}}>{t('Confirm discard','Подтвердить удаление')}</button><button className={button} onClick={()=>setDiscardConfirm(false)}>{t('Cancel','Отмена')}</button></>:<button className={button} onClick={()=>setDiscardConfirm(true)}>{t('Discard save and restart','Удалить сохранение и начать заново')}</button>}</>:<button className={button} onClick={stale ? returnCareer : restart}>{variant.finalUx?t('Reopen career','Открыть карьеру заново'):stale?'Reload Delta career':'Discard Delta save and start over'}</button>}</div>}
    {!playerEntry && integrated && <p className="text-xs text-[var(--padel-muted)]" data-testid="v8c-variant">{t('G+ · Separate experimental career','G+ · Отдельная экспериментальная карьера')}</p>}
    {!playerEntry && guided && !integrated && <p className="text-xs text-[var(--padel-muted)]">{t('V8.A · Guided development · Separate experimental career','V8.A · Развитие с подсказками · Отдельная экспериментальная карьера')}</p>}
    {premium ? null : playerEntry ? <MasterclassResourceStrip careerConsolidation={variant.archiveCareer} visual={visual} cashLabel={t('Cash','Деньги')} cash={money(cash)} xpLabel={t('XP','Опыт')} xp={state.xp} pp={state.archive ? state.archive.ppHalf / 2 : undefined} /> :
      <div className="grid grid-cols-2 gap-2">
        <div className={panel}><span className="text-xs">{t('Cash', 'Деньги')}</span><strong data-testid="delta-cash" className="text-lg text-[#F7D496]">{money(cash)}</strong></div>
        <div className={panel}><span className="text-xs">{t('Development XP', 'Опыт развития')}</span><strong className="text-lg">{state.xp}</strong></div>
      </div>}
    {unified && <div className="flex flex-wrap items-center justify-between gap-2 text-xs" data-testid="unified-career" data-match-seq={state.matchSeq}>
      <span>{t('Experimental career · separate save', 'Тестовая карьера · отдельное сохранение')}</span>
      <a className="underline min-h-[44px] inline-flex items-center" href={russian ? '/?lang=ru' : '/'}>{t('Ordinary career', 'Обычная карьера')}</a>
    </div>}
    {unified?.showReward ? <section className="flex flex-col gap-3" data-testid="unified-reward">
      {unified.result}
      {latestArchiveAward && <RewardStage key={state.matchSeq} receipt={latestArchiveAward} state={state} t={t}><ExperienceReceipt receipt={latestArchiveAward} {...lockerProps}/></RewardStage>}
      <button className={primary} onClick={() => { setTab('home'); unified.returnHome(); }}>{t('Return to career', 'Вернуться в карьеру')}</button>
    </section> : <>
    {!challenger && navigation}

    {playerEntry && earnedCue && <div role="status" data-testid="delta-earned-cue">
      <MasterclassRewardFeedback tone={earnedCue.tone} reducedMotion={window.matchMedia('(prefers-reduced-motion: reduce)').matches}>
        <div className="flex items-start justify-between gap-2"><span>{earnedCue.text}</span><button type="button" className="min-h-[44px] min-w-[44px] text-sm" aria-label={t('Dismiss reward message','Закрыть сообщение о награде')} onClick={()=>setEarnedCue(null)}>×</button></div>
      </MasterclassRewardFeedback>
    </div>}
    {slice&&tab==='career'&&<section className="flex flex-col gap-3" data-testid="slice-career">{premium&&<AmbitionGallery state={state} t={t}/>}<CareerRoad state={state} russian={russian}/><div className={panel}><strong>{displayedGoal}</strong>{courtAction}</div><button className={button} onClick={()=>setTab('home')}>{t('Home and journal','Дом и дневник')}</button></section>}
    {tab === 'court' && <section className={playerEntry ? "flex flex-col gap-3 sunny-court" : panel}>
      <div className={challenger ? "journey-stage journey-court-stage" : "contents"}>
      <DeltaLocation artDirection={variant.artDirection} visualKit={visualKit} product={product} clubIndex={Math.min(state.cleared,3)} art={'/assets/w13/' + venue + '-training.png'} venue={venue} title={t('Match day', 'Матчевый день')}
        detail={t('Doubles court', 'Парный корт')} kit={kit} pose="ready" racketStyle={appearance.racketStyle} championShirt={(mode || equipment) && preview === null ? lootState(state)?.championShirt : undefined} />
      {premium ? <PremiumObjective t={t} goal={displayedGoal} clubIndex={Math.min(state.cleared,3)} rivalName={rival.name} rivalAxes={rival.axes} you={axes} tacticHint={t(scouting.counterHint, `Вариант против стиля: ${planName(scouting.recommendedPlan)}`)} action={courtPlay} chips={[...(matchPartner?[t('With','В паре с')+' '+matchPartner.name]:[]),state.athlete.preferredSide==='left'?t('Left side','Левая сторона'):t('Right side','Правая сторона'),planName(state.draft?.selected ?? state.draft?.plan ?? plan),...(state.preparedAxis?[t('+0.8 ' + axisName(state.preparedAxis) + ' ready','Бонус к сету +0,8: ' + axisName(state.preparedAxis))]:[]),state.draft ? t('Set saved','Сет сохранён') : canPlayChampion(state) ? t('Title match ready','Матч за титул доступен') : t(Math.min(2,state.localWins)+'/2 wins to qualify',Math.min(2,state.localWins)+'/2 победы до матча за титул')]}/> : visual ? <MatchDay action={courtPlay}
        opponent={rival.name} portrait={<RivalPairPortrait profile={scouting} size="md"/>}
        frontier={world ? t(CLUBS[frontier.index]!.name[0],CLUBS[frontier.index]!.name[1]) : russian ? ['Муниципальный клуб','Региональный тур','Прибрежный мастерс','Арена чемпионов'][frontier.index]! : frontier.name.replace(/^Frontier \d+ · /,'')}
        style={careerRivalStyle(scouting,russian)} partner={matchPartner?.name}
        plan={planName(state.draft?.selected ?? state.draft?.plan ?? plan)}
        ready={state.preparedAxis ? t('+0.8 ' + axisName(state.preparedAxis) + ' ready','Бонус к сету +0,8: ' + axisName(state.preparedAxis)) : undefined}
        side={state.athlete.preferredSide==='left'?t('Left side','Левая сторона'):t('Right side','Правая сторона')}
        progress={state.draft ? t('Set saved','Сет сохранён') :
          canPlayChampion(state) ? usesTitleSeries(state) && state.cleared<4 ? t('Title series · ','Титульная серия · ')+state.world!.series.won+':'+state.world!.series.lost : t('Title match ready','Матч за титул доступен') :
          t(Math.min(2,state.localWins)+'/2 wins to qualify',Math.min(2,state.localWins)+'/2 победы до матча за титул')} t={t}/>
        : <p className="text-sm text-[#F7D496]">{displayedGoal}</p>}
      </div>
      {variant.refinement&&canPlayChampion(state)&&!premium&&<p data-testid="refined-title-strength" className="rounded-lg padel-inset p-2 text-sm">{t('Title rivals','Соперники за титул')}: {rival.name} · {t('Power / Agility / Control','Сила / Ловкость / Контроль')} {rival.axes.power}/{rival.axes.agility}/{rival.axes.control}. {careerRivalStyle(scouting,russian)}</p>}
      {sportFirst&&state.cleared===4&&<p data-testid="sport-first-elite-rule" className="text-xs">{t('Elite rivals use a fixed +4 P/A/C over standard Cups in this career.','В этой карьере соперники Elite имеют фиксированный бонус +4 к каждой характеристике относительно обычных кубков.')}</p>}
      {unified?.preparation && <div ref={matchPreparationRef} tabIndex={-1}>{unified.preparation}</div>}
      {functional&&!state.draft&&<details className="rounded-xl padel-inset p-3" data-testid="v10f-rivals" open={slice||undefined}>
        <summary className="min-h-[44px] py-2 font-bold cursor-pointer">{t('Choose club opponent','Выбрать соперника')} · {ordinary.name}</summary>
        <p className="text-xs">{t('Two club wins qualify for the title. First wins against each pair are optional sporting milestones.','Две клубные победы дают допуск к титулу. Первые победы над каждой парой — необязательные достижения.')}</p>
        {state.trialPartner&&<p className="text-xs font-semibold">{t('Trial reserved for a club set: ','Пробная пара для клубного сета: ')}{PARTNERS_CATALOG[state.trialPartner]?.name}</p>}
        {ordinaryOptions.map(r=>{const profile=profileFor(r.name,r.axes),h=state.world?.rivals[r.name];return <button type="button" key={r.name} data-testid={'v10f-rival-'+r.name} aria-pressed={ordinary.name===r.name} disabled={!active} className="min-h-[44px] w-full padel-control rounded-lg p-2 mt-2 flex items-center gap-2 text-left" onClick={()=>setChosenRival(r.name)}>
          <RivalPairPortrait profile={profile} size="sm"/><span className="min-w-0"><strong className="block">{r.name}{h?.won?' ✓':''}</strong><small className="block">{careerRivalStyle(profile,russian)} · {t('P/A/C','С/Л/К')} {r.axes.power}/{r.axes.agility}/{r.axes.control}</small><small>{h?.won??0}/{h?.played??0} {t('won / played','побед / сетов')}</small>{ordinary.name===r.name&&<small className="block mt-1">{variant.refinement&&new Set(Object.values(r.axes)).size===1?t('Even attributes · ','Равные характеристики · '):null}{variant.refinement&&new Set(Object.values(r.axes)).size===1?null:<>{t('Highest','Сильнее')}: {DELTA_AXES.filter(a=>r.axes[a]===Math.max(...DELTA_AXES.map(x=>r.axes[x]))).map(axisName).join(' / ')} · {t('Lowest','Слабее')}: {DELTA_AXES.filter(a=>r.axes[a]===Math.min(...DELTA_AXES.map(x=>r.axes[x]))).map(axisName).join(' / ')} · </>}{!variant.finalUx&&<>{variant.refinement?t('Style-based option','Вариант против стиля'):t('Suggested tactic','Тактика')}: {planName(profile.recommendedPlan)}</>}</small>}</span></button>})}
      </details>}
      {world && !slice && <CareerRoad state={state} russian={russian}/>}
      <p hidden={visual} data-testid="delta-frontier" className="text-xs text-[#62BF94]">{russian ? ['1 · Муниципальный клуб','2 · Региональный тур','3 · Прибрежный мастерс','4 · Арена чемпионов'][frontier.index] : frontier.name} - {titlesLabel(state.titles)}</p>
      {playerEntry && !visual && matchPartner && <div className="flex items-center gap-2 border-b border-white/15 pb-2">
        <NpcPortrait portraitKey={matchPartner.portraitKey} alt="" size={36} />
        <p className="text-sm">{t('Your doubles partner','Ваш напарник')}<strong className="block">{matchPartner.name}</strong></p>
      </div>}
      {state.cleared === 4 && <details data-testid="delta-arena-cups" open={!playerEntry || undefined} className="rounded-lg padel-inset px-3 py-1">
        <summary className="min-h-[44px] flex items-center cursor-pointer font-semibold text-sm">{t('Arena invitations','Приглашения Арены')} · {(state.arenaMedals ?? []).length}/3{arenaEvent ? ' · '+cupName(arenaEvent) : ''}</summary>
        <div className="flex flex-col gap-2 pb-2">
        {!playerEntry && <p className="text-xs">Arena invitations alternate between the Glass Cup and Overhead Cup. Choose a cup to override the rotation.</p>}
        <p className="text-xs">{state.archive?.mode==='sport-stable' ? t('Choose a rival style. Two club wins qualify for a cup. New cup and active tour goals earn full sporting rewards; other repeats earn practice rewards.','Выберите стиль соперника. Две победы в клубе дают допуск к кубку. Новые кубки и цели активного тура дают полную награду; остальные повторы — тренировочную.') : t('Choose a rival style. Two club wins qualify you for a cup. Each distinct trophy is earned only once; repeat sets still pay the usual purse.','Выберите стиль соперника. Две победы в клубе дают допуск к кубку. Каждый трофей уникален; повторные сеты дают обычные призовые.')}</p>
        {DELTA_ARENA_EVENTS.map(event => <button key={event} type="button" data-testid={'delta-cup-'+event}
          className={button + ' text-left'} disabled={!active || Boolean(state.draft)} aria-pressed={arenaEvent === event}
          onClick={() => setChosenCup(event)}>
          <span className="flex items-center justify-between gap-2"><strong>{cupName(event)}</strong><span className="text-xs">{state.arenaMedals?.includes(event) ? t('Won','Взят') : arenaEvent === event ? t('Selected','Выбран') : t('Open','Открыт')}</span></span>
          <span className="block text-xs">{DELTA_ARENA_RIVALS[event].name} · {cupHint(event)}</span>
          {state.arenaMedals?.includes(event) && <span className="block mt-1 text-xs text-[#F7D496]">{state.arenaMastery?.includes(event) ? masteryLabel(event) + ' ✓' : masteryHint(event)}</span>}
        </button>)}
        </div>
      </details>}
      {deltaTourUnlocked(state) && <details data-testid="delta-tour" open={tourActive ? true : undefined} className="rounded-lg padel-inset px-3 py-1">
        <summary className="min-h-[44px] flex items-center cursor-pointer font-semibold text-sm">{t('Optional Arena tours','Необязательные туры Арены')}{tourActive ? ' · ' + tourActive.rounds.length + '/3' : ''}</summary>
        <div className="flex flex-col gap-2 pb-2 text-xs">
          <p>{t('Completed tours','Завершённые туры')}: {t('Styles','Тактика')} {state.tour?.completed.styles ?? 0} · {t('Mastery','Мастерство')} {state.tour?.completed.mastery ?? 0}</p>
          <p>{t('No reset, entry fee, deadline or extra prize. All matches remain optional and pay their normal rewards.','Без сброса, взносов, сроков и дополнительных призовых. Матчи добровольные и приносят обычные награды.')}</p>
          {deltaEliteUnlocked(state) && <p>{t('Elite records','Результаты Элиты')}: {t('Styles','Тактика')} {state.tour?.eliteCompleted?.styles ?? 0} · {t('Mastery','Мастерство')} {state.tour?.eliteCompleted?.mastery ?? 0}</p>}
          {tourActive ? <>
            <strong>{eliteActive ? t('Elite · ','Элита · ') : ''}{tourActive.format === 'styles' ? t('Styles tour','Тактический тур') : t('Mastery tour','Тур мастерства')} · {tourActive.rounds.length}/3</strong>
            {eliteActive && <p>{t('Elite cups have fixed stronger opponents. Normal cups remain available; only Elite victories count here.','В элитных кубках соперники имеют фиксированные усиленные характеристики. Обычные кубки доступны; здесь засчитываются только победы в Элите.')}</p>}
            <p>{tourActive.format === 'styles' ? t('Win each cup using a different final tactic.','Выиграйте каждый кубок с разной финальной тактикой.') : t('Win each cup and meet its mastery goal during this tour.','Выиграйте каждый кубок и выполните его условие мастерства в этом туре.')}</p>
            {featured && arenaEvent && !tourActive.rounds.some(round => round.event === arenaEvent) && <p data-testid="delta-tour-legal-plans" className="text-[#F7D496]">{t('Final tactics that count for the selected cup','Зачётные финальные тактики выбранного кубка')}: {tourPlans.map(planName).join(' / ') || t('None','Нет')}. {t('Other tactics still play the match without tour credit.','С другими тактиками матч доступен, но не засчитывается в тур.')}</p>}
            {strandedTour && <p role="status">{t('This older tour has no valid remaining assignment. Leave and start a new tour; all career rewards remain yours.','В старом туре нет допустимого сочетания тактик. Выйдите и начните новый тур; награды карьеры сохранятся.')}</p>}
            {featured && <p className="text-[#F7D496]">{t('Featured challenge','Особое испытание')}: {cupName(featured.event)} · {t('use a final tactic other than','финальная тактика, кроме')} {planName(featured.usualPlan)}.</p>}
            {DELTA_ARENA_EVENTS.map(event => {
              const round = tourActive.rounds.find(r => r.event === event);
              return <p key={event}>{round ? '✓ ' : '○ '}{cupName(event)}{round ? ' · ' + planName(round.tactic) : ''}</p>;
            })}
            <button type="button" className={button} disabled={!active || Boolean(state.draft)} onClick={() => action(cancelDeltaTour)}>{t('Leave this tour (keep career progress)','Выйти из тура (карьера сохранится)')}</button>
          </> : <>
            <button type="button" data-testid="delta-start-tour-styles" className={button} disabled={!active || Boolean(state.draft)} onClick={() => { setChosenCup(undefined); void action(s => startDeltaTour(s, 'styles')); }}>{t('Start Styles tour','Начать тактический тур')}</button>
            <button type="button" data-testid="delta-start-tour-mastery" className={button} disabled={!active || Boolean(state.draft)} onClick={() => { setChosenCup(undefined); void action(s => startDeltaTour(s, 'mastery')); }}>{t('Start Mastery tour','Начать тур мастерства')}</button>
            {deltaEliteUnlocked(state) && <>
              <p>{world ? t('Elite division · complete a three-cup tour for an earned case, pilot limit '+ELITE_CASE_CAP+'.','Элитный дивизион · кейс за полный тур из трёх кубков, лимит пилота '+ELITE_CASE_CAP+'.') : t('Elite division · stronger fixed rivals, separate record, no extra rewards.','Элитный дивизион · более сильные соперники, отдельный рекорд, без дополнительных наград.')}</p>
              <button type="button" data-testid="delta-start-elite-styles" className={button} disabled={!active || Boolean(state.draft)} onClick={() => { setChosenCup(undefined); void action(s => startDeltaTour(s, 'styles', true)); }}>{t('Start Elite Styles tour','Начать элитный тактический тур')}</button>
              <button type="button" data-testid="delta-start-elite-mastery" className={button} disabled={!active || Boolean(state.draft)} onClick={() => { setChosenCup(undefined); void action(s => startDeltaTour(s, 'mastery', true)); }}>{t('Start Elite Mastery tour','Начать элитный тур мастерства')}</button>
            </>}
          </>}
        </div>
      </details>}
      {arenaEvent && state.arenaMedals?.includes(arenaEvent) && (!state.arenaMastery?.includes(arenaEvent) || tourActive?.format === 'mastery') && <div data-testid="delta-mastery-goal" className="rounded-lg border border-[#e8a449]/40 p-2 text-xs">
        <strong className="block text-[#F7D496]">{masteryLabel(arenaEvent)}</strong>{masteryHint(arenaEvent)}
        {lastMasteryAttempt && <span className="block mt-1">{t('Last attempt','Последняя попытка')}: {lastMasteryAttempt.value} {lastMasteryAttempt.comparison === 'at_most' ? '≤' : '≥'} {lastMasteryAttempt.target}{lastMasteryAttempt.errors !== undefined && ' · ' + t('Errors','Ошибки') + ': ' + lastMasteryAttempt.errors + ' ≤ ' + lastMasteryAttempt.errorLimit}</span>}
      </div>}
      {!visual && <div className="flex gap-3 items-center"><RivalPairPortrait profile={getRivalProfile(rival.name, rival.axes)} size="md" />
        <div className="min-w-0"><h2 className="font-bold">{rival.name}</h2><p className="text-sm">{careerRivalStyle(scouting, russian)}</p></div></div>}
      {state.cleared > 0 && matchPartner && <p className="text-xs" data-testid="delta-side-fit">{t('Pair side fit','Совместимость сторон')}: {state.athlete.preferredSide !== matchPartner.preferredSide ? t('Natural','Естественная') : t('Adjusted · change your side in Athlete','Неоптимальная · смените сторону в разделе спортсмена')}</p>}
      {!visual && <p className="text-sm">{canPlayChampion(state) ? state.cleared === 4 ? t('Cup ready. Test your style against the selected pair.','Кубок доступен. Испытайте свой стиль против выбранной пары.') : t('Champion ready. Win to improve your contract and unlock new opportunities.', 'Можно сыграть с чемпионами. Победа повысит контракт и откроет новые возможности.') : t('Win ' + (2-state.localWins) + ' more club sets to challenge the champion.', 'До матча за титул осталось побед: ' + (2-state.localWins) + '.')}</p>}
      {!visual && earned && !state.wins && <FrameOpportunity state={state} t={t}/>}
      {playerEntry && !visual && <progress className={progressStyle} aria-label={t('Wins toward champion','Победы для выхода на чемпиона')} max={2} value={Math.min(2,state.localWins)} />}
      {!visual && courtPlay}
      {!unified && premium && window.location.pathname === '/' && variant.key === careerVariant('?sportfirst=bplus-sport-hybrid-art').key && !state.draft && <div className="rounded-lg padel-inset p-3">
        <a className={button + ' block text-center'} data-testid="career-live-entry" href={'/practice/live?' + liveQuery}>{t('Play a live exhibition', 'Сыграть показательный сет')}</a>
        <p className="mt-1 text-xs">{t('Auto with optional movement and aiming. No career rewards.', 'Авто с ручным движением и прицелом по желанию. Наград карьеры нет.')}</p>
      </div>}
      {!state.draft && <>
          {visual && <p className="text-xs text-[var(--padel-muted)]">{displayedGoal}</p>}
          {equipmentFrame && !state.archive && <EquipmentGoal state={state} t={t}/>}
          {visual && earned && <FrameOpportunity state={state} t={t}/>}
          {!playerEntry && !canPlayChampion(state) && <button data-testid="delta-champion" className={button} disabled>Champion locked - earn two wins</button>}
          <details className="rounded-lg padel-inset border p-2">
            <summary className="min-h-[44px] flex items-center cursor-pointer text-sm font-semibold">{t('Game plan','Тактика')}: {planName(plan)}</summary>
            <label className="sr-only" htmlFor="delta-plan">{t('Game plan','Тактика')}</label>
            <select id="delta-plan" className={button + ' w-full'} value={plan} onChange={e => setPlan(e.target.value as MatchPlan)}>
              <option value="balanced">{planName('balanced')}</option><option value="net_pressure">{planName('net_pressure')}</option><option value="patient_defense">{planName('patient_defense')}</option>
            </select>
            <p className="text-xs mt-1">{unified ? t('Your plan is locked when you prepare the set.','Тактика фиксируется при подготовке сета.') : t('A live tactical choice is available after two games.','После двух геймов можно сменить тактику.')}</p>
             {playerEntry && (variant.finalUx ? <PlanContext t={t} plan={plan} player={axes} rival={rival.axes} partner={matchPartner?.name} partnerAxes={matchPartner?getPartnerGrowth(state.athlete,matchPartner.id).effectiveAxes:undefined} style={rival.name+' · '+careerRivalStyle(scouting,russian)}/> : <div className="mt-2 border-t border-white/15 pt-2 flex flex-col gap-2">
               <p className="text-xs">{(variant.refinement?t('Style-based option (not a prediction)','Вариант против стиля (не прогноз)'):t('Scout suggests','Совет разведки'))}: {planName(scouting.recommendedPlan)} · {rival.name}</p>
               <button type="button" data-testid="delta-scout-plan" className={button} disabled={plan === scouting.recommendedPlan}
                 onClick={() => setPlan(scouting.recommendedPlan)}>{(variant.refinement?t('Try this plan','Попробовать тактику'):t('Use suggested plan','Применить совет'))}</button>
             </div>)}
          </details>
        </>}
      {state.trialPartner && <p className="text-sm text-[#62BF94]">{t('Your next club set is a doubles trial with ','Следующий клубный сет — пробная пара с ')}{PARTNERS_CATALOG[state.trialPartner]?.name}.</p>}
      {state.last && !state.draft && <button className={button} onClick={() => { setResumedOpening(false); setResumeAtChangeover(false); setHistoricalReplay(true); setReplay(true); }}>{state.last.match.winner === 'player_pair' ? t('Replay last win','Повтор победы') : t('Replay last defeat','Повтор поражения')}</button>}
    </section>}
    {tab === 'workshop' && <section className={playerEntry ? "flex flex-col gap-3" : panel}>
      <DeltaLocation artDirection={variant.artDirection} visualKit={visualKit} product={product} modularShop={premium} art={premium ? "/assets/unified-career/pro-shop.webp" : "/assets/w13/pro-shop.png"} workshopLevel={state.gearLevel} workshopTuning={state.workshop?.active === 'placement' ? state.workshop.placement : state.workshop?.active === 'overhead' ? state.workshop.overhead : undefined} workshopEdition={state.workshop?.active ?? 'original'} fitting={Boolean(state.pending)} title={state.archive ? t('Pro shop','Магазин экипировки') : sportFirst?t('Racket shop','Магазин ракеток'):t('Racket workshop','Мастерская ракеток')}
        detail={state.archive ? t('Sporting equipment','Спортивная экипировка') : sportFirst?t('Complete, ready-to-play rackets','Готовые к игре ракетки'):state.pending ? t('Fitting in progress','Настройка ракетки') : t('Equipment bench','Верстак')} kit={kit} pose="study" />
      {state.archive ? <><button className={button} onClick={() => openKit()}>{t('View your equipment','Посмотреть экипировку')}</button><ArchiveShop {...lockerProps}/></> :
        equipmentFrame && <><button className={button} onClick={() => openKit()}>{t('Open racket locker','Открыть шкаф ракеток')}</button><BasicFrameOffer {...lockerProps}/></>}
      {state.archive ? null : sportFirst ? <p data-testid="sport-first-complete" className="text-sm">{t("Every racket is ready to play. Earn rackets through sport, or buy basic gear with Cash.","Каждая ракетка готова к игре. Зарабатывайте ракетки в спорте или покупайте базовую экипировку за деньги.")}</p> : <>
      <div className="flex items-center gap-3">{equipmentFrame ? <FrameArt item={equipmentFrame}/> : <RacketThumbnail size={64} style={appearance.racketStyle ?? 'starter'} />}
        <div><h2 data-testid="delta-gear-class" className="font-bold">{equipmentFrame ? t(FRAMES[equipmentFrame].name[0],FRAMES[equipmentFrame].name[1]) : state.clubFrame ? t(CLUB_FRAMES[state.clubFrame].name[0],CLUB_FRAMES[state.clubFrame].name[1]) : state.workshop?.active && state.workshop.active !== 'original' ? editionName(state.workshop.active) : frameClass(state.gearLevel)}</h2><p data-testid="delta-investment" key={state.gearLevel} className="text-sm motion-safe:[animation:celebration-slide_220ms_ease-out]">
          {visual ? t('Career tuning','Карьерная настройка') : t('Original frame','Исходная ракетка')} · {state.gearLevel}/{gearLimit(state)}
        </p></div></div>
      <progress aria-label={visual ? t('Career tuning','Карьерная настройка') : t('Original frame investments','Улучшения исходной ракетки')} className={progressStyle} max={gearLimit(state)} value={state.gearLevel} />
      <p className="text-sm">{t('Effective attributes','Текущие характеристики')}: {axes.power.toFixed(2)} P / {axes.agility.toFixed(2)} A / {axes.control.toFixed(2)} C</p>
      {playerEntry && !state.pending && nextGearCost > cash && <div data-testid="delta-gear-next" className="rounded-lg padel-inset p-2 text-sm">
        <strong>{t('Next tuning','Следующее улучшение')} · {money(nextGearCost)}</strong>
        <p className="text-xs">{t('Still needed for this step','Не хватает для этого шага')}: {money(nextGearCost-cash)}</p>
        <progress className={progressStyle} aria-label={t('Saving for next tuning','Накопление на улучшение')} max={nextGearCost} value={Math.min(cash,nextGearCost)} />
      </div>}
      {state.pending ? <><p data-testid="delta-pending">{t('Class fitting:','Настройка класса:')} {Math.ceil(state.pending.remainingMs / 1000)}s. {t('Your current racket is usable.','Текущая ракетка доступна.')}</p>
        <button className={button} disabled={!active} onClick={() => action(cancelDeltaGear)}>{t('Cancel fitting and refund','Отменить настройку и вернуть')} {money(state.pending.costCents)}</button></> :
        <><p className="text-sm">{state.gearLevel === gearLimit(state) ? (state.cleared === 4 ? (equipment ? t('Career tuning complete. Compare your rackets.','Карьерная настройка завершена. Сравните свои ракетки.') : visual ? t('Career tuning complete. Compare the Academy rackets.','Карьерная настройка завершена. Сравните ракетки академии.') : t('Original frame fully tuned. Try the carbon sidegrades.','Исходная ракетка полностью настроена. Попробуйте карбоновые варианты.')) : t('Win a champion title to extend the workshop.','Выиграйте титул, чтобы расширить мастерскую.')) : equipment ? t('Career tuning contributes to every frame.','Карьерная настройка действует на все ракетки.') : visual ? t('Career tuning carries across rackets. Academy frames retain 80%.','Карьерная настройка сохраняется при смене ракетки. Для карбоновых — 80%.') :
          t('Tune your original frame. Class milestones require a fitting.','Улучшайте исходную ракетку. Переход класса требует настройки.')}</p>
        <div className="grid grid-cols-1 gap-2">{workshopOrders.map(({ count, quote }) => {
          const installed = quote.pending ? quote.level - 1 : quote.level;
          const projected = effectiveAxes({...state, gearLevel: quote.level});
          const gain = t('Gain','Прирост') + ': ' + signed(projected.power-axes.power) + ' P / ' + signed(projected.agility-axes.agility) + ' A / ' + signed(projected.control-axes.control) + ' C';
          return <button key={count} data-testid={'delta-upgrade-' + count} className={button + ' text-left'}
            disabled={!active} onClick={() => buyGear(count)}>
            {t('Tune','Настроить')} · {stepsLabel(quote.level - state.gearLevel)} · {money(quote.total)}
            <span className="block text-xs">{quote.pending ? frameClass(quote.level) + ' · ' + t('Fitting','Настройка') + ' ' + quote.pending.remainingMs / 1000 + ' ' + t('sec','с') +
              (installed > state.gearLevel ? ' · ' + stepsLabel(installed - state.gearLevel) + ' ' + t('installed now','сразу') : '') : t('Installed immediately','Установка сразу')}</span>
            <span className="block text-xs">{quote.pending ? t('After fitting','После настройки') + ' · ' : ''}{gain}</span>
          </button>;
        })}</div>
        {milestoneGap > 0 && <p className="text-xs">{frameClass(milestoneLevel)} · {money(milestoneGap)} {t('still needed','ещё нужно накопить')}</p>}
        </>}
      {purchaseStatus('original')}</>}
      {!equipment && state.cleared >= 2 && <section className="mt-2 border-t border-white/15 pt-3" data-testid="delta-carbon-workshop">
        <h3 className="font-bold">{t('Tier II · Academy carbon','Класс II · Карбон академии')}</h3>
        <p className="text-sm">{t('Keep 80% of your original tuning with either carbon frame. Switch frames between sets.','Обе карбоновые ракетки сохраняют 80% исходной настройки. Меняйте ракетку между сетами.')}</p>
        {visual && <button className={button} onClick={() => openKit()}>{t('Compare owned rackets','Сравнить свои ракетки')}</button>}
        {visual && state.draft && <p className="text-sm">{t('Finish the saved set to switch rackets or tune them.','Завершите сохранённый сет, чтобы сменить или настроить ракетку.')} <button className={button} onClick={resumeDraft}>{t('Return to saved set','Вернуться в сохранённый сет')}</button></p>}
        {playerEntry && <p className="text-xs text-[#F7D496]">{t('Prepare for','Подготовка к матчу')}: {rival.name} · {planName(scouting.recommendedPlan)}</p>}
        <button className={button + ' my-2'} disabled={!active || Boolean(state.draft) || !state.workshop || state.workshop.active === 'original'}
          onClick={() => action(s => equipDeltaEdition(s, 'original'))}>{t('Equip original','Выбрать исходную')}</button>
        {DELTA_EDITIONS.map(edition => {
          const level = state.workshop?.[edition];
          const equipped = state.workshop?.active === edition;
          const cost = level === undefined ? DELTA_TIER_ENTRY_CENTS : deltaTierCost(level);
          const nextClassLevel = level === undefined ? 0 : Math.min(DELTA_TIER_MAX, level + 3 - level % 3);
          const nextClassGap = level === undefined ? cost - cash : Array.from({length: nextClassLevel - level}, (_, i) => deltaTierCost(level + i)).reduce((sum, cost) => sum + cost, 0) - cash;
          const projection = effectiveAxes({...state, workshop: {...state.workshop, active: edition, [edition]: level ?? 0}});
          return <div key={edition} className="rounded-lg padel-inset p-2 mb-2">
            <strong>{editionName(edition)}</strong>
            <p className="text-sm">{edition === 'placement' ? t('Faster recovery and higher control. Less overhead power.','Быстрее восстановление позиции и выше контроль. Меньше силы ударов сверху.') : t('More overhead power. Less agility and control.','Больше силы ударов сверху. Меньше ловкости и контроля.')}</p>
            {playerEntry && !equipped && <p className="text-xs" data-testid={'delta-carbon-compare-' + edition}>{t('Compared with equipped frame','Относительно текущей ракетки')}: {signed(projection.power-axes.power)} P / {signed(projection.agility-axes.agility)} A / {signed(projection.control-axes.control)} C</p>}
            {level !== undefined && <>
              <p className="text-xs">{t('Tuning','Настройка')} {level}/{DELTA_TIER_MAX}{equipped ? t(' · Equipped',' · Выбрана') : ''}</p>
              <p className="text-xs">{carbonClass(level)}</p>
              <progress aria-label={editionName(edition) + ' tuning'} className={progressStyle} max={DELTA_TIER_MAX} value={level} />
            </>}
            {nextClassGap > 0 && <p className="text-xs">{carbonClass(nextClassLevel)} · {money(nextClassGap)} {t('still needed','ещё нужно накопить')}</p>}
            <div className="flex flex-wrap gap-2 mt-2">
              {level !== DELTA_TIER_MAX && <button className={button} disabled={!active || Boolean(state.draft) || cash < cost}
                onClick={() => action(s => {
                  const next = improveDeltaEdition(s, edition);
                  if (next !== s) soundFx.playTone((next.workshop?.[edition] ?? 0) % 3 === 0 ? 'level_up' : 'chime');
                  return next;
                }, edition)}>{level === undefined ? t('Buy frame','Купить ракетку') : t('Tune','Настроить')} · {money(cost)}
                {level !== undefined && <span className="block text-xs">{stepsLabel(1)} · {t('Immediate','Сразу')} · {level+1}/{DELTA_TIER_MAX}
                  {(level+1)%3 === 0 && ' · ' + carbonClass(level+1)}</span>}</button>}
              {level !== undefined && level < DELTA_TIER_MAX && ([5, 13] as const).filter(count => {
                const quote = quoteDeltaEdition(state, edition, count);
                return quote.steps > 1 && (count === 13 || quote.steps !== quoteDeltaEdition(state, edition, 13).steps);
              }).map(count => {
                const quote = quoteDeltaEdition(state, edition, count);
                return <button key={count} type="button" data-testid={'delta-carbon-' + edition + '-bulk-' + count} className={button}
                  disabled={!active || quote.steps < 2} onClick={() => action(s => {
                    const next = improveDeltaEdition(s, edition, 'steady', count);
                    if (next !== s) soundFx.playTone('level_up');
                    return next;
                  }, edition)}>{t('Tune','Настроить')} · {stepsLabel(quote.steps)} · {money(quote.total)}
                  <span className="block text-xs">{t('Immediate tuning','Мгновенная настройка')} · {quote.level}/{DELTA_TIER_MAX}{quote.level !== undefined && Math.floor(quote.level / 3) > Math.floor(level / 3) && ' · ' + carbonClass(quote.level)}</span></button>;
              })}
              {level !== undefined && <button className={button} disabled={!active || equipped || Boolean(state.draft)}
                onClick={() => action(s => equipDeltaEdition(s, edition))}>{t('Equip frame','Экипировать')}</button>}
            </div>
            {purchaseStatus(edition)}
          </div>;
        })}
      </section>}
    </section>}
    {tab === 'home' && <section className={playerEntry ? "flex flex-col gap-3" : panel}>
      {premium && variant.finalUx && preview===null && !error && (returnGrowth || returnCash>0) && <ReturnCard t={t} cash={returnCash>0?money(returnCash):undefined} gains={(returnGrowth?.gains??[]).map(g=>({label:axisName(g.axis),from:g.from,to:g.to}))} xp={returnGrowth?.xp} effort={Boolean(returnGrowth?.effort)} onDismiss={()=>{setReturnCash(0);setReturnGrowth(null);}}/>}
      {!v9a && (openingStory || storyRequested || state.seenChapters < deltaChapterCount(state)) && storyView}
      <div className={challenger ? "journey-stage journey-home-stage" : "contents"}>
      <DeltaLocation premiumHero={premium} earnedGear={Object.keys(state.archive?.equipped??{}).length} artDirection={variant.artDirection} visualKit={visualKit} product={product} art={roomArt} livingWorld={livingWorld} roomVariant={roomVariant} roomDisclaimer={premiumDiorama&&!canonicalHome?t('Room props are not earned gear','Декор, не экипировка'):undefined} homeTier={state.housing} titles={state.cleared} title={homeName} detail={state.development?.coach && !state.draft ? t('Coaching session','Занятие с тренером') : state.development?.home && !state.development.home.paused && !state.draft ? t('Home practice','Домашняя тренировка') : state.study && !state.study.paused ? t('Studying match film','Разбор матча') : state.wins === 0 ? t('Elena is waiting at the club','Елена ждёт в клубе') : state.athlete.athleteName}
        kit={kit} drill={!state.draft ? state.development?.coach?.axis ?? (!state.development?.home?.paused ? state.development?.home?.axis : undefined) : undefined} pose={state.development && !state.draft && (state.development.coach || (state.development.home && !state.development.home.paused)) ? ((state.development.coach ?? state.development.home)?.axis === 'agility' ? 'run' : (state.development.coach ?? state.development.home)?.axis === 'control' ? 'swing' : 'ready') : state.study && !state.study.paused ? 'study' : 'idle'} trainingGear={state.development?.equipment} homeFrame={development ? equipmentFrame : undefined} racketStyle={appearance.racketStyle} championShirt={(mode || equipment) && preview === null ? lootState(state)?.championShirt : undefined}
        homeInteractions={homeproof ? { train: development ? () => { const el = document.getElementById('v10c-home-training') as HTMLDetailsElement | null; if (el) { el.open = true; el.scrollIntoView({block:'start',behavior:'instant'}); el.querySelector('summary')?.focus({preventScroll:true}); } } : undefined, trainLabel:t('Train','Тренировка'), desk: guided || preparation ? inspectHomeDesk : undefined, kit: () => openKit(), deskLabel: t('Review desk','Видеоразбор'), kitLabel: t('Racket','Ракетка') } : undefined} />

      {slice&&!premiumDiorama&&<div className="slice-shortcuts grid grid-cols-3 gap-2"><button className={button} onClick={()=>{const el=document.getElementById('v10c-home-training') as HTMLDetailsElement|null;if(el){el.open=true;el.scrollIntoView({block:'start'});el.querySelector('summary')?.focus({preventScroll:true});}}}>{premiumDiorama?t('Train','Тренинг'):t('Train','Тренировка')}</button><button className={button} aria-label={premiumDiorama?t('Gear','Экипировка'):undefined} onClick={()=>openKit()}>{premiumDiorama?t('Gear','Экип.'):t('Gear','Комплект')}</button><button className={button} onClick={inspectHomeDesk}>{t('Review','Разбор')}</button></div>}
      {!variant.finalUx&&variant.refinement&&returnGrowth&&preview===null&&!error&&<div data-testid="refined-return-growth" className="rounded-lg padel-panel p-3" role="status"><strong>{t('While you were away','Пока вас не было')}</strong>{returnGrowth.gains.map(g=><p key={g.axis}>{axisName(g.axis)} {g.from} → {g.to}</p>)}{returnGrowth.xp>0&&<p>+{returnGrowth.xp} XP</p>}{returnGrowth.effort&&<p>{t('Permanent training progress','Прогресс постоянных тренировок')}</p>}<button className={button} onClick={()=>setReturnGrowth(null)}>{t('Continue','Продолжить')}</button></div>}
      {!variant.finalUx && preview === null && returnCash > 0 && <div className={development ? "rounded-lg padel-panel p-2 text-sm" : "rounded-lg bg-[#163029] p-2 text-sm"} role="status">
        {t('Welcome back. Your club contract earned ','С возвращением! Клубный контракт принёс ')}{money(returnCash)}{t(' while you were away.',' за время отсутствия.')}
        <button className={button + ' block mt-1'} onClick={() => setReturnCash(0)}>{t('Continue','Продолжить')}</button>
      </div>}
      {!visual && (v9a || !openingStory) && courtAction}
      {premium ? <><IdentityStrip t={t} name={state.athlete.athleteName} titles={state.titles} club={t(CLUBS[Math.min(state.cleared,3)]!.name[0],CLUBS[Math.min(state.cleared,3)]!.name[1])} loadout={state.archive?.equipped??{}} onOpenGear={()=>openKit()}/><PremiumObjective t={t} goal={displayedGoal} clubIndex={Math.min(state.cleared,3)} rivalName={rival.name} rivalAxes={rival.axes} you={axes} action={courtAction} compact note={state.wins===0?t('Play to earn contracts and rackets. Train for free; home improvements are optional.','Играйте, чтобы получать контракты и ракетки. Тренировки бесплатны; улучшения дома необязательны.'):undefined}/></> : visual ? <CareerObjective goal={displayedGoal} action={courtAction} t={t}/> : playerEntry ? <MasterclassGoalRibbon label={t('Current goal','Текущая цель')}>{displayedGoal}</MasterclassGoalRibbon> :
        <p className="text-sm text-[#F7D496]" data-testid="delta-next-goal">{displayedGoal}</p>}
      {slice&&premiumDiorama&&premium&&<QuickActions t={t} trainBadge={state.development?.home&&!state.development.home.paused?t('Training…','Идёт…'):t('Free','Бесплатно')} gearBadge={Object.keys(state.archive?.equipped??{}).length+'/6 '+t('worn','надето')} reviewBadge={state.study?t('Underway','Идёт'):'+'+homeQuote(state).current+' XP'}
        onTrain={()=>{const el=document.getElementById('v10c-home-training') as HTMLDetailsElement|null;if(el){el.open=true;el.scrollIntoView({block:'start'});el.querySelector('summary')?.focus({preventScroll:true});}}} onGear={()=>openKit()} onReview={inspectHomeDesk}/>}
      {slice&&premiumDiorama&&!premium&&<div className="slice-shortcuts grid grid-cols-3 gap-2"><button className={button} onClick={()=>{const el=document.getElementById('v10c-home-training') as HTMLDetailsElement|null;if(el){el.open=true;el.scrollIntoView({block:'start'});el.querySelector('summary')?.focus({preventScroll:true});}}}>{premiumDiorama?t('Train','Тренинг'):t('Train','Тренировка')}</button><button className={button} aria-label={premiumDiorama?t('Gear','Экипировка'):undefined} onClick={()=>openKit()}>{premiumDiorama?t('Gear','Экип.'):t('Gear','Комплект')}</button><button className={button} onClick={inspectHomeDesk}>{t('Review','Разбор')}</button></div>}

      {!premium && variant.finalUx && preview===null && !error && (returnGrowth || returnCash>0) && <section className="padel-panel rounded-xl p-3" role="status" data-testid="final-ux-return"><strong>{t('Welcome back','С возвращением')}</strong>{returnCash>0&&<p>+{money(returnCash)} · {t('Club contract','Контракт клуба')}</p>}{returnGrowth?.gains.map(g=><p key={g.axis}>{axisName(g.axis)} {g.from} → {g.to}</p>)}{Boolean(returnGrowth?.xp)&&<p>+{returnGrowth?.xp} XP</p>}{returnGrowth?.effort&&<p>{t('Permanent training progress','Прогресс постоянных тренировок')}</p>}<button className={button} onClick={()=>{setReturnCash(0);setReturnGrowth(null);}}>{t('Dismiss','Закрыть')}</button></section>}
      {challenger && !product && <button type="button" className="journey-kit-link padel-control" onClick={() => openKit()}>
        {equipmentFrame ? <FrameArt item={equipmentFrame} className="size-11"/> : <RacketThumbnail size={44} style={appearance.racketStyle ?? 'starter'} />}
        <span><strong>{equipmentFrame ? t(FRAMES[equipmentFrame].name[0],FRAMES[equipmentFrame].name[1]) : t('My racket','Моя ракетка')}</strong><small>{t('View and compare your kit','Посмотреть и сравнить экипировку')}</small></span>
        <ArrowRight size={17} aria-hidden="true"/>
      </button>}
      </div>
      {sportFirst && !state.archive && <p data-testid="sport-first-home" className="text-xs">{t('Play to earn contracts and rackets. Train for free; home improvements are optional.','Играйте, чтобы получать контракты и ракетки. Тренировки бесплатны; улучшения дома необязательны.')}</p>}
      {variant.refinement&&!(premium&&state.wins===0)&&<details className="journey-preparation" data-testid="refined-home-aspirations"><summary><span><strong>{t('Your next investments','Следующие вложения')}</strong><small>{t('Optional goals, no match requirement','Необязательные цели, не нужны для матча')}</small></span></summary><p className="text-sm p-2">{housingCost(state)>0?t('Home improvement','Улучшение дома')+' · '+money(housingCost(state)):t('Home fully improved','Дом полностью улучшен')}</p><button className={button} onClick={inspectHomeDesk}>{t('Explore review desk','Посмотреть видеоразбор')}</button><button className={button} onClick={()=>setTab('workshop')}>{t('Explore equipment','Посмотреть экипировку')}</button></details>}
      {functional && storyView}
      {unified?.result}
      {state.archive && latestArchiveAward && (variant.archiveRefinement?(premium?<RewardStage key={state.matchSeq} receipt={latestArchiveAward} state={state} t={t}><ExperienceReceipt receipt={latestArchiveAward} {...lockerProps}/></RewardStage>:<ExperienceReceipt key={state.matchSeq} receipt={latestArchiveAward} {...lockerProps}/>):<ArchiveReceipt receipt={latestArchiveAward} t={t} state={state} onKit={openKit}/>)}
      {equipmentFrame && !state.archive && <CaseInbox {...lockerProps} consolidatedPresentation={variant.consolidation} refinedPresentation={variant.refinement}/>}
      {development && <details id="v10c-home-training" className="journey-preparation scroll-mt-3" open={Boolean(state.development?.home || state.development?.coach) || undefined}><summary className="min-h-[44px]"><span><strong>{t('Training corner','Тренировочный уголок')}</strong><small>{state.development?.home || state.development?.coach ? t('Program underway','Тренировка идёт') : t('Permanent athlete growth','Постоянное развитие спортсмена')}</small></span></summary><DevelopmentPanel state={state} active={active} russian={russian} action={action}/></details>}
      {visual && earned && <RewardInbox state={state} t={t} action={action} active={active} onCompare={openKit}/>}
      {!functional && v9a && (!visual || storyRequested) && storyView}
      {(guided || preparation) && (() => {
        const content = <div ref={reviewRef} id={visual?'sunny-preparation':undefined} tabIndex={-1}><LivingHome visual={visual} preparation={preparation} guardUpgrade={homeproof} state={state} active={active} russian={russian} action={action} feedback={purchaseStatus('home')} /></div>;
        return challenger ? <details className="journey-preparation" data-testid="v10a2-preparation" open={journeyPrepOpen || Boolean(state.study) || reviewRequested} onToggle={event=>setJourneyPrepOpen(event.currentTarget.open)}>
          <summary><House size={19} aria-hidden="true"/><span><strong>{t('Preparation','Подготовка')}</strong><small>{state.study ? t('Film review underway','Разбор матча') : t('Review film or improve your home','Разобрать матч или улучшить дом')}</small></span></summary>
          {content}
        </details> : <>{content}{!visual && <button className={button} onClick={()=>setTab('athlete')}>{t('Develop your athlete','Развивать спортсмена')}</button>}</>;
      })()}
      {!functional && visual && !storyRequested && storyView}
      {!v9a && !openingStory && !storyRequested && state.seenChapters >= deltaChapterCount(state) && storyView}
      {mode && preview === null && Boolean(lootState(state)?.prizes.length) && <details className="rounded-lg padel-inset p-2"><summary className="min-h-[44px] flex items-center cursor-pointer font-semibold text-sm">{t('Sporting prizes','Спортивные награды')} · {lootState(state)?.prizes.length ?? 0}</summary><EarnedPrizePanel state={state} t={t} onChange={action} disabled={!active} feedback={purchaseStatus('prize')}/></details>}
      {!guided && playerEntry && state.wins > 0 && buyReady && !state.draft && <button className={button} onClick={() => setTab('workshop')}>{t('Tune your racket','Улучшить ракетку')} · {money(nextGearCost)}</button>}
      {playerEntry && state.wins > 0 && <div data-testid="delta-title-trail" className="rounded-lg padel-inset p-2">
        <div className="flex items-center justify-between gap-2"><strong>{t('Trophy shelf','Полка трофеев')}</strong><span className="text-xs">{titlesLabel(state.titles)}</span></div>
        <ol className="grid grid-cols-4 gap-1 mt-2">
          {titleTrail.map((name,index) => <li key={index} className="flex min-w-0 flex-col items-center gap-1 text-center text-xs">
            <Trophy size={24} aria-hidden="true" className={index < state.cleared ? 'text-[#F7D496]' : 'text-[var(--padel-muted)]'} />
            <span>{name}</span><span className="text-[var(--padel-muted)]">{index < state.cleared ? t('Won','Взят') : index === state.cleared ? t('Next','Далее') : t('Locked','Закрыт')}</span>
          </li>)}
        </ol>
      </div>}
      {state.cleared === 4 && <div className="rounded-lg padel-inset p-3 flex flex-col gap-2" data-testid="delta-home-cups">
        <strong>{t('Arena trophy collection','Коллекция кубков Арены')} · {state.arenaMedals?.length ?? 0}/3</strong>
        {DELTA_ARENA_EVENTS.map(event => <div key={event} className="flex items-center justify-between gap-2 text-xs"><span>{cupName(event)}</span><span className={state.arenaMedals?.includes(event) ? 'text-[#F7D496]' : 'text-[var(--padel-muted)]'}>{state.arenaMedals?.includes(event) ? t('Won','Взят') : t('Not yet won','Ещё не взят')}</span></div>)}
        <div data-testid="delta-mastery-collection" className="border-t border-white/15 pt-2 flex flex-col gap-1"><strong>{t('Mastery distinctions','Звания мастера')} · {state.arenaMastery?.length ?? 0}/3</strong>
          {DELTA_ARENA_EVENTS.map(event => <p key={event} className="text-xs">{state.arenaMastery?.includes(event) ? '✓ ' : '○ '}{masteryLabel(event)}</p>)}
          <p className="text-xs text-[var(--padel-muted)]">{t('Optional sporting achievements after the corresponding trophy. No additional cash or power.','Дополнительные спортивные достижения после соответствующего кубка. Без бонусов к деньгам или силе.')}</p></div>
        {deltaTourUnlocked(state) && <p className="text-xs">{t('Arena tours completed','Завершённые туры Арены')}: {t('Styles','Тактика')} {state.tour?.completed.styles ?? 0} · {t('Mastery','Мастерство')} {state.tour?.completed.mastery ?? 0}</p>}
        <button className={button} onClick={() => setTab('court')}>{t('Choose your next cup','Выбрать следующий кубок')}</button>
      </div>}
      {!guided && !preparation && <><p className="text-sm">{t('Home study support','Домашний разбор')}: +{4*state.housing} XP {t('per completed review','за завершённый разбор')}.</p>
      {playerEntry && nextHomeCost > 0 && <p className="text-xs">{t('Next home','Следующее жильё')}: {nextHomeName} · {money(nextHomeCost)} · +4 XP {t('per review','за разбор')}</p>}
      <button data-testid="delta-improve-home" className={button} disabled={!active || !housingCost(state) || cash < housingCost(state)}
        onClick={() => action(improveDeltaHome, 'home')}>{housingCost(state) ? t('Improve home - ','Улучшить жильё - ') + money(housingCost(state)) : t('Home fully upgraded','Жильё улучшено до максимума')}</button>{purchaseStatus('home')}</>}
    </section>}
    {tab === 'athlete' && <section className={playerEntry ? "flex flex-col gap-3 sunny-athlete" : panel}>
      {variant.archiveCareer && <>
        <section className={"padel-panel rounded-xl p-3"+(variant.finalUx?" final-athlete-identity":"")+(kitIdentity?" kit-identity-overview":"")+(compactIdentity?" identity-compact-overview":"")} data-testid="athlete-overview">{variant.finalUx&&<svg viewBox="-26 -55 52 58" aria-hidden="true" className="final-athlete-art" data-testid={kitIdentity?"kit-identity-overview-art":undefined}><MasterclassAthlete athlete={heroArt(variant.artDirection?1:kit)} pose="ready" racketStyle={appearance.racketStyle} {...visualKit} artDirection={variant.artDirection}/></svg>}<div className="min-w-0 identity-overview-copy">{compactIdentity?<><div className="identity-person"><strong className="identity-name">{state.athlete.athleteName}</strong><p className="text-xs">{partner.name} · {state.cleared}/4 {t("titles","титулов")}{state.cleared===4?" · "+(state.arenaMedals?.length??0)+"/3 "+t("cups","кубков"):""}</p><p className="text-sm">{Object.values(state.archive!.equipped).filter(Boolean).length}/6 {t("archive items equipped","предметов надето")}</p></div><div className="identity-progression"><p className="text-xs">{t("Permanent + gear","Постоянные + экипировка")}</p><div className="identity-axis-grid" data-testid="identity-axis-summary">{DELTA_AXES.map(a=><div key={a}><span>{axisName(a)}</span><strong>{state.athlete.axes[a]} + {Number(archiveBonus(state.archive!.equipped)[a].toFixed(2))}</strong></div>)}</div></div></>:<>{kitIdentity&&<p className="text-xs">{t("Current equipped kit","Текущий комплект")}</p>}<strong>{state.athlete.athleteName} · {state.cleared}/4 {t("titles","титулов")}{state.cleared===4?" · "+(state.arenaMedals?.length??0)+"/3 "+t("cups","кубков"):""}</strong><p className="text-sm">{partner.name} · {DELTA_AXES.map(a=>axisName(a)+" "+state.athlete.axes[a]).join(" · ")}</p></>}</div></section>
        <nav aria-label={t('Athlete sections','Разделы спортсмена')} className="career-athlete-nav grid grid-cols-2 gap-2">{(slice?(['stats','gear','talents','partner'] as const):(['gear','collection','talents','partner'] as const)).map(view=><button key={view} type="button" data-testid={'athlete-view-'+view} className={button+' min-w-0 break-words '+(athleteView===view&&!artAcceptance?'sunny-primary':'')} aria-pressed={athleteView===view} onClick={()=>{setAthleteView(view);window.scrollTo({top:0,behavior:'instant'});}}>{view==='stats'?t('Stats','Навыки'):view==='gear'?t('Gear','Комплект'):view==='collection'?t('Collection','Коллекция'):view==='talents'?t('Talents','Таланты'):t('Partner','Напарник')}</button>)}</nav>
        {(athleteView==='gear'||athleteView==='collection')&&<section data-testid={'athlete-panel-'+athleteView}>{athleteKitView}{slice&&<button className={button+' w-full mt-2'} data-testid="athlete-view-collection" onClick={()=>setAthleteView(athleteView==='collection'?'gear':'collection')}>{athleteView==='collection'?t('Back to gear','К комплекту'):t('Collection','Коллекция')}</button>}</section>}
      </>}
      {slice&&athleteView==='stats'&&premium&&<section data-testid="athlete-panel-stats" className="flex flex-col gap-3">
        <GrowthPanel t={t} xp={state.xp} base={state.athlete.axes} gear={archiveBonus(state.archive!.equipped)} cost={a=>axisCost(state,a)} canBuy={active&&!state.draft} onUpgrade={a=>action(s=>improveDeltaAxis(s,a),a)} status={a=>purchaseStatus(a)}
          qualifier={<div className="pc-axis"><div className="pc-axis-top"><h3>{t('Title qualification','Допуск к титулу')}</h3><p className="pc-axis-num"><strong>{Math.min(2,state.localWins)}/2</strong></p></div><progress className={progressStyle} max={2} value={Math.min(2,state.localWins)} aria-label={t('Qualification','Квалификация')}/></div>}
          extra={<>{courtAction}<button className={button} onClick={()=>setTab('home')}>{t('Home training','Домашняя тренировка')}</button></>}/>
      </section>}
      {slice&&athleteView==='stats'&&!premium&&<section data-testid="athlete-panel-stats" className="flex flex-col gap-2">
        <div className={panel}><span className="slice-kicker">{t('Development','Развитие')}</span><strong className="text-2xl">{state.xp} XP</strong><p>{money(cash)} · {state.archive!.ppHalf/2} PP</p><p>{Math.min(2,state.localWins)}/2 {t('wins to qualify','победы до титульного сета')}</p><progress className={progressStyle} max={2} value={Math.min(2,state.localWins)} aria-label={t('Qualification','Квалификация')}/></div>
        <p className="slice-kicker">{t('Permanent + gear = match attributes','Постоянные + экипировка = характеристики матча')}</p>
        {DELTA_AXES.map(a=>{const base=state.athlete.axes[a],bonus=archiveBonus(state.archive!.equipped)[a],effective=Number((base+bonus).toFixed(2)),cost=axisCost(state,a);return <div key={a} className="slice-stat padel-panel rounded-xl p-3 flex flex-wrap items-center justify-between gap-2"><div><strong>{axisName(a)}</strong><p data-testid={'slice-axis-'+a}>{base} + {Number(bonus.toFixed(2))} = {effective}</p></div><button className={button+(state.xp>=cost&&base<30?' sunny-primary':'')} data-testid={'slice-upgrade-'+a} disabled={!active||!!state.draft||state.xp<cost||base>=30} onClick={()=>action(s=>improveDeltaAxis(s,a),a)}>+1 · {cost} XP</button>{purchaseStatus(a)}</div>;})}
        <p className="text-xs">{t('Before contextual modifiers. Gear does not unlock talents.','До ситуативных модификаторов. Экипировка не открывает таланты.')}</p>
        {courtAction}
        <button className={button} onClick={()=>setTab('home')}>{t('Home training','Домашняя тренировка')}</button>
      </section>}
      {(!variant.archiveCareer||athleteView==='talents')&&<section className={variant.archiveCareer?'flex flex-col gap-3':'contents'} data-testid={variant.archiveCareer?'athlete-panel-talents':undefined}>
      {!variant.consolidation && athleteKitView}
      {comeback && recent && <div data-testid="delta-comeback-prep" className={functional?"rounded-lg padel-inset p-3 flex flex-col gap-2":"rounded-lg border border-[#e8a449]/45 bg-[#29251e] p-3 flex flex-col gap-2"}>
        <strong className={functional?"font-bold":"text-[#F7D496]"}>{t('Prepare your comeback','Подготовка к реваншу')} · {recent.match.opponentName}</strong>
        <p className="text-xs">{variant.refinement?t('Possible training focus','Возможный акцент тренировок'):t('Suggested focus','Рекомендуемый акцент')}: {axisName(focusAxis)} </p>
        <p className="text-xs">{nextPreparation}</p>
        {variant.refinement&&<DefeatContext data-testid="refined-defeat-context" className="rounded-lg padel-panel p-2 text-sm">
          {variant.archiveCareer&&<summary className="min-h-[44px] cursor-pointer">{t('Set observations','Наблюдения сета')}</summary>}
          <strong>{recent.match.finalScore.gamesPlayer}:{recent.match.finalScore.gamesOpponent} · {comeback.close?t('Close result','Близкий результат'):comeback.decisive?t('Clear defeat','Уверенное поражение'):t('Set review','Разбор сета')}</strong>
          <p>{t('Rival strength (Power / Agility / Control)','Сила соперников (Сила / Ловкость / Контроль)')}: {recent.rivalAxes.power}/{recent.rivalAxes.agility}/{recent.rivalAxes.control}</p>
          <p>{t('Your effective athlete attributes at the time','Эффективные характеристики спортсмена в том матче')}: {recent.athleteAxes.power.toFixed(1)}/{recent.athleteAxes.agility.toFixed(1)}/{recent.athleteAxes.control.toFixed(1)} · {recent.match.partnerName}</p>
          {(()=>{const frozen=recent.match.events.find(e=>e.causalExchange?.calibration)?.causalExchange?.calibration?.input;return frozen?<p className="text-xs">{t('Partner attributes','Характеристики партнёра')}: {frozen.partner.power}/{frozen.partner.agility}/{frozen.partner.control} · {careerRivalStyle(comebackRival!,russian)}</p>:null;})()}
          <p className="text-xs">{t('Pair performance also depends on partner, equipment, talents and tactics. A score alone cannot identify the cause.','Игра пары также зависит от партнёра, экипировки, талантов и тактики. Один счёт не объясняет причину.')}</p>
          {comeback.decisive&&<p>{t('Build up through free training and club sets before another title attempt.','Развивайтесь в бесплатных тренировках и клубных сетах перед новой попыткой взять титул.')}</p>}
          {variant.archiveCareer&&state.rpg&&<RpgDefeatFeedback state={state} t={t} refinedPresentation={variant.refinement}/>}
        </DefeatContext>}
        {!variant.archiveCareer&&state.rpg&&<RpgDefeatFeedback state={state} t={t} refinedPresentation={variant.refinement}/>}
        {variant.refinement&&comeback.decisive&&!state.draft&&<button className={button} disabled={!active} onClick={()=>void play(false,false,ordinary.name)}>{t('Build experience in a club set','Набраться опыта в клубном сете')} · {ordinary.name}{rewardCategory(false)}</button>}
        {variant.refinement&&state.development?.home&&!state.development.home.paused&&<p role="status" data-testid="refined-training-active">{t('Training underway — you can play now.','Тренировка идёт — можно играть сейчас.')}</p>}
        {functional&&state.development&&<button type="button" data-testid="v10f-comeback-train" className={button} disabled={!active||Boolean(state.draft||state.development.home||state.development.coach||state.training)||state.athlete.axes[focusAxis]>=30} onClick={()=>action(s=>startHomeProgram(s,focusAxis,sportRewards))}>{t('Free targeted practice','Бесплатная целевая тренировка')} · {axisName(focusAxis)} +{homeEffort(state,focusAxis)*(sportRewards?5:1)} / {sportRewards?t('5 min','5 мин'):'60s'}</button>}
        {drillReady ? <button type="button" data-testid="delta-comeback-drill" className={button} disabled={!active || Boolean(state.draft)}
          onClick={() => action(s => startDeltaTraining(s,focusAxis))}>{t('Start focused drill','Начать целевую тренировку')} · +24 XP / +0.8 {axisName(focusAxis)}</button> :
          !state.study && <button type="button" data-testid="delta-comeback-review" className={button} disabled={!active}
            onClick={() => action(startDeltaStudy)}>{t('Review for free','Бесплатный разбор')} · +{homeQuote(state).current} XP</button>}
        {visual && preparation && !state.study && <ReviewBatchButton yieldXp={homeQuote(state).current*DELTA_REVIEW_BATCH}
          seconds={homeQuote(state).durationSeconds*DELTA_REVIEW_BATCH} t={t} disabled={!active}
          onClick={()=>action(queueDeltaReviews)}/>}
        {state.study && (guided || preparation) && <button className={button} onClick={() => { setReviewRequested(true); setTab('home'); }}>
          {t('Open film review at home','Открыть домашний разбор')}
        </button>}
        {state.preparedAxis && <p className="text-xs text-[#62BF94]">{t('Next set bonus ready','Бонус к следующему сету готов')}: +0.8 {axisName(state.preparedAxis)}</p>}
        {rematchAvailable && recent ? <button type="button" data-testid="consolidation-rematch" className={primary} disabled={!active} onClick={()=>void play(recent.champion,!recent.arenaElite,recent.champion?undefined:recent.match.opponentName,recent.arenaEvent)}>{t('Rematch','Реванш')} · {recent.match.opponentName}{rewardCategory(recent.champion,!recent.arenaElite,recent.match.opponentName,recent.arenaEvent)}</button> : <button type="button" className={button} onClick={() => setTab('court')}>{t('Back to Court','На корт')}</button>}
      </div>}
      {variant.archiveCareer&&state.rpg&&<TalentTree state={state} active={active} action={action} t={t} consolidatedPresentation={variant.consolidation} initiallyOpen={!comeback}/>}
      {guided && product && <GuidedDevelopment visual={visual} state={state} active={active} russian={russian} action={action} focusKey={integrated && !unified ? variant.key + '_focus' : undefined} suggestedFocus={state.rpg&&comeback?focusAxis:comeback?.focus} feedback={purchaseStatus('guided')} />}
      {variant.consolidation && !variant.archiveCareer && athleteKitView}
      {equipmentFrame && !athleteKit && <div ref={kitRef} id="sunny-kit" tabIndex={-1}><EquipmentLocker {...lockerProps}/></div>}
      {development && <button className={button} onClick={()=>setTab('home')}>{t('Targeted home training','Целевая домашняя тренировка')}</button>}
      {guided && !product && <GuidedDevelopment visual={visual} state={state} active={active} russian={russian} action={action} focusKey={integrated && !unified ? variant.key + '_focus' : undefined} suggestedFocus={state.rpg&&comeback?focusAxis:comeback?.focus} feedback={purchaseStatus('guided')} />}
      {visual && !equipment && <div ref={kitRef} id="sunny-kit" tabIndex={-1}><VisualKit state={state} t={t} action={action} active={active}
        requested={comparedRacket} onResume={resumeDraft}/></div>}
      {!visual && earned && state.wins > 0 && <div ref={kitRef} tabIndex={-1}><EquipmentKit state={state} t={t} action={action} active={active} kit={kit}/></div>}
      {!earned && mode && preview === null && (lootState(state)?.prizes.length || state.cleared >= 2) ? (integrated ? <details className="rounded-lg padel-inset p-2"><summary className="min-h-[44px] flex items-center cursor-pointer font-semibold text-sm">{t('My kit','Моя экипировка')}</summary><LootIdentity state={state} t={t} onChange={action} disabled={!active} kit={kit}/></details> : <LootIdentity state={state} t={t} onChange={action} disabled={!active} kit={kit}/>) : null}
      {!variant.archiveCareer && partner && <div className="flex items-center gap-2 text-sm"><NpcPortrait portraitKey={partner.portraitKey} alt="" size={36} />
        <p>{t('Playing with','Играет с')} {partner.name}<br /><span className="text-xs text-[var(--padel-muted)]">{russian && visual ? partner.id === 'partner_mateo' ? 'Мощные удары сверху' : partner.id === 'partner_sofia' ? 'Защита у стекла' : 'Точные удары' : partner.strengths[0]}</span></p></div>}
      <IdentityPanel data-testid="v7-athlete-identity" className="rounded-lg padel-inset p-2 text-sm">
        <IdentityLabel className={visual ? "min-h-[44px] cursor-pointer font-bold py-2" : "font-bold"}>{t('Trained attribute focus','Акцент тренировок')}</IdentityLabel>
        <p className="text-[#F7D496]">{(() => {
          const sorted = [...DELTA_AXES].sort((a,b)=>state.athlete.axes[b]-state.athlete.axes[a]);
          return state.athlete.axes[sorted[0]!] - state.athlete.axes[sorted[1]!] < 2 ? t('All-court hybrid','Универсал') :
            sorted[0] === 'power' ? t('Overhead attacker','Атакующий') : sorted[0] === 'agility' ? t('Glass defender','Защитник у стекла') : t('Placement tactician','Тактик точности');
        })()}</p>
        <p className="text-xs">{t('Power helps finish overhead. Agility helps cover the court. Control helps place the ball.','Сила помогает завершать сверху. Ловкость помогает двигаться по корту. Контроль помогает направлять мяч.')}</p>
      </IdentityPanel>
      {(() => {
        const manual = <>
      {DELTA_AXES.map(a => <div className={'grid grid-cols-[1fr_auto] items-center gap-2 ' + (playerEntry && comeback && a === focusAxis ? 'rounded-lg border border-[#e8a449]/40 p-2' : '')} key={a}>
        <span className="capitalize">{axisName(a)}: {state.athlete.axes[a]}{playerEntry && <span className="block text-xs text-[var(--padel-muted)]">{a === 'power' ? t('Net finishing','Завершение у сетки') : a === 'agility' ? t('Court coverage','Движение по корту') : t('Placement','Точность')}</span>}</span><button data-testid={'delta-axis-'+a} className={button}
          disabled={!active || (visual && Boolean(state.draft)) || state.xp < axisCost(state,a) || state.athlete.axes[a] >= 30}
          onClick={() => action(s => improveDeltaAxis(s,a), a)}>+1 / {axisCost(state,a)} XP</button>{purchaseStatus(a)}</div>)}
      {!development && <button className={button} disabled={!active || respecDeltaAxes(state) === state}
        onClick={() => action(respecDeltaAxes)}>{t('Reset attributes and reclaim XP','Сбросить характеристики и вернуть XP')}</button>}
        </>;
        return guided ? <details className="rounded-lg padel-inset p-2"><summary className="min-h-[44px] cursor-pointer text-sm font-semibold">{development?t('Permanent attributes','Постоянные характеристики'):t('Manual attributes and free respec','Ручная настройка и бесплатный сброс')}</summary>{manual}</details> : manual;
      })()}
      {!variant.archiveCareer&&state.rpg&&<TalentTree state={state} active={active} action={action} t={t} consolidatedPresentation={variant.consolidation}/>}
      </section>}
      {(!variant.archiveCareer||athleteView==='partner')&&<section className={variant.archiveCareer?'flex flex-col gap-3':'contents'} data-testid={variant.archiveCareer?'athlete-panel-partner':undefined}>
      {state.cleared > 0 ? <>
        {!state.rpg&&<details data-testid="v7-technique-development" className="rounded-xl padel-inset p-3" open={!playerEntry || undefined}>
          <summary className="min-h-[44px] cursor-pointer font-bold">{development?t('Signature skills','Фирменные приёмы'):t('Technique mastery','Мастерство приёмов')}</summary>
          <p className="text-xs">{development?t('Learn once with XP. One equipped signature changes relevant match situations. Ordinary strokes remain available.','Изучите за XP один раз. Один выбранный фирменный приём влияет на подходящие игровые ситуации. Обычные удары доступны.'):t('Learn once with XP. Earn permanent mastery from real applications in sets (up to 3 credits) and matching free drills (1 credit). Resetting attributes never removes it.','Изучите за XP один раз. Мастерство растёт за применение в сетах (до 3 отметок) и соответствующие бесплатные тренировки (1 отметка). Сброс характеристик его не отнимает.')}</p>
          {DELTA_AXES.map(a => {
            const rank = deltaTechniqueRank(state,a);
            const names = [t('Basic','Базовый'),t('Tactical','Тактический'),t('Signature','Фирменный')];
            const stage = rank.level === 0 ? 0 : rank.level >= 5 ? 3 : rank.level >= 3 ? 2 : 1;
            const progress = ((rank.level-1)%2)*12 + rank.xp;
            const name = russian ? (a === 'power' ? 'Перехват у сетки' : a === 'agility' ? 'Спасение от двойного стекла' : 'Точный лоб') : PERK_NAMES[a];
            return <div key={a} data-testid={'v7-technique-'+a} className="rounded-lg padel-panel p-2 flex flex-col gap-1">
              <div className="flex flex-wrap items-baseline justify-between gap-1"><strong>{name}</strong>{!development && rank.level > 0 && <span className="text-xs text-[#F7D496]">{names[stage-1]} · {stage}/3</span>}</div>
              <p className="text-xs">{a === 'power' ? t('Net volleys and coordinated interceptions.','Воллеи и согласованные перехваты у сетки.') : a === 'agility' ? t('Glass recovery and coordinated coverage.','Возврат от стекла и подстраховка пары.') : t('Lobs and coordinated resets; rival overhead power matters.','Свечи и совместное восстановление позиции; важна сила соперника.')}</p>
              {!development && rank.level > 0 && rank.level < 5 && <><progress className={progressStyle} aria-label={t('Mastery progress','Прогресс мастерства')} max={24} value={progress}/><p className="text-xs">{progress}/24 · {t('Next','Далее')}: {names[stage]}</p></>}
              {rank.level >= 3 && <p className="text-xs text-[#62BF94]">{t('Extra effect during actual pair coordination.','Дополнительный эффект при реальной сыгранности пары.')}{rank.level === 5 && ' '+t('Stronger response against a strong counter.','Усиленный ответ против сильного соперника.')}</p>}
              <button className={button} data-testid={'v7-equip-'+a} disabled={!active || Boolean(state.draft) || state.equipped === a ||
                (!rank.level && (state.athlete.axes[a] < (a === 'control' ? 6 : 5) || state.xp < 30))}
                onClick={() => action(s => chooseDeltaPerk(s,a))}>{state.equipped === a ? t('Equipped','Выбран') : rank.level ? t('Equip free','Выбрать бесплатно') : t('Learn (30 XP)','Изучить (30 XP)')}</button>
              {!rank.level && <p className="text-xs text-[var(--padel-muted)]">{t('Requires','Требуется')} {axisName(a)} {a === 'control' ? 6 : 5}</p>}
            </div>;
          })}
          <p className="text-xs text-[var(--padel-muted)]">{development?t('One signature. Context and attributes determine outcomes, never guaranteed points.','Один фирменный приём. Результат зависит от ситуации и характеристик, очко не гарантировано.'):t('One active technique. Tactical mastery adds a contextual bonus, not a guaranteed winning shot.','Один активный приём. Тактическое мастерство даёт ситуативный бонус, а не гарантированное очко.')}</p>
        </details>}
        <details className="rounded-xl padel-inset p-3" open={variant.archiveCareer || !playerEntry || undefined}>
        <summary className="min-h-[44px] cursor-pointer font-bold">{t('Pair and court side','Напарник и сторона корта')}</summary>
        <p className="text-xs">{t('Play opposite your partner’s preferred side for natural pair fit. Change freely between matches.','Играйте на стороне, противоположной предпочтению напарника, для естественной сыгранности. Меняйте сторону между матчами бесплатно.')}</p>
        <div className="flex gap-2" data-testid="delta-side-choice">{(['left','right'] as const).map(side => <button key={side} type="button" className={button + ' flex-1'}
          aria-pressed={state.athlete.preferredSide === side} disabled={!active || Boolean(state.draft) || state.athlete.preferredSide === side}
          onClick={() => action(s => selectDeltaSide(s, side))}>{side === 'left' ? t('Left','Слева') : t('Right','Справа')}{matchPartner && side !== matchPartner.preferredSide ? ' · ' + t('Natural fit','Совместимо') : ''}</button>)}</div>
        <h3 className="font-bold">{t('Find your doubles partner','Найти напарника')}</h3>
        {Object.values(PARTNERS_CATALOG).map(p => {
          const paired = p.id === state.athlete.selectedPartnerId;
          const growth = getPartnerGrowth(state.athlete,p.id);
          const played = growth.played;
          const eligible = !world || careerPartnerEligible(state,p.id);
          const incumbent = getPartnerGrowth(state.athlete,state.athlete.selectedPartnerId);
          const rankName = russian ? ['Новая пара','Сыгранная пара','Надёжная пара','Турнирный тандем','Чемпионская пара'][growth.rank] : growth.rankLabel;
          return <div className={product?"v10e-partner":"rounded-lg padel-inset p-2 flex gap-2"} key={p.id}>
            <NpcPortrait portraitKey={p.portraitKey} alt="" size={product?52:36} />
            <div className="min-w-0"><strong>{p.name} · {p.nickname}</strong>
              <p className="text-xs">{p.id === 'partner_mateo' ? t('Power finisher','Атакующий') : p.id === 'partner_sofia' ? t('Glass defender','Защитник') : t('Placement specialist','Специалист по точности')} · {p.preferredSide === 'left' ? t('Prefers left','Предпочитает слева') : t('Prefers right','Предпочитает справа')}{!product && <> · {played} {t('shared sets','совместных сетов')} · {t('Chemistry','Сыгранность')} {state.athlete.partnerChemistry[p.id] ?? p.baseChemistry}</>}</p>
              <div data-testid={'v7-partner-'+p.id}>{product?<div className="v10e-pair-axes">{DELTA_AXES.map(a=>{const delta=growth.effectiveAxes[a]-incumbent.effectiveAxes[a];return <div key={a}><small>{axisName(a)}</small><strong>{growth.effectiveAxes[a]}</strong>{!paired&&<span data-difference={Math.sign(delta)}>{delta>0?'+':''}{delta}</span>}</div>})}</div>:<p className="text-xs text-[#F7D496]">{rankName} · {growth.rank}/4 · {DELTA_AXES.map(a=>axisName(a)+' '+growth.effectiveAxes[a]).join(' · ')}</p>}</div>
              {!product&&<p className="text-xs text-[var(--padel-muted)]">{t('Shared sets, wins and chemistry unlock lasting partner growth.','Совместные сеты, победы и сыгранность развивают напарника.')}</p>}
              {world && !product && <><p className="text-xs">{p.id==='partner_mateo'?t('Carpenter with a thunderous overhead; needs steady setup.','Плотник с мощным ударом сверху; нужна надёжная подготовка.'):p.id==='partner_sofia'?t('Former sprinter who retrieves deep glass balls; modest smash.','Бывшая спринтерша: возвращает мячи от стекла; умеренный смэш.'):t('Former tennis coach; precise placement, slower wide coverage.','Бывший тренер по теннису: точность, меньшая скорость в углах.')}</p>
              <p className="text-xs">{t('Starting fit','Начальная совместимость')} {p.baseChemistry} · {t('Earned familiarity','Накопленная сыгранность')} +{Math.max(0,growth.chemistry-p.baseChemistry)} · {growth.wins}/{growth.played} {t('shared wins','совместных побед')}</p>
              <p className="text-xs">{t('Court fit: ','Стороны корта: ')}{state.athlete.preferredSide!==p.preferredSide?t('Natural','Естественная'):t('Same-side preference','Одинаковые предпочтения')}</p>
              {!paired&&<p className="text-xs">{t('Vs current partner: ','Относительно текущего: ')}{DELTA_AXES.map(a=>{const n=growth.effectiveAxes[a]-incumbent.effectiveAxes[a];return axisName(a)+' '+(n>0?'+':'')+n;}).join(' · ')}</p>}
              {!eligible&&<p className="text-xs">{t('Introduction after the regional title.','Знакомство после регионального титула.')}</p>}</>}
              {functional&&<p className="text-xs">{p.id==='partner_mateo'?t('Carpenter; prefers to finish the point.','Плотник; любит завершать розыгрыш.'):p.id==='partner_sofia'?t('Former sprinter; retrieves deep balls.','Бывшая спринтерша; достаёт дальние мячи.'):t('Former tennis coach; reads open spaces.','Бывший тренер по теннису; замечает свободные зоны.')}</p>}
              {product&&<><p className="v10e-pair-history">{growth.wins}/{growth.played} {t('shared wins','совместных побед')} · {t('Fit','Совместимость')} {p.baseChemistry} · {t('Familiarity','Сыгранность')} +{Math.max(0,growth.chemistry-p.baseChemistry)}</p>{!eligible&&<p className="text-xs">{t('After the regional title','После регионального титула')}</p>}{functional&&state.trialPartner===p.id&&<p className="text-xs font-semibold">{t('Your next ordinary club set uses this trial pair.','Следующий обычный клубный сет пройдёт с этим напарником.')}</p>}</>}
              {paired ? <span className="text-xs text-[#62BF94]">{t('Current partner','Текущий напарник')}</span>
                : <div className="flex flex-wrap gap-1 mt-1">
                  <button className={button} disabled={!eligible || !active || Boolean(state.draft)}
                    onClick={() => action(s => inviteDeltaTrial(s, p.id))}>{state.trialPartner === p.id ? t('Cancel trial','Отменить пробную пару') : t('Invite to club set','Пригласить на сет')}</button>
                  {played > 0 && <button className={button} disabled={!active || Boolean(state.draft)}
                    onClick={() => action(s => switchDeltaPartner(s,p.id))}>{t('Choose as partner','Выбрать напарником')}</button>}
                </div>}
            </div>
          </div>;
        })}
        </details>
      </> : <p className="text-sm">{t('Beat the municipal champions to discover new techniques and permanent partner options.','Победите чемпионов клуба, чтобы открыть приёмы и постоянных напарников.')}</p>}
      </section>}
    </section>}
    {((tab === 'home' && (!playerEntry || state.wins > 0)) || (tab === 'court' && state.wins > 0)) && <section className={panel}>
      <div className="flex justify-between gap-2"><strong>{sportFirst?t('Sporting sponsor contract','Спортивный спонсорский контракт'):t('Club contract','Клубный контракт')}</strong><span data-testid="delta-rate">{money(incomeRate(state))}/h</span></div>
      <progress aria-label={t('Club contract balance','Баланс контракта')} className={progressStyle} max={Math.max(1, incomeCapacity(state))} value={state.bankCents} />
      <p className="text-xs">{incomeRate(state) ? money(state.bankCents) + t(' ready / ',' доступно / ') + money(incomeCapacity(state)) + t(' cap (8h)',' лимит (8 ч)') : t('Win your first match to earn a continuing stipend.','Выиграйте первый матч для постоянного дохода.')}</p>
      <button data-testid="delta-collect" className={button} disabled={!active || !state.bankCents} onClick={() => action(collectDelta)}>{t('Collect','Забрать')} {money(state.bankCents)}</button>
      <p className="text-xs text-[var(--padel-muted)]">{t('No matches happen while away. Earned contracts survive defeats.','Матчи не проходят без вас. Поражения не отменяют заработанный контракт.')}</p>
      {nextIncomeRate(state) !== null && <p className="text-xs">{t('Next contract','Следующий контракт')}: {money(nextIncomeRate(state)!)}/{t('h','ч')} {t('after','после')} {state.wins ? t('the next champion victory','следующего титула') : t('your first win','первой победы')}.</p>}
      {state.cleared > 0 && <button className={button} disabled={!active} aria-pressed={state.managerAutoCollect} onClick={() => action(toggleDeltaManager)}>
        {t('Manager auto-collection','Автосбор менеджером')}: {state.managerAutoCollect ? t('On','Вкл') : t('Off','Выкл')}</button>}
      {state.managerAutoCollect && <p className="text-xs">{t('Your manager collects on return or when an hour of income is stored. Same 8-hour cap.','Менеджер собирает доход при возвращении или после накопления за час. Лимит 8 часов сохраняется.')}</p>}
    </section>}
    {!guided && !preparation && (tab === 'home' || tab === 'athlete') && <section className={panel}>
      <strong>{t('Film review','Разбор матчей')}</strong><p className="text-xs">{t('Earn XP by reviewing match film.','Зарабатывайте опыт за разбор матчей.')}</p>
      {state.study ? <><p data-testid="delta-study">{state.study.paused ? t('Paused','Пауза') : t('Review in progress','Разбор в процессе')} - {Math.ceil(state.study.remainingMs/1000)}s / +{state.study.xp} XP</p>
        <div className="grid grid-cols-2 gap-2"><button className={button} disabled={!active} onClick={() => action(pauseDeltaStudy)}>{state.study.paused ? t('Resume','Продолжить') : t('Pause','Пауза')}</button>
          <button className={button} disabled={!active} onClick={() => action(cancelDeltaStudy)}>{t('Cancel','Отменить')}</button></div></> :
        <button data-testid="delta-start-study" className={button} disabled={!active} onClick={() => action(startDeltaStudy)}>{t('Start free review','Начать бесплатный разбор')}</button>}
    </section>}
    {tab === 'athlete' && !development && state.cleared > 0 && <details className="rounded-xl padel-inset p-3" open={!playerEntry || state.training || state.preparedAxis ? true : undefined}>
      <summary className="min-h-[44px] cursor-pointer font-bold">{t('Court drills','Тренировки на корте')}</summary>
      <p className="text-sm">{t('Earn 24 XP and a boost to the selected attribute for your next set. Drills pause during a competitive set while film and fittings continue.','24 XP и бонус к выбранной характеристике на следующий сет. Во время матча тренировка приостанавливается; разбор и настройка ракетки продолжаются.')}</p>
      <p className="text-xs">{t('A matching drill also advances a learned technique by one mastery credit.','Соответствующая тренировка также даёт изученному приёму одну отметку мастерства.')}</p>
      {state.preparedAxis ? <p className="text-sm text-[#62BF94]">{t('Next set','Следующий сет')} · +0.8 {russian ? axisName(state.preparedAxis) : state.preparedAxis}</p> : state.training
        ? <p data-testid="delta-training">{russian ? axisName(state.training.axis) : state.training.axis} · {Math.ceil(state.training.remainingMs / 1000)}s{state.draft ? t(' · paused for match',' · пауза на время матча') : ''}</p>
        : <div className="flex flex-wrap gap-2">{DELTA_AXES.map(axis =>
            <button key={axis} className={button} disabled={!active || Boolean(state.draft)}
              onClick={() => action(s => startDeltaTraining(s, axis))}>{russian ? axisName(axis) + ' · тренировка' : axis + ' drill'}</button>)}</div>}
      {deltaTourUnlocked(state) && !state.training && !state.preparedAxis && <div data-testid="delta-coach-prep" className="border-t border-white/15 pt-2 flex flex-col gap-2">
        <strong>{t('Optional coach preparation','Необязательная подготовка с тренером')}</strong>
        <p className="text-xs">{t('Spend earned cash for the same +0.8 next-set boost immediately, without XP. Free drills remain available.','За заработанные деньги получите тот же бонус +0,8 к следующему сету сразу, без XP. Бесплатные тренировки доступны.')}</p>
        {DELTA_AXES.map(axis => <button key={axis} type="button" className={button} disabled={!active || Boolean(state.draft) || cash < DELTA_COACH_COST_CENTS}
          onClick={() => action(s => buyDeltaCoaching(s, axis))}>{axisName(axis)} · {money(DELTA_COACH_COST_CENTS)}</button>)}
      </div>}
    </details>}
    {playerEntry && <a className={button + ' self-end text-center'} href={unified?.languageHref ?? (window.location.pathname === '/' ? variant.languageHref(russian).replace(/^\/delta/, '/') : variant.languageHref(russian))} hrefLang={russian ? 'en' : 'ru'}>{russian ? 'English' : 'Русский'}</a>}
    {challenger && navigation}
    </>}
    {!playerEntry && <details className="rounded-lg padel-inset px-3 py-1" open={preview !== null || undefined}>
      <summary className="min-h-[44px] flex items-center cursor-pointer text-xs font-semibold">Owner previews</summary>
      <label className="text-xs" htmlFor="delta-scenario">Owner preview</label>
      <select className={button + ' min-w-0 flex-1'} id="delta-scenario" value={preview ?? -1}
        onChange={e => Number(e.target.value) < 0 ? returnCareer() : openPreview(Number(e.target.value))}>
        <option value={-1}>My Delta career</option>
        {SCENARIOS.map((name, i) => <option key={name} value={i}>{name}</option>)}
      </select>
    </details>}
  </div>;
}
