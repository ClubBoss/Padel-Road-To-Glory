import { RatingChip } from '../careerWorld/ratingView';
import { arenaStep, winsToGo } from '../careerWorld/arenaStep';
import { recordedSets } from '../livingWorld7/worldModel';
import { Versus } from '../careerWorld/Visual';
import { PairStyle, RoadPips } from '../careerWorld/ClubRoad';
import { PairRecord } from '../careerWorld/ClubDraw';
import { pairSoFar } from '../careerWorld/clubPairs';
import { homeBenefitText } from '../careerReputation/model';
import { useEffect, useRef, useState } from 'react';
import { prewarmOrdinaryCourt } from '../liveSettlement/courtPrewarm';
import { mobileRoomThumbnail } from './mobileRoomThumbnail';
import { usePremiumVisualPilot } from '../premiumVisualPilot/flag';
import './premiumVisualHome.css';
import { CaseReadyCard, caseReadiness } from '../collectionMastery/CaseReadyCard';
import { MatchupEdge } from '../collectionMastery/MatchupEdge';
import { useCollectionMastery } from '../collectionMastery/context';
import { ChapterBanner } from '../collectionMastery/ChapterBanner';
import { buildUpPair, ticketRecord } from '../collectionMastery/stakes';
import type { MatchChoice } from './waveX2Model';
import type { Advice } from '../careerWorld/coach';
import { PLAN_NAME } from '../careerWorld/view';
import { firstEarnedHomeGear } from './firstEarnedHomeGear';
import { archiveModelName } from '../bplus/archiveLabels';
import type { ModelId } from '../bplus/archive';
import { CollectionItemArt } from './CollectionItemIdentity';
import { road7ExperienceEnabled } from '../road7Experience/road7Flag';
import { unifiedAlphaEnabled } from '../athleteMastery9/techniqueMasteryFlag';
import { peakDrillsAllowed } from '../economyPilot/profileMarker';
import { homeEvolution, HomeEvolutionDetails, homePlateFinish } from './HomeEvolution';
import { careerLifeEnabled } from '../livingCareer8/lifeModel';
import { ClubhouseSunRays } from '../artDirection/ClubhouseStageArt';
import './closedAlphaVisual.css';
import { unifiedAlphaVisualWorldEnabled } from '../visualWorld/visualWorldAssets';
import { clubBiomeForStage, RoomTrophyShelf } from '../megaWave2/ClosedAlphaWorld';
import { AthleteKitAccent } from './AthleteKitAccent';
import type { AthleteKitColor } from './athleteDisplayName';
import { arenaCupWinGoal, livingDestination } from './livingCareerProgress';
import './freezeExperience.css';
import { ClubRunway } from '../convergenceCup/ClubRunway';
import { StoryLink } from '../livingCareerV05/LivingCareerExtras';
import { rivalChapter } from '../livingCareerV05/livingV05';
import { Pencil, ArrowUpRight, BookOpen, Coins, Dumbbell, History, House, Layers, Play, Shirt, Swords, Target, Trophy, Video, Handshake } from 'lucide-react';
import { livingHomeState, type RecentHomeSet } from './livingHomeModel';
import './livingHome.css';
import './premiumHome.css';
import './clubhouseHome.css';
import { Sheet, openSheet } from '../careerWorld/Sheet';
import { openDeck } from '../careerWorld/Deck';
import { paintedArt } from '../careerWorld/paintedArt';
import '../careerWorld/courtNoirHome.css';
import type { DrillResult } from './trainingChoiceModel';
import { TrainingMatchHandoff, type DrillContinuation, type TrainingMatchTarget } from './TrainingMatchHandoff';
import { savedSetCopy, type SavedSetPhase } from './savedSetPresentation';
import { HOME_MS } from '../v10c/development';
import { HomeTour } from '../careerWorld/HomeTour';
import { HomeRoom, openCabinet, openClips, unfold, type HomeRoomLife } from '../careerWorld/HomeRoom';
import { angleAccess, availableSp, effortRank, netRushAccess, nextTierRank, permanentRank, techniqueAxis, techniqueTier, remainingSp, type RpgState, type TechniqueId } from '../../lib/legacies/progression';
import { SavedAthleteCadence } from './AthletePlayingProfile';
import type { DrillReceipt } from './drillProgress';
import type { CSSProperties, MouseEvent, ReactNode } from 'react';
import { formatCashCents } from '../../core/economy/ledger';
import { axisCost, DELTA_ARENA_EVENTS, DELTA_ARENA_RIVALS, DELTA_AXES, deltaFrontier, housingCost, type DeltaState } from '../w19/deltaEngine';
import { WaveXAthleteHero } from '../waveX/WaveXAthleteHero';
import { partnerPortrait } from './PlaytestKit';
import { WaveX3AthleteHero } from '../waveX3/WaveX3AthleteHero';
import { HeroFace } from '../heroLook/HeroFace';
import { X3PairArt } from '../waveX3/X3PairArt';
import { CareerArtImg } from '../duetVisualExcellence/CareerArtImg';
import { DUET_CLUB_EMBLEMS } from '../duetVisualExcellence/careerArt';
import { awardArt } from '../careerWorld/careerArt';
import { PairArt } from './PairArt';
import { HOUSING_TITLES, resolveX2RoomPlate } from './waveX2Assets';
import { cupNeedsCourt, ARENA_NAMES, AXIS, activePartner, currentObjective, firstWinCaseGoal, matchIntent, nextMatch, pairStyle, sportingGoal, styleTail, titleProgress, trainingClock, venueName, type NextMatch, type T } from './waveX2Model';
import { rivalKey, seenState, seenWorld, worldIdOf } from '../careerWorld/rivalIdentity';

/**
 * Home is the living room itself (no framed card) plus one match ticket that carries
 * the current objective and the only primary action on the screen.
 */
export function WaveX2Home({
  isX3 = false,
  playtest = false,
  living = false,
  truthUi = false,
  experience = false,
  premium2 = false,
  complete = false,
  clubhouse = false,
  courtNoir = false,
  onOpenStory,
  storyPin,
  onOpenChapter,
  recentSet,
  state,
  ru,
  t,
  disabled,
  busyPlay,
  omitUncommittedLineup = false,
  intent,
  explicitChoice = false,
  preparedRematch = false,
  preparedDevelopment = false,
  savedSet,
  integrity = false,
  onPlay,
  onOpenMatchday,
  onOpenActiveTour,
  onOpenWardrobe,
  onOpenCases,
  onReviewEarnedGear,
  onOpenTraining,
  onReviewMatchupAxis,
  earthRemainingMs,
  onOpenEarthTraining,
  drillStatusButton,
  athleteDevelopment,
  drillReceipt,
  trainingMatch,
  drillContinuation,
  drillResult,
  onUpgradeHome,
  onCollect,
  incremental,
  clubGoalLine,
  crownSeriesResume,
  displayName, athleteKitColor, onEditPlayer,
  returnPanel, returnEntry = false, returnWorkoutReady = false, returnCue, returnInviteReady = false, recoveryCue, titlePlanAdvice, activeCompetition, competitionEntry, onChooseOpponent, afterTicket, goalLine, worldJourney,
}: {
  /** Opens Matchday with this lawful opponent preselected; it never starts the match. */
  onChooseOpponent?: (choice: MatchChoice, keyboard: boolean) => void;
  /** Unified Closed Alpha: the optional return summary, shown above the next match. */
  returnPanel?: ReactNode;
  /** Isolated return TEST: inside the existing household sheet only. */
  returnCue?: ReactNode;
  returnInviteReady?: boolean;
  /** Verified completed return workout can guide the next development step without another Home row. */ returnWorkoutReady?: boolean;
  /** Existing lawful alternate club pair, shown only after repeated ordinary losses. */
  recoveryCue?: ReactNode;
  titlePlanAdvice?: Extract<Advice,{id:'plan'}>;
  /** EN room-first return has a voluntary entry rather than a nested recent-activity card. */ returnEntry?: boolean;
  /** The existing active event card replaces the otherwise misleading ordinary ticket. */
  activeCompetition?: ReactNode;
  /** Unified Alpha TEST: the help after a losing run, and after the Crown where the road leads. */
  afterTicket?: ReactNode;
  goalLine?: string;
  /** Existing post-Crown path readout, Unified Alpha only. */
  worldJourney?: ReactNode;
  competitionEntry?: ReactNode;
  displayName?: string;
  /** Opens the screen with the name, hair and skin of the player. */
  onEditPlayer?: () => void;
  athleteKitColor?: AthleteKitColor;
  isX3?: boolean;
  playtest?: boolean;
  living?: boolean;
  truthUi?: boolean;
  experience?: boolean;
  premium2?: boolean;
  complete?: boolean;
  clubhouse?: boolean;
  courtNoir?: boolean;
  onOpenStory?: () => void;
  /** Dedicated Closed Alpha: one optional journal entry point below Play. */
  storyPin?: ReactNode;
  onOpenChapter?: (chapter: number) => void;
  recentSet?: RecentHomeSet;
  state: DeltaState;
  ru: boolean;
  t: T;
  disabled: boolean;
  busyPlay: boolean;
  omitUncommittedLineup?: boolean;
  intent?: NextMatch | null;
  explicitChoice?: boolean;
  preparedRematch?: boolean;
  preparedDevelopment?: boolean;
  savedSet?: SavedSetPhase;
  integrity?: boolean;
  onPlay: () => void;
  onOpenMatchday: (keyboard: boolean) => void;
  onOpenActiveTour?: (keyboard: boolean) => void;
  onOpenWardrobe: (keyboard: boolean) => void;
  onOpenCases?: (keyboard:boolean)=>void;
  onReviewEarnedGear?: (id:ModelId,keyboard:boolean)=>void;
  onOpenTraining: () => void;
  onReviewMatchupAxis?: (axis: 'power'|'agility'|'control',keyboard:boolean)=>void;
  earthRemainingMs?: number;
  onOpenEarthTraining?: (keyboard: boolean) => void;
  drillStatusButton?: boolean;
  athleteDevelopment?: { rpg: RpgState; open: (keyboard: boolean) => void; reviewSoftAngle?: () => void; reviewNetRush?: () => void; showMastery?: boolean; elementTraining?: boolean };
  drillReceipt?: DrillReceipt;
  trainingMatch?: TrainingMatchTarget;
  drillContinuation?: DrillContinuation;
  drillResult?: DrillResult;
  onUpgradeHome: () => void;
  onCollect: () => void;
  /** V0.2 incremental slice (flag-gated): its home tier drives the room art, and its panel replaces the cosmetic move and sponsor chip. */
  incremental?: { tier: number; tiers: number; signature?: boolean; legacyWings?: number; /** Career World TEST places the athlete's next step inside the panel. */ panel: ReactNode | ((athlete: ReactNode, more?: ReactNode, onPanels?: (ids: readonly string[]) => void) => ReactNode); /** Career World TEST */ world?: HomeRoomLife };
  clubGoalLine?: string;
  crownSeriesResume?: { round:1 | 2; rival:string; open:(keyboard:boolean)=>void };
}) {
  const visualPilot = usePremiumVisualPilot();
  const tier = Math.max(0, Math.min(3, incremental ? incremental.tier : state.housing));
  const evolution = clubhouse && incremental && (visualPilot || (typeof window !== 'undefined' &&
    unifiedAlphaEnabled(window.location.pathname,window.location.hostname,new URLSearchParams(window.location.search))))
    ? homeEvolution(incremental.tier,incremental.tiers,ru,incremental.signature) : undefined;
  const plate = evolution?.plate ?? resolveX2RoomPlate(tier);
  const roomName = evolution?.name ?? HOUSING_TITLES[ru ? 'ru' : 'en'][tier] ?? HOUSING_TITLES.en[0];
  const cost = housingCost(state);
  const canUpgrade = cost > 0 && state.athlete.economy.cashCents >= cost && !state.draft;
  const program = state.development?.home ?? state.development?.coach;
  const active = state.training ?? state.development?.coach ?? program;
  const earth = clubhouse && playtest && !disabled && !active && onOpenEarthTraining && earthRemainingMs !== undefined && earthRemainingMs > 0
    ? { remainingMs: earthRemainingMs } : undefined;
  const paused = state.draft || (active && 'paused' in active && active.paused);
  const kind = active && active === state.development?.coach ? t('Coach', 'Тренер') : t('Drill', 'Тренировка');
  const names = { ...AXIS[ru ? 'ru' : 'en'], endurance: t('Endurance', 'Выносливость') };
  const shortDrillAvailable = clubhouse && playtest && drillStatusButton && state.development &&
    !disabled && !busyPlay && !state.draft && !active && earthRemainingMs === undefined &&
    (DELTA_AXES.some(axis => state.athlete.axes[axis] < 30) || peakDrillsAllowed(state.archive));
  const shortMinutes = HOME_MS / 60000;
  const earthAction = t('View Endurance drill', 'Открыть тренировку выносливости');
  const drillLabel = earth ? `${names.endurance} · ${trainingClock(state, earth, t)}` : active ? `${kind} · ${names[active.axis]} · ${integrity ? trainingClock(state, active, t) : paused ? t('Paused', 'Пауза') : Math.ceil(active.remainingMs / 1000) + t('s', ' с')}`
    : drillReceipt && (drillReceipt.gain ? `${names[drillReceipt.axis]} +${drillReceipt.gain}`
      : t(`${names[drillReceipt.axis]} · +${drillReceipt.effort} effort`,`${names[drillReceipt.axis]} · +${drillReceipt.effort} усилий`));
  const continuation = clubhouse && drillReceipt?.axis !== 'endurance' && drillContinuation;
  const showTrainingMatch = !active && !earth && !state.draft && !disabled && !busyPlay && drillReceipt &&
    (trainingMatch || continuation);
  const next = intent === undefined ? nextMatch(state) : intent;
  const collectionMastery = useCollectionMastery();
  // Let the current room paint before speculative ordinary-court work begins. A
  // direct Play action still uses the same loader; no match or save work happens
  // in this hint. Matchday retains its existing prewarm for a quick tab change.
  const roomImage = useRef<HTMLImageElement>(null);
  const prewarmHome = Boolean(visualPilot && next?.live && !next.champion && !next.arenaEvent && !next.elite &&
    !activeCompetition && !state.draft && !state.trialPartner && !state.tour?.active &&
    !state.training && !earthRemainingMs && !disabled && !busyPlay &&
    !(onOpenCases && caseReadiness(state)) && !(onReviewEarnedGear && firstEarnedHomeGear(state)) &&
    typeof location !== 'undefined' && !new URLSearchParams(location.search).has('proof') &&
    unifiedAlphaEnabled(location.pathname,location.hostname,new URLSearchParams(location.search)));
  useEffect(()=>{
    if(!prewarmHome)return;
    const image=roomImage.current;
    if(!image)return;
    let stop:(()=>void)|undefined;
    const warm=()=>{if(!stop)stop=prewarmOrdinaryCourt();};
    if(image.complete&&image.naturalWidth)warm();
    else image.addEventListener('load',warm,{once:true});
    return ()=>{image.removeEventListener('load',warm);stop?.();};
  },[prewarmHome,plate.src]);
  const rival = state.draft?.rivalName ?? next?.rivalName;
  // Records of exactly the pair on the ticket, when a namesake exists (rivalIdentity.ts).
  const rivalMemoryKey = rival ? rivalKey(state, rival, state.draft ? worldIdOf(state.draft) : next?.call?.id) : undefined;
  const rivalSeen = rival && rivalMemoryKey ? seenState(state, rival, rivalMemoryKey) : state;
  const progress = titleProgress(state);
  const partner = activePartner(state, intent?.champion);
  const frontier = deltaFrontier(state);
  const road = sportingGoal(state, ru, t);
  const eventChoice = playtest && !state.draft && !next?.live;
  const draftOpen = Boolean(state.draft);
  const firstWinGoal = clubhouse && playtest && living && experience && !disabled && !busyPlay && firstWinCaseGoal(state, next);
  const firstGear = clubhouse && playtest && living && experience && onReviewEarnedGear && !disabled && !busyPlay && firstEarnedHomeGear(state);
  const hideLineup = omitUncommittedLineup && busyPlay && !draftOpen;
  // A pair that has come is played before the next set of the tour, and Home names the set that Match will open.
  const activeTour = clubhouse && onOpenActiveTour && (!next?.call || next.list) && !draftOpen && !preparedDevelopment && !disabled && !busyPlay
    ? state.tour?.active : undefined;
  const tourGoal = activeTour ? (activeTour.format === 'styles' ? t('Styles tour', 'Тур стилей') : t('Mastery tour', 'Тур мастерства'))
    + ` · ${activeTour.rounds.length}/${DELTA_ARENA_EVENTS.length}` : undefined;
  const arenaWinGoal = clubhouse && playtest && living ? arenaCupWinGoal(state, ru, t) : undefined;
  const preparedArenaRival = arenaWinGoal && preparedDevelopment && !next?.live &&
    next?.ordinaryName === rival && Boolean(rival) && !next?.arenaEvent && !next?.champion;
  const quickOnly = !activeTour && eventChoice && !next?.postCrownOrdinaryLive && (explicitChoice || preparedArenaRival) && Boolean(next);
  // The saved head-to-head with the shown pair, so the next set carries its history.
  const ticketLine = visualPilot && clubhouse && rival && !hideLineup && !activeTour && (!eventChoice || quickOnly) && !tourGoal && !arenaWinGoal
    ? ticketRecord(rivalSeen, rival, ru) : undefined;
  // After two unanswered title losses, a winnable club set stays one tap away (choice only).
  const buildUp = ticketLine && onChooseOpponent && !disabled && !busyPlay ? buildUpPair(state, next, ru) : undefined;
  const ticketVenue = arenaWinGoal ? livingDestination(state, ru, t, next).title : road.venue;
  const savedSetLabel = clubhouse && savedSet ? savedSetCopy(savedSet, t).label : undefined;
  const goal = draftOpen ? savedSetLabel ? t('Saved set', 'Сохранённый сет') : t('Match in progress', 'Матч начат') : next === null ? t('Choose an available opponent', 'Выберите доступного соперника')
    : quickOnly ? `${next?.arenaEvent ? ARENA_NAMES[ru ? 'ru' : 'en'][next.arenaEvent] : t('Selected match', 'Выбранный матч')}${cupNeedsCourt(next) ? '' : ` · ${t('Quick result', 'Быстрый результат')}`}`
    : road.goal;
  // Read-only orientation: an XP Raise is affordable now (the same check the Training button uses).
  const raiseReady = !experience && playtest && !active && !draftOpen && DELTA_AXES.some(a => state.athlete.axes[a] < 30 && state.xp >= axisCost(state, a));
  const room = living && playtest ? livingHomeState(state, recentSet) : undefined;
  const journal = room && !draftOpen ? onOpenStory : undefined;
  const last = room?.recentSet;
  /** Career World: the same set is called the same on Home, Match, Result and Career. */
  const arena = incremental?.world && !draftOpen ? arenaStep(state) : undefined;
  const play = draftOpen ? (
    <button type="button" className="x2-cta is-block" data-testid="wx-home-play" onClick={event => onOpenMatchday(event.detail === 0)}>
      <Swords size={18} aria-hidden="true" />
      {savedSetLabel ?? t('Continue match', 'Продолжить матч')}
    </button>
  ) : preparedDevelopment ? (
    <button type="button" className="x2-cta is-block" data-testid="wx-home-play" disabled={disabled || busyPlay}
      onClick={event => onOpenMatchday(event.detail === 0)}>
      {incremental?.world ? <><Play size={18} aria-hidden="true" />{next?.champion && !next.arenaEvent ? t('Play title set', 'Играть за титул') : t('Next set', 'Следующий сет')}</>
        : <><Swords size={18} aria-hidden="true" />{t('Continue match setup', 'Продолжить подготовку к матчу')}</>}
    </button>
  ) : activeTour ? (
    <button type="button" className="x2-cta is-block" data-testid="wx-home-play" onClick={event => onOpenActiveTour?.(event.detail === 0)}>
      <Trophy size={18} aria-hidden="true" />
      {incremental?.world ? arena && !arena.winsLeft ? `Play ${arena.cup}` : t('Next set', 'Следующий сет') : t('Review active Arena tour', 'Открыть текущий тур Арены')}
    </button>
  ) : next?.live ? (
    <button type="button" className="x2-cta is-block" data-testid="wx-home-play" disabled={disabled || busyPlay} onClick={onPlay}>
      <Play size={18} aria-hidden="true" />
      {busyPlay ? t('Heading to court…', 'Выходим на корт…')
        : preparedRematch && rival ? visualPilot && !hideLineup ? t('Rematch', 'Реванш') : t(`Rematch · ${rival}`, `Реванш · ${rival}`)
        : next?.champion ? t('Play title set', 'Играть за титул') : playtest && state.matchSeq > 0 ? t('Next set', 'Следующий сет') : t('Play set', 'Играть сет')}
    </button>
  ) : (
    <button type="button" className="x2-cta is-block" data-testid="wx-home-play" onClick={event => onOpenMatchday(event.detail === 0)}>
      {next && (arena || next.call) ? <Play size={18} aria-hidden="true" /> : <Swords size={18} aria-hidden="true" />}
      {next?.call ? next.list ? 'Play the next pair' : next.guest ? 'Play the set' : 'Play Crown set' : arena && next && !quickOnly ? next.arenaEvent ? `Play ${ARENA_NAMES.en[next.arenaEvent]}` : t('Next set', 'Следующий сет') : next === null ? t('Choose opponent', 'Выбрать соперника') : next?.postCrownOrdinaryLive ? t('Choose Live or Quick', 'Выбрать Live или быстрый сет')
        : arenaWinGoal ? t('Open Arena match setup', 'Открыть подготовку к матчу Арены') : quickOnly ? t('Matchday', 'К матчу') : t('Choose event', 'Выбрать турнир')}
    </button>
  );

  const cupRunway = playtest && experience && typeof location !== 'undefined'
    && new URLSearchParams(location.search).get('cupRoad5') === '1';
  const premiumHome = premium2;
  const actionBeforeLineup = visualPilot || complete || clubhouse;
  const roomUpgradeAnchor = clubhouse && Boolean(incremental) && !draftOpen && !activeTour &&
    typeof window !== 'undefined' && careerLifeEnabled(window.location);
  const actions = journal && !incremental?.world && !(actionBeforeLineup && storyPin) ? (
          <div className="lh-actions">
            {play}
            <button type="button" className="lh-journal" data-testid="lh-journal"
              aria-label={t('Career journal', 'Дневник карьеры')} onClick={journal}>
              <BookOpen size={17} aria-hidden="true" /><span>{t('Journal', 'Дневник')}</span>
            </button>
          </div>
        ) : play;
  const worldFirst = clubhouse && road7ExperienceEnabled();
  // Interactive shelf belongs to the visible room, not the oversized and clipped art plate.
  const interactiveTrophyShelf = clubhouse && unifiedAlphaVisualWorldEnabled();
  const gymAnchor = roomUpgradeAnchor && (<button type="button" className={worldFirst ? "wf-gym-anchor" : "x2-btn is-quiet alpha-room-upgrade-anchor"}
            data-testid="wx-home-gym-anchor" disabled={disabled || busyPlay}
            aria-label={t('Home gym & upgrades', 'Домашний зал и улучшения')}
            onClick={event => {
              const upgrades = event.currentTarget.closest('.x2-home')
                ?.querySelector<HTMLDetailsElement>('[data-testid="clubhouse-home-upgrades"]');
              const summary = upgrades?.querySelector('summary');
              if (!upgrades || !summary) return;
              unfold(upgrades);
              upgrades.open = true;
              summary.scrollIntoView({block: 'nearest'});
              if (event.detail === 0) summary.focus({preventScroll: true});
            }}>
            {worldFirst ? <Dumbbell size={18} aria-hidden="true" /> : <ArrowUpRight size={15} aria-hidden="true" />}
            <span>{worldFirst ? t('Gym', 'Зал') : t('Gym upgrades', 'Улучшения зала')}</span>
          </button>);
  const roomActions = <>
          <button
            type="button"
            className="x2-hotspot"
            data-testid="wx-wardrobe-anchor"
            data-equipped={room?.equipped || undefined}
            aria-label={room?.equipped ? t(`Gear · Equipped items: ${room.equipped}`, `Снаряжение · Надето: ${room.equipped}`) : undefined}
            style={visualPilot ? undefined : { left: `${plate.wardrobe.left}%`, top: playtest && !premiumHome ? `max(${plate.wardrobe.top}%, 50% - 53cqh + 78px)` : `${plate.wardrobe.top}%` }}
            onClick={event => onOpenWardrobe(event.detail === 0)}
          >
            <i><Shirt size={15} aria-hidden="true" /></i>
            <span className="x2-hotspot-label">{t('Gear', 'Снаряжение')}</span>
          </button>
          <button
            type="button"
            className={`x2-hotspot ${(playtest ? (active || earth) && !paused : program) ? 'is-active' : ''}${raiseReady ? ' is-ready' : ''}`}
            data-testid="wx-train-anchor"
            data-training={room?.training}
            aria-label={earth ? earthAction + ' · ' + drillLabel : shortDrillAvailable ?
              t(`Training · free drills from ${shortMinutes} min`, `Тренировки · бесплатные занятия от ${shortMinutes} мин`) : room && drillLabel ? t(`Training: ${drillLabel}`, `Тренировки: ${drillLabel}`) : undefined}
            data-raise-ready={raiseReady ? 'yes' : undefined}
            style={{ left: `${plate.train.left}%`, top: `${plate.train.top}%` }}
            onClick={event => earth && onOpenEarthTraining ? onOpenEarthTraining(event.detail === 0) : onOpenTraining()}
          >
            <i><Dumbbell size={15} aria-hidden="true" /></i>
            <span className="x2-hotspot-label">{earth ? names.endurance : !playtest && program ? t('Training', 'Идёт') : raiseReady ? drillStatusButton ? t('Train · XP', 'Тренировка · XP') : t('Train · +1 ready', 'Тренировка · +1') : shortDrillAvailable ? t(`Train · ${shortMinutes} min`, `Тренировка · ${shortMinutes} мин`) : t('Train', 'Тренировка')}</span>
          </button>
  </>;
  const world = visualPilot && evolution ? incremental?.world : undefined;
  const noir = courtNoir && Boolean(world);
  const roomFirst = noir && !(ru && world?.living);
  // The two wins and the trophy stand beside the words while this set belongs to the road of the present club.
  const roadPips = noir && !ru && ticketLine && !draftOpen && !eventChoice && !next?.call && state.cleared < 4;
  const workSheet = useRef<HTMLDialogElement>(null);
  const householdSheet = useRef<HTMLDialogElement>(null);
  const leaveHousehold = () => householdSheet.current?.close();
  const clubSheet = useRef<HTMLDialogElement>(null);
  const [clubPanels, setClubPanels] = useState<readonly string[]>([]);
  const worldCan = (section: 'gear' | 'clips' | 'invest') => Boolean(world && (!world.open || world.open(section)));
  const noirCollect = Boolean(world?.onCollect && world.bankCents >= 100);
  const noirDeals = Boolean(ru ? world?.living?.onDeals : clubPanels.includes('deals'));
  const noirWork = Boolean(worldCan('clips') || noirDeals || noirCollect || world?.hourCents);
  const noirImprove = worldCan('invest') && !draftOpen && !activeTour && !activeCompetition;
  const doors = noir && !ru && !disabled && !busyPlay && !draftOpen && !activeTour && !activeCompetition ? world?.firstChampion : undefined;
  const firstDoors = Boolean(doors?.sofia || doors?.lucas || doors?.sponsor || doors?.challenge);
  const trialName = doors?.lucas ? 'Lucas' : doors?.sofia ? 'Sofia' : undefined;
  const doorsLabel = doors?.challenge?.badge ?? (trialName && doors?.sponsor ? `${trialName} · offers` : trialName ? `Try ${trialName}` : 'Sponsor offers');
  const noirClub = Boolean(noir && !ru && (firstDoors || clubPanels.some(id => id !== 'invest')));
  const noirSpReady = Boolean(noirClub && clubPanels.includes('train') && athleteDevelopment && availableSp(athleteDevelopment.rpg) > 0 && !draftOpen);
  const openClubhouse = () => openSheet(clubSheet.current);
  const showInvest = (event: MouseEvent<HTMLButtonElement>) => {
    const home = event.currentTarget.closest('.x2-home');
    const opener = home?.querySelector<HTMLButtonElement>('[data-testid="cw-home-deck-invest"]');
    if (opener) { opener.click(); return; }
    if (openDeck('cw-home-deck', 'invest')) return;
    const gym = home?.querySelector<HTMLElement>('[data-testid="cw-home-gym"]');
    if (gym) { unfold(gym); gym.scrollIntoView({ block: 'nearest' }); return; }
    reviewMove(event);
  };
  // An optional ordinary rematch must not make a qualified title disappear.
  const titleOption = world && next?.live && !next.champion && !state.draft && !state.tour?.active
    && onChooseOpponent && !disabled && !busyPlay && !activeCompetition ? matchIntent(state, {kind:'title'}) : undefined;
  const titleReturn = titleOption?.live && titleOption.champion ? titleOption : undefined;
  const compactReturn = !ru && Boolean(world) && state.matchSeq > 0 && state.matchSeq <= 30;
  /** Room-first Home: the place beside a pair already met tells what they have been to this career so far. */
  const ticketPair = noir && !ru && roomFirst && world && rival && world.memory && ticketLine ? { ...pairSoFar(rivalSeen, seenWorld(world.memory, rival, rivalMemoryKey!), rival), stars: [], holder: Boolean(next?.champion) } : undefined;
  const ticketSets = world ? recordedSets(rivalSeen, rival) : undefined, buildSets = world ? recordedSets(state, buildUp?.name) : undefined;
  const plateImage = <img src={plate.src} ref={roomImage} width={tier===0?768:900} height={tier===0?768:900} alt={roomName} className="x2-room-plate" data-testid="wx-room-plate"
    style={evolution && !evolution.authored ? {filter:homePlateFinish(evolution.tier)} : undefined} draggable={false} decoding="async"
    {...(isX3 ? ({ fetchPriority: 'high' } as Record<string, string>) : {})} />;
  const plateDetails = evolution && <HomeEvolutionDetails tier={evolution.tier} authored={evolution.authored} legacyWings={peakDrillsAllowed(state.archive) ? incremental?.legacyWings : undefined}/>;
  const stage = world ? <HomeRoom tier={evolution!.tier} plate={plateImage} details={plateDetails} kitColor={athleteKitColor} life={world} noir={noir} externalTrophies={roomFirst} ordinaryTraining={roomFirst && !world.living} trainingBlocked={draftOpen} equipped={state.archive?.equipped} disabled={disabled || busyPlay} t={t}
    onGear={onOpenWardrobe} onTrain={onOpenTraining}
    hero={<WaveX3AthleteHero equipped={state.archive?.equipped} pose="home" asleep={world.living?.pose === 'rest'} className="" testId="wx-room-athlete" />} /> : (
    <div className="x2-room-plate-wrap">
          <img
            src={plate.src}
            ref={roomImage}
            width={tier===0?768:900} height={tier===0?768:900}
            alt={roomName}
            className="x2-room-plate"
            data-testid="wx-room-plate"
            style={evolution && !evolution.authored ? {filter:homePlateFinish(evolution.tier)} : undefined}
            draggable={false}
            decoding="async"
            {...(isX3 ? ({ fetchPriority: 'high' } as Record<string, string>) : {})}
          />
          {evolution && <HomeEvolutionDetails tier={evolution.tier} authored={evolution.authored} legacyWings={peakDrillsAllowed(state.archive) ? incremental?.legacyWings : undefined}/>}
          <div className="x2-room-light" style={{ '--lx': `${plate.athlete.left}%`, '--ly': `${100 - plate.athlete.bottom - 6}%` } as CSSProperties} aria-hidden="true" />
          {clubhouse && <ClubhouseSunRays />}
          <div className="x2-room-shadow" style={{ left: `${plate.athlete.left}%`, bottom: `${plate.athlete.bottom}%` }} aria-hidden="true" />
          <div
            className="x2-room-athlete"
            data-athlete-kit-color={athleteKitColor}
            aria-hidden={clubhouse || undefined}
            style={{ left: `${plate.athlete.left}%`, bottom: `${plate.athlete.bottom}%`, height: `${plate.athlete.height * (clubhouse ? 1.18 : 1.06)}%` }}
          >
            {isX3 ? (
              <WaveX3AthleteHero equipped={state.archive?.equipped} pose="home" className="" testId="wx-room-athlete" />
            ) : (
              <WaveXAthleteHero equipped={state.archive?.equipped} showRacket={false} className="" testId="wx-room-athlete" />
            )}
          </div>
          {!visualPilot && clubhouse && !interactiveTrophyShelf && <RoomTrophyShelf state={state} ru={ru} t={t} />}
          {!clubhouse && room && room.titles > 0 && (
            <div className="lh-shelf" role="img" aria-label={t(`Titles earned: ${room.titles}`, `Титулы: ${room.titles}`)} data-testid="lh-titles">
              <Trophy size={16} aria-hidden="true" />{room.titles}
            </div>
          )}
          {!visualPilot && roomActions}

        </div>
  );
  const nextHome = visualPilot && evolution && incremental && evolution.tier + 1 < incremental.tiers
    ? homeEvolution(evolution.tier + 1, incremental.tiers, ru, incremental.signature) : undefined;
  const canReviewMove = !draftOpen && !activeTour && !activeCompetition;
  // Navigation only: the existing incremental panel remains the authority for
  // prerequisites, funding, move confirmation and the actual transaction.
  const reviewMove = (event: MouseEvent<HTMLButtonElement>) => {
    const row = event.currentTarget.closest('.x2-home')?.querySelector<HTMLElement>('[data-testid="inc2-move-row"]');
    if (!row) return;
    unfold(row);
    row.scrollIntoView({ block: 'center' });
    const target = row.querySelector<HTMLElement>('button:not(:disabled)') ?? row;
    if (target === row) row.tabIndex = -1;
    target.focus({ preventScroll: true });
  };
  const plaque = (
    <div className="x2-room-plaque">
          <div>
            {clubhouse ? <div className="clubhouse-home-byline">
              <span className="clubhouse-home-resident" data-testid="clubhouse-resident">{onEditPlayer ? <button type="button" className="hl-resident" data-testid="hero-edit" aria-label={`${displayName ?? state.athlete.athleteName}. Change name and look`} onClick={onEditPlayer}>{displayName ?? state.athlete.athleteName}<Pencil size={12} aria-hidden="true" /></button> : displayName ?? state.athlete.athleteName}</span>
              <AthleteKitAccent color={athleteKitColor} t={t} />
              {!world && <span className="x2-eyebrow">{t('Home', 'Дом')} · {incremental ? `${incremental.tier + 1}/${incremental.tiers}` : `${tier + 1}/4`}</span>}
            </div> : <span className="x2-eyebrow">{t('Home', 'Дом')} · {incremental ? `${incremental.tier + 1}/${incremental.tiers}` : `${tier + 1}/4`}</span>}
            <h2 className="x2-title">{roomName}</h2>
            <RatingChip />
            {noir && !ru && world && incremental?.signature ? <HomeTour tier={incremental.tier} tiers={incremental.tiers} disabled={disabled || busyPlay} />
              : noir && incremental && <span className="cn-home-tier" aria-label={`Home ${incremental.tier + 1} of ${incremental.tiers}`}>{incremental.tier + 1}/{incremental.tiers}</span>}
            {evolution && !world && (
              <div className="r7-home-tier-pips" aria-hidden="true" data-testid="r7-home-tier-pips">
                {Array.from({ length: incremental!.tiers }, (_, i) => (
                  <span key={i} className={i <= evolution.tier ? 'is-on' : ''} />
                ))}
              </div>
            )}
            {!playtest && <div className="x2-tier-dots" aria-hidden="true">
              {[0, 1, 2, 3].map(i => <span key={i} className={i <= tier ? 'is-on' : ''} />)}
            </div>}
          </div>
          {cost > 0 && !incremental && (
            <button
              type="button"
              className="x2-upgrade"
              data-testid="wx-upgrade-home"
              disabled={disabled || !canUpgrade}
              onClick={onUpgradeHome}
              aria-describedby={playtest ? 'wx-study-benefit' : undefined}
              aria-label={t(`Move to a better home for ${formatCashCents(cost)}`, `Переехать в жильё получше за ${formatCashCents(cost)}`)}
            >
              <ArrowUpRight size={14} aria-hidden="true" />
              <span>{playtest ? t(truthUi ? 'Move house' : 'Optional move', 'Переезд') : t('Move up', 'Переезд')}</span>
              <span className="x2-num">{formatCashCents(cost)}</span>
              {playtest && <small id="wx-study-benefit">{truthUi ? t('New study sessions: up to +4 bonus Career XP', 'Бонус за новые занятия: до +4 XP карьеры') : t('New Film Study +4 XP', 'Новый разбор +4 XP')}</small>}
            </button>
          )}
        </div>
  );
  const nextMove = nextHome && canReviewMove && <button type="button" className="pv-home-next-home"
            data-testid="pv-home-next-home" disabled={disabled || busyPlay} onClick={reviewMove}
            aria-label={t(`Next home: ${nextHome.name}. Review move requirements`, `Условия переезда: ${nextHome.name}`)}>
            <span><small>{t('Next home', 'Следующий дом')}</small><strong>{nextHome.name}</strong></span>
            <ArrowUpRight size={15} aria-hidden="true" />
          </button>;
  const lineup = rival && (
    <div className="x2-ticket-vs"
          aria-hidden={hideLineup || undefined} style={hideLineup ? { visibility: 'hidden' } : undefined}>
          {isX3 ? (
            <div className="x2-pair is-ally x3-duo-chip is-ally-duo">
              <div className="x3-duo-stack" role="img" aria-label={`${state.athlete.athleteName} & ${partner.name}`}>
                <img className="x3-duo-back" src={partnerPortrait(partner.id, playtest)} alt="" aria-hidden="true" decoding="async" />
                <HeroFace className="x3-duo-front" alt="" aria-hidden="true" decoding="async" />
              </div>
            </div>
          ) : (
            <div className="x2-pair is-ally"><img src={partnerPortrait(partner.id, playtest)} alt={partner.name} /></div>
          )}
          <div className="x2-ticket-name">
            {t('You', 'Вы')} & {partner.name.split(' ')[0]}
            {!experience && <small>{playtest && partner.id !== state.athlete.selectedPartnerId ? t('Trial set', 'Пробный сет') : t('Your pair', 'Ваша пара')}</small>}
          </div>
          <span className="x2-vs">VS</span>
          <div className="x2-ticket-name is-right" data-testid="wx-ticket-rival">
            {rival}
            <small>{styleTail(pairStyle(rival), ru)}</small>
          </div>
          {isX3 ? (
            <X3PairArt
              name={rival}
              style={styleTail(pairStyle(rival), ru)}
              variant="chip"
              eager
              className="is-rival"
              testId="wx-ticket-rival-art"
            />
          ) : (
            <PairArt name={rival} style={styleTail(pairStyle(rival), ru)} className="is-rival" testId="wx-ticket-rival-art" />
          )}
        </div>
  );
  const drillStatus = playtest && (!experience || Boolean(drillLabel && !showTrainingMatch)) && <div className="x2-set-progress" data-testid="wx-set-progress">
          {experience ? null : last ? (
            <span className="lh-last" data-testid="lh-last-set" data-won={last.won}>
              <span className="lh-screen-reader">{t(`Last set vs ${last.rival}: ${last.won ? 'won' : 'lost'} ${last.scoreLabel}, your score first`,
                `Прошлый сет против ${last.rival}: ${last.won ? 'победа' : 'поражение'} ${last.scoreLabel}, ваш счёт первый`)}</span>
              <History size={13} aria-hidden="true" /><span aria-hidden="true">{t('Last set', 'Прошлый сет')} · {last.scoreLabel}</span>
            </span>
          ) : <span>{t('Sets', 'Сеты')} {state.matchSeq} · {t('Wins', 'Победы')} {state.wins}</span>}
          {!showTrainingMatch && (drillStatusButton && drillLabel && !earth
            ? <button type="button" className="hd-home-status" data-testid="hd-home-status" onClick={onOpenTraining}>{experience && !active && drillReceipt && t('Done · ', 'Готово · ')}{drillLabel}</button>
            : <span className={active || earth ? 'x7-activity' : 'x7-idle'}>{drillLabel ?? (experience ? null : t('No active drill', 'Нет тренировки'))}</span>)}
        </div>;
  const rewardActions = <>
        {firstGear && onReviewEarnedGear && <button type="button" className={`x2-btn is-quiet${visualPilot?' pv-home-reward-button':''}`} style={{minHeight:44,whiteSpace:'normal',textAlign:'start'}}
          data-testid="wx-home-earned-gear" data-model={firstGear} onClick={event=>onReviewEarnedGear(firstGear,event.detail===0)}>
          <CollectionItemArt id={firstGear} compact />
          <span><strong>{archiveModelName(t,firstGear,true)}</strong><br/>
            <small>{visualPilot?t('Review first-win gear','Награда · примерить'):t('First-win gear · review your empty slot','Награда за первую победу · экипировать пустой слот')}</small></span>
        </button>}
        {!firstGear && !activeTour && onOpenCases && <CaseReadyCard state={state} t={t} disabled={disabled || busyPlay} onOpen={onOpenCases} compact={visualPilot}/>}
  </>;
  const notes = <>
      {visualPilot && competitionEntry && !activeCompetition && <details className="pv-panel pv-disclosure pv-home-disclosure">
        <summary><Trophy size={18} aria-hidden="true" />{t('Competitions', 'Турниры')}</summary>
        {competitionEntry}
      </details>}
      {visualPilot && evolution && incremental && <details className="pv-panel pv-disclosure pv-home-disclosure">
        <summary data-testid="pv-home-housing">{noir && !ru && <span className="cn-archive-art" aria-hidden="true"><img data-testid="cn-more-room-art" src={mobileRoomThumbnail(evolution.plate.src)} alt="" width={48} height={48} loading="lazy" decoding="async" /></span>}<span><strong>{t('Homes', 'Жильё')} · {evolution.tier + 1}/{incremental.tiers}</strong>
          {evolution.tier + 1 < incremental.tiers && <small>{t('Next:', 'Далее:')} {homeEvolution(evolution.tier + 1, incremental.tiers, ru)?.name}</small>}</span>
        </summary>
        <ol className="pv-home-ladder">
          {Array.from({ length: incremental.tiers }, (_, rank) => homeEvolution(rank, incremental.tiers, ru, incremental.signature)).flatMap(home => home ? [
            <li key={home.tier} aria-current={home.tier === evolution.tier ? 'true' : undefined}>
              <span className="pv-home-mini" data-tier={home.tier}>
                <img src={mobileRoomThumbnail(home.plate.src)} width={256} height={256} alt="" loading="lazy" decoding="async" fetchPriority="low" style={{ filter: home.authored ? undefined : homePlateFinish(home.tier) }} />
                {!home.authored && <HomeEvolutionDetails tier={home.tier} />}
              </span>
              <span><strong>{home.name}</strong><small>{home.tier === evolution.tier ? t('Current home', 'Текущий дом')
                : home.tier < evolution.tier ? t('Previous home', 'Прежний дом') : t('On the housing path', 'На пути к переезду')}</small>
              {incremental.signature && homeBenefitText(home.tier, ru) && <small data-testid="pv-home-benefit">{homeBenefitText(home.tier, ru)}</small>}
              {home.tier === evolution.tier + 1 && canReviewMove && <button type="button" className="x2-btn is-quiet"
                data-testid="pv-home-review-move" disabled={disabled || busyPlay} onClick={reviewMove}>{t('Review move requirements', 'Условия переезда')}</button>}
            </span>
            </li>
          ] : [])}
        </ol>
      </details>}
      {visualPilot && !activeCompetition && !activeTour && <details className="pv-panel pv-disclosure pv-home-disclosure">
        <summary>{noir && !ru && <span className="cn-archive-art" aria-hidden="true"><img data-testid="cn-more-club-art" src={paintedArt(DUET_CLUB_EMBLEMS[frontier.index] ?? DUET_CLUB_EMBLEMS[0]!)} alt="" width={48} height={48} loading="lazy" decoding="async" /></span>}{t('Clubhouse notes', 'Заметки клуба')}</summary>
        {drillStatus}
        {clubGoalLine && !draftOpen && !activeTour && <p className="x2-small" data-testid="wx-home-club-goal">{clubGoalLine}</p>}
        {!activeCompetition && !activeTour && <ChapterBanner state={state} t={t} ru={ru} />}
        {!draftOpen && storyPin}
        {!activeTour && !activeCompetition && !hideLineup && (!eventChoice || quickOnly) && rival &&
          <details className="pv-disclosure pv-home-lineup"><summary>{t('Pair details', 'Составы пар')}</summary>{lineup}</details>}
        {!firstGear && !draftOpen && !activeTour && !activeCompetition && onOpenCases && collectionMastery && !caseReadiness(state) &&
          <p className="x2-small" data-testid="pv-home-case-not-ready">{t('No Sport case ready to open.', 'Пока нет доступного спорт-кейса.')}</p>}
        {!activeTour && !hideLineup && (!eventChoice || quickOnly) && rival && onOpenChapter &&
          <StoryLink state={state} ru={ru} chapter={rivalChapter(state, rival)} onOpen={onOpenChapter} testId="living5-story-rival" />}
        {collectionMastery && next && onReviewMatchupAxis && !disabled && !busyPlay && !earth && !active &&
          <MatchupEdge state={state} next={next} {...(last?{last}:{})} t={t} onReview={onReviewMatchupAxis}/>}
        {!draftOpen && last && <p className="completion-home-last" data-testid="completion-home-last">
          <History size={14} aria-hidden="true" />{t('Last set', 'Прошлый сет')} · {last.scoreLabel} · {last.rival}
        </p>}
      </details>}
  </>;
  const development = clubhouse && athleteDevelopment && (() => {
        const { rpg, showMastery, elementTraining } = athleteDevelopment;
        const freeSp = availableSp(rpg);
        const angleReady = !state.draft && angleAccess(athleteDevelopment.rpg) && !athleteDevelopment.rpg.learnedAngle;
        const reviewSoftAngle = angleReady && !disabled && !busyPlay && athleteDevelopment.reviewSoftAngle;
        const canReview = !state.draft && !state.tour?.active && !disabled && !busyPlay;
        const reviewNetRush = showMastery && canReview && !angleReady && netRushAccess(rpg) && !rpg.learnedNetRush && athleteDevelopment.reviewNetRush;
        // Select one reachable mastery step; existing XP, drills and point actions remain authoritative.
        const nextMastery = showMastery && canReview && !angleReady && !reviewNetRush
          ? (['angle', 'rush'] as const).flatMap((technique: TechniqueId) => {
            const learned = technique === 'angle' ? rpg.learnedAngle && angleAccess(rpg) : rpg.learnedNetRush && netRushAccess(rpg);
            const axis = techniqueAxis[technique];
            const rank = nextTierRank(rpg, technique);
            const permanent = permanentRank(rpg, axis);
            // Base drills improve base attributes, not these permanent technique ranks.
            // Reserve future training ranks only in the opt-in profile that can actually earn them.
            const trainingRanks = elementTraining ? Math.max(0, 2 - effortRank(rpg, axis)) : 0;
            const potential = permanent + Math.max(0, freeSp) + remainingSp(rpg) + trainingRanks;
            return learned && rank !== undefined && rank <= potential
              ? [{ technique, rank, missing: rank - permanent, tier: techniqueTier(rpg, technique) + 1 }] : [];
          }).sort((a, b) => a.missing - b.missing)[0] : undefined;
        return <div className="x2-card x2-row" data-testid="home-athlete-development">
          <div className="clubhouse-home-dev-copy">
            <SavedAthleteCadence rpg={athleteDevelopment.rpg} t={t} state={state} />
            {reviewSoftAngle ? <button type="button" className="x2-btn is-small is-quiet" style={{ minHeight: 44 }}
              data-testid="home-review-soft-angle" onClick={reviewSoftAngle}>
              {t('Review Soft Angle · free to learn', 'К «Мягкому углу» · изучение бесплатно')}
            </button> : angleReady && <small className="clubhouse-home-angle-ready" data-testid="home-soft-angle-ready">
              {t('Soft Angle ready to learn · free', '«Мягкий угол» доступен бесплатно')}
            </small>}
            {reviewNetRush && <button type="button" className="x2-btn is-small is-quiet" style={{ minHeight: 44 }}
              data-testid="home-review-net-rush" onClick={reviewNetRush}>
              {t('Review Net Rush · free to learn', 'К атаке у сетки · изучение бесплатно')}
            </button>}
            {nextMastery && <small className="clubhouse-home-angle-ready" data-testid="home-next-mastery">
              {nextMastery.technique === 'angle'
                ? t(`Soft Angle mastery ${nextMastery.tier} · Water rank ${nextMastery.rank}`, `«Мягкий угол», мастерство ${nextMastery.tier} · ранг Воды ${nextMastery.rank}`)
                : t(`Net Rush mastery ${nextMastery.tier} · Air rank ${nextMastery.rank}`, `Атака у сетки, мастерство ${nextMastery.tier} · ранг Воздуха ${nextMastery.rank}`)}
            </small>}
          </div>
          {freeSp > 0
            ? <button type="button" className="x2-btn is-small" style={{minHeight:44}}
                data-testid="home-review-points"
                onClick={event => athleteDevelopment.open(event.detail === 0)}>
                {freeSp === 1
                  ? t('Review 1 skill point', world ? 'Распределить очко' : 'К 1 очку развития')
                  : t(`Review ${freeSp} skill points`, `К очкам развития (${freeSp})`)}
              </button>
            : !reviewSoftAngle && !reviewNetRush && !active && !earth && !showTrainingMatch && <button type="button" className="x2-btn is-small" style={{minHeight:44}}
                onClick={event => athleteDevelopment.open(event.detail === 0)}>
                {t('Choose a drill', 'Выбрать тренировку')}
              </button>}
        </div>;
      })();
  const alternateTicket = <>
        {buildUp && <button type="button" className="x2-btn is-quiet pv-home-build-up" data-testid="pv-home-build-up" aria-label={buildUp.text}
          style={{ minHeight: 44, whiteSpace: 'normal' }} onClick={event => onChooseOpponent?.({ kind: 'ordinary', name: buildUp.name }, event.detail === 0)}>
          {world && buildSets ? <span className="cw-ticket-other"><X3PairArt name={buildUp.name} /><span className="cw-sr">{buildUp.text}</span><span aria-hidden="true">{!ru && <small>Club set</small>}<strong>{buildUp.name}</strong></span><Versus won={buildSets.won} lost={buildSets.lost} label="" /></span> : buildUp.text}</button>}
        {titleReturn && <button type="button" className="x2-btn is-quiet pv-home-build-up" data-testid="pv-home-title-return"
          aria-label={`${t('Play title set','Играть за титул')} · ${titleReturn.rivalName}`}
          style={{minHeight:44,whiteSpace:'normal'}} onClick={event => onChooseOpponent?.({kind:'title'}, event.detail===0)}>
          <span className="cw-ticket-other"><X3PairArt name={titleReturn.rivalName} /><span aria-hidden="true"><small>{t('Title set','Титульный сет')}</small><strong>{titleReturn.rivalName}</strong></span><Trophy size={20} aria-hidden="true" /></span>
        </button>}
  </>;
  const compactCase = roomFirst && !activeCompetition && Boolean(world?.reward);

  const titlePlanAction = titlePlanAdvice && !disabled && !busyPlay && !draftOpen && !preparedDevelopment ?
    <button type="button" className="x2-btn is-quiet" style={{minHeight:44,paddingInline:8,fontSize:12}}
      data-testid="cw-home-title-plan" aria-label={`Review ${PLAN_NAME[titlePlanAdvice.plan][0]} plan`} onClick={event=>onOpenMatchday(event.detail===0)}>
      Try {PLAN_NAME[titlePlanAdvice.plan][0]}
    </button> : undefined;
  const homeActions = compactCase ? <div className="cn-home-play-row">{actions}{world?.reward}</div> :
    titlePlanAction ? <div style={{display:"grid",gridTemplateColumns:"minmax(0,1fr) minmax(0,120px)",gap:8,gridColumn:"1/-1"}}>{actions}{titlePlanAction}</div> : actions;
  const workAction = noir && world && noirWork ? <button type="button" data-testid="cn-home-work" data-home-action-zone="daily" aria-haspopup="dialog" disabled={disabled || busyPlay} onClick={() => { leaveHousehold(); openSheet(workSheet.current); }}>
          <img src={paintedArt("/assets/visual-world/home/camera.webp")} alt="" width={40} height={40} /><span>Work{noirCollect && <small className="cn-home-work-ready" data-testid="cn-home-work-ready">{formatCashCents(world.bankCents)} ready</small>}</span>
        </button> : null;
  const householdRail = noir && world ? <nav className="cn-home-rail" aria-label="Clubhouse shortcuts">
        <button type="button" data-testid="cw-room-train" data-home-action-zone="daily" disabled={disabled || busyPlay} onClick={() => { leaveHousehold(); onOpenTraining(); }}>
          <img src={paintedArt("/assets/visual-world/home/weights.webp")} alt="" width={40} height={40} /><span>{t('Training','Тренировка')}{world.living && <small className="cn-lh-rail-status" data-testid="cn-lh-home-status">{world.living.pose === 'rest' ? 'Resting' : world.living.pose === 'idle' ? 'Ready' : 'Active'}</small>}</span>
        </button>
        {workAction}
        {worldCan('gear') && <button type="button" data-testid="cw-room-gear" data-home-action-zone="growth" disabled={disabled || busyPlay} onClick={e => { leaveHousehold(); onOpenWardrobe(e.detail === 0); }}>
          <img src={paintedArt("/assets/visual-world/home/bag.webp")} alt="" width={40} height={40} /><span>Wardrobe</span>
        </button>}
        {noirImprove && <button type="button" data-testid="cn-home-improve" data-home-action-zone="growth" disabled={disabled || busyPlay} onClick={e => { leaveHousehold(); showInvest(e); }}>
          <img className="cn-home-improve-art" src={mobileRoomThumbnail(nextHome?.plate.src ?? plate.src)} alt="" width={40} height={40} decoding="async" /><span>Improve</span>
        </button>}
        {noirClub && <button type="button" data-testid="cn-home-clubhouse" data-home-action-zone="growth" aria-haspopup="dialog" disabled={disabled || busyPlay} onClick={() => { leaveHousehold(); openClubhouse(); }}>
          <img src={paintedArt(DUET_CLUB_EMBLEMS[frontier.index] ?? DUET_CLUB_EMBLEMS[0]!)} alt="" width={40} height={40} decoding="async" /><span>Club{firstDoors && <small className="cn-home-first-note" data-testid="cn-home-new-doors">{doorsLabel}</small>}{noirSpReady && <i className="cn-action-dot is-gold" aria-label="Skill points ready" />}</span>
        </button>}
        {roomFirst && world.roomShop && <button type="button" data-testid="cw-room-shop" data-home-action-zone="keepsake" disabled={disabled || busyPlay} onClick={() => { leaveHousehold(); world.roomShop?.(); }} aria-label="Things for your home"><img src="/assets/career-art/things/cactus.webp" alt="" width={40} height={40} /><span>Decor</span></button>}
        {roomFirst && world.titles.length > 0 && <button type="button" data-testid="cw-room-trophies" data-home-action-zone="keepsake" aria-label={t(`Trophy cabinet: ${world.titles.length}`,`Витрина титулов: ${world.titles.length}`)} onClick={e=>{ leaveHousehold(); openCabinet(e.currentTarget,e.detail===0); }}><img src="/assets/career-art/icons/trophy-club-0.webp" alt="" width={40} height={40} /><span>Titles</span></button>}
      </nav> : null;
  return (
    <div id={noir ? "court-noir-home" : undefined} data-world={world ? '' : undefined} data-first-champion={firstDoors||undefined} data-room-first={roomFirst||undefined} className={'x2-home x2-enter' + (playtest ? ' x7-home' : '') + (room ? ' lh-home' : '') + (experience ? ' freeze-home' : '') + (premiumHome ? ' premium-home-reflow' : '') + (complete ? ' completion-home' : '') + (clubhouse ? ' clubhouse-home' : '') + (visualPilot ? ' pv-home' : '')} data-testid="wx-home-screen">
      <section className="x2-room" data-testid="wx-living-room" data-housing-tier={evolution?.tier ?? tier} data-home-appearance={evolution?.appearance} aria-label={roomName}>
        {world ? <div className={roomFirst ? "cw-room-heading cn-identity-strip" : "cw-room-heading"} data-testid={roomFirst ? "cn-identity-strip" : undefined}>{plaque}{world.saving}</div> : premiumHome && plaque}
        {premiumHome ? <div className="premium-home-stage">{stage}</div> : stage}
        {!premiumHome && !world && plaque}
        {!world && nextMove}
        {!visualPilot && interactiveTrophyShelf && <RoomTrophyShelf state={state} ru={ru} t={t} />}
        {!visualPilot && worldFirst && gymAnchor}

        {state.bankCents > 0 && !incremental && (
          <div className="x2-room-note">
            <button type="button" className="x2-upgrade" data-testid="wx-home-collect" disabled={disabled} onClick={onCollect}>
              <Coins size={14} aria-hidden="true" />
              <span>{t('Sponsor', 'Спонсор')}{playtest && <br />} +{formatCashCents(state.bankCents)}</span>
            </button>
          </div>
        )}
      </section>

      {/* Welcome-back summary: shown in place, not folded away, so a return opens on what changed. */}
      {!noir && !compactReturn && returnPanel}
      {!visualPilot && clubhouse && !activeCompetition && !state.tour?.active && <ChapterBanner state={state} t={t} ru={ru} />}
      {activeCompetition ?? <section className="x2-ticket" data-testid="wx-next-ticket" style={noir ? { '--cn-ticket-scene': `url("/assets/career-art/stages/stage-club-${Math.min(3, state.draft?.frontierIndex ?? frontier.index)}.webp")` } as CSSProperties : undefined} data-club-biome={clubhouse && !next?.arenaEvent ? clubBiomeForStage(state.draft?.frontierIndex ?? frontier.index) : undefined} aria-label={tourGoal ?? (draftOpen && savedSetLabel ? goal : t('Next match', 'Следующий матч'))}>
        {visualPilot && rival && !hideLineup && !activeTour && (!eventChoice || quickOnly) && <div className="pv-home-rival">
          <X3PairArt name={rival} style={styleTail(pairStyle(rival), ru)} variant="chip" eager className="is-rival" />
          <strong>{noir && <small className="cn-ticket-venue">{ticketVenue}</small>}{rival}</strong>
        </div>}
        {goalLine && <p className="ag-goal" data-testid="alpha-home-goal">{goalLine}</p>}
        {visualPilot ? <><p className="pv-home-objective">{next?.call && !draftOpen ? next.list ? `Next on your list: ${next.rivalName}` : next.guest ? `${next.rivalName} have come to see you` : `${next.rivalName} ${next.crownTaken ? 'hold' : 'want'} your Crown` : arena && next && !quickOnly && (tourGoal || arenaWinGoal || next.arenaEvent) ? `${arena.tour ? `${arena.tour.name} · ` : ''}${arena.winsLeft ? arena.line : `${arena.cup} · ${next.call ? DELTA_ARENA_RIVALS[arena.event].name : next.rivalName}`}` : tourGoal ?? arenaWinGoal ??
          (firstWinGoal ? t('Win your first set', 'Выиграйте первый сет')
            : !draftOpen && !eventChoice ? next?.champion ? t('Win the club title','Выиграть титул клуба')
              : world ? titleReturn && !ru ? 'Title set is open' : world.objective ?? `${winsToGo(Math.max(1, progress.needed - progress.wins))} to the title set` : t(`Title set · ${progress.wins}/${progress.needed}`, `Титульный сет · ${progress.wins}/${progress.needed}`) : goal)}{roadPips && <RoadPips club={state.cleared} wins={progress.wins} needed={progress.needed} rating={progress.rating} ready={progress.ready} plain={noir && !ru} />}</p>
          {noir && !ru && rival && ticketLine?.tone === 'first' ? <div className="cw-ticket-style"><PairStyle pair={rival} note="New pair" /></div> : ticketPair ? <div className="cw-ticket-style" data-testid="pv-home-record" data-tone={ticketLine?.tone}><PairRecord pair={ticketPair} /></div> : world && ticketLine && ticketSets ? roomFirst ? null : <div className="cw-ticket-versus" data-testid="pv-home-record" data-tone={ticketLine.tone}><Versus won={ticketSets.won} lost={ticketSets.lost} label={ticketLine.text} /></div> : ticketLine && <p className="pv-home-record" data-testid="pv-home-record" data-tone={ticketLine.tone}>{ticketLine.text}</p>}</> : <div className="x2-ticket-head">
          {playtest ? (
            <div>
              <span className="x2-eyebrow club-venue-eyebrow">
                {clubhouse && DUET_CLUB_EMBLEMS[frontier.index] && (
                  <CareerArtImg className="club-venue-crest-sm" src={DUET_CLUB_EMBLEMS[frontier.index]!} alt="" width={16} height={16} decoding="async" fallback={null} />
                )}
                <span>{ticketVenue}</span>
              </span>
              {firstWinGoal && <p className="x2-ticket-objective" data-testid="wx-first-win-goal">
                {t('Win your first set', 'Выиграйте первый сет')}
              </p>}
              <p className={firstWinGoal ? 'x2-small' : 'x2-ticket-objective'}>{tourGoal ?? arenaWinGoal ?? (experience && !draftOpen && !eventChoice
                ? next?.champion ? t('Win the club title','Выиграть титул клуба')
                  : t(`To unlock title set · ${progress.wins}/${progress.needed}`, `До титульного сета · ${progress.wins}/${progress.needed}`)
                : goal)}</p>
              {clubGoalLine && !draftOpen && !activeTour && <p className="x2-small" data-testid="wx-home-club-goal">{clubGoalLine}</p>}
            </div>
          ) : (
            <div>
              <span className="x2-eyebrow">
                {next?.champion ? t('Title set', 'Титульный сет') : t('Next objective', 'Следующая цель')} · {venueName(frontier.name, ru)}
              </span>
              <p className="x2-ticket-objective">{currentObjective(state, ru)}</p>
            </div>
          )}
          {!experience && !next?.champion && !eventChoice && (!playtest || !draftOpen) && (
            <div className="x2-progress-pips" aria-label={t(`${progress.wins} of ${progress.needed} wins to the title set`, `${progress.wins} из ${progress.needed} побед до титульного сета`)}>
              <Trophy size={14} color="var(--x2-gold)" aria-hidden="true" />
              {Array.from({ length: progress.needed }, (_, i) => <span key={i} className={i < progress.wins ? 'is-on' : ''} />)}
            </div>
          )}
        </div>}

        {actionBeforeLineup && homeActions}
        {!noir && alternateTicket}
        {!visualPilot && rewardActions}
        {!visualPilot && actionBeforeLineup && !draftOpen && storyPin}
        {!visualPilot && collectionMastery && next && onReviewMatchupAxis && !disabled && !busyPlay && !earth && !active && <MatchupEdge state={state} next={next} {...(last?{last}:{})} t={t} onReview={onReviewMatchupAxis}/>}
        {!visualPilot && !worldFirst && gymAnchor}
        {!visualPilot && drillStatus}

        {!visualPilot && !activeTour && (!eventChoice || quickOnly) && rival && lineup}

        {!visualPilot && !activeTour && !hideLineup && (!eventChoice || quickOnly) && rival && onOpenChapter &&
          <StoryLink state={state} ru={ru} chapter={rivalChapter(state, rival)} onOpen={onOpenChapter} testId="living5-story-rival" />}

        {!visualPilot && complete && !draftOpen && last && <p className="completion-home-last" data-testid="completion-home-last">
          <History size={14} aria-hidden="true" /> {t('Last set', 'Прошлый сет')} · {last.scoreLabel} · {last.rival}
        </p>}
        {!actionBeforeLineup && homeActions}
        {playtest && clubhouse && living && crownSeriesResume && !draftOpen && !activeTour &&
          !state.trialPartner && !disabled && !busyPlay && (
          <button type="button" className="x2-btn is-quiet" style={{ minHeight:44 }}
            data-testid="wx-home-crown-series-resume" onClick={event=>crownSeriesResume.open(event.detail===0)}>
            {t(`Club Series · Round ${crownSeriesResume.round} vs ${crownSeriesResume.rival}`, `Клубная серия · раунд ${crownSeriesResume.round} против ${crownSeriesResume.rival}`)}
          </button>
        )}
        {worldJourney}
      </section>}
      {afterTicket}
      {noir && !ru && !activeCompetition && showTrainingMatch && <TrainingMatchHandoff compact result={drillResult} receipt={drillReceipt} target={trainingMatch} continuation={continuation || undefined} ru={ru} t={t} />}
      {visualPilot && !world && (firstGear || (!activeTour && onOpenCases && collectionMastery && caseReadiness(state))) &&
        <div className="pv-home-reward-action" data-testid="pv-home-reward-action">{rewardActions}</div>}
      {noir && !compactCase && world?.reward}
      {roomFirst ? <div className="cn-home-secondary">
        {returnEntry&&returnPanel}
        <button type="button" className="cn-home-actions" data-testid="cn-home-actions" data-attention={firstDoors || noirSpReady || returnInviteReady || returnWorkoutReady || Boolean(recoveryCue) || undefined} aria-haspopup="dialog" onClick={() => openSheet(householdSheet.current)}>
          <House size={19} aria-hidden="true"/><strong>Home activities{recoveryCue ? <em className="cw-return-activity-indicator" data-testid="cw-home-recovery-indicator">Try another pair</em> : returnInviteReady ? <em className="cw-return-activity-indicator" data-testid="cw-return-activity-indicator">Rematch ready</em> : returnWorkoutReady && <em className="cw-return-activity-indicator" data-testid="cw-return-workout-indicator">Workout complete</em>}</strong>
          {noirCollect && world ? <small className="cn-home-work-context">Work · {formatCashCents(world.bankCents)} ready</small>
            : firstDoors ? <small>{doorsLabel}</small>
            : noirSpReady ? <small>Skill point ready</small> : world?.living?.hint ? <small>{world.living.hint}</small> : null}
          {returnEntry && !recoveryCue && !returnInviteReady && (firstDoors || noirSpReady) && <small className="cn-return-home-context">{firstDoors ? doorsLabel : 'Skill point ready'}</small>}
          <span aria-hidden="true">›</span>
        </button>
        <Sheet ref={householdSheet} id="cn-home-activities-sheet" title="Home activities">
          {recoveryCue}
          {returnCue}
          {returnWorkoutReady&&!returnEntry&&returnPanel}
          {/* A step that leads elsewhere leaves this sheet too, so the room is there when the player comes back. */}
          {world?.ready && <div onClick={e => { if ((e.target as Element).closest('.lh-goal,#lh-ready-sheet [data-testid^="lh-"]')) leaveHousehold(); }}>{world.ready}</div>}
          {householdRail}
          <details className="cn-home-recent"><summary><History size={17} aria-hidden="true"/>Recent activity</summary>{!returnEntry&&!returnWorkoutReady&&returnPanel}
            {/* The chapter sheet is mounted inside this sheet. Keep its parent open while the child is modal; closing the ancestor hides the chapter. */}
            <div>{world?.story}</div>
          </details>
        </Sheet>
      </div> : householdRail}
      {noir && world && !roomFirst && returnPanel}
      {noir && (buildUp || titleReturn) && <div className="cn-home-alternates">{alternateTicket}</div>}
      {noir && world && noirWork && <Sheet ref={workSheet} id="cn-home-work-sheet" title="Work">
        <div className="cn-work-body">
          <section className="cn-work-ledger" aria-label="Home earnings">
            <div className="cn-work-payoff">
              <img src={paintedArt("/assets/visual-world/home/camera.webp")} alt="" width={68} height={68} />
              <span><small>{noirCollect ? 'Ready to collect' : 'Saved so far'}</small><strong className="x2-num">{formatCashCents(world.bankCents)}</strong>{Boolean(world.hourCents) && <small className="cn-work-rate">+{formatCashCents(world.hourCents!)}/h passive</small>}</span>
            </div>
            {world.full && <div className="cn-work-bank" data-full={world.bankCents >= world.full.cents || undefined}>
              <div className="cn-work-bank-head"><span>Home bank</span><b className="x2-num">{formatCashCents(world.bankCents)} / {formatCashCents(world.full.cents)}</b></div>
              <span className="cn-work-bank-bar" aria-hidden="true"><i style={{ width: `${Math.min(100, Math.round(world.bankCents / Math.max(1, world.full.cents) * 100))}%` }} /></span>
              <small>{world.full.hours} h capacity{world.bankCents >= world.full.cents ? ' · Collect to keep earning' : ' · Fills while you play or rest'}</small>
            </div>}
            {noirCollect && world.onCollect && <button type="button" className="x2-cta is-block cn-work-collect" data-testid="cw-room-bank" disabled={disabled || busyPlay} onClick={world.onCollect}><Coins size={18} aria-hidden="true" />Collect {formatCashCents(world.bankCents)}</button>}
            {world.sponsorRateCents !== undefined && world.audienceRateCents !== undefined && <p className="cn-work-sources">Sponsor {formatCashCents(world.sponsorRateCents)}/h · Audience {formatCashCents(world.audienceRateCents)}/h</p>}
          </section>
          {worldCan('clips') && <button type="button" className="x2-btn is-quiet" data-testid="cw-room-clips" disabled={disabled || busyPlay} onClick={e => { workSheet.current?.close(); openClips(e.currentTarget,e.detail === 0); }}><Video size={18} aria-hidden="true" />Record clips</button>}
          {noirDeals && <button type="button" className="x2-btn is-quiet" data-testid="lh-deals" disabled={disabled || busyPlay} onClick={() => { workSheet.current?.close(); if (world.living?.onDeals) world.living.onDeals(); else openDeck('cw-home-deck', 'deals'); }}><Handshake size={18} aria-hidden="true" />{doors?.challenge?.status==='ready' ? doors.challenge.badge+' · Sponsor' : 'Sponsors'}</button>}
        </div>
      </Sheet>}
      {noir && world && noirClub && <Sheet ref={clubSheet} id="cn-home-clubhouse-sheet" title="Clubhouse">
        <div className="cn-clubhouse-list">
          {/* The club the player is at now, so the sheet opens on a place and not on a list. */}
          <div className="cn-clubhouse-scene" aria-hidden="true" style={{ backgroundImage: `linear-gradient(transparent 42%, rgba(9,20,28,.9)), url("/assets/career-art/stages/stage-club-${Math.min(3, state.cleared)}.webp")` }}>
            <img src={paintedArt(DUET_CLUB_EMBLEMS[frontier.index] ?? DUET_CLUB_EMBLEMS[0]!)} alt="" width={44} height={44} decoding="async"/><strong>{venueName(frontier.name, ru)}</strong>
          </div>
          {doors?.sofia && <button type="button" className="cn-clubhouse-row cn-first-door" data-testid="cn-first-sofia" onClick={e=>{clubSheet.current?.close();doors.sofia?.(e.detail===0);}}>
            <img src={partnerPortrait('partner_sofia',true)} alt="" width={36} height={36} decoding="async"/>
            <span><strong>Try Sofia</strong><small>Open a trial match setup</small></span><span className="cn-clubhouse-chev" aria-hidden="true">›</span>
          </button>}
          {doors?.lucas && <button type="button" className="cn-clubhouse-row cn-first-door" data-testid="cn-first-lucas" onClick={e=>{clubSheet.current?.close();doors.lucas?.(e.detail===0);}}>
            <img src={partnerPortrait('partner_lucas',true)} alt="" width={36} height={36} decoding="async"/>
            <span><strong>Try Lucas</strong><small>Open a trial match setup</small></span><span className="cn-clubhouse-chev" aria-hidden="true">›</span>
          </button>}
          {(doors?.sponsor || doors?.challenge) && <button type="button" className="cn-clubhouse-row cn-first-door" data-testid="cn-first-sponsors" onClick={()=>{clubSheet.current?.close();openDeck('cw-home-deck','deals');}}>
            <img className="cn-clubhouse-art" src="/assets/career-art/brands/rayo.webp" alt="" width={40} height={40} decoding="async"/><span><strong>{doors?.challenge?.title ?? 'Sponsor offers'}</strong><small>{doors?.challenge?.detail ?? 'Optional playing contracts'}</small></span><span className="cn-clubhouse-chev" aria-hidden="true">›</span>
          </button>}
          {([
            { id: 'goals', label: 'Goals & reputation', note: 'Season targets, renown and awards', art: awardArt('character') },
            { id: 'deals', label: 'Sponsors', note: 'Active contracts and sponsor offers', art: '/assets/career-art/brands/rayo.webp' },
            { id: 'titles', label: 'Titles & album', note: 'Won trophies and career milestones', art: '/assets/career-art/icons/trophy-club-3.webp' },
            { id: 'train', label: 'Development', note: 'Drills, skills and athlete growth', art: awardArt('tactics') },
            { id: 'more', label: 'Homes, trophies & style', note: 'Housing ladder, cabinet and playing build', art: awardArt('home') },
          ] as const).filter(item => clubPanels.includes(item.id) && !(item.id === 'deals' && (doors?.sponsor || doors?.challenge))).map(item => (
            <button key={item.id} type="button" className="cn-clubhouse-row" data-testid={`cn-club-open-${item.id}`}
              onClick={() => { clubSheet.current?.close(); openDeck('cw-home-deck', item.id); }}>
              <img className="cn-clubhouse-art" src={item.art} alt="" width={40} height={40} decoding="async" />
              <span><strong>{item.label}</strong><small>{item.note}</small></span>
              <span className="cn-clubhouse-chev" aria-hidden="true">›</span>
            </button>
          ))}
        </div>
      </Sheet>}
      {((compactReturn && !noir) || (noir && !world)) && returnPanel}
      {!roomFirst && <>{world?.ready}{world?.story}</>}
      {visualPilot && !world && <nav className="pv-home-rail" aria-label={t('Clubhouse shortcuts','Быстрый доступ')}>
        {roomActions}
        {gymAnchor}
        <RoomTrophyShelf state={state} ru={ru} t={t} />
      </nav>}
      {!world && notes}
      {!visualPilot && activeCompetition && !worldFirst && gymAnchor}
      {(!noir || ru) && !activeCompetition && showTrainingMatch && <TrainingMatchHandoff receipt={drillReceipt} target={trainingMatch} continuation={continuation || undefined} ru={ru} t={t} />}
      {!world && development}
      {cupRunway && <ClubRunway state={state} ru={ru} t={t} />}
      {typeof incremental?.panel === 'function' ? incremental.panel(world && development, world && world.open?.('invest') !== false && <>{!(noir && !ru) && (firstGear || onOpenCases && collectionMastery && caseReadiness(state)) && <div className="pv-home-reward-action">{rewardActions}</div>}{world.more}{notes}</>, setClubPanels) : incremental?.panel}
    </div>
  );
}
