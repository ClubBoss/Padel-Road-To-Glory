import { arenaCopy } from '../careerWorld/alphaArenaLabels';
import { pairsOf } from '../liveSettlement/threePairRoster';
import { usePremiumVisualPilot } from '../premiumVisualPilot/flag';
import './premiumVisualCareer.css';
import './careerNotebook.css';
import './careerRecords.css';
import { duetMatchdayBackdrop } from '../duetVisualExcellence/matchdayArt';
import type { SchoolDrillBridge } from '../livingWorld7/SchoolDrillAction';
import {sponsorCentsH,passiveCapacity,collectable,audienceCentsH,type IncState} from '../incrementalV02/state';
import type { CrownMentorChoices, MentorDisciplineBridge } from '../livingWorld7/LivingWorld';
import type { ClubExhibitionGear } from '../livingWorld7/clubExhibitionGear';
import { CrownClubSeries, type CrownSeriesControls } from '../livingWorld7/CrownClubSeries';
import { CROWN_SERIES_RIVALS } from '../livingWorld7/postCrownSeries';
import { activeTourBrief } from './activeTourBrief';
import { CompletedTourJournal } from './CompletedTourJournal';
import { completedTourJournalEnabled } from '../w19/tourJournal';
import type { CourtSide } from '../../core/types';
import type { MatchPlan } from '../../core/match/rallyTrace';
import { angleAccess, type RpgState } from '../../lib/legacies/progression';
import { arenaEpilogueChapter } from '../livingCareerV05/livingV05';
import { LegacyPier, type TideActions } from "./LegacyPier";
import type { EffortCurve } from "../v10c/development";
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useCollectionMastery } from '../collectionMastery/context';
import { CareerDisclosure } from '../collectionMastery/CareerDrawer';
import { HonorShelf, StoryLink } from '../livingCareerV05/LivingCareerExtras';
import { ClubSetPlanning } from './ClubSetPlanning';
import { LivingCareerHeader, LivingCareerLadder } from './LivingCareerHeader';
import { Swords, Archive, Award, BookOpen, Check, ChevronDown, Coins, Film, Flag, GraduationCap, Target, UsersRound, Lock, Pause, Play, Trophy, Volume2, VolumeX, X, type LucideIcon } from 'lucide-react';
import { formatCashCents } from '../../core/economy/ledger';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import {
  DELTA_ARENA_EVENTS,
  DELTA_CAP_MS,
  DELTA_CHAPTERS,
  deltaChapterCount,
  deltaEliteUnlocked,
  deltaTourUnlocked,
  incomeCapacity,
  incomeRate,
  startDeltaStudy,
  type DeltaArenaEvent,
  type DeltaState,
} from '../w19/deltaEngine';
import type { LiveMatchRecord } from '../liveSettlement/record';
import { LastSetReplay, canReviewOrdinaryLivePoint } from '../waveX3/LastSetReplay';
import { X3PairArt } from '../waveX3/X3PairArt';
import { RivalryWall } from '../collectionMastery/CareerCompass';
import { PairArt } from './PairArt';
import { DUET_CLUB_EMBLEMS, DUET_CUP_MEDALS } from '../duetVisualExcellence/careerArt';
import { CareerArtImg } from '../duetVisualExcellence/CareerArtImg';
import './clubhouseCareer.css';
import { crownSeriesCareerObjective, type ObjectiveCandidate } from '../livingWorld7/nextObjective';
import type { DeckCard } from '../careerWorld/Deck';
import { titleArt } from '../careerWorld/titleStake';
import { awardArt } from '../careerWorld/careerArt';
import { crownCall } from '../careerWorld/crown';
import { listDue } from '../careerWorld/ladder';
import { ListShelf } from '../careerWorld/ListShelf';
import { rivalShown } from '../careerWorld/rivalIdentity';
import { groundOf } from '../careerWorld/grounds';
import { CrownLead } from '../careerWorld/CrownCard';
import { titleName, setLabel } from '../careerWorld/view';
import { unfold } from '../careerWorld/HomeRoom';
import { AfterCrown, TitleMomentCard, WorldBook, openClubRivals, type PostCrownRivalPreparation } from '../livingWorld7/LivingWorld';
import { PartnershipPursuit, type PartnershipPursuitControls } from '../livingWorld7/PartnershipPursuitPanel';
import { SeasonCard } from '../livingWorld7/SeasonCard';
import { ClubBoard } from '../livingWorld7/ClubBoard';
import { livingWorldEnabled } from '../livingWorld7/worldModel';
import { careerWorldPage } from '../careerWorld/flag';
import { ARENA_NAMES, currentObjective, livingArenaAvailable, rematchSelection, sportingGoal, stageLabel, styleTail, titleProgress, venueName, type MatchChoice, type NextMatch, type T } from './waveX2Model';
import { AthleteCareerCard, LegacyPaths } from '../livingCareer8/CareerLife';
import { careerLifeEnabled } from '../livingCareer8/lifeModel';
import { ClubhouseTalk, type TalkRoutes } from '../clubhouseTalk/ClubhouseTalk';

/** Career is a road: where you are, what is next, what you have won. Systems sit behind disclosure. */
export function WaveX2Career({
  isX3 = false,
  playtest = false,
  liveRecord,
  living = false,
  truthUi = false,
  legacies = false,
  premiumStory = false,
  clubhouse = false,
  tideActions,
  curve,
  story,
  universe,
  state,
  ru,
  t,
  disabled,
  muted,
  onToggleMute,
  onCollectBank,
  pilotInc,
  onStartStudy,
  onPauseStudy,
  onCancelStudy,
  onDismissChapter,
  onGoPlay,
  onOpenMatchday,
  onResumeOrdinaryLive,
  onOpenArenaCup,
  onOpenArenaTours,
  onOpenCollection,
  rivalExhibition,
  sweepFollow,
  partnershipControls,
  crownTraining,
  crownMasteryPanel,
  courtNoir = false, worldPanel, ranked, pairsOpen = true, journeyPanel,
  afterCrownAthlete,
  afterCrownMastery,
  afterCrownPrepared,
  afterCrownTitleGear,
  careerEvolution = false,
  mentorDisciplines,
  crownMentorChoices,
  schoolDrills,
  clubhouseTalk,
  crownSeries,
  postCrownLive = false,
  onPlanClubSet,
  onPrepareWorldPair,
  postCrownRivalPreparation,
  earnedArrivalIntent,
  onPrepareAfterCrownRematch,
  livingV05 = false,
  techniqueProgress,
  onReviewTechnique,
  onOpenChapter,
  intent,
  athleteName,
}: {
  isX3?: boolean;
  playtest?: boolean;
  liveRecord?: LiveMatchRecord;
  living?: boolean;
  truthUi?: boolean;
  legacies?: boolean;
  premiumStory?: boolean;
  clubhouse?: boolean;
  tideActions?: TideActions;
  curve?: EffortCurve;
  story?: ReactNode;
  universe?: ReactNode;
  state: DeltaState;
  ru: boolean;
  t: T;
  disabled: boolean;
  muted: boolean;
  onToggleMute: () => void;
  onCollectBank: () => void;
  pilotInc?: IncState;
  onStartStudy: () => void;
  onPauseStudy: () => void;
  onCancelStudy: () => void;
  onDismissChapter: () => void;
  onGoPlay: (keyboard?: boolean) => void;
  onOpenMatchday?: (keyboard?: boolean) => void;
  onResumeOrdinaryLive?: () => void;
  onOpenArenaCup?: (event: DeltaArenaEvent, keyboard: boolean) => void;
  onOpenArenaTours?: (keyboard: boolean) => void;
  onOpenCollection?: (keyboard: boolean) => void;
  partnershipControls?: PartnershipPursuitControls;
  sweepFollow?: { toggle: () => void; progress?: { value: number; max: number } };
  rivalExhibition?: { search: string; hostname: string; sideEnabled: boolean; open: (club: number, rival: string, plan: MatchPlan, side: CourtSide | undefined, rivalChoices: boolean, opener: HTMLButtonElement, keyboard: boolean, gear?: ClubExhibitionGear) => void };
  crownSeries?: CrownSeriesControls;
  crownMasteryPanel?: ReactNode;
  /** Career World TEST: whether pairs and challenges have opened yet. */ pairsOpen?: boolean;
  /** Career World TEST: mentors, season calendar and chronicle. */ courtNoir?: boolean; worldPanel?: (extra: readonly DeckCard[]) => ReactNode; /** Career World TEST: ranked competitions, among the pictures of Career. */ ranked?: ReactNode; journeyPanel?: ReactNode;
  /** Athlete development rows for the After the Crown list (athlete layer). */
  afterCrownAthlete?: { rows: ReactNode; open: boolean; next?: ObjectiveCandidate };
  afterCrownMastery?: ObjectiveCandidate;
  afterCrownPrepared?: ObjectiveCandidate;
  afterCrownTitleGear?: ObjectiveCandidate;
  careerEvolution?: boolean;
  mentorDisciplines?: MentorDisciplineBridge;
  crownMentorChoices?: CrownMentorChoices;
  schoolDrills?: SchoolDrillBridge;
  /** Optional clubhouse conversations (unified alpha only). */
  clubhouseTalk?: TalkRoutes;
  crownTraining?: { rival: string; open: (keyboard: boolean) => void };
  postCrownLive?: boolean;
  onPlanClubSet?: (name: string, keyboard: boolean) => void;
  earnedArrivalIntent?: NextMatch | null;
  onPrepareWorldPair?: (choice: MatchChoice, keyboard: boolean) => void;
  postCrownRivalPreparation?: PostCrownRivalPreparation;
  onPrepareAfterCrownRematch?: (rivalName: string, keyboard: boolean) => void;
  livingV05?: boolean;
  techniqueProgress?: RpgState;
  onReviewTechnique?: (keyboard: boolean) => void;
  onOpenChapter?: (chapter: number, opener: HTMLButtonElement) => void;
  intent?: NextMatch | null;
  athleteName?: string;
}) {
  const route = useRef<HTMLDivElement>(null);
  const compactCareer=Boolean(useCollectionMastery());
  const premiumCareer = usePremiumVisualPilot() && clubhouse && living;
  const lang = ru ? 'ru' : 'en';
  // Stale/unavailable authority can leave the old snapshot mounted. Only the
  // established score-only replay is shown while that snapshot needs reopening.
  const reviewCurrentLive = clubhouse && !disabled && liveRecord?.setup.seq === state.matchSeq && !state.tour?.active;
  const liveTitleRecord = onPrepareWorldPair && reviewCurrentLive ? liveRecord : undefined;
  const progress = titleProgress(state);
  const road = sportingGoal(state, ru, t);
  const current = FRONTIERS[state.cleared];
  const rate = pilotInc ? sponsorCentsH(state) : incomeRate(state);
  const cap = pilotInc ? passiveCapacity(pilotInc,state) : incomeCapacity(state);
  const bank = pilotInc ? collectable(pilotInc,state) : state.bankCents;
  const chapters = DELTA_CHAPTERS.slice(0, Math.min(DELTA_CHAPTERS.length, deltaChapterCount(state)));
  const unread = state.seenChapters < chapters.length;
  const tours = state.tour?.completed;
  const personalArenaShelf = clubhouse && playtest && living && state.cleared === FRONTIERS.length;
  const canOfferCupObjective = personalArenaShelf && !disabled && !state.tour?.active &&
    Boolean(onOpenArenaCup) && livingArenaAvailable(state);
  const eliteTours = personalArenaShelf && deltaEliteUnlocked(state) ? state.tour?.eliteCompleted : undefined;
  const study = truthUi ? startDeltaStudy(state).study : undefined;
  const seasonChronicle = clubhouse && living && livingV05;
  const learnedTechnique = seasonChronicle && legacies && state.archive?.mode === 'sport-stable' &&
    techniqueProgress?.learnedAngle === true && angleAccess(techniqueProgress);
  const livingWorld = seasonChronicle && playtest && typeof window !== 'undefined' && livingWorldEnabled(window.location.search);
  const careerLife = livingWorld && careerLifeEnabled(window.location);
  const prepareCareerJourney = state.cleared < FRONTIERS.length
    ? onPrepareWorldPair
    : onPrepareAfterCrownRematch ? (pick: MatchChoice, keyboard: boolean) => {
      if (pick.kind === 'ordinary') onPrepareAfterCrownRematch(pick.name, keyboard);
    } : undefined;
  const crownSeriesVisible = Boolean(crownSeries && clubhouse && playtest && living && state.cleared === FRONTIERS.length);
  const afterCrownSeries = !disabled && crownSeriesVisible ? crownSeriesCareerObjective(state,crownSeries?.book,t,keyboard => {
    const card = route.current?.querySelector<HTMLElement>('[data-testid="wx-crown-series"]');
    if (card) unfold(card);
    if (keyboard) card?.querySelector<HTMLSelectElement>('[data-testid="wx-crown-series-plan"]:enabled')?.focus({preventScroll:true});
    card?.scrollIntoView({block:'start'});
  }) : undefined;
  const clubhouseWorld = clubhouse && living && Boolean(story || universe || legacies);
  // The first club's optional story should be discoverable without displacing
  // direct sport or copying a second noticeboard elsewhere in Career.
  const earlyStoryBoard = !careerLife && livingWorld && clubhouseWorld && Boolean(story && onOpenChapter) &&
    state.cleared === 0 && !disabled && !state.draft && !state.tour?.active;
  const schoolPractice = legacies && <LegacyPier restoredCanon={livingV05} premiumStory={premiumStory}
    state={state} ru={ru} tideActions={tideActions} curve={curve} />;

  // Career World: a control elsewhere that names a pair opens the sheet with the book of rivals.
  const sheets = Boolean(worldPanel);
  useEffect(() => {
    if (!sheets) return;
    const reveal = () => { const book = route.current?.querySelector<HTMLElement>('[data-testid="lw-book"], [data-testid="cm-career-disclosure-rivals"]'); if (book) unfold(book); };
    window.addEventListener('lw-focus-pair', reveal, true);
    return () => window.removeEventListener('lw-focus-pair', reveal, true);
  }, [sheets]);

  /* Career World TEST: the goal leads; what a player rarely needs is folded into two places instead of twenty cards. */
  const goalFirst = Boolean(worldPanel) && !state.draft && !state.tour?.active;
  const header = <>
      {living ? <LivingCareerHeader compact={Boolean(worldPanel) && !goalFirst} premiumCareer={premiumCareer} premiumRoad={premiumCareer ? <LivingCareerLadder premiumCareer clubMap state={state} ru={ru} t={t} onInspectClub={livingWorld ? openClubRivals : undefined} /> : undefined} clubhouse={clubhouse} world={livingWorld} livingV05={livingV05} state={state} ru={ru} t={t} intent={intent} disabled={disabled} onGoPlay={onGoPlay} onResumeOrdinaryLive={onResumeOrdinaryLive} /> : <section className="x2-card" data-testid="wx-career-now">
        <span className="x2-eyebrow">{t('Your road', 'Ваш путь')} · {t('titles', 'титулы')} {state.cleared}/{FRONTIERS.length}</span>
        <h2 className="x2-title">{playtest ? road.venue : currentObjective(state, ru)}</h2>
        {playtest && <>
          <div className="x7-goal"><Trophy size={18} aria-hidden="true" />{road.goal}</div>
          {current && (
            <div className="x7-rivals">
              {[...pairsOf(state, current.index), current.champion].map(r => (
                <div key={r.name}>
                  <X3PairArt name={r.name} style={styleTail(r.style, ru)} variant="chip" eager />
                  <span>{r.name}</span>
                  {r === current.champion && <b>{t('Champions', 'Чемпионы')}</b>}
                </div>
              ))}
            </div>
          )}
        </>}
        <div className="x2-split">
          <span className="x2-muted x2-num">
            {t('Wins–losses', 'Победы–поражения')} {state.wins}–{Math.max(0, state.matchSeq - state.wins)} · {t('sets', 'сетов')} {state.matchSeq}
          </span>
          <button type="button" className={playtest ? 'x2-cta' : 'x2-btn is-small'} disabled={playtest && disabled} onClick={event => onGoPlay(event.detail === 0)} data-testid="wx-career-play">
            {playtest && !state.draft
              ? intent === null ? t('Choose opponent', 'Соперник') : !current ? t('Choose event', 'Турниры') : (intent?.champion ?? progress.ready) ? t('Play title set', 'За титул') : t('New match', 'Новый матч')
              : t('To match', 'К матчу')}
          </button>
        </div>
      </section>}

  </>;
  const records = <>
      {premiumCareer && <CareerDisclosure enabled id="seasons" label={courtNoir && !ru && worldPanel ? 'Title history' : t('Trophies & records','Трофеи и рекорды')}>
        <LivingCareerLadder recordsOnly state={state} ru={ru} t={t} chronicle={seasonChronicle}
          onOpenChapter={onOpenChapter} learnedTechnique={learnedTechnique}
          onReviewTechnique={disabled || state.draft || state.tour?.active ? undefined : onReviewTechnique} />
      </CareerDisclosure>}
  </>;
  const titleMoment = <>
      {premiumCareer && livingWorld && <TitleMomentCard state={state} ru={ru} t={t} onOpenChapter={onOpenChapter}
        liveRecord={liveTitleRecord}
        nextIntent={earnedArrivalIntent} onPrepare={disabled ? undefined : onPrepareWorldPair} />}
  </>;
  const notebook = courtNoir && !ru && Boolean(worldPanel);
  const tasks = <>
      {clubhouseTalk && !disabled && <ClubhouseTalk state={state} ru={ru} t={t}
        routes={{ ...clubhouseTalk, cup: onOpenArenaCup, tours: onOpenArenaTours }} />}

      {earlyStoryBoard && <ClubBoard state={state} ru={ru} t={t} onOpenChapter={onOpenChapter} entryHook />}

      {!notebook && crownMasteryPanel}
      {livingWorld && (state.cleared === FRONTIERS.length
        ? <AfterCrown state={state} ru={ru} t={t} disabled={disabled} training={crownTraining}
            onPrepareRematch={onPrepareAfterCrownRematch} postCrownRivalPreparation={postCrownRivalPreparation} onOpenArenaCup={onOpenArenaCup}
            onOpenArenaTours={onOpenArenaTours} onOpenCollection={onOpenCollection} athlete={afterCrownAthlete} mastery={afterCrownMastery} prepared={afterCrownPrepared} series={afterCrownSeries} titleGear={afterCrownTitleGear} />
        : state.cleared >= 0 && state.cleared < FRONTIERS.length &&
          <details className="clubhouse-career-practice" data-testid="wx-career-club-goals">
            <summary><span>{sweepFollow?.progress
              ? t(`Club goal · ${sweepFollow.progress.value}/${sweepFollow.progress.max} pairs beaten`,
                `Цель клуба · обыграно пар ${sweepFollow.progress.value}/${sweepFollow.progress.max}`)
              : t('Optional club goals', 'Необязательные цели клуба')}</span><ChevronDown size={16} aria-hidden="true" /></summary>
            <SeasonCard state={state} ru={ru} t={t} onPreparePair={onPrepareWorldPair} disabled={disabled}
              followSweep={sweepFollow?.toggle} following={Boolean(sweepFollow?.progress)} />
          </details>)}

      {crownSeries && crownSeriesVisible &&
        <CrownClubSeries state={state} controls={crownSeries} ru={ru} t={t} busy={disabled} terminalLive={postCrownRivalPreparation} />}
  </>;
  const story8 = <>
      {living && clubhouse && !premiumCareer && <CareerDisclosure enabled={compactCareer} id="seasons" label={t('Career seasons','Сезоны карьеры')}><LivingCareerLadder clubMap state={state} ru={ru} t={t} chronicle={seasonChronicle} onOpenChapter={onOpenChapter}
        learnedTechnique={learnedTechnique}
        intent={intent} disabled={disabled} onOpenMatchday={onOpenMatchday} onResumeOrdinaryLive={onResumeOrdinaryLive}
        onReviewTechnique={disabled || state.draft || state.tour?.active ? undefined : onReviewTechnique} /></CareerDisclosure>}
      {careerLife && <details className="clubhouse-career-practice lc-career-details" data-testid="lc-career-details">
        <summary><span>{notebook?'Athlete story & milestones':t('Athlete story & records', 'История спортсмена и рекорды')}</span><ChevronDown size={16} aria-hidden="true" /></summary>
        <AthleteCareerCard state={state} name={athleteName ?? state.athlete.athleteName} ru={ru} t={t}
          disabled={disabled || Boolean(state.draft) || Boolean(state.tour?.active)}
          onPrepare={prepareCareerJourney} />
        <LegacyPaths state={state} ru={ru} t={t} disabled={disabled || Boolean(state.draft) || Boolean(state.tour?.active)}
          canPrepare={(name: string) => Boolean(rematchSelection(state, { rival: name }, true))} onPrepare={onPrepareAfterCrownRematch} />
      </details>}
  </>;
  const plans = <>
      {livingWorld && partnershipControls && <PartnershipPursuit state={state} t={t} controls={partnershipControls} />}
      {clubhouse && living && !disabled && onPlanClubSet &&
        <ClubSetPlanning notebook={notebook} state={state} ru={ru} t={t} onChoose={onPlanClubSet} postCrownLive={postCrownLive} />}
  </>;
  const around = <>
      {clubhouseWorld ? (
        <section className="clubhouse-career-world" aria-label={t('Clubhouse world', 'Мир клуба')} data-testid="wx-career-world">
          <header className="clubhouse-career-world-heading">
            <h3>{t('Around the club', 'Вокруг клуба')}</h3>
          </header>
          {universe}
          {story}
          {schoolPractice && <details className="clubhouse-career-practice" data-testid="wx-career-school-practice">
            <summary><span>{t('School practice and local notes', 'Школьные тренировки и заметки')}</span><ChevronDown size={16} aria-hidden="true" /></summary>
            {schoolPractice}
          </details>}
        </section>
      ) : universe}
      {livingV05 && !seasonChronicle && <HonorShelf state={state} ru={ru} t={t} onOpen={onOpenChapter} arenaJournal={clubhouse} />}
      {!clubhouseWorld && schoolPractice}
  </>;
  const circle = <>
      {livingWorld && !earlyStoryBoard && <CareerDisclosure enabled={compactCareer} id="club-board" label={t('Club board','Доска клуба')}><ClubBoard state={state} ru={ru} t={t} onOpenChapter={onOpenChapter} /></CareerDisclosure>}
      {living && !clubhouse && <LivingCareerLadder state={state} ru={ru} t={t} chronicle={seasonChronicle} onOpenChapter={onOpenChapter}
        learnedTechnique={learnedTechnique}
        onReviewTechnique={disabled || state.draft || state.tour?.active ? undefined : onReviewTechnique} />}
      {livingWorld && <CareerDisclosure enabled={compactCareer} id="rivals" label={t('Circuit rivals','Соперники круга')} focusEvent="lw-focus-pair"><WorldBook state={state} ru={ru} t={t} onOpenChapter={onOpenChapter}
        onPreparePair={onPrepareWorldPair} postCrownRivalPreparation={postCrownRivalPreparation} nextIntent={earnedArrivalIntent} liveTitleRecord={liveTitleRecord} latestCareerLiveRecord={liveRecord} disabled={disabled} showSeason={false}
        mentorInvitations={careerEvolution} mentorDisciplines={mentorDisciplines} crownMentorChoices={crownMentorChoices} schoolDrills={schoolDrills}
        exhibitSearch={rivalExhibition?.search} exhibitHost={rivalExhibition?.hostname} exhibitSide={rivalExhibition?.sideEnabled} onExhibition={rivalExhibition?.open} /></CareerDisclosure>}

  </>;
  const recorded = state.last?.match;
  const lastLive = liveRecord?.setup.seq === state.matchSeq ? liveRecord : undefined;
  // Never label an older replay with the newer canonical set's opponent or score.
  // If this is the only available record, retain access under its real sequence.
  const replayRecord = notebook ? lastLive ?? (!recorded ? liveRecord : undefined) : liveRecord;
  const replaySeq = notebook ? replayRecord?.setup.seq ?? state.matchSeq : state.matchSeq;
  const opponent = replayRecord?.setup.rivalName ?? recorded?.opponentName;
  const score = replayRecord?.outcome.finalScore ?? recorded?.finalScore;
  const replayKey = `${replaySeq}:${replayRecord?.matchId ?? 'canonical'}:${reviewCurrentLive}:${lang}`;
  const [archiveReplayOpen,setArchiveReplayOpen] = useState<string>();
  const replayContent = <LastSetReplay key={replayKey}
    pointReview={reviewCurrentLive} live={replayRecord} canonical={recorded} t={t}
    openedByPlayer={notebook ? archiveReplayOpen === replayKey : undefined} />;
  const replay = playtest && !state.draft && (notebook ? replayRecord || recorded : liveRecord || state.last) && (notebook
    ? <details key={replayKey} className="x2-details cn-record-replay" data-testid="cm-career-disclosure-last-set"
      onToggle={event=>setArchiveReplayOpen(event.currentTarget.open ? replayKey : undefined)}>
      <summary>{opponent&&score?<><span className="cn-record-opponent"><X3PairArt name={opponent} /></span><span className="cn-record-score"><small>{score.gamesPlayer>score.gamesOpponent?'Won':score.gamesPlayer<score.gamesOpponent?'Lost':'Last recorded set'} · Set {replaySeq}</small><strong>{opponent} <b>{score.gamesPlayer}–{score.gamesOpponent}</b></strong><small><Play size={12} aria-hidden="true"/> {canReviewOrdinaryLivePoint(replayRecord,Boolean(reviewCurrentLive))?'Review points':'Replay score'}</small></span></>:<span>Last recorded set</span>}<ChevronDown size={16} aria-hidden="true"/></summary>
      <div className="x2-details-body">{replayContent}</div>
    </details>
    : <CareerDisclosure enabled={compactCareer} id="last-set" label={t('Last set · replay','Последний сет · повтор')}>{replayContent}</CareerDisclosure>);
  const deskTools = <>
      {!living && <section className="x2-road" data-testid="wx-trophy-ladder" aria-label={t('Career stages', 'Этапы карьеры')}>
        {FRONTIERS.map((f, i) => {
          const won = i < state.cleared;
          const now = i === state.cleared;
          return (
            <div key={f.name} className={`x2-stop ${won ? 'is-won' : now ? 'is-now' : 'is-locked'}`} data-testid={`wx-stage-${i}`}>
              <span className="x2-stop-dot" aria-hidden="true">{playtest && i === 0 && f.name === 'Frontier 1 · Municipal Club'
                ? <img src={DUET_CLUB_EMBLEMS[0]} alt="" width={32} height={32} />
                : playtest && i > 0 && (won || now) && DUET_CLUB_EMBLEMS[i]
                ? <CareerArtImg src={DUET_CLUB_EMBLEMS[i]} alt="" width={32} height={32} fallback={won ? <Trophy size={16} /> : i + 1} />
                : won ? <Trophy size={16} /> : now ? i + 1 : <Lock size={14} />}</span>
              <div className={now && !playtest ? 'x2-card' : ''} style={now && !playtest ? { padding: 12 } : { paddingTop: 6 }}>
                <span className="x2-eyebrow">{stageLabel(i, t)} · {won ? t('title won', 'титул взят') : now ? t('in progress', 'идёт') : t('locked', 'закрыт')}</span>
                <strong className="x2-h3" style={{ display: 'block', marginTop: 2 }}>{venueName(f.name, ru)}</strong>
                {now && !playtest && (
                  <>
                    <div className="x2-split" style={{ marginTop: 8 }}>
                      <span className="x2-muted">
                        {progress.ready
                          ? t('Title set is open', 'Титульный сет открыт')
                          : t(`Club wins to the title set: ${progress.wins}/${progress.needed}`, `Победы до титульного сета: ${progress.wins}/${progress.needed}`)}
                      </span>
                      <div className="x2-progress-pips" aria-hidden="true">
                        {Array.from({ length: progress.needed }, (_, k) => <span key={k} className={k < progress.wins || progress.ready ? 'is-on' : ''} />)}
                      </div>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6, marginTop: 10 }}>
                      {[...pairsOf(state, f.index), f.champion].map((r, k) => (
                        <div key={r.name} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                          {isX3 ? (
                            <X3PairArt name={r.name} style={styleTail(r.style, ru)} variant="chip" />
                          ) : (
                            <PairArt name={r.name} style={styleTail(r.style, ru)} />
                          )}
                          <span className="x2-small" style={{ color: k === 2 ? 'var(--x2-gold)' : undefined }}>{r.name}</span>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </section>}

      <CareerDisclosure enabled={compactCareer&&!state.tour?.active} id="arena" label={t('Arena cups','Кубки арены')}><section className="x2-card" data-testid="wx-arena-medals">
        <span className="x2-eyebrow">{t('Arena cups', 'Кубки арены')}{onOpenArenaCup && !careerWorldPage() && t(' · Quick Result', ' · Быстрый результат')}</span>
        <div className="x2-medals">
          {DELTA_ARENA_EVENTS.map(ev => {
            const won = Boolean(state.arenaMedals?.includes(ev));
            const mastered = personalArenaShelf && won && Boolean(state.arenaMastery?.includes(ev));
            const optionalMastery = canOfferCupObjective && won && !mastered;
            const content = <>
                {playtest && won
                  ? <CareerArtImg src={DUET_CUP_MEDALS[ev]} alt="" width={34} height={34} fallback={<Award size={18} aria-hidden="true" />} />
                  : <Award size={18} aria-hidden="true" />}
                <span>{ARENA_NAMES[lang][ev]}</span>
                {won && <Check size={12} aria-hidden="true" />}
                {playtest && won && <b>{t('Won', 'Взят')}</b>}
                {mastered && <small className="x2-medal-mark" data-testid={`wx-cup-mastery-${ev}`}>
                  {t('Objective earned', 'Цель выполнена')}
                </small>}
                {optionalMastery && <small className="x2-medal-mark" data-testid={`wx-cup-optional-${ev}`}>
                  {t('Optional objective', 'Необязательная цель')}
                </small>}
            </>;
            const className = `x2-medal ${won ? 'is-won' : ''}`;
            return onOpenArenaCup ? <button type="button" key={ev} className={`${className} x2-medal-action`}
              data-testid={`wx-career-cup-${ev}`} onClick={click => onOpenArenaCup(ev, click.detail === 0)}>{content}</button>
              : <div key={ev} className={className}>{content}</div>;
          })}
        </div>
        {canOfferCupObjective && DELTA_ARENA_EVENTS.some(event =>
          state.arenaMedals?.includes(event) && !state.arenaMastery?.includes(event)) && (
          <p className="x2-small" data-testid="wx-optional-cup-objective">
            {t('Replay a cup you’ve won to try its sporting objective. It’s optional; your medal stays yours.',
              'Повторите выигранный кубок, чтобы выполнить его игровую цель. Это необязательно, медаль останется у вас.')}
          </p>
        )}
        {deltaTourUnlocked(state) && tours && (
          <p className="x2-small x2-num">
            {eliteTours && (eliteTours.styles > 0 || eliteTours.mastery > 0)
              ? t('Regular tours completed', 'Пройдено обычных туров') : t('Tours completed', 'Пройдено туров')}: {t('styles', 'стили')} {tours.styles ?? 0} · {t('mastery', 'мастерство')} {tours.mastery ?? 0}
          </p>
        )}
        {eliteTours && (eliteTours.styles > 0 || eliteTours.mastery > 0) && (
          <p className="x2-small x2-num" data-testid="wx-career-elite-tour-record">
            {t('Elite tours completed', 'Пройдено элитных туров')}: {t('styles', 'стили')} {eliteTours.styles} · {t('mastery', 'мастерство')} {eliteTours.mastery}
          </p>
        )}
        {personalArenaShelf && deltaTourUnlocked(state) && typeof location !== 'undefined' &&
          completedTourJournalEnabled(location.search) && <CompletedTourJournal tour={state.tour} lang={lang} t={t} />}
        {seasonChronicle && <StoryLink state={state} ru={ru} chapter={arenaEpilogueChapter(state)} onOpen={onOpenChapter}
          testId="living5-story-arena-epilogue" />}
      </section></CareerDisclosure>

      <details className="x2-details" data-testid="wx-sponsor-panel" open={!courtNoir && bank > 0}>
        <summary>
          <span><Coins size={14} aria-hidden="true" style={{ verticalAlign: -2, marginRight: 6 }} />{t('Sponsor', 'Спонсор')} · <span className="x2-num">{formatCashCents(rate)}/{t('h', 'ч')}</span></span>
          <ChevronDown size={16} aria-hidden="true" />
        </summary>
        <div className="x2-details-body">
          {playtest && legacies && <p className="x2-small" data-testid="wx-sponsor-away">
            {!rate ? t('Win your first set to start earning sponsor Cash.', 'Выиграйте первый сет, чтобы получать деньги от спонсора.')
              : t(`Sponsor Cash builds up while away, up to ${DELTA_CAP_MS / 3600000} h in the bank.`,
                `Деньги от спонсора копятся без вас, но не больше чем за ${DELTA_CAP_MS / 3600000} ч.`)}
          </p>}
          {pilotInc&&<p className="x2-small" data-testid="wx-sponsor-pilot">
            {t(`Sponsor and audience share one 8-hour bank. Audience ${formatCashCents(audienceCentsH(pilotInc))}/h.`,`Спонсор и аудитория используют общий банк на 8 часов. Аудитория ${formatCashCents(audienceCentsH(pilotInc))}/ч.`)}
          </p>}
          <div className="x2-meter is-gold"><span style={{ width: `${cap ? Math.min(100, (bank / cap) * 100) : 0}%` }} /></div>
          <div className="x2-split">
            <span className="x2-muted x2-num">{formatCashCents(bank)} / {formatCashCents(cap)}</span>
            <button type="button" className="x2-btn is-small is-gold" data-testid="wx-collect-bank" disabled={disabled || bank <= 0} onClick={onCollectBank}>
              {t('Collect', 'Забрать')}
            </button>
          </div>
        </div>
      </details>

      <details className="x2-details" data-testid="wx-study-panel">
        <summary>
          <span><Film size={14} aria-hidden="true" style={{ verticalAlign: -2, marginRight: 6 }} />{truthUi ? t('Study session', 'Теория') : t('Film study', 'Разбор матчей')}{state.study ? ` · ${Math.ceil(state.study.remainingMs / 1000)}s` : ''}</span>
          <ChevronDown size={16} aria-hidden="true" />
        </summary>
        <div className="x2-details-body">
          {playtest && <p className="x2-small">{truthUi ? t('Earn Career XP through timed study, without replaying matches. Home upgrades add up to 4 more Career XP to future sessions.',
            'Занятие на время даёт XP карьеры без повтора матча. Улучшение жилья добавляет до 4 XP карьеры к новым занятиям.')
            : t('Each home upgrade adds 4 XP to future Film Study sessions only. A session already started keeps its original XP.',
            'Каждое улучшение жилья даёт +4 XP только за будущие разборы матчей. Награда уже начатого разбора не меняется.')}</p>}
          {state.study ? (
            <div className="x2-split">
              <span className="x2-muted">{state.study.paused ? t('Paused', 'Пауза') : truthUi ? t('Studying', 'Идёт занятие') : t('Studying', 'Идёт разбор')} · {truthUi ? t(`up to +${state.study.xp} Career XP`, `до +${state.study.xp} XP карьеры`) : `+${state.study.xp} XP`}</span>
              <div className="x2-row">
                <button type="button" className="x2-btn is-small" data-testid="wx-study-pause" disabled={disabled} onClick={onPauseStudy}>
                  {state.study.paused ? <Play size={13} aria-hidden="true" /> : <Pause size={13} aria-hidden="true" />}
                  {state.study.paused ? t('Resume', 'Дальше') : t('Pause', 'Пауза')}
                </button>
                <button type="button" className="x2-btn is-small is-quiet" data-testid="wx-study-cancel" disabled={disabled} onClick={onCancelStudy} aria-label={truthUi ? t('Stop study', 'Остановить занятие') : t('Stop study', 'Остановить разбор')}>
                  <X size={13} aria-hidden="true" />
                </button>
              </div>
            </div>
          ) : (
            <div className="x2-split">
              <span className="x2-muted" data-testid={truthUi ? 'wx-study-value' : undefined}>{study
                ? t(`${Math.ceil(study.remainingMs / 1000)}s · up to +${study.xp} Career XP`, `${Math.ceil(study.remainingMs / 1000)} с · до +${study.xp} XP карьеры`)
                : truthUi ? t('Study reward unavailable.', 'Награда за занятие недоступна.') : t('Review recent points for XP.', 'Разбор розыгрышей даёт XP.')}</span>
              <button type="button" className="x2-btn is-small" data-testid="wx-study-start" disabled={disabled || Boolean(state.draft)} onClick={onStartStudy}>
                {t('Start', 'Начать')}
              </button>
            </div>
          )}
        </div>
      </details>

      {!(clubhouseWorld && story) && ((living ? story : undefined) ?? <details className="x2-details" data-testid="wx-journal-panel" open={unread}>
        <summary>
          <span><BookOpen size={14} aria-hidden="true" style={{ verticalAlign: -2, marginRight: 6 }} />{t('Journal', 'Дневник')} · {chapters.length}/{DELTA_CHAPTERS.length}{unread ? ` · ${t('new', 'новое')}` : ''}</span>
          <ChevronDown size={16} aria-hidden="true" />
        </summary>
        <div className="x2-details-body x2-journal">
          {chapters.slice().reverse().map((ch, idx) => (
            <article key={ch.title}>
              <strong>{chapters.length - idx}. {ru ? ch.ruTitle : ch.title}</strong>
              <p>{ru ? ch.ruText : ch.text}</p>
            </article>
          ))}
          {unread && (
            <button type="button" className="x2-btn is-small" data-testid="wx-journal-mark-read" disabled={disabled} onClick={onDismissChapter}>
              {t('Mark as read', 'Прочитано')}
            </button>
          )}
        </div>
      </details>)}

      {/* Career World keeps its settings one tap from every screen. */}
      {!worldPanel && <details className="x2-details" data-testid="wx-settings-panel">
        <summary>
          {t('Settings', 'Настройки')}
          <ChevronDown size={16} aria-hidden="true" />
        </summary>
        <div className="x2-details-body">
          <div className="x2-row">
            <button type="button" className="x2-btn is-small" data-testid="wx-settings-audio" onClick={onToggleMute}>
              {muted ? <VolumeX size={14} aria-hidden="true" /> : <Volume2 size={14} aria-hidden="true" />}
              {muted ? t('Sound off', 'Звук выкл.') : t('Sound on', 'Звук вкл.')}
            </button>
            {!playtest && <a className="x2-btn is-small is-quiet" href={ru ? '/career/live?lang=ru' : '/career/live'}>{t('Classic view', 'Классический вид')}</a>}
          </div>
        </div>
      </details>}
  </>;
  const desk = <>{replay}{deskTools}</>;
  const wall = <>
      <RivalryWall state={state} t={t} ru={ru} />
  </>;
  const tour = state.tour?.active;
  const tourNext = tour && activeTourBrief(state, intent?.arenaEvent)?.next;
  const masteryFocus = !current && !tour && !state.draft && !disabled && crownMasteryPanel && afterCrownMastery?.act ? afterCrownMastery : undefined;
  const masteryStart = masteryFocus?.id === 'mastery:start';
  const masteryPair = masteryFocus && !masteryStart ? CROWN_SERIES_RIVALS.find(name=>masteryFocus.id==='mastery:'+name) : undefined;
  const bookFold = (label: string, content: ReactNode, Icon: LucideIcon, art?: string) =>
    <details className="cn-folio-fold cn-folio-tool"><summary>{art?<img className="cn-folio-art" src={art} alt="" width={36} height={36} loading="lazy" decoding="async"/>:<Icon size={19} aria-hidden="true"/>}<span>{label}</span></summary>{content}</details>;
  // Show a title only when the career actually owns it. Old saves may know
  // that a club title was earned but not the match/date, so never invent either.
  const world=pilotInc?.world, latest=world?.titles.at(-1), titleId=latest?.[0]??(state.cleared>0?`club-${Math.min(state.cleared,FRONTIERS.length)-1}`:undefined), trophy=titleId&&titleArt(titleId);
  const recordFront = <header className="cn-record-lead" data-testid="cn-career-record-line">
    {titleId?<div className="cn-record-title" data-testid="cn-record-title">
      <i>{trophy?<img src={trophy} alt="" width={72} height={72} decoding="async" loading="lazy"/>:<Trophy size={52} aria-hidden="true"/>}</i>
      <div><small>{latest?(titleId.startsWith('club-')?'Latest recorded title':'Latest earned milestone'):'Club title earned'}</small><strong>{titleName(titleId)[0].replace(': club title','')}</strong>{latest&&world&&<><span>{rivalShown(latest[2])} <b>{latest[3]}–{latest[4]}</b></span><small>{setLabel(world, latest[1],false)}</small></>}</div>
    </div>:<strong>{state.matchSeq===0?'First set ahead':'Your match record'}</strong>}
    <dl className="cn-record-summary" data-testid="cn-record-summary">
      <div><dt>Sets played</dt><dd>{state.matchSeq}</dd></div>
      <div><dt>Won–lost</dt><dd>{state.wins}–{Math.max(0,state.matchSeq-state.wins)}</dd></div>
      <div><dt>Club titles</dt><dd>{state.cleared}/{FRONTIERS.length}</dd></div>
    </dl>
  </header>;
  const venueArt = notebook && current ? duetMatchdayBackdrop(current.index, true) : null, crown = !current&&world?crownCall(state,world):undefined;
  const actualCircuitIntent = earnedArrivalIntent === undefined ? intent : earnedArrivalIntent;
  const callBeforeTour = Boolean(tour && !state.draft && crown?.wait===0 && actualCircuitIntent?.call?.id===crown.pair.id && !actualCircuitIntent?.list && !actualCircuitIntent?.arenaEvent && !actualCircuitIntent?.champion);
  const circuitAction = goalFirst && current && progress.ready && !disabled && onPrepareWorldPair ? <button type="button" className="cn-circuit-primary" data-testid="cn-circuit-prepare-title" onClick={e => onPrepareWorldPair({kind:'title'}, e.detail === 0)}>Prepare title set</button>:(!tour&&goalFirst||callBeforeTour)&&!disabled&&onOpenMatchday?<button type="button" className="cn-circuit-primary" data-testid="cn-circuit-matchday" onClick={e=>onOpenMatchday(e.detail===0)}>Open Matchday</button>:null;
  const pairFront = (!tour||callBeforeTour) && !current && crown && world ? <CrownLead call={crown} world={world} state={state} actual={callBeforeTour ? actualCircuitIntent : intent} ground={crown.wait ? undefined : groundOf(state,{call:crown.pair.id})} list={crown.wait ? listDue(state,world!) : undefined}>{circuitAction}{callBeforeTour && tour && <div className="cn-crown-road" data-testid="cn-circuit-tour-also"><Trophy size={26} aria-hidden="true"/><span><small>{tour.format==='mastery'?'Mastery':'Styles'} tour also active</small><b>{tour.rounds.length}/{DELTA_ARENA_EVENTS.length}</b></span></div>}</CrownLead> : <header className="cn-folio-lead" data-testid="cn-career-circuit-line" style={venueArt ? {
    backgroundImage: `linear-gradient(90deg,#11241ef2 0%,#11241ed6 54%,#11241e80),url("${venueArt}")`,
    backgroundPosition: 'center', backgroundSize: 'cover' } : undefined}>
    <small>{tour ? 'Tour in progress' : current ? 'Club circuit' : arenaCopy('After the Crown')}</small>
    <strong>{tour ? `${tour.elite ? 'Elite ' : ''}${tour.format === 'mastery' ? 'Mastery' : 'Styles'} tour` : current ? venueName(current.name,false) : 'Four club titles earned'}</strong>
    {tour?<div className="cn-tour-glance" data-testid="cn-tour-glance"><span>{tour.rounds.length}/{DELTA_ARENA_EVENTS.length} rounds won</span><progress max={DELTA_ARENA_EVENTS.length} value={Math.min(tour.rounds.length,DELTA_ARENA_EVENTS.length)} aria-label="Tour rounds won"/>{tourNext&&<span className="cn-circuit-caller" data-testid="cn-tour-next"><X3PairArt name={tourNext.rival}/><span><small>Eligible next round · {ARENA_NAMES.en[tourNext.event]}</small><strong>{tourNext.rival}</strong></span></span>}</div>:current?<div className="cn-circuit-progress" data-testid="cn-circuit-progress"><span className="cn-circuit-caller" data-testid="cn-circuit-title-pair"><X3PairArt name={current.champion.name}/><span><small>Club title opponent</small><strong>{current.champion.name}</strong></span></span><span>{progress.ready?'Title set open':`${progress.wins}/${progress.needed} qualifying wins`}</span><progress max={Math.max(1,progress.needed)} value={Math.min(progress.needed,progress.wins)} aria-label="Club title qualification"/>{!progress.ready&&intent&&!intent.champion&&!intent.arenaEvent&&!state.draft&&<span className="cn-circuit-next" data-testid="cn-circuit-next">Next scheduled pair · <b>{intent.rivalName}</b></span>}</div>:<span>{arenaCopy('Defend your Crown and earn Arena medals.')}</span>}
    {circuitAction}
    {tour && !disabled && onOpenMatchday && <button type="button" className="cn-circuit-primary" data-testid="cn-circuit-tour" onClick={e => onOpenMatchday(e.detail === 0)}>Continue tour</button>}
  </header>;
  return (
    <div ref={route} className={playtest ? 'x2-enter x6 x7-career' : 'x2-enter'} style={{ display: 'flex', flexDirection: 'column', gap: 12 }} data-testid="wx-career-hub" data-premium-career={premiumCareer || undefined}>

      {!premiumCareer && livingWorld && <TitleMomentCard state={state} ru={ru} t={t} onOpenChapter={onOpenChapter}
        liveRecord={liveTitleRecord}
        nextIntent={earnedArrivalIntent} onPrepare={disabled ? undefined : onPrepareWorldPair} />}
      {worldPanel ? <>
        {worldPanel([
          ...(ranked ? [{ id: 'ranked', label: t('Ranked', 'Рейтинг'), icon: Trophy, panel: <div className="cw-rows" data-testid="pv-career-competitions">{ranked}</div> }] : []),
          ...(pairsOpen ? [{ id: 'pairs', label: t('Pairs', 'Пары'), icon: Swords, panel: <div className="cw-rows" data-testid="cw-career-pairs"> {notebook ? <div className="cn-folio cn-folio-circuit">
          {pairFront}
          {world&&<ListShelf state={state} world={world}/>}
          {masteryFocus&&<section className="cn-mastery-focus" data-testid="cn-crown-mastery-focus">
            <small>Optional · Live challenge</small>
            <div className="cn-mastery-glance" data-both={masteryStart||undefined}><span className="cn-mastery-art" aria-hidden="true">{masteryPair?<X3PairArt name={masteryPair}/>:CROWN_SERIES_RIVALS.map(name=><X3PairArt key={name} name={name}/>)}</span><span><strong>{masteryFocus.title}</strong><small>{masteryFocus.detail}</small></span></div>
            <button type="button" className="x2-btn" data-testid="cn-crown-mastery-action" onClick={e=>masteryFocus.act?.(e.detail===0)}>{masteryStart?'Start challenge':masteryFocus.label}</button>
          </section>}
          {progress.ready||!current?bookFold(current?'Other rivals':'Choose opponents',plans,Swords):plans}
          {journeyPanel&&bookFold('Athlete journey',journeyPanel,Target)}
          {crownMasteryPanel && bookFold(tour?arenaCopy('Crown Mastery · after tour'):masteryFocus?arenaCopy('Crown Mastery details'):arenaCopy('Crown Mastery'),crownMasteryPanel,Trophy)}
          {goalFirst && bookFold('Club map & titles', <>{header}{titleMoment}</>,Flag)}
          {bookFold(state.cleared >= FRONTIERS.length ? arenaCopy('Post-Crown challenges') : 'Club goals & conversations',tasks,Target)}
          {bookFold('Rivalries & scouting',<>{circle}{wall}</>,UsersRound)}
        </div> : <>{goalFirst && header}{titleMoment}{journeyPanel}{tasks}{plans}{circle}{wall}</>}</div> }] : []),
          { id: 'archive', label: t('Records', 'Архив'), icon: Archive, panel: <div className="cw-rows" data-testid="cw-career-archive">{notebook ? <div className="cn-folio cn-folio-archive">{recordFront}{replay}{story8}{records}{bookFold('Club journal & school',around,GraduationCap,awardArt('lessons'))}{bookFold('Arena, sponsors & study',deskTools,Award,awardArt('arena'))}</div> : <>{records}{story8}{around}{desk}</>}</div> },
        ])}
      </> : <>{header}{records}{titleMoment}{tasks}{story8}{plans}{around}{circle}{desk}{wall}</>}
    </div>
  );
}
