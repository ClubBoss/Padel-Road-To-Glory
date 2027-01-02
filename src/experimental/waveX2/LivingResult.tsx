import { alphaTest } from '../careerWorld/alphaTest';
import { arenaCopy } from '../careerWorld/alphaArenaLabels';
import { RatingResult } from '../careerWorld/ratingView';
import { RoadResult, onRoad, roadStep, useRoad } from '../careerWorld/roadView';
import { alphaRoad, AlphaResultGate } from '../careerWorld/AlphaGuide';
import { firstSetContribution } from '../careerWorld/resultRecognition';
import { taskPPForSet } from '../careerWorld/taskPPTest';
import { PadelBallIcon } from '../careerWorld/PadelBallIcon';
import '../careerWorld/screensPolish.css';
import { contractChallenge } from './careerChallenge';
import { firstChampionDoors } from './firstChampionDoors';
import { NextClubCard, ResultRoad } from '../careerWorld/ClubRoad';
import { clubRoad, nextClub } from '../careerWorld/roadToTitle';
import { settledFact } from '../careerWorld/model';
import { MatchDisclosure, revealMatchDetail } from './MatchDisclosure';
import { outcomeWord } from '../careerWorld/scouting';
import { matchFormat } from '../livePractice/courtLaw';
import { planWord } from '../careerWorld/planNames';
import type { CareerGoals } from '../careerWorld/ambition';
import type { HorizonGoal } from './careerHorizonPlan';
import { DivisionLine, RankGain, TitleArt, ResultAmbition, ResultWorld } from '../careerWorld/CareerWorld';
import { ResultTasks, TaskChip } from '../careerWorld/TaskViews';
import type { PrimaryAxisId } from '../../core/types';
import { readLoss, type Advice, type Fix } from '../careerWorld/coach';
import { ResultReputation } from '../careerReputation/ReputationCard';
import { careerWorldPage } from '../careerWorld/flag';
import { opening } from '../careerWorld/opening';
import { unifiedPremiumSignature } from '../careerReputation/flag';
import type { IncState } from '../incrementalV02/state';
import { diagnosisOf } from '../careerWorld/matchDiagnosis';
import { WatchRally } from '../matchHighlights/WatchRally';
import { usePremiumVisualPilot } from '../premiumVisualPilot/flag';
import { admittedClubOrdinaryPair, nextClubRevisit, type ClubRevisitProgress } from '../road8/clubRevisit';
import { resultCaseOpportunity } from './resultCaseOpportunity';
import { pilotRewardForSet } from '../economyPilot/rewards';
import { premiumSport4Enabled } from '../longTerm/flag';
import { road7ExperienceEnabled } from '../road7Experience/road7Flag';
import { CollectionItemArt } from './CollectionItemIdentity';
import { ResultCounterPreparation, counterPracticeNotice, type CounterPracticeProjection, type CounterPracticeOffer } from './ResultCounterPreparation';
import { unifiedAlphaEnabled } from '../athleteMastery9/techniqueMasteryFlag';
import { ChestRevealStage } from '../rewardExperience/ChestRevealStage';
import { ResultHeroSpotlight } from '../artDirection/ClubhouseStageArt';
import { unifiedAlphaVisualWorldEnabled, visualWorldClubTrophy } from '../visualWorld/visualWorldAssets';
import { HeroFace } from '../heroLook/HeroFace';
import { EQUIPMENT_MASTERY_THRESHOLDS, MASTERY_ROMAN, masteryDuplicateOutcome } from '../bplus/equipmentMastery';
import { careerResultReaction } from './careerResultReaction';
import { AthleteKitAccent } from './AthleteKitAccent';
import type { AthleteKitColor } from './athleteDisplayName';
import type { PartnerWarmupRole } from '../livePractice/partnerWarmup';
import { OwnWarmupDialog } from './OwnWarmupDialog';
import { stageSetup } from '../livePractice/careerSetup';
import { physicalBuildsV1 } from '../livePractice/physicalV1';
import type { MatchPlan } from '../../core/match/rallyTrace';
import { PLAN_LABELS } from './LivingPlans';
import { TrialResultDecision, type TrialResultControls } from './TrialResultDecision';
import { athleteThresholds, availableSp, hasLongAthlete, nextAthleteXp, thresholds, type RpgState } from '../../lib/legacies/progression';
import { AthleteCadenceMeter } from './AthleteCadenceMeter';
import { arenaCupWinGoal } from './livingCareerProgress';
import { Fragment } from 'react';
import { ListPlus, ArrowRight, Award, Check, ChevronDown, Coins, Dumbbell, Home, Map, RotateCcw, Shield, Sparkles, Trophy, Zap } from 'lucide-react';
import { useCallback, useId, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { PARTNERS_CATALOG } from '../../content/catalogs/gameCatalog';
import { partnerPortrait } from './PlaytestKit';
import { formatResultCash } from './resultNumbers';
import { archiveModelName } from '../bplus/archiveLabels';
import { archiveModel, archiveTier, type ArchiveCase } from '../bplus/archive';
import { continuousCourtPresentationEnabled, wave1CourtReadabilityEnabled } from '../livePractice/courtFeel';
import type { VerifiedLivePpBlock } from '../liveSettlement/candidateSave';
import type { LiveMatchRecord } from '../liveSettlement/record';
import { setSportFacts } from './setSportFacts';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { isClubPair } from '../liveSettlement/threePairRoster';
import { DELTA_ARENA_EVENTS, winPrize, type DeltaState } from '../w19/deltaEngine';
import { nextFormat } from '../careerWorld/scouting';
import type { WaveXRewardInfo } from '../waveX/WaveXCareerView';
import { CareerArtImg } from '../duetVisualExcellence/CareerArtImg';
import { DUET_CLUB_EMBLEMS, DUET_CUP_MEDALS } from '../duetVisualExcellence/careerArt';
import { X3PairArt } from '../waveX3/X3PairArt';
import { CourtContactReview } from '../waveX3/CourtContactReview';
import { RankedEntryActions } from '../longTerm/RankedEntryActions';
import { rankedEntryLabel } from '../longTerm/rankedEntryPreparation';
import type { RankedCupPreparation } from '../longTerm/rankedCupFollowup';
import { canReviewOrdinaryLivePoint, canReviewRankedLivePoint, reviewClubLiveSet } from '../waveX3/LastSetReplay';
import { exactPostCrownLiveResult } from './rematchPreparation';
import { canReadPostCrownTacticalReview, type LateTacticalFacts, type PostCrownTacticalActions } from './postCrownTacticalReview';
import { canReviewTitleFinalLivePoint } from '../livePractice/titleFinalCourt';
import { setSportingDebriefLines, pointLossLesson } from '../livePractice/liveMatchReadout';
import { ReceiptDraws } from './GearDecision';
import { ReceiptOutfitFitting } from './ReceiptCollectionPath';
import { resultPpGain, setOutcome } from './economyCopy';
import { arenaObjectiveReceipt, arenaResultContinuation } from './arenaObjectivePresentation';
import { arenaResultRecognition, firstDefeatNote } from './livingResultNote';
import type { ResultTrainerInvestment } from './resultTrainerInvestment';
import { compareToEquipped } from './gearCompare';
import { receiptAction } from './resultReceipt';
import { needsSharedReceiptScroll } from './receiptAccess';
import { ARENA_NAMES, AXIS, earnedCaseForLastSet, firstWinCaseGoal, matchIntent, venueName, type NextMatch, type T } from './waveX2Model';
import { livingDestination } from './livingCareerProgress';
import './livingResult.css';
import { ResultHistoryLine } from '../livingCareer8/CareerLife';
import { careerLifeEnabled, REACTION_ALIASES } from '../livingCareer8/lifeModel';
import { RivalVoice, rivalAccent } from '../careerWorld/RivalVoice';
import { creditedRivalOrdinal, rivalBreakthrough, rivalSetReaction } from '../careerWorld/rivalPresentation';
import { recordedSets } from '../livingWorld7/worldModel';
import { openSheet, Sheet } from '../careerWorld/Sheet';
import '../careerWorld/calm.css';
import '../careerWorld/courtNoirResult.css';
import { isGeneratedRivalId, rivalKey, worldIdOf } from '../careerWorld/rivalIdentity';

type ModelId = ArchiveCase['draws'][number]['id'];

interface LivingResultProps {
  courtNoir?: boolean;
  athleteDisplayName?: string;
  athleteKitColor?: AthleteKitColor;
  clubhouse?: boolean;
  cupAvailableAfterCrown?: boolean;
  premium2?: boolean;
  conciseLossResult?: boolean;
  state: DeltaState;
  reward: WaveXRewardInfo;
  liveRecord?: LiveMatchRecord;
  resultPP?: number;
  livePpBlock?: VerifiedLivePpBlock;
  rpgGain?: number;
  athleteRpg?: RpgState;
  keyboardSafe?: boolean;
  experience?: boolean;
  explainRewardSource?: boolean;
  preserveLossTraining?: boolean;
  newPoint?: boolean;
  freshReward?: boolean;
  canSpendDevelopmentPoint?: boolean;
  bankedWinDevelopmentRival?: string;
  firstGlassPractice?: {rival:string; prepare:()=>boolean};
  firstWinFreeTraining?: { rival: string; open: (keyboard: boolean) => void };
  trainerInvestment?: ResultTrainerInvestment & { rival: string; open: (keyboard: boolean) => void };
  onDevelopment?: () => void;
  onReviewCase?: (keyboard:boolean)=>void;
  t: T;
  ru: boolean;
  busy: boolean;
  equipping?: ModelId;
  equipFailed: boolean;
  problemText?: string;
  onEquip: (id: ModelId) => void;
  onViewGear: (id: ModelId) => void;
  onReviewUpgrade?: (id: ModelId, keyboard: boolean) => void;
  onRematch?: (keyboard: boolean) => void;
  crownLiveRematchReview?: boolean;
  onTrain: () => void;
  trialDecision?: TrialResultControls;
  postCrownTacticalReview?: PostCrownTacticalActions;
  /** Career Reputation TEST: the committed home block, read-only. */
  careerInc?: IncState;
  onReviewContract?: (keyboard:boolean)=>void;
  /** Career World TEST: the chosen build and the existing actions a defeat can point to. */ worldDirection?: readonly PrimaryAxisId[]; onWorldFix?: (fixes: readonly Fix[], keyboard: boolean) => void;
  /** Career World TEST: the steps of the current chapter. */ worldSteps?: ReactNode; /** Career World TEST: the case this set won is still closed; nothing here says what is inside. */ caseRow?: ReactNode;
  worldCareer?: CareerGoals; onWorldGoal?: (goal: HorizonGoal, keyboard: boolean) => void;
  lateJourneyOutcome?: {rival:string;opening:MatchPlan;score:string};
  crownMasteryProgress?: { total: number; open: (keyboard: boolean) => void };
  onReviewCrownSeries?: (keyboard:boolean)=>void;
  onReviewArena?: (keyboard:boolean)=>void;
  onReturnClubRevisit?: (keyboard:boolean)=>void;
  onChooseClubRevisit?: (keyboard:boolean)=>void;
  veteranProgress?: ClubRevisitProgress;
  onNextVeteran?: (keyboard:boolean)=>void;
  onVeteranRematch?: (keyboard:boolean)=>void;
  onCounterPreparation?: (plan: MatchPlan, keyboard:boolean)=>void;
  counterPractice?: CounterPracticeProjection;
  changeoverReview?: {rival: string; from: MatchPlan; to: MatchPlan; open: (keyboard: boolean) => void};
  liveLossSetupReview?: {rival: string; academy?: boolean; open: (keyboard: boolean) => void};
  liveWinSetupReview?: {rival: string; open: (keyboard: boolean) => void};
  quickControlReview?: {rival: string; succeeded: number; attempts: number; open: (keyboard: boolean) => void};
  onNext: (keyboard: boolean, titleObjective: boolean) => void;
  rankedEvent?: {format?:'cup';tier?:'open'|'regional'|'national'|'world';active:boolean;nextRival?:string;ordinal:number;place?:number;placement?:'semifinal'|'runner-up'|'champion';followup?:RankedCupPreparation;open:(keyboard:boolean)=>void};
  nextLive: boolean;
  nextIntent?: NextMatch | null;
  onHome: (keyboard: boolean) => void;
  story?: ReactNode;
  /** Optional career build step (careerBuild1), shown just before the story teaser. */
  buildStep?: ReactNode;
  clubGoalNote?: string;
}

/** Keep Result and its actions mounted; verification is read-only and only on request. */
function LateTacticalDetail({facts,actions,ru,t}: {
  facts: LateTacticalFacts; actions: PostCrownTacticalActions; ru:boolean; t:T;
}) {
  const plan=(id:MatchPlan)=>PLAN_LABELS[ru?'ru':'en'][id];
  const compareGlassKit = facts.athleteGlassReturns > 0 && actions.glassKitAvailable === true;
  const exchange = facts.rivalExchange;
  const returner = exchange && exchange.reply!=='unreturned'
    ? exchange.returner==='mateo' ? facts.partner : t('You', 'Вы') : undefined;
  const exchangeText = exchange ? exchange.shot==='pressure_lob'
    ? exchange.reply==='unreturned'
      ? t(`Point ${exchange.point}: The rivals’ lob reached your back glass and bounced twice before a return.`,
          `Очко ${exchange.point}: свеча соперников дошла до заднего стекла и дважды отскочила без ответа.`)
      : t(`Point ${exchange.point}: The rivals lobbed; back-glass return by ${returner}.`,
          `Очко ${exchange.point}: после свечи соперников мяч от заднего стекла вернул игрок: ${returner}.`)
    : exchange.reply==='unreturned'
      ? t(`Point ${exchange.point}: Their volley landed in your front half and bounced twice before a return.`,
          `Очко ${exchange.point}: удар соперников с лёта приземлился в передней половине вашей стороны и остался без ответа.`)
      : t(`Point ${exchange.point}: Their volley landed in your front half; return by ${returner}.`,
          `Очко ${exchange.point}: удар соперников с лёта в переднюю половину вашей стороны вернул игрок: ${returner}.`)
    : undefined;
  return <section data-testid="post-crown-tactical-detail">
    <strong>{t('Tactical review · this set', 'Тактический разбор · этот сет')}</strong>
    {(facts.openingPlan || facts.side || facts.racketProfile) && <p>
      {[
        facts.openingPlan ? t(`Opening: ${plan(facts.openingPlan)}`,`Начальный план: ${plan(facts.openingPlan)}`) : '',
        facts.changeoverPlan ? t(`Changeover: ${plan(facts.changeoverPlan)}`,`После смены: ${plan(facts.changeoverPlan)}`) : '',
        facts.side ? (facts.side==='left' ? t('Receive left','Приём слева') : t('Receive right','Приём справа')) : '',
        facts.racketProfile === 'power' ? t('Recorded racket tuning: Power','Настройка ракетки в сете: сила')
          : facts.racketProfile === 'control' ? t('Recorded racket tuning: Control','Настройка ракетки в сете: контроль') : '',
      ].filter(Boolean).join(' · ')}
    </p>}
    <p>{t(`Pair volleys: ${facts.ownVolleys} · glass contacts: ${facts.ownGlassReturns} (${facts.partner}: ${facts.partnerGlassReturns})`,
      `Удары с лёта пары: ${facts.ownVolleys} · от стекла: ${facts.ownGlassReturns} (${facts.partner}: ${facts.partnerGlassReturns})`)}</p>
    {exchangeText && <p data-testid="post-crown-rival-exchange">{exchangeText}</p>}
    {!exchangeText && (facts.rivalLobs>0 || facts.rivalShortVolleys>0) && <p>
      {t(`Rivals · lobs: ${facts.rivalLobs} · short volleys: ${facts.rivalShortVolleys}`,
        `Соперники · свечи: ${facts.rivalLobs} · короткие удары с лёта: ${facts.rivalShortVolleys}`)}</p>}
    {facts.netRush>0 && <p>{t(`Net Rush contacts: ${facts.netRush}`,`Рывок к сетке: применений ${facts.netRush}`)}</p>}
    <div className="x2-row" style={{flexWrap:'wrap'}}>
      <button className="x2-btn is-quiet" style={{minHeight:44}} type="button" data-testid="post-crown-tactical-development"
        onClick={event=>actions.openDevelopment(facts.focus,event.detail===0)}>
        {facts.focus==='techniques' ? t('Review your net technique','К приёмам у сетки') : t('Review available drills','К доступным тренировкам')}
      </button>
      {facts.netRushPoint !== undefined && actions.openNetRushPreparation &&
        <button className="x2-btn is-quiet" style={{minHeight:44}} type="button" data-testid="result-net-rush-practice-link"
          onClick={event=>actions.openNetRushPreparation?.(event.detail===0)}>
          {t(`Practice Net Rush · point ${facts.netRushPoint}`, `Отработать рывок к сетке · очко ${facts.netRushPoint}`)}
        </button>}
      <button className="x2-btn is-quiet" style={{minHeight:44}} type="button" data-testid="post-crown-tactical-preparation"
        onClick={event=>actions.returnToPreparation(event.detail===0,compareGlassKit)}>
        {compareGlassKit ? t('Compare a Control kit for this rematch','Сравнить комплект на контроль для реванша')
          : t('Review this matchup','К подготовке к этой встрече')}
      </button>
    </div>
    {actions.mentorLessons && actions.mentorLessons.offers.length>0 && <section data-testid="result-earned-mentor-lessons">
      <strong>{t('Try a lesson you earned against this pair','Попробуйте заработанный урок против этой пары')}</strong>
      <p>{t('Start with the lesson’s plan and the side you received on in this set. Your current gear stays on.',
        'Начните с планом школы и стороной приёма из этого сета. Текущая экипировка останется на атлете.')}</p>
      <div className="x2-row" style={{flexWrap:'wrap'}}>
        {actions.mentorLessons.offers.map(offer=><button key={offer.school} type="button" className="x2-btn is-quiet"
          style={{minHeight:44}} data-testid={`result-mentor-plan-${offer.school}`}
          onClick={event=>actions.mentorLessons?.apply(offer,event.detail===0)}>
          {offer.school==='kiln' ? 'Kiln' : 'Bedrock'} · {plan(offer.target.plan)}
        </button>)}
      </div>
    </section>}
  </section>;
}

function FirstGlassPractice({ next, t, ru }: {next:NonNullable<LivingResultProps['firstGlassPractice']>;t:T;ru:boolean}){
  const [drill,setDrill]=useState<ReturnType<typeof stageSetup>>();
  const opener=useRef<HTMLButtonElement>(null);
  const cancel=()=>{setDrill(undefined);requestAnimationFrame(()=>opener.current?.focus({preventScroll:true}));};
  return <section className="living-result-note" data-testid="result-first-glass-lesson">
    <p>{t('You returned a ball off the glass in this set. Try the same kind of shot on a practice feed.',
      'В этом сете вы сыграли мяч после отскока от стекла. Попробуйте такой удар на тренировке.')}</p>
    <button ref={opener} type="button" className="x2-btn is-quiet" style={{minHeight:44}}
      data-testid="result-first-glass-practice" onClick={()=>{
        const base=stageSetup('intermediate');
        setDrill({...base,builds:physicalBuildsV1(base.setup)});
      }}>{t('Try a glass return','Попробовать удар от стекла')}</button>
    {drill && <OwnWarmupDialog loaded={drill} locale={ru?'ru':'en'} contactDrill="glass"
      notice={t(`Standard practice feed, not a replay. No rewards. Back to Matchday prepares vs ${next.rival} without starting a match.`,
        `Стандартная тренировка, не повтор очка. Без наград. Назад к подготовке: ${next.rival}; матч не начнётся.`)}
      cancel={cancel} close={()=>{if (!next.prepare()) cancel(); else setDrill(undefined);}} />}
  </section>;
}

function ResultFinalPointReview({ live, t, ru, lateTactical, sameMateo, onCounterPreparation, counterPractice, ranked, lessonEnabled, preciseWallLesson, onLessonTraining, rankedFollowup, openInitially = false }: {
  live: LiveMatchRecord; t: T; ru:boolean; lateTactical?: PostCrownTacticalActions; sameMateo?: boolean; onCounterPreparation?: LivingResultProps['onCounterPreparation']; counterPractice?:CounterPracticeProjection;
  ranked?:{ordinal:number;cup:boolean}; lessonEnabled?:boolean; preciseWallLesson?:boolean; onLessonTraining?:()=>void; rankedFollowup?:RankedCupPreparation; openInitially?:boolean;
}) {
  const [open, setOpen] = useState(openInitially);
  const [review, setReview] = useState<ReturnType<typeof reviewClubLiveSet> | null>(()=>openInitially ? reviewClubLiveSet(live,t,Boolean(lateTactical),ranked) ?? null : undefined);
  const id = useId();
  const changed = live.setup.unifiedAlphaV1===1 ? live.changeover?.plan : undefined;
  type Drill = {contactDrill:'glass'|'volley';partnerRole?:never} | {partnerRole:PartnerWarmupRole;contactDrill?:never};
  const [drill,setDrill] = useState<{mode:Drill;keyboard:boolean;fixture:ReturnType<typeof stageSetup>}>();
  const [counterDrill,setCounterDrill]=useState<{offer:CounterPracticeOffer;keyboard:boolean}>();
  function startDrill(mode:Drill,keyboard:boolean) {
    if (!lateTactical?.practiceAvailable || (mode.partnerRole && !sameMateo)) return;
    // Always a standard generic practice setup. Do not reuse the earned
    // own-warmup projection, current kit, partner growth, or career seed.
    const base=stageSetup('intermediate');
    setDrill({mode,keyboard,fixture:{...base,builds:physicalBuildsV1(base.setup)}});
  }
  function toggle() {
    if (!open && review === undefined) {
      setReview(reviewClubLiveSet(live,t,Boolean(lateTactical),ranked) ?? null);
    }
    setOpen(value => !value);
  }
  const reviewToggle = <button type="button" className="x2-btn is-quiet" style={{minHeight:44}}
      data-testid="result-review-final-point" aria-expanded={open} aria-controls={open ? id : undefined}
      onClick={toggle}>
      {open ? ((openInitially || lateTactical) ? t('Hide tactical review','Скрыть разбор') : t('Hide final point', 'Скрыть последнее очко'))
        : (ranked ? t('Review set and final point','Разобрать сет и последнее очко') : !ru && counterPractice && onCounterPreparation ? 'Review tactics and rehearse' : lateTactical || changed || onCounterPreparation ? t('Review final point and tactics','Разбор последнего очка и тактики') : t('Review final point', 'Разобрать последнее очко'))}
    </button>;
  return <>
    {!(openInitially && open) && reviewToggle}
    {open && <div id={id} className={openInitially ? "living-result-note result-review-direct" : "living-result-note"} data-testid="result-final-point-details" aria-live="polite">
      {review && onCounterPreparation && <ResultCounterPreparation live={live} review={review} open={onCounterPreparation} practice={counterPractice?{project:counterPractice,start:(offer,keyboard)=>setCounterDrill({offer,keyboard})}:undefined} t={t} compact={openInitially && !ru}/>}
      {review?.final ? <><strong>{review.final.title}</strong>{review.final.detail && <div>{review.final.detail}</div>}</>
        : t('Point details unavailable for this set.', 'Разбор очка для этого сета недоступен.')}
      {rankedFollowup && review?.final && <button type="button" className="x2-btn is-quiet" style={{minHeight:44}}
        data-testid="ranked-result-followup-point" onClick={event=>rankedFollowup.prepare('equipment',event.detail===0,{rival:live.setup.rivalName,title:[review.final!.title,review.final!.detail].filter(Boolean).join(' · '),ru})}>
        {t('Take this point into your next cup preparation','Учесть это очко при подготовке к следующему кубку')}
      </button>}
      {lessonEnabled && review && (()=>{const lesson=pointLossLesson(review.lostPoints,t,preciseWallLesson);return lesson?<section data-testid="result-point-loss-lesson">
        <strong>{t('What cost points','Из-за чего терялись очки')}</strong>
        <p>{lesson.fact}</p><p>{lesson.lesson}</p>
        {onLessonTraining&&(lesson.kind==='directWall'||lesson.kind==='net')&&
          <button type="button" className="x2-btn is-quiet" style={{minHeight:44}} data-testid="result-lesson-training" onClick={onLessonTraining}>
            {t('Review training','К тренировкам')}
          </button>}
      </section>:null;})()}
      {review?.contactClips && review.contactClips.length>0 &&
        <CourtContactReview clips={review.contactClips} setup={live.setup} t={t}
          onPractice={lateTactical?.practiceAvailable ? (kind,keyboard)=>startDrill({contactDrill:kind==='glass'?'glass':'volley'},keyboard) : undefined}
          onPairPractice={lateTactical?.practiceAvailable && sameMateo ? (role,keyboard)=>startDrill({partnerRole:role},keyboard) : undefined} />}
      {lateTactical && review?.lateTactical && <LateTacticalDetail facts={review.lateTactical} actions={lateTactical} ru={ru} t={t} />}
      {changed && review?.agencyChange && <section data-testid="result-agency-observed">
        <strong>{t('What happened around the switch','Что было до и после смены')}: {PLAN_LABELS[ru?'ru':'en'][changed]}</strong>
        {[review.agencyChange.before,review.agencyChange.after].map((phase,i)=><p key={i}>
          {i===0 ? t('Before','До') : t('After','После')} · {t(`Points: ${phase.rallies} · Pair contacts within 3 m of the net: ${phase.netContacts}/${phase.contacts} · Off glass: ${phase.glassReturns}`,
            `Сыграно очков: ${phase.rallies} · Удары пары в пределах 3 м от сетки: ${phase.netContacts}/${phase.contacts} · От стекла: ${phase.glassReturns}`)}
        </p>)}
        <small>{t('Observed in this set. Serve, rallies and manual input can differ.',
          'Это наблюдение в этом сете. Подача, розыгрыши и ручной ввод могли отличаться.')}</small>
      </section>}
      {!lateTactical && review && review.roles.some(role => role.returns || role.glass) && <section data-testid="result-pair-roles">
        <strong>{t('Pair contacts · replay of scored points', 'Контакты пары · повтор зачётных очков')}</strong>
        <dl>{review.roles.map((role, index) => <Fragment key={index}>
          <dt>{live.setup.athletes[index]?.name}</dt>
          <dd>{t(`Serve-return contacts: ${role.returns} · Shots off glass: ${role.glass}`,
            `Контакты на приёме: ${role.returns} · Удары после стекла: ${role.glass}`)}</dd>
        </Fragment>)}</dl>
      </section>}
      {!lateTactical && review && (() => {
        const debrief = setSportingDebriefLines(review.readout, live.setup.rivalName, t);
        return debrief ? <section data-testid="result-sporting-breakdown">
          <strong>{t('Set sporting breakdown', 'Спортивный разбор сета')}</strong>
          <p>{debrief.own}</p>
          <p>{debrief.rival}</p>
        </section> : null;
      })()}
    </div>}
    {openInitially && open && reviewToggle}
    {counterDrill && onCounterPreparation && counterPractice && <OwnWarmupDialog loaded={counterDrill.offer.loaded} locale={ru?'ru':'en'}
      cancel={()=>setCounterDrill(undefined)} notice={counterPracticeNotice(counterDrill.offer,t)}
      close={()=>{const current=counterPractice(counterDrill.offer.plan,counterDrill.offer.pressure);
        setCounterDrill(undefined); if(current)onCounterPreparation(current.plan,counterDrill.keyboard);}}/>}
    {lateTactical?.practiceAvailable && drill && (!drill.mode.partnerRole || sameMateo) &&
      <OwnWarmupDialog loaded={drill.fixture} locale={ru ? 'ru' : 'en'} {...drill.mode}
        cancel={()=>setDrill(undefined)} close={()=>{
          setDrill(undefined);
          lateTactical.returnToPreparation(drill.keyboard);
        }} />}
  </>;
}

/** True when the receipt body has hidden rewards or gear below the current scroll fold. */
export function hasResultOverflowBelow(metrics: { scrollHeight: number; clientHeight: number; scrollTop: number }): boolean {
  return metrics.scrollHeight > metrics.clientHeight + 10 &&
    metrics.scrollTop + metrics.clientHeight < metrics.scrollHeight - 16;
}

/** One committed result, one sporting observation, no action needed to collect. */
function earnedCaseLabel(milestone: string, t: T): string | undefined {
  if (milestone === 'milestone:first-win') return t('First win', 'Первая победа');
  if (/^win:[0-3]:[12]$/.test(milestone)) return t('Qualifying win', 'Победа в отборе');
  if (/^milestone:title:[1-4]$/.test(milestone)) return t('Club title', 'Клубный титул');
  for (const event of ['glass', 'overhead', 'precision'] as const) {
    if (milestone === `milestone:cup:${event}`) return t(ARENA_NAMES.en[event], ARENA_NAMES.ru[event]);
  }
  return undefined;
}

/** The case pins this set as an actual qualifier, not just a win while a title
 * happens to be available. The displayed follow-up must describe the same
 * authority intent the existing Play button would use. */
function qualifyingNext(state: DeltaState, reward: WaveXRewardInfo, record: LiveMatchRecord | undefined,
  earned: ArchiveCase | undefined, next: NextMatch | null | undefined) {
  const wins = state.localWins;
  if (reward.source !== 'live' || !reward.won || reward.champion || reward.arenaEvent || !record ||
      record.setup.champion || record.outcome.winner !== 'near' || record.setup.frontierIndex !== state.cleared ||
      state.draft || state.tour?.active || state.archive?.mode !== 'sport-stable' ||
      state.archive.eligibility?.at(-1) !== '1' || (wins !== 1 && wins !== 2) ||
      earned?.kind !== 'earned' || earned.tier !== archiveTier(state.cleared) ||
      !next?.live || next.arenaEvent || next.champion !== (wins === 2)) return;
  const qualifierId = state.cleared === 0 && wins === 1 ? 'milestone:first-win' : `win:${state.cleared}:${wins}`;
  if (earned.milestone !== qualifierId) return;
  const authority = matchIntent(state, next.champion ? { kind: 'title' }
    : next.ordinaryName ? { kind: 'ordinary', name: next.ordinaryName } : undefined);
  if (!authority?.live || authority.rivalName !== next.rivalName ||
      authority.champion !== next.champion || authority.ordinaryName !== next.ordinaryName) return;
  return { wins, rival: authority.rivalName, titleReady: authority.champion };
}

export function LivingResult({ careerInc, onReviewContract, worldDirection, onWorldFix, worldSteps, caseRow, worldCareer, onWorldGoal,
  athleteDisplayName, athleteKitColor,
  courtNoir = false, premium2 = false, clubhouse = false, cupAvailableAfterCrown = false, conciseLossResult = false,
  state, reward, liveRecord, resultPP, livePpBlock, rpgGain, athleteRpg, keyboardSafe, experience, explainRewardSource, preserveLossTraining, newPoint, freshReward, canSpendDevelopmentPoint, bankedWinDevelopmentRival, firstGlassPractice, firstWinFreeTraining, trainerInvestment, onDevelopment, onReviewCase, t, ru, busy, equipping, equipFailed, problemText,
  onEquip, onViewGear, onReviewUpgrade, trialDecision, postCrownTacticalReview, lateJourneyOutcome, crownMasteryProgress, onReviewCrownSeries, onReviewArena, onReturnClubRevisit, onChooseClubRevisit, veteranProgress, onNextVeteran, onVeteranRematch, onRematch, crownLiveRematchReview, onTrain, onCounterPreparation, counterPractice, changeoverReview, liveLossSetupReview, liveWinSetupReview, quickControlReview, onNext, rankedEvent, nextLive, nextIntent, onHome, story, buildStep, clubGoalNote,
}: LivingResultProps) {
  const dialog = useRef<HTMLDivElement>(null);
  const receiptSheet = useRef<HTMLElement>(null);
  const receiptBody = useRef<HTMLDivElement>(null);
  const firstEarnedGear = useRef<HTMLDivElement>(null);
  const details = useRef<HTMLDialogElement>(null);
  const receiptFooter = useRef<HTMLElement>(null);
  const recapDestinationId = useId();
  const titleObjectiveId = useId();
  const quickControlNoteId = useId();
  const firstWinRetryId = useId();
  function keepFocus(e: KeyboardEvent<HTMLDivElement>) {
    // A native practice dialog has its own top-layer focus containment.
    if (e.key !== 'Tab' || (e.target as HTMLElement).closest('dialog[open]')) return;
    const items = [...(dialog.current?.querySelectorAll<HTMLElement>('button:not(:disabled), a[href], summary, [data-testid=next-result-summary], [data-testid=result-first-earned-gear]') ?? [])]
      .filter(el => !el.hidden && el.getClientRects().length > 0);
    if (!items.length) return;
    const active = document.activeElement;
    const head = items[0], tail = items.at(-1);
    if (e.shiftKey && active === head || !e.shiftKey && active === tail || !items.includes(active as HTMLElement)) {
      e.preventDefault();
      (e.shiftKey ? tail : head)?.focus();
    }
  }
  const source = reward.source === 'live' && !reward.quick ? t('On court', 'На корте') : t('Quick result', 'Быстрый результат');
  const earned = earnedCaseForLastSet(state);
  const sourceLabel = earned?.kind === 'daily' ? 'Win case' : earned?.kind === 'earned' ? earnedCaseLabel(earned.milestone, t) : undefined;
  // Live Cash already includes duplicates; canonical Cash is the purse only.
  const totalCash = reward.cashCents + (reward.source === 'canonical' ? earned?.cashCents ?? 0 : 0);
  const canonicalReceiptMatches = reward.source === 'canonical' && state.last?.cashCents === reward.cashCents &&
    state.last.match.opponentName === reward.rival;
  const recordedScore = reward.source === 'live'
    ? liveRecord?.setup.seq === state.matchSeq && liveRecord.setup.rivalName === reward.rival
      ? liveRecord.outcome.finalScore : undefined
    : canonicalReceiptMatches ? state.last?.match.finalScore : undefined;
  const exactSource = Boolean(explainRewardSource && state.matchSeq > 0 && recordedScore &&
    reward.scoreLabel === `${recordedScore.gamesPlayer}–${recordedScore.gamesOpponent}`);
  // This is what went onto court, not today's inventory or a diagnosis of the score.
  const playedSetup = clubhouse && exactSource && reward.source === 'live' &&
    !state.draft && !problemText && liveRecord?.outcome.winner === (reward.won ? 'near' : 'far') &&
    recordedScore?.setsWonPlayer === (reward.won ? 1 : 0) &&
    recordedScore?.setsWonOpponent === (reward.won ? 0 : 1)
    ? liveRecord.setup : undefined;
  // Carry Matchday's location through the ordinary receipt without inferring it
  // from the player's current club or using the earned-title treatment.
  const ordinaryPlayedFrontier = playedSetup && !reward.champion && !reward.arenaEvent &&
    !playedSetup.champion && !playedSetup.bo3Leg && !state.tour?.active &&
    liveRecord?.slot === `${state.athlete.createdAtMs}:delta:${state.matchSeq}` &&
    (playedSetup.frontierIndex === state.cleared ||
      (onReturnClubRevisit && admittedClubOrdinaryPair(playedSetup) && playedSetup.clubRevisitV1))
    ? FRONTIERS[playedSetup.clubRevisitV1?.club ?? playedSetup.frontierIndex] : undefined;
  const playedVenue = ordinaryPlayedFrontier && isClubPair(ordinaryPlayedFrontier.index, reward.rival)
    ? ordinaryPlayedFrontier : undefined;
  const playedVenueArt = playedVenue ? DUET_CLUB_EMBLEMS[playedVenue.index] : undefined;
  const lessonEnabled=typeof location!=='undefined'&&premiumSport4Enabled(new URLSearchParams(location.search));
  const rankedMarked=Boolean(liveRecord?.setup.rankedCupEventV1||liveRecord?.setup.rankedEventV1);
  const rankedReview=lessonEnabled&&rankedEvent&&canReviewRankedLivePoint(liveRecord,rankedEvent.ordinal,rankedEvent.format==='cup')
    ? {ordinal:rankedEvent.ordinal,cup:rankedEvent.format==='cup'} : undefined;
  const inspectFinal = liveRecord && playedSetup && !busy && !state.tour?.active && !reward.arenaEvent &&
    liveRecord.slot === `${state.athlete.createdAtMs}:delta:${state.matchSeq}` &&
    ((!reward.champion && (lessonEnabled&&rankedMarked?rankedReview:canReviewOrdinaryLivePoint(liveRecord,true))) ||
      (reward.champion && liveRecord.setup.champion && liveRecord.setup.rivalName === reward.rival &&
        canReviewTitleFinalLivePoint(liveRecord, true)))
    ? liveRecord : undefined;
  const lateTactical = postCrownTacticalReview && inspectFinal &&
    canReadPostCrownTacticalReview(state,reward,inspectFinal,athleteRpg?.earnedSets.at(-1))
    ? postCrownTacticalReview : undefined;
  // Integrated careers normally award a title in one set. An imported
  // best-of-three still has to finish; show its matching saved leg, not a trophy.
  const oldSeries = state.world?.lastSeries;
  const seriesTitle = FRONTIERS[state.cleared]?.champion.name;
  const importedLeg = Boolean(playedSetup?.champion && reward.won && reward.champion && !reward.arenaEvent &&
    !state.tour?.active && seriesTitle === reward.rival && playedSetup.frontierIndex === state.cleared &&
    state.world?.integrated && state.world.finishImportedSeries && oldSeries &&
    oldSeries.frontier === state.cleared && oldSeries.seq === state.matchSeq && oldSeries.won === 1 &&
    (oldSeries.lost === 0 || oldSeries.lost === 1) && state.world.series.won === 1 && state.world.series.lost === oldSeries.lost && !earned);
  const premiumVisualResult = usePremiumVisualPilot() && clubhouse;
  // Use the existing tournament receipt (not a single-set win flag) for the
  // emotional headline. A semifinal win cannot be shown as a title.
  const rankedCupFinish = premiumVisualResult && rankedEvent?.format === 'cup' && !rankedEvent.active && !problemText
    ? rankedEvent.placement : undefined;
  const rankedHeadline = rankedCupFinish === 'champion' && reward.won ? t(alphaTest() && exactSource && rankedEvent?.tier==='world'?'Crown Champion':'Cup champion', 'Чемпион кубка')
    : rankedCupFinish === 'runner-up' && !reward.won ? t('Cup runner-up', 'Финалист кубка')
    : rankedCupFinish === 'semifinal' && !reward.won ? t('Cup semifinalist', 'Полуфиналист кубка')
    : undefined;
  const tone = reward.won ? (!importedLeg && (reward.champion || reward.arenaEvent || rankedCupFinish === 'champion') ? 'milestone' : 'victory') : 'defeat';
  const firstCareerWin = Boolean(playedVenue?.index === 0 && reward.won && state.wins === 1 &&
    earned?.kind === 'earned' && earned.tier === 1 && earned.milestone === 'milestone:first-win' &&
    earned.draws.some(draw => !draw.duplicate && state.archive?.owned.includes(draw.id)));
  const arenaRecognition = clubhouse && exactSource && !problemText && unifiedAlphaVisualWorldEnabled()
    ? arenaResultRecognition(state,reward,earned) : undefined;
  const arenaMeasured = clubhouse && exactSource && !problemText && unifiedAlphaVisualWorldEnabled()
    ? arenaObjectiveReceipt(state,reward,arenaRecognition?.kind==='arena-medal',
      arenaRecognition?.kind==='elite-tour' && arenaRecognition.format==='mastery',t) : undefined;
  const arenaName = arenaRecognition && ARENA_NAMES[ru ? 'ru' : 'en'][arenaRecognition.event];
  const arenaTitle = arenaRecognition?.kind === 'elite-tour'
    ? arenaRecognition.format === 'styles' ? t('Elite Styles tour completed','Элитный тур стилей пройден')
      : t('Elite Mastery tour completed','Элитный тур мастерства пройден')
    : arenaRecognition?.kind === 'arena-mastery' ? t(`${arenaName} mastery earned`,`Мастерство получено: ${arenaName}`)
    : arenaRecognition?.kind === 'arena-medal' ? t(`${arenaName} medal earned`,`Медаль получена: ${arenaName}`) : undefined;
  const title = rankedHeadline ?? arenaTitle ?? (firstCareerWin ? t('First career win', 'Первая победа в карьере')
    : importedLeg ? t('Title set won', 'Титульный сет выигран')
    : tone === 'milestone' ? (reward.arenaEvent ? t('Cup won', 'Кубок взят') : t('Title won', 'Титул взят'))
    : outcomeWord(reward.won, matchFormat(playedSetup), t));
  const Sign = tone === 'milestone' ? Trophy : reward.won ? Award : Shield;
  // Share the Career season crest only when this exact saved Live result
  // carries the earned club-title receipt for the venue actually played.
  const titleFrontier = playedSetup && reward.won && reward.champion && !reward.arenaEvent &&
    playedSetup.champion && state.cleared === playedSetup.frontierIndex + 1 &&
    earned?.kind === 'earned' && earned.tier === state.cleared &&
    earned.milestone === `milestone:title:${state.cleared}` &&
    state.archive?.cases.filter(c => c.kind === 'earned' && c.milestone === earned.milestone).length === 1
    ? FRONTIERS[playedSetup.frontierIndex] : undefined;
  const titleArt = titleFrontier?.champion.name === reward.rival && playedSetup
    ? DUET_CLUB_EMBLEMS[playedSetup.frontierIndex] : undefined;
  const playedStyle = playedSetup?.styles.near === 'attacking' ? planWord('attacking', t, t('Net pressure', 'У сетки'))
    : playedSetup?.styles.near === 'defensive' ? planWord('defensive', t, t('Defend', 'Защита'))
    : playedSetup?.styles.near === 'balanced' ? planWord('balanced', t, t('Balanced', 'Баланс')) : undefined;
  const playedSide = playedSetup?.courtSideV1 === 'left' ? t('Left', 'Слева')
    : playedSetup?.courtSideV1 === 'right' ? t('Right', 'Справа') : undefined;
  const playedPlan = [playedStyle, playedSide,
    playedSetup?.progression?.angle === true ? t('Soft Angle equipped', 'Мягкий угол выбран') : undefined,
    playedSetup?.progression?.tendency === 'net_attacker' ? t('Net Rush equipped', 'Атака у сетки выбрана') : undefined,
  ].filter(Boolean).join(' · ');
  // Authoritative set-summary facts derived strictly from the committed LiveMatchRecord.
  const validTitleSummary = Boolean(playedSetup?.champion && reward.champion && !reward.arenaEvent &&
    liveRecord && liveRecord.setup.champion && liveRecord.setup.rivalName === reward.rival &&
    canReviewTitleFinalLivePoint(liveRecord, true));
  const setSummaryFacts = (playedVenue || validTitleSummary) && liveRecord?.version === 1 && liveRecord.setup.seed === liveRecord.slot &&
    (playedVenue ? canReviewOrdinaryLivePoint(liveRecord, true) : validTitleSummary) ? (() => {
    const points = liveRecord.outcome.scoredPoints;
    const totalSec = Math.max(1, Math.round(liveRecord.attempts.reduce((sum, a) => sum + a.ticks, 0) / 60));
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    const duration = mins > 0
      ? t(`${mins}m ${String(secs).padStart(2, '0')}s`, `${mins} мин ${String(secs).padStart(2, '0')} с`)
      : t(`${secs}s`, `${secs} с`);
    const hasInput = liveRecord.attempts.some(a => a.inputs.length > 0);
    return {
      pointsLabel: t(`${points} pts`, `${points} очк.`),
      durationLabel: t(`Active sim: ${duration}`, `Игровое время: ${duration}`),
      controlLabel: hasInput ? t('Intervention recorded', 'Ввод записан') : t('No intervention recorded', 'Без записанного ввода'),
    };
  })() : undefined;
  // At terminal Live the in-progress tie-break flag becomes false, but the
  // final 5–4 games and retained numeric points remain in the same outcome.
  const tiePoints = clubhouse && exactSource && reward.source === 'live' &&
    !state.draft && !problemText && recordedScore && !recordedScore.isTieBreak &&
    liveRecord?.outcome.winner === (reward.won ? 'near' : 'far') &&
    recordedScore.setsWonPlayer === (reward.won ? 1 : 0) &&
    recordedScore.setsWonOpponent === (reward.won ? 0 : 1) &&
    reward.scoreLabel === (reward.won ? '5–4' : '4–5') &&
    [recordedScore.pointDisplayPlayer, recordedScore.pointDisplayOpponent].every(points => /^(0|[1-9]\d*)$/.test(points))
    ? [Number(recordedScore.pointDisplayPlayer), Number(recordedScore.pointDisplayOpponent)] as const : undefined;
  const terminalTie = tiePoints && tiePoints.every(Number.isSafeInteger) &&
    (reward.won ? tiePoints[0] : tiePoints[1]) === Math.max(7, (reward.won ? tiePoints[1] : tiePoints[0]) + 2)
    ? tiePoints : undefined;
  // Use only the latest durable credit for the exact displayed result. Live
  // uses the authoritative match ID; Quick keeps its career-bound sequence.
  const cadenceCredit = recordedScore && (reward.source === 'live'
    ? liveRecord?.outcome.winner === (reward.won ? 'near' : 'far') &&
      recordedScore.setsWonPlayer === (reward.won ? 1 : 0) &&
      recordedScore.setsWonOpponent === (reward.won ? 0 : 1)
      ? liveRecord.matchId : undefined
    : canonicalReceiptMatches && !reward.won &&
      recordedScore.gamesPlayer < recordedScore.gamesOpponent &&
      state.last?.match.winner === 'opponent_pair' &&
      state.last.match.seed === `${state.athlete.createdAtMs}:delta:${state.matchSeq}`
      ? `quick:${state.matchSeq}` : undefined);
  const firstContribution = courtNoir && !ru && !problemText && exactSource && reward.source==='live' && cadenceCredit
    ? firstSetContribution(state,reward.rival,liveRecord,athleteRpg?.earnedSets.at(-1)) : undefined;
  const earnedXp = clubhouse && exactSource && cadenceCredit &&
    !state.draft && !problemText && !newPoint && rpgGain === (reward.won ? 12 : 10) && athleteRpg &&
    athleteRpg.earnedSets.at(-1) === cadenceCredit &&
    Number.isSafeInteger(athleteRpg.xp) && athleteRpg.xp >= rpgGain &&
    (hasLongAthlete(athleteRpg) || !thresholds.some(n => athleteRpg.xp - rpgGain < n && n <= athleteRpg.xp))
    ? athleteRpg.xp : undefined;
  const nextXp = earnedXp !== undefined ? athleteRpg && nextAthleteXp(athleteRpg) : undefined;
  // In a long career the total lifetime XP divided by the next threshold
  // misleadingly looks nearly full for every single level. Show only the
  // existing earned interval in the local visual pilot, including the part
  // of this set's gain that carries into the next level.
  const levelCadence = premiumVisualResult && athleteRpg && hasLongAthlete(athleteRpg) &&
    earnedXp !== undefined && nextXp !== undefined ? (() => {
      const earnedLevels = athleteThresholds(athleteRpg).filter(n=>n<=earnedXp);
      const floor = earnedLevels.at(-1) ?? 0;
      const xp = earnedXp-floor;
      const gain = rpgGain ?? 0;
      return {xp,target:nextXp-floor,earned:Math.min(gain,xp),level:earnedLevels.length,
        reached:floor>earnedXp-gain};
    })() : undefined;

  // The owner of the actual Career link decides availability. A hint may describe
  // an earned Crown receipt, but never claims a first-time unlock on reload.
  const crownCupAvailable = clubhouse && cupAvailableAfterCrown && exactSource &&
    reward.source === 'live' && reward.won && reward.champion && !reward.arenaEvent && !state.draft &&
    state.cleared === FRONTIERS.length && liveRecord?.setup.champion &&
    liveRecord.setup.frontierIndex === FRONTIERS.length - 1 && liveRecord.outcome.winner === 'near' &&
    earned?.kind === 'earned' && earned.milestone === `milestone:title:${FRONTIERS.length}`;
  // Canonical post-Crown Quick wins can advance the existing Arena picker.
  // This is not an exhibition unlock or an additional reward.
  const ordinaryArenaQuick = clubhouse && exactSource && reward.source === 'canonical' &&
    !reward.champion && !reward.arenaEvent && state.cleared === FRONTIERS.length &&
    !state.draft && !state.tour?.active && state.sportResearch !== 'durable-arena' &&
    state.last && !state.last.champion && !state.last.arenaEvent &&
    state.last.match.seed === state.athlete.createdAtMs + ':delta:' + state.matchSeq;
  const arenaCupProgress = !onReturnClubRevisit && reward.won && exactSource && (state.localWins === 1 || state.localWins === 2)
    ? ordinaryArenaQuick && state.last?.match.winner === 'player_pair'
      ? state.localWins === 1 ? arenaCupWinGoal(state, ru, t) : t('Arena cups available', 'Кубки арены доступны')
      : clubhouse && !problemText && exactPostCrownLiveResult(state, reward, liveRecord, athleteRpg?.earnedSets.at(-1))
        ? t(`Ordinary qualifying wins · ${state.localWins}/2`, `Победы в отборочных сетах · ${state.localWins}/2`)
        : undefined
    : undefined;
  // Completed tours drop their active rounds. Never infer a completed circuit
  // from lifetime totals. A new tour retains the old receipt, so the active
  // rounds must confirm the exact set before attributing it to this tour.
  const activeTour = state.tour?.active;
  const arenaReceipt = state.last;
  const tourScorecard = clubhouse && exactSource && !state.draft && !problemText &&
    activeTour && reward.arenaEvent && (reward.liveCup ? reward.liveCup.elite === Boolean(activeTour.elite) : reward.source === 'canonical' && arenaReceipt &&
    arenaReceipt.arenaEvent === reward.arenaEvent && arenaReceipt.champion &&
    arenaReceipt.match.winner === 'player_pair' &&
    Boolean(arenaReceipt.arenaElite) === Boolean(activeTour.elite) &&
    arenaReceipt.match.seed === state.athlete.createdAtMs + ':delta:' + state.matchSeq) &&
    reward.won && activeTour.rounds.some(round => round.seq === state.matchSeq && round.event === reward.arenaEvent)
    ? {
        title: activeTour.format === 'styles' ? t('Styles tour', 'Тур стилей') : t('Mastery tour', 'Тур мастерства'),
        count: activeTour.rounds.length,
        remaining: DELTA_ARENA_EVENTS.filter(event => !activeTour.rounds.some(round => round.event === event)),
      }
    : undefined;
  const caseShadowed = !earned && state.archive?.cases.some(entry => entry.kind === 'earned' && entry.seq === state.matchSeq);
  const reopened = resultPP === undefined && exactSource && reward.source === 'live' && livePpBlock &&
    !state.draft && !caseShadowed && livePpBlock.matchId === liveRecord?.matchId &&
    livePpBlock.seq === state.matchSeq && livePpBlock.rival === reward.rival &&
    livePpBlock.scoreLabel === reward.scoreLabel && livePpBlock.casePpHalf === (earned?.ppHalf ?? 0)
      ? livePpBlock : undefined;
  const outcome = reopened ? { kind: 'counted' as const, remainder: 0, awarded: reopened.blockPP,blockSize:reopened.blockSize } : setOutcome(state);
  const caseOpportunity=clubhouse&&explainRewardSource&&onReviewCase&&!busy&&!problemText&&exactSource
    ? resultCaseOpportunity(state,reward,{record:liveRecord,resultPP,block:livePpBlock}) : undefined;
  const pilotReward = exactSource && state.archive?.economyPilotV1 === 1 ? pilotRewardForSet(state,state.matchSeq) : undefined;
  const pilotPP=(pilotReward?.latePP??0)+(pilotReward?.elitePP??0);
  // Exact transient archive delta already includes pilot PP. A reopened result
  // uses the validated persisted sequence award, never adds it twice.
  const sealed = Boolean(caseRow && earned);
  const taskPP=exactSource&&reward.source==='live'?taskPPForSet(state,state.matchSeq):0;
  const taskReceipt=taskPP?state.archive?.taskPPV1?.receipts.at(-1):undefined;
  const pp = resultPpGain(resultPP, earned?.ppHalf, outcome)+(resultPP===undefined?pilotPP+taskPP:0);
  const duplicateCash = earned?.cashCents ?? 0;
  const setCash = reward.source === 'canonical' ? reward.cashCents : reward.cashCents - duplicateCash;
  const showPurse = exactSource && !caseShadowed && Number.isSafeInteger(setCash) && setCash >= 0 &&
    Number.isSafeInteger(duplicateCash) && duplicateCash >= 0 && setCash + duplicateCash === totalCash &&
    (duplicateCash === 0 || earned?.masteryChest || earned?.draws.some(draw => draw.duplicate));
  const casePP = (earned?.ppHalf ?? 0) / 2;
  const showCasePP = exactSource && sourceLabel && Number.isSafeInteger(earned?.ppHalf) && casePP > 0 &&
    pp - pilotPP === casePP + (outcome?.kind === 'counted' ? outcome.awarded : 0);
  const compactBreakdown = clubhouse && showCasePP && outcome?.kind === 'counted' && outcome.awarded > 0 ? outcome.awarded : undefined;
  // A standalone serve count does not diagnose the defeat.
  const quickCoach = ordinaryArenaQuick && !problemText && !busy && !reward.won &&
    state.last?.match.winner === 'opponent_pair' && preserveLossTraining && quickControlReview?.rival === reward.rival
    ? quickControlReview : undefined;
  const observation = quickCoach ? t(
    `${quickCoach.succeeded}/${quickCoach.attempts} evaluated pair lobs succeeded in this Quick set.`,
    `В этом быстром сете успешных свечей пары среди оценённых: ${quickCoach.succeeded}/${quickCoach.attempts}.`,
  ) : conciseLossResult ? undefined : firstDefeatNote(reward, liveRecord, t);
  // An ordinary Clubhouse V2 defeat can offer points already earned, without
  // announcing a new point or treating an unspecified budget as available.
  const bankedAllocation = clubhouse && preserveLossTraining &&
    (reward.source === 'live' || (ordinaryArenaQuick && state.last?.match.winner === 'opponent_pair')) &&
    !reward.won && !reward.champion && !reward.arenaEvent && canSpendDevelopmentPoint === true;
  const savedWinAllocation = Boolean(onDevelopment && clubhouse && preserveLossTraining && playedSetup && reward.won &&
    !reward.champion && !reward.arenaEvent && !newPoint && canSpendDevelopmentPoint === true && bankedWinDevelopmentRival &&
    bankedWinDevelopmentRival === nextIntent?.rivalName && bankedWinDevelopmentRival !== reward.rival && nextIntent.live &&
    !nextIntent.champion && !nextIntent.arenaEvent && !nextIntent.elite);
  const canAllocate = !rankedEvent?.active && Boolean(onDevelopment && ((newPoint && canSpendDevelopmentPoint !== false) || bankedAllocation || savedWinAllocation));
  // Career World: a defeat, the title set included, says how many earned points are still waiting.
  const waitingPoints = careerWorldPage() && !reward.won && onDevelopment && !rankedEvent?.active && canSpendDevelopmentPoint === true && athleteRpg ? availableSp(athleteRpg) : 0;
  const savedWinHint = savedWinAllocation ? t(`After development: ${bankedWinDevelopmentRival}`, `После развития: ${bankedWinDevelopmentRival}`) : undefined;
  const spendReview = clubhouse && playedSetup && reward.won && !reward.champion && !reward.arenaEvent && trainerInvestment &&
    nextIntent?.live && !nextIntent.champion && !nextIntent.arenaEvent && !nextIntent.elite &&
    nextIntent.rivalName === trainerInvestment.rival && nextIntent.rivalName !== reward.rival ? trainerInvestment : undefined;
  const showTraining = !rankedEvent?.active && !reward.won && (!canAllocate || preserveLossTraining);
  const firstLossTrainingChoice = Boolean(playedVenue?.index === 0 && !reward.won &&
    state.matchSeq === 1 && state.wins === 0 && !busy && onRematch && showTraining);
  const quickTrainingFirst = ordinaryArenaQuick && !reward.won && state.last?.match.winner === 'opponent_pair' && preserveLossTraining;
  const trainAction = showTraining && <button type="button" className="x2-btn" data-testid="wx-reward-train" disabled={busy}
    aria-describedby={quickCoach ? quickControlNoteId : undefined}
    aria-label={firstLossTrainingChoice ? t('Review training before a rematch', 'К тренировкам перед реваншем') : undefined}
    style={firstLossTrainingChoice ? {minHeight:44} : undefined}
    onClick={event => quickCoach ? quickCoach.open(event.detail === 0) : onTrain()}>
    <Dumbbell size={15} aria-hidden="true" />{quickCoach
      ? t('Review Control drills', 'К тренировкам контроля') : firstLossTrainingChoice || rankedEvent
        ? t('Review training', 'К тренировкам') : t('Train', 'Тренировка')}
  </button>;
  const arenaReview=clubhouse&&onReviewArena&&!busy&&!problemText ? arenaResultContinuation(state,reward):undefined;
  const primaryVeteranRematch = Boolean(onReturnClubRevisit && onVeteranRematch && !reward.won);
  const tourEliminated = exactSource && !problemText && !reward.won && Boolean(reward.liveCup?.eliminated) && state.archive?.arenaWinTourTestV1===1 && !state.tour?.active;
  const immediateAction = tourEliminated ? onHome : rankedEvent?.open ?? onReturnClubRevisit ?? (arenaReview ? onReviewArena : reward.won ? onNext : onRematch);
  const lossSetup = clubhouse && !busy && !problemText && !state.draft && !state.tour?.active &&
    reward.source === 'live' && !reward.won && !reward.champion && !reward.arenaEvent &&
    liveLossSetupReview?.rival === reward.rival ? liveLossSetupReview : undefined;
  const qualification = premium2 && experience && exactSource && nextLive
    ? qualifyingNext(state, reward, liveRecord, earned, nextIntent) : undefined;
  const authorityNext = nextIntent?.call ? nextIntent : matchIntent(state, nextIntent?.ordinaryName ? {kind:'ordinary', name:nextIntent.ordinaryName} : undefined);
  const shownNext = nextIntent && authorityNext?.rivalName === nextIntent.rivalName &&
    authorityNext.live === nextIntent.live && authorityNext.champion === nextIntent.champion &&
    authorityNext.arenaEvent === nextIntent.arenaEvent && !nextIntent.elite ? authorityNext : null;
  const winSetup = !busy && !state.tour?.active && nextLive && playedSetup && !playedSetup.champion &&
    !playedSetup.bo3Leg && playedSetup.frontierIndex === state.cleared &&
    reward.won && !reward.champion && !reward.arenaEvent && shownNext?.live && !shownNext.champion &&
    !shownNext.arenaEvent && shownNext.ordinaryName === shownNext.rivalName &&
    shownNext.rivalName !== reward.rival && liveWinSetupReview?.rival === shownNext.rivalName
    ? liveWinSetupReview : undefined;
  const resultObservation = lossSetup?.academy ? t(
    'In one rally, your pair didn’t return the ball after it came off your back glass.',
    'В одном розыгрыше ваша пара не вернула мяч от заднего стекла.') : observation;
  const setupReview = winSetup ?? lossSetup;
  const tactic = (plan: MatchPlan) => PLAN_LABELS[ru ? 'ru' : 'en'][plan];
  const titleObjective = titleFrontier?.champion.name === reward.rival && state.archive?.mode === 'sport-stable' &&
    state.world?.functional && !state.tour?.active && Number.isSafeInteger(state.localWins) && state.localWins >= 0
      ? livingDestination(state, ru, t, shownNext) : undefined;
  // The duplicate is specific to the gear case, not the title or the purse.
  // Only a bound first-title result with a real Career destination gets this treatment.
  const firstTitleDuplicate = Boolean(titleObjective && !importedLeg && showPurse &&
    state.cleared === 1 && state.titles === 1 &&
    liveRecord?.slot === `${state.athlete.createdAtMs}:delta:${state.matchSeq}` &&
    earned?.kind === 'earned' && !earned.masteryChest && earned.milestone === 'milestone:title:1' &&
    earned.draws.length > 0 && earned.draws.every(draw => draw.duplicate));
  const displayedCash = firstTitleDuplicate || sealed ? setCash : totalCash;
  const seriesFollowup = importedLeg && shownNext?.live && shownNext.champion && shownNext.rivalName === seriesTitle
    ? seriesTitle : undefined;
  const cupWon = Boolean(careerInc?.world && rankedEvent?.placement === 'champion' && !rankedEvent.active);
  // Career World: after a cup the button names the cup it opens; the Season card there has the pairs, the bracket and the gear.
  const cupNext = careerInc?.world && rankedEvent?.format === 'cup' && !rankedEvent.active ? rankedEvent.followup : undefined;
  const roadView = useRoad(), roadNextStep = roadStep(roadView);
  // Unified Alpha TEST road: rating alone opens the Championship, so its result never shows the club title meter.
  const ratingRoad = alphaRoad(roadView) && onRoad(roadView);
  // A lost road event offers no rematch, yet it still needs its one big next step.
  const hasPrimary = Boolean(immediateAction || roadNextStep);
  const primaryLabel = roadNextStep ? roadNextStep.label : tourEliminated ? 'Continue career' : rankedEvent ? cupNext ? rankedEvent.placement === 'champion' && cupNext.tier !== rankedEvent.tier ? `Next: ${rankedEntryLabel(cupNext.tier, t)}` : `${rankedEntryLabel(cupNext.tier, t)} again` : (rankedEvent.active?(rankedEvent.format==='cup'?t('Prepare cup final','Подготовить финал кубка'):t('Next league set','Следующий сет лиги')):careerInc?.world?'To the season':(rankedEvent.format==='cup'?t('View cup bracket','Сетка кубка'):t('View league standings','Таблица лиги'))) : primaryVeteranRematch ? t('Review veteran rematch setup','К подготовке ветеранского реванша') : onReturnClubRevisit ? t('Back to Arena','Назад на Арену')
    : arenaReview && careerInc?.world ? arenaReview.kind === 'qualifier' ? t('Play next set', 'Следующий сет') : arenaReview.retry ? t('Rematch', 'Реванш') : `Next: ${ARENA_NAMES.en[arenaReview.event]}`
    : arenaReview ? arenaReview.kind==='qualifier'?t('Review qualifying set','К отборочному сету'):arenaReview.retry ? t('Review cup rematch setup','К настройкам реванша в кубке') : t('Review next cup setup','К настройкам следующего кубка') : seriesFollowup ? oldSeries?.lost === 1 ? t('See deciding set', 'К решающему сету')
    : t('See next title set', 'К следующему титульному сету')
    : titleObjective ? t(`Next: ${titleObjective.title}`, `Далее: ${titleObjective.title}`)
    : tone === 'milestone' || importedLeg ? t('See your road', 'Ваш путь') : reward.won
    ? qualification?.titleReady ? t('Play title set', 'Сыграть титульный сет')
      : nextLive ? t('Play next set', 'Следующий сет') : t('Matchday', 'Матч')
    : crownLiveRematchReview ? t('Review rematch setup', 'К настройкам реванша') : t('Rematch', 'Реванш');
  const Next = tourEliminated || roadNextStep && !reward.won ? ArrowRight : onReturnClubRevisit ? ArrowRight : arenaReview ? ArrowRight : tone === 'milestone' || importedLeg ? Map : reward.won ? ArrowRight : RotateCcw;

  // This closing strip narrates the existing primary action, not a new route.
  // Only an exact settled result may carry its consequence forward.
  const recapNext = !rankedEvent && !onReturnClubRevisit && clubhouse && exactSource && immediateAction && !problemText && !state.draft
    ? arenaReview ? arenaReview.rival : importedLeg ? seriesFollowup
      : tone === 'milestone' ? (titleObjective?.title ?? t('Your career road', 'Ваш путь в карьере'))
      : !reward.won ? reward.rival
        : nextLive && nextIntent?.live ? nextIntent.rivalName : undefined
    : undefined;
  const firstWinRetry = !busy && Boolean(recapNext && !reward.won && !reward.champion && !reward.arenaEvent &&
    playedSetup?.frontierIndex === 0 && !playedSetup.champion &&
    firstWinCaseGoal(state, matchIntent(state, {kind:'ordinary', name:reward.rival})));
  const recapProgress = recapNext && (arenaCupProgress || (crownCupAvailable
    ? t('Legacies Cup is available in Career.', 'Кубок наследия доступен в карьере.')
    : undefined));
  const Scorecard = premium2 ? 'div' : Fragment;
  const scorecardProps = premium2 ? { className: 'living-result-scorecard' } : {};
  const wave1Art = Boolean(experience && premium2 && typeof window !== 'undefined' &&
    window.location.pathname === '/playtest' && wave1CourtReadabilityEnabled(true, new URLSearchParams(window.location.search)));
  const presentationQuery = wave1Art ? new URLSearchParams(window.location.search) : undefined;
  const continuous = !!presentationQuery && continuousCourtPresentationEnabled(true, presentationQuery);
  const scorePair = (clubhouse || continuous) ? /^(\d+)–(\d+)$/.exec(reward.scoreLabel) : null;
  const accessibleSummary = continuous && presentationQuery?.get('next') === '1';
  // Name the played pair only from the verified record, never today's roster. The one hero goes by the name the player gave.
  const playedHero = playedSetup?.athletes[0];
  const playedPartner = playedSetup?.athletes[1];
  const pairLabel = playedHero?.id === 'hero' && playedPartner?.id === 'partner' &&
    playedHero.name.trim() && playedPartner.name.trim()
    ? `${athleteDisplayName ?? playedHero.name} & ${playedPartner.name}` : t('Your pair', 'Ваша пара');
  // Alex is the single career athlete. Do not infer the partner from the current
  // lineup: an archived score may predate a partner change.
  const playerBust = <HeroFace className="club-result-alex" alt="" width={52} height={52} decoding="async" />;
  const playedPartnerId = playedSetup?.partnerId;
  const recordedPartnerArt = playedPartnerId && playedHero?.id === 'hero' && playedPartner?.id === 'partner' &&
    playedHero.name.trim() && playedPartner.name.trim() && Object.hasOwn(PARTNERS_CATALOG, playedPartnerId)
    ? partnerPortrait(playedPartnerId, true) : undefined;
  const athleteArt = clubhouse && (recordedPartnerArt
    ? <span className="club-result-pair-art" data-testid="wx-result-played-pair-art" aria-hidden="true">
      {playerBust}
      <img className="club-result-partner" src={recordedPartnerArt} alt="" width={52} height={52} decoding="async" />
    </span>
    : playerBust);

  // Preserve the fixed next-set decision on phones without pinning an optional purchase above the earned first-win payoff.
  const prioritizeFirstWinGear = Boolean(clubhouse && playedSetup && reward.won && !reward.champion && !reward.arenaEvent &&
    earned?.kind === 'earned' && earned.milestone === 'milestone:first-win' && earned.draws.some(draw => !draw.duplicate));
  const firstUnifiedPayoff = Boolean(prioritizeFirstWinGear && exactSource && !problemText && athleteRpg?.athleteDevelopmentV1===3);
  const firstGearId = firstUnifiedPayoff && !sealed ? earned?.draws.find(draw=>!draw.duplicate)?.id : undefined;
  // The dedicated unified TEST has a verified, single-item mastery receipt. Show
  // the equipment actually earned here before money and optional analysis,
  // not inferred from today's equipment or an older case. Older profiles keep
  // the first-win jump and all their existing receipt ordering.
  const unifiedRewardSpotlight = premiumVisualResult && typeof window !== 'undefined' &&
    unifiedPremiumSignature(new URLSearchParams(window.location.search));
  const spotlightCandidates = unifiedRewardSpotlight && !sealed && !busy && !problemText && playedSetup &&
    !state.draft && liveRecord?.slot === `${state.athlete.createdAtMs}:delta:${state.matchSeq}` &&
    earned?.kind === 'earned' && earned.draws.filter(draw=>state.archive?.owned.includes(draw.id));
  const spotlightDraw = !firstGearId && spotlightCandidates
    ? spotlightCandidates.find(draw=>!draw.duplicate) ??
      spotlightCandidates.find(draw=>earned && masteryDuplicateOutcome(state.archive,earned,draw.id)?.kind==='promoted') ??
      spotlightCandidates[0]
    : undefined;
  const spotlightId = spotlightDraw?.id;
  const spotlightMerge = spotlightDraw?.duplicate && earned
    ? masteryDuplicateOutcome(state.archive,earned,spotlightDraw.id) : undefined;
  const spotlightFloor = spotlightMerge ? EQUIPMENT_MASTERY_THRESHOLDS[spotlightMerge.level-1]! : 0;
  const spotlightLabel = !spotlightDraw ? undefined : !spotlightDraw.duplicate ? t('Earned gear','Полученная вещь')
    : spotlightMerge?.kind === 'promoted' ? t(`Upgrade · Level ${spotlightMerge.level}`,`Улучшение · уровень ${MASTERY_ROMAN[spotlightMerge.level-1]}`)
    : spotlightMerge?.kind === 'progress' ? t(`Upgrade · ${spotlightMerge.copies-spotlightFloor}/${spotlightMerge.next-spotlightFloor} copies`,`Улучшение · копии ${spotlightMerge.copies-spotlightFloor}/${spotlightMerge.next-spotlightFloor}`)
    : spotlightMerge?.kind === 'max' ? t('Extra copy · maximum level','Лишняя копия · максимальный уровень')
    : t('Duplicate earned','Получен дубликат');
  const spotlightCompare = spotlightDraw && (!spotlightDraw.duplicate || spotlightMerge?.kind==='promoted') &&
    state.archive?.equipped[archiveModel(spotlightDraw.id).slot] !== spotlightDraw.id && onReviewUpgrade;
  // Career World: a new item that makes the athlete better can be put on right beside the score, not three screens below it.
  const worldResult = Boolean(careerInc?.world) && careerWorldPage();
  const prizeId = firstGearId ?? (spotlightDraw && !spotlightDraw.duplicate ? spotlightDraw.id : undefined);
  const prizeAction = worldResult && prizeId && state.archive ? receiptAction(false, compareToEquipped(state.archive.equipped, prizeId).verdict,
    state.archive.equipmentMastery === 1 ? compareToEquipped(state.archive.equipped, prizeId, state.archive).verdict : undefined) : undefined;
  const wearPrize = prizeId && (prizeAction === 'worn' ? <p className="cw-wear" data-testid="cw-prize-worn" role="status"><Check size={18} strokeWidth={3} aria-hidden="true" />{t('On you now', 'Уже на вас')}</p>
    : prizeAction === 'equip' && <button type="button" className="x2-btn is-gold cw-wear" data-testid="cw-prize-wear" aria-label={`${t('Wear it', 'Надеть')} · ${archiveModelName(t, prizeId, true)}`}
      disabled={busy || Boolean(state.draft) || Boolean(rankedEvent?.active)} onClick={() => onEquip(prizeId)}>{equipping === prizeId ? t('Equipping…', 'Надеваем…') : t('Wear it', 'Надеть')}</button>);
  // A paid trainer is not offered before the career has opened investments.
  const investOpen = !worldResult || !careerInc || opening(state, careerInc, athleteRpg).has('invest');
  const worldFirstReward = road7ExperienceEnabled();
  const showPayoffBeforeReview = Boolean(exactSource && playedSetup?.unifiedAlphaV1===1 && !reward.champion && !reward.arenaEvent);
  const glassReview = firstGlassPractice && inspectFinal && playedVenue?.index===0 && state.matchSeq===1 &&
    <FirstGlassPractice key={inspectFinal.matchId} next={firstGlassPractice} t={t} ru={ru} />;
  const [detailsSeen, setDetailsSeen] = useState(false);
  const directCounterReview = Boolean(detailsSeen && courtNoir && worldResult && premiumVisualResult && !ru && !reward.won &&
    !reward.champion && !reward.arenaEvent && inspectFinal?.setup.unifiedAlphaV1===1 && onCounterPreparation && counterPractice);
  const pointReview = inspectFinal && <ResultFinalPointReview key={`${inspectFinal.matchId}:${ru}:${directCounterReview}`} openInitially={directCounterReview} live={inspectFinal} t={t} ru={ru} lateTactical={lateTactical}
      ranked={rankedReview||undefined} rankedFollowup={rankedReview&&!rankedEvent?.active&&!busy&&!problemText?rankedEvent?.followup:undefined} lessonEnabled={lessonEnabled} preciseWallLesson={premiumVisualResult} onLessonTraining={rankedReview&&!rankedEvent?.active&&!busy&&!problemText?onTrain:undefined}
      onCounterPreparation={inspectFinal.setup.unifiedAlphaV1===1 && !reward.champion && !reward.arenaEvent ? onCounterPreparation : undefined}
      counterPractice={inspectFinal.setup.unifiedAlphaV1===1 && !reward.champion && !reward.arenaEvent ? counterPractice : undefined}
      sameMateo={inspectFinal.setup.partnerId==='partner_mateo' && state.athlete.selectedPartnerId==='partner_mateo' && !state.trialPartner} />;
  const courtReview = <>{glassReview}{pointReview}</>;
  const focusFirstWinAction = useCallback((button: HTMLButtonElement | null) => {
    button?.focus({ preventScroll: true });
  }, []);
  // Resize/text enlargement can make this footer taller than the sheet. Keep
  // the ordinary receipt and all original actions in one accessible flow then.
  const [skippedReward, setSkippedReward] = useState(false);
  const showRewardAccent = Boolean(firstCareerWin || titleArt || arenaRecognition);
  const rewardMotion = Boolean(freshReward && !skippedReward && typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: no-preference)').matches);
  const adaptiveReceipt = Boolean(ordinaryPlayedFrontier && playedVenue);
  // A signed earlier-club receipt has its own continuation, not the generic
  // victory grid. Keep the earned rivalry count visible with its legal routes.
  const veteranContinuation = Boolean(premium2 && adaptiveReceipt && playedSetup?.clubRevisitV1 &&
    onReturnClubRevisit && veteranProgress && veteranProgress.total > 0);
  const veteranOutcomeProgress = onReturnClubRevisit && veteranProgress && veteranProgress.total > 0 &&
    <p className={veteranContinuation ? 'living-result-veteran-progress' : 'living-result-note'} data-testid="road8-revisit-result-progress">
      {t(`Veteran rivalries won: ${veteranProgress.completed}/${veteranProgress.total}`, `Победы в ветеранских встречах: ${veteranProgress.completed}/${veteranProgress.total}`)}
      {!nextClubRevisit(veteranProgress) && <> · {t('All eligible veteran rivals beaten','Все доступные ветеранские пары обыграны')}</>}
    </p>;
  const [moreBelow, setMoreBelow] = useState(false);
  const scrollCue = useRef<HTMLButtonElement>(null);
  useLayoutEffect(() => {
    const backdrop = dialog.current;
    const sheet = receiptSheet.current;
    const body = receiptBody.current;
    const footer = receiptFooter.current;
    if (!adaptiveReceipt || !backdrop || !sheet || !body || !footer) {
      setMoreBelow(false);
      return;
    }
    const syncOverflow = () => {
      const shared = sheet.dataset.receiptScroll === 'shared';
      const remains = !shared && hasResultOverflowBelow(body);
      if (!remains && document.activeElement === scrollCue.current) body.focus({ preventScroll: true });
      setMoreBelow(remains);
    };
    const measure = () => {
      const maxHeight = Number.parseFloat(getComputedStyle(sheet).maxHeight);
      const limit = Math.min(backdrop.clientHeight * .96, 720, Number.isFinite(maxHeight) ? maxHeight : Infinity);
      const shared = needsSharedReceiptScroll(limit, footer.offsetHeight, body.scrollHeight);
      if (shared === (sheet.dataset.receiptScroll === 'shared')) {
        syncOverflow();
        return;
      }
      const currentOffset = shared ? body.scrollTop : sheet.scrollTop;
      const active = document.activeElement;
      if (shared) {
        sheet.dataset.receiptScroll = 'shared';
        sheet.scrollTop = currentOffset;
      } else {
        delete sheet.dataset.receiptScroll;
        body.scrollTop = currentOffset;
      }
      // Reflow must not replace the action a keyboard user already chose.
      if (active instanceof HTMLElement && active !== body && sheet.contains(active)) {
        active.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
      }
      syncOverflow();
    };
    measure();
    if (!sheet.contains(document.activeElement)) {
      // The next button is an action, not the arrival point. Starting focus
      // there can pull a newly crowded receipt past its result and rewards.
      body.focus({ preventScroll: true });
      body.scrollTop = 0;
      sheet.scrollTop = 0;
      syncOverflow();
    }
    body.addEventListener('scroll', syncOverflow, { passive: true });
    const observer = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(measure);
    observer?.observe(backdrop);
    observer?.observe(footer);
    observer?.observe(body);
    return () => {
      body.removeEventListener('scroll', syncOverflow);
      observer?.disconnect();
      delete sheet.dataset.receiptScroll;
      setMoreBelow(false);
    };
  }, [adaptiveReceipt, state.matchSeq, reward.rival]);
  const careerLifeResult = clubhouse && !problemText && !state.tour?.active && !reward.arenaEvent && !state.draft &&
    Boolean(playedSetup && liveRecord?.slot === `${state.athlete.createdAtMs}:delta:${state.matchSeq}`) &&
    typeof window !== 'undefined' && careerLifeEnabled(window.location);
  const careerReaction = clubhouse && !problemText && !state.tour?.active && !reward.arenaEvent
    ? careerResultReaction({
        won: reward.won,
        rival: reward.rival,
        firstCareerWin,
        titleClubName: titleFrontier ? venueName(titleFrontier.name, ru) : undefined,
        titleUnlockedNextRival: qualification?.titleReady ? qualification.rival : undefined,
        championReturn: Boolean(veteranProgress && onReturnClubRevisit),
        t,
      })
    : undefined;
  const preparationNote = playedPlan && <p className="living-result-note club-result-played-plan" data-testid="result-played-plan">
    <span>{t('Set preparation', 'Подготовка к сету')}</span> <strong>{playedPlan}</strong>
  </p>;
  const titleProgressCard = qualification && <div className="living-result-title-progress" data-testid="result-title-progress">
      <Trophy size={16} aria-hidden="true" />
      <div>
        <strong>{qualification.titleReady ? t('Title set unlocked', 'Титульный сет открыт')
          : t('One win to the title set', 'Одна победа до титульного сета')}</strong>
        <small>{t(`Next: ${qualification.rival}`, `Далее: ${qualification.rival}`)}</small>
      </div>
      <b>{qualification.wins}/2<span className="sr-only"> {t('qualifying wins','побед в отборе')}</span></b>
    </div>;
  const caseSourceNote = explainRewardSource && <p className="living-result-note" data-testid="earned-case-source">{
    firstTitleDuplicate ? t('Title case: duplicate gear. No new item.', 'Титульный кейс: дубликат. Нового предмета нет.') + ' '
      : sourceLabel ? `${sourceLabel} · ` : ''
    }{t(
        'Earned case opened automatically. The item and bonus PP amount are random.',
        'Заработанный кейс открыт автоматически. Предмет и размер бонуса PP определяются случайно.',
      )}{showCasePP && compactBreakdown === undefined && <> <span data-testid="wx-result-case-pp">{t(`Case bonus: +${casePP} PP.`, `Бонус кейса: +${casePP} PP.`)}</span></>}</p>;
  const reserveTraining = clubhouse && playedSetup && !busy && !problemText && !state.draft && !state.tour?.active &&
    reward.source === 'live' && reward.won && !reward.champion && !reward.arenaEvent && state.cleared === 0 && state.wins === 1 &&
    nextIntent?.live && !nextIntent.champion && !nextIntent.arenaEvent && !nextIntent.elite &&
    firstWinFreeTraining && firstWinFreeTraining.rival === nextIntent.rivalName && nextIntent.rivalName !== reward.rival
    ? firstWinFreeTraining : undefined;
  const reserveAction = reserveTraining && <button type="button" className="x2-btn is-quiet" style={{minHeight:44}}
    data-testid="result-first-win-free-training" onClick={event => reserveTraining.open(event.detail === 0)}>
    {t('Keep Cash · Review free drills', 'Сохранить деньги · Бесплатные тренировки')}
  </button>;
  const trainerReview = spendReview ? <section className="x2-small" data-testid="result-trainer-investment">
      <strong>{t('Before the next set', 'Перед следующим сетом')} · {spendReview.rival}</strong>
      <p id="result-investment-quote">{t(
        `${AXIS.en[spendReview.track]} trainer · ${formatResultCash(spendReview.cost, ru)} Cash · short drill +${spendReview.from} → +${spendReview.to} effort. Keep ${formatResultCash(spendReview.remaining, ru)} if you buy, or save all your Cash.`,
        `Тренажёр: ${AXIS.ru[spendReview.track]} · ${formatResultCash(spendReview.cost, ru)} · короткое занятие: +${spendReview.from} → +${spendReview.to} усилий. После покупки останется ${formatResultCash(spendReview.remaining, ru)}. Можно сохранить все деньги.`,
      )}</p>
      <button type="button" className="x2-btn is-quiet" style={{minHeight:44}} data-testid="result-review-home-investment"
        aria-describedby="result-investment-quote" disabled={busy} onClick={event => spendReview.open(event.detail === 0)}>
        {t('Review Home upgrades', 'К улучшениям дома')}
      </button>
      {reserveAction}
    </section> : reserveAction;
  const compactOptions = Boolean(premiumVisualResult && immediateAction && !problemText && !busy);
  // A settled sporting result should offer a deliberate alternative to
  // immediately playing again, not bury it in the generic options drawer.
  // Reuse only existing, authoritative actions; active competitions keep their
  // prescribed route. A stale result must not gain a new visible affordance.
  const settledChoice = compactOptions && Boolean(inspectFinal) && !rankedEvent?.active &&
    !state.draft && !state.tour?.active && !onReturnClubRevisit;
  const promoteTraining = settledChoice && !reward.won && Boolean(trainAction);
  const promoteSetup = settledChoice && reward.won && Boolean(winSetup);
  const setupReviewAction = setupReview && <button type="button" className="x2-btn is-quiet" style={{ minHeight: 44 }}
    data-testid={winSetup ? "wx-reward-review-next" : "wx-reward-review-rematch"}
    aria-describedby={winSetup && recapNext ? recapDestinationId : undefined}
    onClick={event => setupReview.open(event.detail === 0)}>
    {winSetup ? t('Review next setup', 'К подготовке к следующему сету') : t('Review rematch setup', 'К подготовке к реваншу')}
  </button>;

  const ResultOptions = compactOptions && !(worldResult && premiumVisualResult) ? 'details' : Fragment;
  const directAllocation = canAllocate && !waitingPoints && !(newPoint && unifiedAlphaVisualWorldEnabled()) && <button type="button" className={quickTrainingFirst ? 'x2-btn is-quiet' : 'x2-btn'}
        data-testid="result-development" aria-describedby={savedWinHint ? "result-banked-win-development" : undefined} disabled={busy} onClick={onDevelopment}>
        {savedWinAllocation ? t('Use saved skill points', 'Вложить сохранённые очки')
          : quickTrainingFirst ? t('Live development', 'Развитие для Live') :
            newPoint && athleteRpg?.athleteDevelopmentV1===3 ? t('Use earned point','Вложить заработанное очко') : t('Develop athlete', 'Развить атлета')}
      </button>;
  const homeButton = <button type="button" autoFocus={!adaptiveReceipt && !hasPrimary && !prioritizeFirstWinGear}
        ref={!adaptiveReceipt && !hasPrimary && prioritizeFirstWinGear ? focusFirstWinAction : undefined} className="x2-btn is-quiet" data-testid="wx-reward-home" disabled={busy} onClick={event => onHome(event.detail === 0)}>
        <Home size={15} aria-hidden="true" />{t('Home', 'Домой')}
      </button>;
  const secondaryActions = (
    <div className={canAllocate && showTraining ? "living-result-secondary has-three" : "living-result-secondary"}
      data-testid={firstLossTrainingChoice ? "result-first-loss-choices" : undefined}
      data-veteran-secondary-extra={veteranContinuation && (showTraining || canAllocate && !(newPoint && unifiedAlphaVisualWorldEnabled())) || undefined}>
      {!promoteTraining && (quickTrainingFirst || firstLossTrainingChoice) && trainAction}
      {!compactOptions && directAllocation}
      {!promoteTraining && !quickTrainingFirst && !firstLossTrainingChoice && trainAction}
      {!(worldResult && premiumVisualResult) && homeButton}
    </div>
  );
  const isNoirResult = Boolean(courtNoir && worldResult && premiumVisualResult && !ru);
  const sportFacts = useMemo(() => {
    return detailsSeen && isNoirResult && setSummaryFacts && liveRecord ? setSportFacts(liveRecord) : undefined;
  }, [detailsSeen, isNoirResult, setSummaryFacts, liveRecord]);
  const setSummary = setSummaryFacts && (
    isNoirResult && sportFacts ? (
      <dl className="living-result-set-summary cn-set-sport-facts" data-testid="result-set-summary" aria-label="Set sport facts">
        <div><dt>Longest rally</dt><dd className="x2-num">{sportFacts.longestRally} {sportFacts.longestRally === 1 ? 'shot' : 'shots'}</dd></div>
        <div><dt>Winners</dt><dd className="x2-num">{sportFacts.winners}</dd></div>
        <div><dt>Misses</dt><dd className="x2-num">{sportFacts.misses}</dd></div>
        <div><dt>Points played</dt><dd className="x2-num">{sportFacts.points}</dd></div>
      </dl>
    ) : (
      <div className="living-result-set-summary" data-testid="result-set-summary">
        <span>{setSummaryFacts.pointsLabel}</span>
        <span aria-hidden="true">·</span>
        <span>{setSummaryFacts.durationLabel}</span>
        <span aria-hidden="true">·</span>
        <span>{setSummaryFacts.controlLabel}</span>
      </div>
    )
  );
  // Put the single existing payout first in the visual pilot and in the verified
  // ordinary Unified flow. Keep the previous ordering for other receipts.
  // In the visual pilot the career meaning of this set (head-to-head, milestone, next step) stays
  // visible above the folded set details; only the analysis itself folds away.
  const careerLifeOutside = Boolean(premiumVisualResult && careerLifeResult);
  const compactAnalysis = Boolean(premiumVisualResult && (setSummary || inspectFinal || preparationNote || resultObservation));
  const ResultAnalysis = compactAnalysis && !(worldResult && premiumVisualResult) ? 'details' : Fragment;
  const seriesOutcome = <>
            {importedLeg && <p className="living-result-note" data-testid="result-imported-series">
              {oldSeries?.lost === 1 ? t('Series tied 1–1', 'Счёт в серии 1–1') : t('Series score 1–0', 'Счёт в серии 1–0')}
            </p>}
            {terminalTie && <div className="club-result-terminal-tiebreak" data-testid="result-terminal-tiebreak">
              <span>{t('Tie-break', 'Тай-брейк')}</span>
              <strong dir="ltr">{terminalTie[0]}–{terminalTie[1]}</strong>
            </div>}
  </>;
  // Career World: one screen, no scrolling. Score, reward, one piece of news and one button; everything else waits in Details.
  const calm = worldResult && premiumVisualResult;
  const noirScene = courtNoir && calm && !ru;
  // One authoritative current set is also the source of the rivalry acknowledgement.
  const roadWorld = noirScene && !problemText && !importedLeg && !rankedEvent ? careerInc?.world : undefined;
  const roadFact = roadWorld && settledFact({ delta: state, result: liveRecord ? { source: 'live', record: liveRecord } : null });
  const brokenLossRun = rivalBreakthrough(roadWorld, roadFact);
  const rivalRecord = recordedSets(state, rivalKey(state, reward.rival, liveRecord?.setup.rivalName === reward.rival ? worldIdOf(liveRecord.setup) : undefined));
  const generatedResultRival = isGeneratedRivalId(worldIdOf(playedSetup));
  const voiceOrdinal = creditedRivalOrdinal(state,reward.rival,liveRecord,athleteRpg?.earnedSets.at(-1));
  const rivalVoice = noirScene && playedSetup && recordedScore && !reward.arenaEvent &&
    !state.tour?.active && !rankedEvent && !playedSetup.clubRevisitV1
    ? rivalSetReaction(reward.rival, {
      won: reward.won,
      games: [recordedScore.gamesPlayer, recordedScore.gamesOpponent],
      titleDecided: Boolean(titleArt || (!reward.won && reward.champion && playedSetup.champion && !playedSetup.bo3Leg)),
      tieBreak: Boolean(terminalTie),
      encounterOrdinal: voiceOrdinal, generated:generatedResultRival,
      alphaAuthored: Boolean(alphaTest() && state.roadV1?.field && voiceOrdinal && !playedSetup.callV1 && !playedSetup.worldCourtV1 &&
        (!playedSetup.roadFoeV1 || playedSetup.roadFoeV1.id === 'champion')),
      firstRecordedWin: Boolean(voiceOrdinal && reward.won && rivalRecord?.won === 1 && rivalRecord.lost > 0),
      brokenLossRun: playedSetup.champion || reward.champion || !voiceOrdinal ? undefined : brokenLossRun,
    }) : undefined;
  const resultRivalAccent = noirScene && !generatedResultRival ? rivalAccent(reward.rival) : undefined;
  // The Details sheet begins with the same signed sporting review, not the
  // career news or a closed 'Set story' accordion. Review stays on-demand.
  const focusedDebrief = noirScene && Boolean(inspectFinal);
  const openingSetupNote = noirScene && playedPlan && <p className="living-result-note" data-testid="result-played-plan">Opening setup · <strong>{playedPlan}</strong></p>;
  const noirCasePayoff = noirScene && sealed && premiumVisualResult;
  // Present an already-derived reaction once. Do not fabricate a milestone
  // or add a second story/action to the result receipt.
  const newTitleDoors = noirScene && !problemText && titleFrontier?.index === 0 && titleArt && reward.won
    ? firstChampionDoors(state,careerInc) : undefined;
  const titleDoorsCopy = newTitleDoors?.sofia && newTitleDoors.sponsor ? 'Sofia trial and sponsor offers available'
    : newTitleDoors?.sofia ? 'Sofia trial available' : newTitleDoors?.sponsor ? 'Sponsor offers available' : undefined;
  const resultContract=noirScene && !problemText && !busy && !titleArt && reward.won && careerInc?.world?.seq===state.matchSeq ? contractChallenge(state,careerInc) : undefined;
  const readyContract=resultContract?.status==='ready' && onReviewContract ? resultContract : undefined;
  const visibleReaction = !readyContract && noirScene && reward.won && careerReaction?.kind !== 'rival' ? careerReaction : undefined;
  // One look at the career after this set: the road to this club's title, or the club that a title has just opened.
  const clubWay = roadWorld && clubRoad(state, roadWorld, roadFact), opened = roadWorld && nextClub(state, roadFact);
  // On Court Noir defeat, fold any recommended counter-plan rematch directly into the single Rematch button so players never see two competing Rematch buttons.
  const mergedPlanRematch = noirScene && !reward.won && Boolean(immediateAction) && Boolean(onWorldFix) &&
    // Only a plain Rematch takes the plan: a cup, the Arena, a veteran visit or a title step keep their own button.
    !rankedEvent && !arenaReview && !onReturnClubRevisit && !titleObjective && !seriesFollowup && !diagnosisOf(liveRecord) && roadWorld && roadFact
    ? (() => {
        const planAdv = readLoss(state, roadWorld, roadFact, worldDirection)?.advice.find((a): a is Extract<Advice, { id: 'plan' }> => a.id === 'plan');
        return planAdv && planAdv.choice ? planAdv : undefined;
      })()
    : undefined;
  const rematchPrize = clubWay?.lost && !ru && onRematch && !rankedEvent && !arenaReview && !onReturnClubRevisit
    ? winPrize(state, { champion: Boolean(clubWay.title), rivalName: reward.rival }, 'balanced', nextFormat(state.matchSeq + 1, state.cleared, Boolean(clubWay.title))) : undefined;
  const pointWaits = (newPoint || waitingPoints > 0) && unifiedAlphaVisualWorldEnabled();
  const itemNews = Boolean(firstGearId) || Boolean(spotlightDraw && (!spotlightDraw.duplicate || spotlightMerge?.kind === 'promoted'));
  const news = !calm ? undefined : sealed ? 'case' : itemNews ? 'item' : pointWaits ? 'point' : undefined;
  // A visible ordinary earned gear reward is already behind its reveal. Show
  // the existing cash/XP/PP strip first, before the optional wear/review action.
  // First career win, sealed cases, titles, events and losses keep their order.
  const earnedGearPayoffFirst = Boolean(noirScene && exactSource && playedSetup && !playedSetup.champion &&
    !playedSetup.bo3Leg && !playedSetup.clubRevisitV1 && !reward.champion && !reward.arenaEvent && !rankedEvent &&
    reward.won && !state.tour?.active && !prioritizeFirstWinGear && !sealed && spotlightId && news === 'item');
  // An ordinary defeat can also earn PP. Give its three existing values the
  // same readable strip without reordering coaching, points or the receipt.
  const ordinaryLossPayoffStrip = Boolean(noirScene && exactSource && playedSetup && !playedSetup.champion &&
    !playedSetup.bo3Leg && !playedSetup.clubRevisitV1 && !reward.champion && !reward.arenaEvent &&
    !rankedEvent && !reward.won && !state.tour?.active);
  const athleteCadence = earnedXp !== undefined && nextXp !== undefined && <div className="club-result-athlete-cadence">
        <AthleteCadenceMeter xp={levelCadence?.xp ?? earnedXp} target={levelCadence?.target ?? nextXp}
          earned={levelCadence?.earned ?? rpgGain}
          label={hasLongAthlete(athleteRpg)?t('XP toward next level','Опыт до следующего уровня'):t('XP toward next point', 'Опыт до следующего очка')} />
        <small data-testid="wx-athlete-xp-next-point">{levelCadence
          ? t(
              `${levelCadence.reached ? 'Level reached' : 'Level'} ${levelCadence.level} · ${levelCadence.xp}/${levelCadence.target} XP`,
              `${levelCadence.reached ? 'Получен уровень' : 'Уровень'} ${levelCadence.level} · ${levelCadence.xp}/${levelCadence.target} XP`,
            )
          : t(
              `${earnedXp}/${nextXp} to next ${hasLongAthlete(athleteRpg)?"level":"point"}`,
              `${earnedXp}/${nextXp} до ${hasLongAthlete(athleteRpg)?"уровня":"очка развития"}`,
            )}</small>
      </div>;
  const shownPp = sealed ? Math.max(0, pp - casePP) : pp;
  const gains = <div className="x2-gains" data-no-pp={premiumVisualResult && shownPp === 0 || undefined} aria-label={t('Set rewards', 'Награды за сет')}>
      <div className="x2-gain" data-zero={displayedCash === 0 ? 'true' : undefined}><span><Coins size={13} aria-hidden="true" />{!careerInc?.world && showPurse && (duplicateCash === 0 || firstTitleDuplicate) ? t('Match Cash', 'Деньги за сет') : t('Cash', 'Деньги')}</span><strong>+{formatResultCash(displayedCash, ru)}</strong></div>
      <div className="x2-gain" data-zero={(rpgGain ?? reward.xp) === 0 ? 'true' : undefined}><span><Zap size={13} aria-hidden="true" />{rpgGain === undefined ? "XP" : t("Athlete XP","Опыт атлета")}</span><strong data-testid="wx-athlete-xp">+{rpgGain ?? reward.xp}</strong></div>
      {(!premiumVisualResult || shownPp > 0) && <div className="x2-gain" data-zero={shownPp === 0 ? 'true' : undefined}><span><PadelBallIcon size={13} />PP</span><strong>+{shownPp}</strong></div>}
      {!calm && athleteCadence}
    </div>;
  // A repeated, settled current-club title loss can make existing earned
  // development easier to notice. It is optional review, not a cause of loss,
  // a prescription for a stat, or a condition for the next match.
  const titleRivalMemory = roadWorld && Object.hasOwn(roadWorld.rivals, reward.rival)
    ? roadWorld.rivals[reward.rival] : undefined;
  const reviewTitleDevelopment = Boolean(noirScene && unifiedRewardSpotlight && pointWaits && news === 'point' &&
    !busy && !problemText && !state.draft && !state.trialPartner && !trialDecision && !rankedEvent &&
    !state.tour?.active && !onReturnClubRevisit && !arenaReview && !seriesFollowup && !reward.arenaEvent &&
    reward.champion && !reward.won && playedSetup?.champion && !playedSetup.bo3Leg &&
    playedSetup.frontierIndex === state.cleared && liveRecord?.slot === `${state.athlete.createdAtMs}:delta:${state.matchSeq}` &&
    clubWay?.title && clubWay.club < 3 && clubWay.lost && clubWay.open && roadFact?.live && roadFact.rival === reward.rival &&
    titleRivalMemory && titleRivalMemory.run <= -2 &&
    titleRivalMemory.last[0] === state.matchSeq && titleRivalMemory.last[1] === 0 &&
    titleRivalMemory.last[2] === roadFact.gamesFor && titleRivalMemory.last[3] === roadFact.gamesAgainst &&
    waitingPoints >= 2 && canSpendDevelopmentPoint === true && onDevelopment && onRematch);
  const pointCard = pointWaits && (reviewTitleDevelopment ? <section className="living-result-earned-development" data-testid="result-new-point" data-title-recovery="true">
      <button type="button" autoFocus className="x2-btn" data-testid="result-development" onClick={onDevelopment}>
        <Award size={20} aria-hidden="true" />Review {waitingPoints} skill points
      </button>
    </section> : <section className="living-result-earned-development" data-testid="result-new-point">
      <span className="living-result-point-emblem" aria-hidden="true"><Award size={26} /></span>
      <div><strong>{waitingPoints > 1 ? `${waitingPoints} skill points to use` : !newPoint ? '1 skill point to use' : t('New skill point earned', 'Заработано очко развития')}</strong>
        {(!premiumVisualResult || !canAllocate && !waitingPoints) && <small>{t('Keep growing your permanent athlete build.', 'Продолжайте развивать специализацию атлета.')}</small>}</div>
      {(canAllocate || waitingPoints > 0) && <button type="button" className="x2-btn" disabled={busy} onClick={onDevelopment}
        data-testid="result-development">{waitingPoints > 1 ? 'Use them now' : t('Use earned point', 'Вложить очко')}</button>}
    </section>);
  // Once the verified last set has a coaching cue, keep its action next to the
  // score. The earned point is still spendable here; it simply follows coaching.
  const recoveryBeforePoint = noirScene && !reward.won && news === 'point' && Boolean(diagnosisOf(liveRecord));
  const earnedPayoff = <>{gains}{(!calm || news === 'point' && !recoveryBeforePoint && !reviewTitleDevelopment) && pointCard}</>;
  const worldFacts = { practiceAllowed: !rankedEvent?.active && !state.tour?.active, you: athleteDisplayName, state, inc: careerInc, record: liveRecord, direction: worldDirection, onFix: onWorldFix, busy, ru, road: worldCareer?.sources?.cups };
  const spotlight = spotlightId && <button type="button" className="x2-btn is-quiet living-result-item-spotlight"
              data-testid="result-earned-spotlight" data-model={spotlightId}
              data-outcome={spotlightDraw?.duplicate ? spotlightMerge?.kind ?? 'duplicate' : 'new'}
              onClick={event=>{
                if(spotlightCompare) { spotlightCompare(spotlightId,event.detail===0); return; }
                const target = firstEarnedGear.current;
                if(!target)return;
                openSheet(target);
                revealMatchDetail(target);
                target.focus({preventScroll:true});
                target.scrollIntoView({block:'start',inline:'nearest'});
              }}>
              <CollectionItemArt id={spotlightId} compact />
              <span className="living-result-spotlight-copy">
                <small>{spotlightLabel}</small>
                <strong>{archiveModelName(t,spotlightId,true)}</strong>
                <span>{spotlightCompare ? t('Compare gear','Сравнить снаряжение') : t('View receipt','К награде')}</span>
              </span>
              <ArrowRight size={16} aria-hidden="true"/>
            </button>;
  const taskWorld = careerInc?.world && careerInc.world.seq === state.matchSeq ? careerInc.world : undefined;
  const setStory = <>
            {/* The selected opening plan belongs beside the observed set facts.
                It is the frozen setup, not an inference that the plan won. */}
            {!focusedDebrief && openingSetupNote}
            {reward.won && premiumVisualResult && inspectFinal && <WatchRally record={inspectFinal} locale={ru ? 'ru' : 'en'} />}
            {compactAnalysis && seriesOutcome}
            <ResultWorld part={calm ? 'rest' : undefined} {...worldFacts} />
            {taskWorld && <ResultTasks world={taskWorld} seq={state.matchSeq} bonus={taskReceipt} />}
            {/* After a defeat, what to do next comes before the replay and the course of the set. */}
            {!reward.won && premiumVisualResult && inspectFinal && <WatchRally record={inspectFinal} locale={ru ? 'ru' : 'en'} />}
            {worldSteps}
            <ResultAmbition career={worldCareer} onGo={onWorldGoal} busy={busy} ru={ru} />
            <ResultReputation ownGoal={Boolean(worldCareer?.mine)} state={state} inc={careerInc} ru={ru} addedOnly={Boolean(rankedEvent)} />
            {careerLifeOutside && <div className="living-result-career-life" data-testid="result-career-life">
              <ResultHistoryLine state={state} rival={reward.rival} won={reward.won} ru={ru} titleWon={titleFrontier?.champion.name === reward.rival} skipNext={Boolean(careerInc?.career || rankedEvent || veteranProgress && onReturnClubRevisit)} />
            </div>}
            <ResultAnalysis {...(compactAnalysis && !calm ? { className:"living-result-pilot-analysis", "data-testid":"pilot-result-analysis" } : {})}>
            {compactAnalysis && !calm && <summary>{t('Set details', 'Подробности сета')}</summary>}
            {clubhouse && (athleteDisplayName || (athleteKitColor && athleteKitColor !== 'original')) &&
              <p className="x2-small x2-current-result-athlete" data-testid="wx-result-athlete-profile">
                {t('Your profile:', 'Ваш профиль:')} <strong data-testid="wx-result-athlete-name">{athleteDisplayName ?? state.athlete.athleteName}</strong>{' '}
                <AthleteKitAccent color={athleteKitColor} t={t} />
              </p>}
            {(!visibleReaction || clubWay) && careerReaction && !(rivalVoice && careerReaction.kind === 'rival') && !(careerReaction.kind === 'rival' && careerInc?.world?.said?.[0] === state.matchSeq) && (
              <p
                className="living-result-career-reaction"
                data-testid="wx-result-career-reaction"
                data-reaction-kind={careerReaction.kind}
              >
                {ru?careerReaction.text:arenaCopy(careerReaction.text)}
              </p>
            )}
            {careerLifeResult && !careerReaction && REACTION_ALIASES[reward.rival] && (() => {
              const quote = careerResultReaction({ won: reward.won, rival: REACTION_ALIASES[reward.rival]!, t });
              return quote && <p className="living-result-career-reaction" data-testid="wx-result-career-reaction" data-reaction-kind={quote.kind}>{ru?quote.text:arenaCopy(quote.text)}</p>;
            })()}
            {careerLifeResult && !careerLifeOutside && <ResultHistoryLine state={state} rival={reward.rival} won={reward.won} ru={ru} titleWon={titleFrontier?.champion.name === reward.rival} skipNext={Boolean(careerInc?.career || rankedEvent || veteranProgress && onReturnClubRevisit)} />}
            {!focusedDebrief && setSummary}
            {!noirScene && !prioritizeFirstWinGear && preparationNote}
            {resultObservation && <p className={premium2 ? "living-result-note living-result-observation" : "living-result-note"} id={quickCoach ? quickControlNoteId : undefined} data-testid="living-result-note">{resultObservation}</p>}
            {lateTactical && lateJourneyOutcome && <p className="living-result-note" data-testid="late-journey-outcome">
              {t(`Follow-up played vs ${lateJourneyOutcome.rival} with ${PLAN_LABELS.en[lateJourneyOutcome.opening]}. Review the rallies before adapting again.`,
                `Сет против ${lateJourneyOutcome.rival} сыгран с планом «${PLAN_LABELS.ru[lateJourneyOutcome.opening]}». Перед новым выбором разберите розыгрыши.`)}
            </p>}
            {compactAnalysis && (focusedDebrief ? glassReview : courtReview)}
            </ResultAnalysis>
  </>;
  const receipts = <>
          {firstTitleDuplicate && titleObjective && <div className="living-result-title-progress" data-testid="result-first-title-next">
            <Trophy size={16} aria-hidden="true" />
            <div>
              <strong>{t(`Next: ${titleObjective.title}`, `Далее: ${titleObjective.title}`)}</strong>
              <small id={titleObjectiveId} data-testid="result-title-objective">
                {titleObjective.titleTrack} · {titleObjective.count}/{titleObjective.goal}
                {titleObjective.destination && <> · {t(`Next opponents: ${titleObjective.destination}`, `Следующие соперники: ${titleObjective.destination}`)}</>}
              </small>
            </div>
          </div>}
          {!premiumVisualResult && !showPayoffBeforeReview && earnedPayoff}
          {caseOpportunity && onReviewCase && <section className="x2-inset" data-testid="result-case-opportunity">
            <strong>{premiumVisualResult ? t('You can now afford a Sport case','Теперь хватает PP на спорт-кейс')
              : t('Your reward unlocked a Sport case','Награда открыла доступ к спорт-кейсу')}</strong>
            <p className="x2-small">{premiumVisualResult
              ? t(`Balance: ${caseOpportunity.availablePP} PP · Cost: ${caseOpportunity.price} PP`,
                  `Баланс: ${caseOpportunity.availablePP} PP · Цена: ${caseOpportunity.price} PP`)
              : <>{caseOpportunity.beforePP} → {caseOpportunity.availablePP} PP · {t('Price','Цена')}: {caseOpportunity.price} PP</>}</p>
            <button type="button" className="x2-btn is-small is-quiet" style={{minHeight:44}} data-testid="result-review-case"
              onClick={event=>onReviewCase(event.detail===0)}>{t('Review equipment case','Посмотреть кейс экипировки')}</button>
            <small className="x2-small">{premiumVisualResult ? t('Reviewing does not spend PP.', 'Просмотр не тратит PP.')
              : t('Review only. You can keep your PP and return to your match setup.',
                'Только просмотр. Можно сохранить PP и вернуться к подготовке матча.')}</small>
          </section>}
          {!veteranContinuation && veteranOutcomeProgress}
          {onReturnClubRevisit && <p className="living-result-note" data-testid="road8-revisit-result">
            {t('Earlier club Live · ordinary Arena rewards · Cup qualification unchanged.', 'Live в прежнем клубе · обычные награды Арены · отбор к кубкам без изменений.')}
          </p>}
          {!prioritizeFirstWinGear && titleProgressCard}
          {arenaCupProgress && !recapNext && <p className="living-result-note" data-testid="result-arena-cup-progress">{arenaCupProgress}</p>}
          {arenaMeasured && <p className="living-result-note" data-testid="result-arena-objective" data-met={arenaMeasured.achieved}>
            <strong>{arenaMeasured.status}</strong> · {arenaMeasured.text}
            {arenaMeasured.requiresWin && <> · {arenaMeasured.requiresWin}</>}
          </p>}
          {tourEliminated && <p className="living-result-note" data-testid="result-tour-eliminated"><strong>Run ended.</strong> Win two qualifying sets to enter again.</p>}
          {tourScorecard && <section className="living-result-title-progress" data-testid="result-tour-scorecard"
            aria-label={t('Current tour scorecard', 'Зачёт текущего тура')}>
            <Trophy size={16} aria-hidden="true" />
            <div>
              <strong>{tourScorecard.title} · {t('Round counted', 'Раунд засчитан')}</strong>
              {tourScorecard.remaining.length > 0 && <small>{t('Cups still to score', 'Кубки без зачёта')}: {
                tourScorecard.remaining.map(event => ARENA_NAMES[ru ? 'ru' : 'en'][event]).join(' · ')
              }</small>}
            </div>
            <b>{tourScorecard.count}/{DELTA_ARENA_EVENTS.length}<span className="sr-only">{
              t(' tour rounds counted', ' раундов тура засчитано')
            }</span></b>
          </section>}
          {showPurse && !sealed && duplicateCash > 0 && !firstTitleDuplicate && <p className="x2-small x2-set-line" data-testid="wx-result-purse">
            {t('Match Cash', 'Деньги за сет')} · +{formatResultCash(setCash, ru)}
          </p>}
          {pilotPP>0 && <p className="x2-small x2-set-line" data-testid="wx-result-pilot-pp">
            {t('Earned career milestone','Заработанная веха карьеры')} · +{pilotPP} PP
            {!!pilotReward?.latePP && <> · {t('Athlete development','Развитие атлета')} +{pilotReward.latePP}</>}
            {!!pilotReward?.elitePP && <> · {t('Elite tours','Элитные туры')} +{pilotReward.elitePP}</>}
          </p>}
          {compactBreakdown !== undefined && !sealed && <div className="club-result-breakdown" aria-label={t('Point reward sources', 'Источники PP')}>
            <span data-testid="wx-set-pp" data-kind="counted">{t(`+${compactBreakdown} PP from sets (${outcome?.kind==='counted'?outcome.blockSize??8:8}/${outcome?.kind==='counted'?outcome.blockSize??8:8})`, `+${compactBreakdown} PP за сеты (${outcome?.kind==='counted'?outcome.blockSize??8:8}/${outcome?.kind==='counted'?outcome.blockSize??8:8})`)}</span>
            <span data-testid="wx-result-case-pp">{t(`+${casePP} PP from case`, `+${casePP} PP из кейса`)}</span>
          </div>}
          {outcome && compactBreakdown === undefined && <p className="x2-small x2-set-line" data-testid="wx-set-pp" data-kind={outcome.kind}>
            {outcome.kind === 'counted'
              ? outcome.awarded > 0
                ? t(`Counted set · ${outcome.blockSize??8}/${outcome.blockSize??8} · +${outcome.awarded} PP from sets`, `Зачётный сет · ${outcome.blockSize??8}/${outcome.blockSize??8} · +${outcome.awarded} PP за сеты`)
                : t(`Counted set · ${outcome.remainder}/${outcome.blockSize??8} toward set PP`, `Зачётный сет · ${outcome.remainder}/${outcome.blockSize??8} до PP за сеты`)
              : outcome.kind === 'shutout'
                ? (rpgGain === undefined ? t('Scoreless set · Cash and XP only, not counted for PP', 'Сухое поражение · только Cash и XP, без зачёта PP') : t('Scoreless set · No progress toward set PP', 'Сухое поражение · без зачёта PP за сеты'))
                : (rpgGain === undefined ? t('Practice set · Cash and XP only, not counted for PP', 'Тренировочный сет · только Cash и XP, без зачёта PP') : t('Practice set · No progress toward set PP', 'Тренировочный сет · без зачёта PP за сеты'))}
          </p>}
          {earned && !sealed && <div className="living-result-draws" ref={firstGearId || spotlightId ? firstEarnedGear : undefined}
            {...(firstGearId || spotlightId ? {tabIndex:-1,role:'region','data-testid':'result-first-earned-gear','aria-label':t('Earned case and equipment','Заработанный кейс и экипировка')} : {})}>
            {!prioritizeFirstWinGear && caseSourceNote}
            <ChestRevealStage receipt={earned} archive={state.archive} enabled={careerLifeResult}
              title={t('Earned case', 'Заработанный кейс')} ru={ru} t={t}
              fresh={Boolean(exactSource && reward.source === 'live' && liveRecord?.slot === `${state.athlete.createdAtMs}:delta:${state.matchSeq}` && rewardMotion)}
              externalSkip={showRewardAccent}>
            <ReceiptDraws plain={experience} resultCash={firstTitleDuplicate ? 'separate' : 'included'} receipt={earned} archive={state.archive} equipped={state.archive?.equipped ?? {}} t={t} ru={ru}
              action={(draw, comparison) => {
                const promoted=masteryDuplicateOutcome(state.archive,earned,draw.id)?.kind==='promoted';
                if(promoted && onReviewUpgrade && state.archive?.equipped[archiveModel(draw.id).slot]!==draw.id){
                  return <button type="button" className="x2-btn is-quiet" data-testid="px-review-merged-gear"
                    disabled={busy || Boolean(state.draft)} onClick={event=>onReviewUpgrade(draw.id,event.detail===0)}>
                    {t('Compare upgraded gear','Сравнить улучшенный предмет')}
                  </button>;
                }
                const ordinaryVerdict = premiumVisualResult && state.archive?.equipmentMastery === 1
                  ? compareToEquipped(state.archive.equipped, draw.id, state.archive).verdict : undefined;
                const action = receiptAction(draw.duplicate, comparison.verdict, ordinaryVerdict);
                if (action === 'none' || action === 'worn') return null;
                // An owned trade-off/alternative should open a comparison, not
                // a generic slot detour. The existing route returns to Matchday
                // without requiring the player to change their current loadout.
                if (action === 'inspect' && playedSetup && reward.won && onReviewUpgrade &&
                    state.archive?.owned.includes(draw.id)) {
                  const compare = t('Compare with worn gear', 'Сравнить с надетым');
                  return <button type="button" className="x2-btn is-quiet"
                    data-testid="px-review-earned-alternative" aria-label={`${compare} · ${archiveModelName(t, draw.id, true)}`}
                    disabled={busy} onClick={event => onReviewUpgrade(draw.id, event.detail === 0)}>
                    {compare}
                  </button>;
                }
                const equip = action === 'equip';
                const label = equip ? t('Equip', 'Надеть') : t('View Gear', 'Снаряжение');
                const actionControl = <button type="button" className={equip ? 'x2-btn px-equip' : 'x2-btn is-quiet'}
                  data-testid={equip ? 'px-equip-inline' : 'px-view-gear'} aria-label={`${label} · ${archiveModelName(t, draw.id, true)}`}
                  disabled={busy || Boolean(state.draft) || Boolean(rankedEvent?.active&&equip)} onClick={() => (equip ? onEquip : onViewGear)(draw.id)}>
                  {equipping === draw.id ? t('Equipping…', 'Надеваем…') : label}
                </button>;
                if (!equip || !onReviewUpgrade || reward.source !== 'live' || !reward.won) return actionControl;
                const review = t('Compare gear', 'Сравнить снаряжение');
                return <div className="living-result-gear-actions" data-testid="result-gear-actions" role="group"
                  aria-label={t('Earned gear options', 'Действия с наградной экипировкой')}>
                  {actionControl}
                  <button type="button" className="x2-btn is-quiet"
                    data-testid="px-review-upgrade" aria-label={`${review} · ${archiveModelName(t, draw.id, true)}`}
                    disabled={busy || Boolean(state.draft)} onClick={event => onReviewUpgrade(draw.id, event.detail === 0)}>
                    {review}
                  </button>
                </div>;
              }} />
            {unifiedRewardSpotlight && spotlightCandidates && <ReceiptOutfitFitting state={state} receipt={earned}
              t={t} ru={ru} disabled={busy || Boolean(state.draft) || Boolean(rankedEvent?.active) || Boolean(problemText)}
              reviewInGear={onViewGear}/>}
            </ChestRevealStage>
            {prioritizeFirstWinGear && caseSourceNote}
          </div>}
          {prioritizeFirstWinGear && preparationNote}
          {prioritizeFirstWinGear && titleProgressCard}
  </>;
  const after = <>
          {!compactAnalysis && (firstGearId || showPayoffBeforeReview) && courtReview}
          {crownCupAvailable && !recapNext && <p className="living-result-note" data-testid="result-crown-cup">
            {t('Legacies Cup is available in Career.', 'Кубок наследия доступен в карьере.')}
          </p>}
          {clubGoalNote && <p className="living-result-note" data-testid="result-club-goal">{clubGoalNote}</p>}
          {buildStep}
          {!(worldResult && prioritizeFirstWinGear && worldSteps) && story}
          {prioritizeFirstWinGear && investOpen && trainerReview}
  </>;
  const road = <>
          {recapNext && !firstTitleDuplicate && (
            <section className="club-result-road" data-testid="result-rivalry-road"
              aria-label={t('From this set to what comes next', 'От этого сета к следующему шагу')}>
              {!compactOptions && <>
                <div><small>{t('Completed set', 'Завершённый сет')}</small><strong>{reward.rival}</strong></div>
                <ArrowRight className="club-result-road-arrow" size={16} aria-hidden="true" />
              </>}
              <div><small>{arenaReview ? arenaReview.kind==='qualifier'?t('Qualifying opponent','Соперник по отбору'):t('Cup setup','Подготовка кубка') : tone === 'milestone' || importedLeg ? t('Next stop', 'Далее') : reward.won
                ? t('Next opponent', 'Следующий соперник') : t('Rematch opponent', 'Соперник по реваншу')}</small>
                <strong id={recapDestinationId}>{recapNext}</strong></div>
              {titleObjective && <p id={titleObjectiveId} data-testid="result-title-objective">
                {titleObjective.titleTrack} · {titleObjective.count}/{titleObjective.goal}
                {titleObjective.destination && <> · {t(`Next opponents: ${titleObjective.destination}`, `Следующие соперники: ${titleObjective.destination}`)}</>}
              </p>}
              {firstWinRetry && <p id={firstWinRetryId} data-testid="result-first-win-goal">
                {t('Win a set to earn your first gear case.', 'Выиграйте сет, чтобы получить первый кейс экипировки.')}
              </p>}
              {arenaReview && <p data-testid="result-arena-return-stakes">
                {arenaReview.kind==='qualifier' ? <>{t('Wins to reopen Cups','Победы для доступа к кубкам')}: {arenaReview.qualifyingWins}/2 · {t('Next cup goal','Следующая цель')}: {ARENA_NAMES[ru?'ru':'en'][arenaReview.event]}</> :
                  <>{ARENA_NAMES[ru?'ru':'en'][arenaReview.event]} · {!reward.liveCup && !careerWorldPage() && <>{t('Quick','Быстрый сет')} · </>}{tactic(arenaReview.plan)}</>}
                {arenaReview.tour && <> · {arenaReview.tour==='styles'?t('Styles tour','Тур стилей'):t('Mastery tour','Тур мастерства')} {arenaReview.count}/{DELTA_ARENA_EVENTS.length}</>}
              </p>}
              {recapProgress && <p data-testid={crownCupAvailable ? 'result-crown-cup' : 'result-arena-cup-progress'}>
                {recapProgress}
              </p>}
            </section>
          )}
  </>;
  const options = <>
          <ResultOptions {...(compactOptions && !calm ? {className:"living-result-pilot-options", "data-testid":"pilot-result-options"} : {})}>
          {compactOptions && !calm && <summary>{t('Other options', 'Другие действия')}</summary>}
          {onReturnClubRevisit && onVeteranRematch && (primaryVeteranRematch
            ? <button type="button" className="x2-btn is-quiet" style={{minHeight:44}}
                disabled={busy} data-testid="road8-revisit-return-arena" onClick={event=>onReturnClubRevisit(event.detail===0)}>
                {t('Back to Arena','Назад на Арену')}</button>
            : <button type="button" className="x2-btn is-quiet" style={{minHeight:44}}
                disabled={busy} data-testid="road8-revisit-rematch" onClick={event=>onVeteranRematch(event.detail===0)}>
                {t(`Review rematch setup vs ${reward.rival}`, `К реваншу с ${reward.rival}`)}</button>)}
          {onReturnClubRevisit && onNextVeteran && nextClubRevisit(veteranProgress) && !(primaryVeteranRematch && nextClubRevisit(veteranProgress)?.rival===reward.rival) && <button type="button" className="x2-btn is-quiet" style={{minHeight:44}}
            disabled={busy} data-testid="road8-revisit-next-rival" onClick={event=>onNextVeteran(event.detail===0)}>
            {t(`Prepare vs ${nextClubRevisit(veteranProgress)!.rival}`, `Подготовка к встрече: ${nextClubRevisit(veteranProgress)!.rival}`)}
          </button>}
          {onChooseClubRevisit && <button type="button" className="x2-btn is-quiet" style={{minHeight:44}}
            disabled={busy} data-testid="road8-revisit-choose-next"
            onClick={event=>onChooseClubRevisit(event.detail===0)}>{t('Choose another veteran rivalry','Выбрать другую ветеранскую встречу')}</button>}
          {firstLossTrainingChoice && secondaryActions}

          {crownMasteryProgress && !busy && !problemText && <button type="button" className="x2-btn is-quiet"
            style={{minHeight:44}} data-testid="crown-mastery-live-result"
            onClick={event => crownMasteryProgress.open(event.detail === 0)}>
            {t(arenaCopy(`Winning setup saved · Crown Mastery ${crownMasteryProgress.total}/2`),
              `Победный план сохранён · Мастерство ${crownMasteryProgress.total}/2`)}
          </button>}
          {onReviewCrownSeries && !busy && !problemText && <button type="button" className="x2-btn is-quiet"
            data-testid="wx-crown-series-return" onClick={event=>onReviewCrownSeries(event.detail===0)}>
            {t(arenaCopy('Back to Crown Club Series'),'К клубной серии после Короны')}
          </button>}
          {changeoverReview && setupReview?.rival === changeoverReview.rival && <>
            <p className="x2-small" data-testid="wx-result-changeover">
              {t(`After game 1: ${tactic(changeoverReview.from)} → ${tactic(changeoverReview.to)}`,
                `После первого гейма: ${tactic(changeoverReview.from)} → ${tactic(changeoverReview.to)}`)}
            </p>
            <button type="button" className="x2-btn is-quiet" style={{minHeight:44}} data-testid="wx-reward-use-changeover"
              onClick={event=>changeoverReview.open(event.detail===0)}>
              {winSetup
                ? t(`Prepare vs ${changeoverReview.rival} with ${tactic(changeoverReview.to)}`,
                    `Подготовиться к ${changeoverReview.rival}: ${tactic(changeoverReview.to)}`)
                : t(`Prepare rematch with ${tactic(changeoverReview.to)}`, `Подготовить реванш: ${tactic(changeoverReview.to)}`)}
            </button>
          </>}
          {!promoteSetup && setupReviewAction}
          {savedWinHint && <p className="x2-small" id="result-banked-win-development" data-testid="result-banked-win-development">{savedWinHint}</p>}
          {!prioritizeFirstWinGear && investOpen && trainerReview}
          {!firstLossTrainingChoice && secondaryActions}
          </ResultOptions>
  </>;
  const resultVenueSlugs = ['municipal-club', 'regional-clay-circuit', 'coastal-masters', 'champions-arena'] as const;
  const resultVenueIdx = playedVenue?.index ?? titleFrontier?.index ?? Math.min(3, Math.max(0, state.cleared));
  const resultVenueSrc = noirScene
    ? `/assets/career-art/matchday/${resultVenueSlugs[resultVenueIdx] ?? 'champions-arena'}.webp`
    : undefined;
  return (
    <div ref={dialog} onKeyDown={keyboardSafe ? keepFocus : undefined} className="x2-sheet-backdrop" role="dialog" aria-modal="true" aria-labelledby="x2-result-title">
      <section ref={adaptiveReceipt ? receiptSheet : undefined} className={`x2-sheet is-${tone} x6 beta-result living-result`} data-testid="unified-result" data-premium2={premium2 || undefined} data-wave1-art={wave1Art || undefined} data-source={reward.source} data-outcome={tone} data-result-recognition={arenaRecognition?.kind ?? (firstCareerWin ? 'first-win' : titleArt ? 'club-title' : undefined)} data-club-result={clubhouse || undefined} data-alpha-art={typeof location !== 'undefined' &&
        unifiedAlphaEnabled(location.pathname,location.hostname,new URLSearchParams(location.search)) || undefined} data-payoff-first={showPayoffBeforeReview || undefined} data-receipt-adaptive={adaptiveReceipt || undefined} data-first-win-gear={prioritizeFirstWinGear || undefined} data-premium-result-pilot={premiumVisualResult || undefined} data-calm={calm || undefined} data-court-noir-result={noirScene || undefined} data-news={news} data-earned-gear-payoff={earnedGearPayoffFirst || undefined} data-ordinary-three-rewards={earnedGearPayoffFirst || ordinaryLossPayoffStrip || undefined} data-rival-breakthrough={brokenLossRun || undefined}>
        {resultVenueSrc && <img className="cn-result-venue-art" src={resultVenueSrc} alt="" aria-hidden="true" decoding="async" />}
        <div className="living-result-main" ref={adaptiveReceipt ? receiptBody : undefined} {...(adaptiveReceipt && !accessibleSummary ? { tabIndex: -1 } : undefined)} {...(accessibleSummary && {
          'data-testid': 'next-result-summary',
          tabIndex: 0,
          role: 'region',
          'aria-label': t('Score and rewards', 'Счёт и награды'),
        })}>
          <Scorecard {...scorecardProps}>
            {clubhouse && <ResultHeroSpotlight tone={tone} />}
            <header className="living-result-top" data-reward-accent={showRewardAccent ? (titleArt || arenaRecognition ? 'title' : 'first-win') : undefined}>
              {showRewardAccent && rewardMotion && <span className="living-result-earned-sparkle" aria-hidden="true"><Sparkles size={20} /></span>}
              <div className="living-result-heading">
                {titleArt && titleFrontier ? <>
                  {unifiedAlphaVisualWorldEnabled() && visualWorldClubTrophy(titleFrontier.index) && (
                    <CareerArtImg className="vw-result-trophy" src={visualWorldClubTrophy(titleFrontier.index)!} alt="" width={52} height={52}
                      data-testid="vw-result-earned-trophy" fallback={null} />
                  )}
                  <CareerArtImg className="club-result-earned-crest" src={titleArt} alt="" width={36} height={36}
                    data-testid="wx-result-earned-club-emblem" fallback={<Sign size={19} aria-hidden="true" />} />
                  <div className="club-result-earned-title">
                    <h2 id="x2-result-title" tabIndex={-1}>{alphaTest()&&titleFrontier.index===3?'Arena Champion':title}</h2>
                    <small data-testid="wx-result-earned-club-name">{venueName(titleFrontier.name, ru)}</small>
                  </div>
                </> : arenaRecognition && arenaRecognition.kind !== 'elite-tour' ? <>
                  <CareerArtImg className="club-result-earned-crest" src={DUET_CUP_MEDALS[arenaRecognition.event]}
                    alt="" width={36} height={36} data-testid="wx-result-earned-cup-medal" fallback={<Sign size={19} aria-hidden="true"/>}/>
                  <h2 id="x2-result-title" tabIndex={-1}>{title}</h2>
                </> : arenaRecognition?.kind === 'elite-tour' ? <>
                  <Sign size={19} aria-hidden="true"/>
                  <div className="club-result-earned-title">
                    <h2 id="x2-result-title" tabIndex={-1}>{title}</h2>
                    <small>{t(`Completed: ${arenaRecognition.ordinal}`,`Пройдено: ${arenaRecognition.ordinal}`)}
                      {arenaRecognition.masteryEarned && <> · {t(`${arenaName} mastery earned`,`Мастерство получено: ${arenaName}`)}</>}</small>
                  </div>
                </> : <><Sign size={19} aria-hidden="true" /><h2 id="x2-result-title" tabIndex={-1}>{title}</h2></>}
              </div>
              <span className="living-result-mode">
                {source}
                {playedVenue && <span className="living-result-mode-venue" data-testid="wx-result-played-venue">
                  {playedVenueArt && <CareerArtImg src={playedVenueArt} width={18} height={18}
                    decoding="async" fallback={null} />}
                  {venueName(playedVenue.name, ru)}
                </span>}
              </span>
            </header>
            {showRewardAccent && rewardMotion && !worldResult && <button className="living-result-skip-reward" type="button" onClick={event => {
              const heading = event.currentTarget.parentElement?.querySelector<HTMLElement>('#x2-result-title');
              setSkippedReward(true);
              heading?.focus();
            }}>{t('Skip effect', 'Пропустить эффект')}</button>}
            {scorePair ? <div className={`living-result-board living-result-paired-board${clubhouse ? " club-result-faceoff" : ""}`} data-side-win={reward.won ? 'near' : 'far'}>
              <div className="x2-small living-result-own-label">{athleteArt}<span>{pairLabel}</span></div>
              <div className="living-result-rival" data-rival-identity={resultRivalAccent ? reward.rival : undefined} style={resultRivalAccent}>
                {clubhouse ? <div className="club-result-rival-art">
                  <X3PairArt name={reward.rival} variant="faceoff" eager testId="wx-result-pair-art" />
                </div> : <X3PairArt name={reward.rival} eager testId="wx-result-pair-art" />}
                <strong>{reward.rival}</strong>
              </div>
              <div className="x2-score living-result-score-pair" role="img" data-testid="wx-result-score"
                aria-label={`${pairLabel} ${scorePair[1]}, ${reward.rival} ${scorePair[2]}`}>
                <span data-win={reward.won || undefined}>{scorePair[1]}</span><span className="cn-score-dash" aria-hidden="true">–</span><span data-win={!reward.won || undefined}>{scorePair[2]}</span>
              </div>
            </div> : <div className="living-result-board">
              <div>
                <span className="x2-small club-result-single-label">{athleteArt}{pairLabel}</span>
                <div className="x2-score" data-testid="wx-result-score">{reward.scoreLabel}</div>
              </div>
              <div className="living-result-rival" data-rival-identity={resultRivalAccent ? reward.rival : undefined} style={resultRivalAccent}>
                <X3PairArt name={reward.rival} eager testId="wx-result-pair-art" />
                <strong>{reward.rival}</strong>
              </div>
            </div>}
            <RatingResult seq={state.matchSeq} />
            <RoadResult seq={state.matchSeq} />
            {firstContribution && <p className="cn-result-reaction living-result-career-reaction" data-testid="cw-first-set-contribution">{firstContribution}</p>}
            {rivalVoice && <RivalVoice name={reward.rival} speech={rivalVoice} anonymous={generatedResultRival} gesture={reward.won ? 'nod' : 'lift'} testId="wx-result-rival-voice" />}
            {calm && taskWorld && <TaskChip world={taskWorld} seq={state.matchSeq} bonus={taskReceipt} />}
            {readyContract && <button type="button" className="cn-result-reaction cn-result-contract living-result-career-reaction" data-testid="wx-result-contract-ready" onClick={event=>onReviewContract?.(event.detail===0)}>Sponsor reward ready · {readyContract.badge.replace(/ ready$/,'')} <span aria-hidden="true">›</span></button>}
            {ratingRoad ? !opened && <AlphaResultGate/> : clubWay && <ResultRoad road={clubWay} back={rematchPrize} />}
            {opened && <NextClubCard next={opened}>{titleDoorsCopy && <p className="cn-result-reaction living-result-career-reaction" data-testid="wx-result-career-reaction" data-reaction-kind="title" data-first-champion-doors>{titleDoorsCopy}</p>}</NextClubCard>}
            {!clubWay && !opened && visibleReaction && <p className="cn-result-reaction living-result-career-reaction" data-testid="wx-result-career-reaction" data-reaction-kind={visibleReaction.kind} data-first-champion-doors={Boolean(titleDoorsCopy)||undefined}>{ru?(titleDoorsCopy??visibleReaction.text):arenaCopy(titleDoorsCopy??visibleReaction.text)}</p>}
            {earnedGearPayoffFirst && earnedPayoff}
            {(!calm || news === 'item') && spotlight}
            {noirCasePayoff && earnedPayoff}
            {sealed && caseRow}
            {premiumVisualResult && !unifiedRewardSpotlight && !noirCasePayoff && !earnedGearPayoffFirst && earnedPayoff}
            {firstGearId && <button type="button" className={`x2-btn is-quiet${worldFirstReward ? " wf-first-gear" : ""}`} style={{minHeight:44,maxWidth:'100%',whiteSpace:'normal'}}
              data-testid="result-first-reward-jump" onClick={()=>{
                const target=firstEarnedGear.current;
                if(!target)return;
                openSheet(target);
                revealMatchDetail(target);
                target.focus({preventScroll:true});
                target.scrollIntoView({block:'start',inline:'nearest'});
              }}>
              {worldFirstReward ? <>
                <span className="wf-prize-art" data-testid="wf-prize-art"><CollectionItemArt id={firstGearId} /></span>
                <span className="wf-prize-copy"><small>{t('Earned gear','Полученная вещь')}</small><strong>{archiveModelName(t,firstGearId,true)}</strong><span>{t('View earned gear','К полученной вещи')}</span></span>
                <ArrowRight size={15} aria-hidden="true" />
              </> : <>{t('View earned gear','К полученной вещи')} · {archiveModelName(t,firstGearId,true)}</>}
            </button>}
            {wearPrize}
            {premiumVisualResult && unifiedRewardSpotlight && !noirCasePayoff && !earnedGearPayoffFirst && earnedPayoff}
            {!premiumVisualResult && showPayoffBeforeReview && earnedPayoff}
            {calm ? <ResultWorld part="advice" planInCta={Boolean(mergedPlanRematch)} {...worldFacts} /> : setStory}
            {recoveryBeforePoint && !reviewTitleDevelopment && pointCard}
            {!compactAnalysis && seriesOutcome}
            {!compactAnalysis && !firstGearId && !showPayoffBeforeReview && courtReview}

          </Scorecard>

          {!calm && receipts}
          {problemText && <p role="alert" className="living-result-note">{problemText}</p>}
          {equipFailed && <p role="alert" className="living-result-note">{t('Could not equip. Try again or keep playing.', 'Не удалось надеть. Повторите или продолжите игру.')}</p>}
          {newPoint && !unifiedAlphaVisualWorldEnabled() && <p className="living-result-note" data-testid="result-new-point">{t('New skill point earned', 'Заработано очко развития')}</p>}
          {!calm && after}
        </div>
        {adaptiveReceipt && moreBelow && (
          <button
            type="button"
            className="living-result-scroll-cue"
            data-testid="result-scroll-more"
            ref={scrollCue}
            onClick={() => {
              const body = receiptBody.current;
              if (!body) return;
              if (document.activeElement === scrollCue.current) body.focus({ preventScroll: true });
              const reduce = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
              body.scrollBy({
                top: Math.max(160, Math.round(body.clientHeight * 0.65)),
                behavior: reduce ? 'auto' : 'smooth',
              });
            }}
          >
            <ChevronDown size={15} aria-hidden="true" />
            {earned ? t('More below · Gear & details', 'Ниже · Снаряжение и детали') : t('More below · Set details', 'Ниже · Детали сета')}
          </button>
        )}
        <footer ref={adaptiveReceipt ? receiptFooter : undefined} className="living-result-actions" data-receipt-route={recapNext ? tone : undefined}
          data-veteran-continuation={veteranContinuation || undefined}>
          {veteranContinuation && veteranOutcomeProgress}
          {!calm && road}
          {rankedEvent&&<section className="x2-inset" data-testid="ranked-event-receipt" data-cup-won={cupWon || undefined}>
            {cupWon && <figure className="cw-cup-won" aria-hidden="true"><TitleArt id={`cup-${rankedEvent.tier ?? 'open'}`} /></figure>}
            <strong>{rankedEvent.format==='cup'?(rankedEvent.tier==='world'?t(alphaTest() && cupWon && exactSource && reward.won?'World Cup · Crown':'World Cup · TEST','Мировой чемпионат · TEST'):rankedEvent.tier==='national'?t('National Cup','Национальный кубок'):rankedEvent.tier==='regional'?t('Regional Cup','Региональный кубок'):t('Open Cup','Открытый кубок')):t('World League','Мировая лига')} · {t(`Event ${rankedEvent.ordinal}`,`Событие ${rankedEvent.ordinal}`)}</strong>
            {!rankedHeadline && <p className="x2-small">{rankedEvent.active?t(`Set counted. Next: ${rankedEvent.nextRival??''}`,`Сет засчитан. Далее: ${rankedEvent.nextRival??''}`):
              rankedEvent.format==='cup'?rankedEvent.placement==='champion'?t(alphaTest() && cupWon && exactSource && reward.won && rankedEvent.tier==='world'?'Real final won · Crown Champion':'Real final won · Cup champion','Настоящий финал выигран · чемпион кубка'):rankedEvent.placement==='runner-up'?t('Final played · Runner-up','Финал сыгран · финалист'):t('Semifinal completed · eliminated','Полуфинал сыгран · выбывание'):rankedEvent.place!==undefined?t(`Both real sets completed · place ${rankedEvent.place}`,`Оба реальных сета сыграны · место ${rankedEvent.place}`):t('Event completed.','Событие завершено.')}</p>}
            {careerInc?.world&&<DivisionLine div={liveRecord?.setup.rankedEventV1?.div} road={worldCareer?.sources?.cups?.division}/>}
            {careerInc?.world?!rankedEvent.active&&<RankGain state={state} inc={careerInc} ru={ru}/>:<small>{t('Ordinary match rewards only.','Только обычные награды матча.')}</small>}
          </section>}
          {rankedEvent?.followup&&!careerInc?.world&&!rankedEvent.active&&!busy&&!problemText&&<section className="x2-inset" data-testid="ranked-result-followup">
            <strong>{rankedEvent.placement==='champion'?t('Next competition','Следующее соревнование'):t('Prepare a new attempt','Подготовьте новую попытку')}</strong>
            <p className="x2-small">{rankedEntryLabel(rankedEvent.followup.tier,t)} · {t('Semifinal','Полуфинал')} · {rankedEvent.followup.rival}</p>
            <RankedEntryActions id="ranked-result-followup" t={t} disabled={false} techniques={rankedEvent.followup.techniquesAvailable}
              onGear={keyboard=>rankedEvent.followup?.prepare('equipment',keyboard)}
              onSection={(section,keyboard)=>rankedEvent.followup?.prepare(section,keyboard)}/>
          </section>}
          {reviewTitleDevelopment && pointCard}
          {hasPrimary && <button type="button" autoFocus={!reviewTitleDevelopment && !adaptiveReceipt && !prioritizeFirstWinGear}
            ref={!reviewTitleDevelopment && !adaptiveReceipt && prioritizeFirstWinGear ? focusFirstWinAction : undefined} className={`x2-cta is-block${mergedPlanRematch ? ' cn-rematch-plan-cta' : ''}`}
            data-title-recovery-secondary={reviewTitleDevelopment || undefined}
            data-testid={tourEliminated || reward.won || !immediateAction ? 'wx-reward-next' : 'wx-reward-rematch'} disabled={busy}
            aria-label={roadNextStep || tourEliminated ? primaryLabel : mergedPlanRematch ? `Rematch with ${planWord(mergedPlanRematch.plan, t, PLAN_LABELS.en[mergedPlanRematch.plan])} · ${reward.rival}` : rankedEvent?primaryLabel:onReturnClubRevisit ? primaryLabel : arenaReview ? `${primaryLabel} · ${arenaReview.rival}` : reward.won ? qualification?.titleReady ? `${primaryLabel} · ${qualification.rival}` : primaryLabel : `${primaryLabel} · ${reward.rival}`}
            aria-describedby={titleObjective ? titleObjectiveId : firstWinRetry ? firstWinRetryId : recapNext && (arenaReview || reward.won && !qualification?.titleReady) ? recapDestinationId : undefined}
            onClick={event => roadNextStep ? onNext(event.detail===0, false) : tourEliminated ? onHome(event.detail===0) : mergedPlanRematch && onWorldFix ? onWorldFix([{ do: 'choose', choice: mergedPlanRematch.choice! }, { do: 'plan', plan: mergedPlanRematch.plan }], event.detail === 0) : rankedEvent?rankedEvent.open(event.detail===0):primaryVeteranRematch ? onVeteranRematch?.(event.detail===0) : onReturnClubRevisit ? onReturnClubRevisit(event.detail===0) : arenaReview ? onReviewArena?.(event.detail===0) : reward.won ? onNext(event.detail === 0, Boolean(titleObjective || seriesFollowup)) : onRematch?.(event.detail === 0)}>
            <Next size={17} aria-hidden="true" />
            {mergedPlanRematch && !roadNextStep ? <span className="cn-rematch-plan-copy"><b>Rematch · {planWord(mergedPlanRematch.plan, t, PLAN_LABELS.en[mergedPlanRematch.plan])}</b><small>{mergedPlanRematch.why[0]}</small></span> : primaryLabel}
          </button>}
          {trialDecision && !problemText && <TrialResultDecision controls={trialDecision} t={t} busy={busy} />}
          {!calm && (promoteTraining || promoteSetup) && <div className="living-result-visible-next-choice" data-testid="result-visible-next-choice">
            {promoteTraining ? trainAction : setupReviewAction}
          </div>}
          {!calm && compactOptions && directAllocation}
          {calm ? <div className="cw-result-foot" data-has-replay={!ru && Boolean(inspectFinal) || undefined}>
            {homeButton}
            {!ru && inspectFinal && <WatchRally record={inspectFinal} locale='en' compact />}
            <button type="button" className="x2-btn is-quiet" data-testid="cw-result-more" aria-haspopup="dialog" onClick={() => { setDetailsSeen(true); openSheet(details.current); }}><ListPlus size={17} aria-hidden="true" />Details</button>
          </div> : options}
        </footer>
        {calm && <Sheet id="cw-result-details" title="Set details" ref={details}>
          {noirScene ? <>
            {focusedDebrief && <section className="road12-result-review" data-testid="road12-result-review" aria-label="Match review">
              {directCounterReview && pointReview}
              {openingSetupNote}
              {setSummary}
              {!directCounterReview && pointReview}
            </section>}
            <MatchDisclosure title={inspectFinal ? 'Set story & replay' : 'Set story'} id="road8-rally-report">{setStory}</MatchDisclosure>
            <MatchDisclosure title="Rewards &amp; progress" id="road8-receipts">
              <p>Cash +{formatResultCash(displayedCash, false)} · XP +{rpgGain ?? reward.xp}{shownPp > 0 && <> · PP +{shownPp}</>}</p>
              {news !== 'item' && spotlight}{news !== 'point' && pointCard}{athleteCadence}{receipts}{after}{road}
            </MatchDisclosure>
          </> : <>{setStory}{news !== 'item' && spotlight}{news !== 'point' && pointCard}{athleteCadence}{receipts}{after}{road}</>}
          {promoteTraining ? trainAction : promoteSetup && setupReviewAction}{news === 'point' ? null : directAllocation}{options}
        </Sheet>}
      </section>
    </div>
  );
}
