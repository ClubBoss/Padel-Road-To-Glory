import { PlanContext, PrefixObservations, planDescription } from '../../experimental/bplus/SportingContext';
import { PurseBreakdown } from '../../experimental/v10a/SunnyUi';
import type { RacketSpecs } from '../../core/types';
import { MasterclassResultScene, type DeltaCelebration } from '../../experimental/w19/visual/MasterclassResultScene';
import { MasterclassRewardFeedback } from '../../experimental/w19/visual/MasterclassRewardFeedback';
import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import {
  ArrowRight,
  Flame,
  Info,
  Play,
  Pause,
  Shield,
  SkipForward,
  Sparkles,
  Compass,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { soundFx } from '../../adapters/audio/soundFx';
import { loadUiPrefs, saveUiPrefs, type PlaybackSpeed } from '../../adapters/storage/uiPrefs';
import { formatCashCents } from '../../core/economy/ledger';
import {
  advancePlaybackPoint,
  highlightPoints,
  nextPlaybackPoint,
} from '../../core/match/highlights';
import type { CareerMatchReceipt } from '../../core/match/localLeague';
import type { CompetitionTier } from '../../core/match/competitionLadder';
import { initialPracticeScore, type PracticeMatch } from '../../core/match/practiceMatch';
import {
  cupName,
  cupRoundCount,
  cupRoundName,
  type CupReceipt,
} from '../../core/match/regionalCup';
import type { MatchPlan, RallyStroke } from '../../core/match/rallyTrace';
import type { ComebackPlaybook, RivalProfile } from '../../core/match/rivalProfiles';
import { formatShotBadge, RallyCourt, rallyFlight, strokeDurationMs, recordedLobDepth } from './RallyCourt';
import { RivalPairPortrait } from './RivalPairPortrait';
import type { IntegratedMatchStageProps } from '../../experimental/integratedMatch/IntegratedMatchStage';
import {
  buildEquipmentCoverageReport,
  mapNativeArchiveToEquipmentLoadout,
} from '../../experimental/integratedMatch/contract';
import {
  getIntegratedStrokeAudioCues,
  getStrokeContactPhase,
  integratedStrokeDurationMs,
} from '../../experimental/integratedMatch/nativeMatchAdapter';
import '../../experimental/integratedMatch/integratedMatch.css';

// Older replay presentation may draw its existing SVG court while authored
// canvas resources arrive; it never blocks the ordinary career shell.
const IntegratedMatchStage = lazy(() => import('../../experimental/integratedMatch/IntegratedMatchStage')
  .then(m => ({ default:m.IntegratedMatchStage }))
  .catch(() => ({ default:({ legacyFallback }:IntegratedMatchStageProps) => <>{legacyFallback}</> })));


const buttonStyle = 'min-h-[44px] rounded-xl px-3 py-2 text-xs font-bold padel-control';
const SPEEDS: readonly PlaybackSpeed[] = [1, 2, 4];

const PLAN_META: Record<
  MatchPlan,
  {
    title: string;
    subtitle: string;
    shiftCallout: string;
    tradeoff: string;
    keyStat: string;
    accent: string;
  }
> = {
  balanced: {
    title: 'Balanced',
    subtitle: 'Mix pace, depth & steady placement',
    shiftCallout: 'Staying balanced — mixing lobs, volleys, and clean depth.',
    tradeoff: 'Steady rhythm · lowers unforced errors',
    keyStat: 'All-round',
    accent: '#7AB8EC',
  },
  net_pressure: {
    title: 'Press the net',
    subtitle: 'Attack early with volleys & overheads',
    shiftCallout: 'Pressing the net — stepping forward for aggressive volleys & overheads!',
    tradeoff: 'More winners · risks getting lobbed deep',
    keyStat: 'Power',
    accent: '#E8A449',
  },
  patient_defense: {
    title: 'Defend deep',
    subtitle: 'Absorb pace, float lobs & counter off glass',
    shiftCallout: 'Defending deep — absorbing pace with high lobs & glass recoveries!',
    tradeoff: 'Outlasts rivals · longer rallies',
    keyStat: 'Agility + Control',
    accent: '#62BF94',
  },
};

const RU_PLAN_META: Record<MatchPlan, Pick<(typeof PLAN_META)[MatchPlan], 'title' | 'subtitle' | 'shiftCallout' | 'tradeoff' | 'keyStat'>> = {
  balanced: {title:'Баланс', subtitle:'Чередовать темп, глубину и точность', shiftCallout:'Сбалансированная игра: свечи, воллеи и глубина.', tradeoff:'Стабильный темп · меньше ошибок', keyStat:'Все характеристики'},
  net_pressure: {title:'Давить у сетки', subtitle:'Ранние атаки воллеями и ударами сверху', shiftCallout:'Давление у сетки: атакующие воллеи и удары сверху.', tradeoff:'Больше активных ударов · риск свечей', keyStat:'Сила'},
  patient_defense: {title:'Защита сзади', subtitle:'Гасить темп, свечи и контратаки от стекла', shiftCallout:'Глубокая защита: свечи и возвраты от стекла.', tradeoff:'Длиннее розыгрыши · защита от давления', keyStat:'Ловкость и контроль'},
};

function describeStrokeLine(
  stroke: RallyStroke,
  leftName: string,
  rightName: string,
  rivalNames: readonly string[],
  locale: 'en' | 'ru' = 'en',
): string {
  const isLeft = stroke.from.startsWith('left');
  const hitter =
    stroke.pair === 'player_pair'
      ? isLeft
        ? leftName
        : rightName
      : isLeft
        ? (rivalNames[0] ?? 'Rival A')
        : (rivalNames[1] ?? 'Rival B');
  if (locale === 'ru') {
    const descriptions: Record<RallyStroke['shot'],string> = {
      serve:'подаёт', smash:'завершает мощным смэшем', vibora:'закручивает вибору в угол', bandeja:'удерживает сетку бандехой',
      lob:'поднимает высокую свечу', volley:'атакует воллеем', glass_return:'возвращает мяч от стекла', chiquita:'мягко направляет мяч в ноги', return:'принимает подачу',
    };
    return hitter + ' · ' + (descriptions[stroke.shot] ?? 'направляет мяч в корт');
  }
  const badge = formatShotBadge(stroke).toLowerCase();
  switch (stroke.shot) {
    case 'serve':
      return `${hitter} opens with a crisp serve`;
    case 'smash':
      return `${hitter} unleashes a heavy overhead smash!`;
    case 'vibora':
      return `${hitter} cuts a biting víbora into the corner`;
    case 'bandeja':
      return `${hitter} controls the net with a deep bandeja`;
    case 'lob':
      return `${hitter} lifts a soaring lob to push rivals back`;
    case 'volley':
      return `${hitter} punches a sharp volley at the net`;
    case 'glass_return':
      return `${hitter} reads the back glass and counters!`;
    case 'chiquita':
      return `${hitter} drops a soft chiquita at their feet`;
    default:
      return `${hitter} drives a clean ${badge} across court`;
  }
}

export interface PostMatchNextStep {
  label: string;
  detail: string;
  tone: 'emerald' | 'amber' | 'gold';
  onAction: () => void;
}

export function PracticeMatchView({
  match,
  locale = 'en',
  kitStage,
  reducedMotion,
  muted,
  onToggleMute,
  onClose,
  receipt,
  cupReceipt,
  experimentalReceipt,
  presentationTier,
  onTactic,
  onPlaybackComplete,
  fixturePreview,
  athleteAxes,
  rivalAxes,
  rivalProfile,
  comebackPlaybook,
  onSparRematch,
  nextStep,
  careerPlayback,
  visual = false,
  competitivePending,
  careerFeedback,
  priorityFeedback,
  careerConsolidation,
  careerStyle,
  resumeAtChangeover = false,
  resumedOpening = false,
  careerReplay,
  artDirection,
  heroEquipment,
  productClub,
  consolidatedPresentation = false,
  refinedPresentation = false,
  finalUx = false,
  integratedMatch = false,
}: {
  match: PracticeMatch;
  locale?: 'en' | 'ru';
  kitStage: number;
  reducedMotion: boolean;
  muted?: boolean;
  onToggleMute?: () => void;
  onClose: () => void;
  receipt?: CareerMatchReceipt;
  cupReceipt?: CupReceipt;
  experimentalReceipt?: { cashCents: number; xp: number; detail: string; title?: string; celebration?: DeltaCelebration; extra?: ReactNode | ((history: boolean) => ReactNode); compact?: boolean; purse?: {gross:number;exchange:number}; featuredReward?: boolean; priorityReward?: boolean; awardKind?: 'cup'; };
  presentationTier?: CompetitionTier;
  fixturePreview?: string;
  onTactic?: (plan: MatchPlan) => boolean | number | Promise<boolean | number>;
  onPlaybackComplete?: () => void;
  athleteAxes?: { power: number; agility: number; control: number };
  rivalAxes?: { power: number; agility: number; control: number };
  rivalProfile?: RivalProfile;
  comebackPlaybook?: ComebackPlaybook;
  onSparRematch?: () => void;
  nextStep?: PostMatchNextStep;
  careerPlayback?: 'pending' | 'saved' | 'blocked';
  competitivePending?: boolean;
  careerFeedback?: ReactNode;
  priorityFeedback?: ReactNode;
  careerConsolidation?: boolean;
  visual?: boolean;
  careerStyle?: string;
  resumeAtChangeover?: boolean;
  resumedOpening?: boolean;
  careerReplay?: boolean;
  productClub?: number;
  consolidatedPresentation?: boolean;
  refinedPresentation?: boolean;
  finalUx?: boolean;
  integratedMatch?: boolean;
  artDirection?: import('../../experimental/bplus/ArtSlice').ArtDirection;
  heroEquipment?: {racketStyle?: RacketSpecs['visualStyle']; championShirt?: boolean; kitColors?: import('../../experimental/bplus/ArtSlice').KitColors; artLoadout?: import('../../experimental/bplus/ArtSlice').ArtKit['artLoadout']};
}) {
  const t = (en: string, ru: string) => locale === 'ru' ? ru : en;
  const planMeta = (plan: MatchPlan) => { const meta = locale === 'ru' ? {...PLAN_META[plan], ...RU_PLAN_META[plan]} : PLAN_META[plan]; return finalUx ? {...meta, subtitle:planDescription(plan,t), shiftCallout:t('Selected plan: ','Выбранная тактика: ')+meta.title} : meta; };
  const [shown, setShown] = useState(() => resumeAtChangeover
    ? match.events.findIndex(point => point.scoreAfter.gamesPlayer + point.scoreAfter.gamesOpponent === 2) + 1
    : 0);
  const [formationOpen, setFormationOpen] = useState(false);
  const [rulesOpen,setRulesOpen]=useState(false);
  const rulesButton=useRef<HTMLButtonElement>(null);
  useEffect(()=>{
    if(!refinedPresentation||!rulesOpen)return;
    const close=(e:KeyboardEvent)=>{if(e.key==='Escape'){setRulesOpen(false);rulesButton.current?.focus();}};
    window.addEventListener('keydown',close);
    return ()=>window.removeEventListener('keydown',close);
  },[refinedPresentation,rulesOpen]);
  const [repeatedPlayback,setRepeatedPlayback] = useState(false);
  const [playing, setPlaying] = useState(!reducedMotion);
  const [step, setStep] = useState(0);
  const [speed, setSpeed] = useState<PlaybackSpeed>(() => loadUiPrefs().playbackSpeed);
  const [highlightMode, setHighlightMode] = useState(false);
  const [holding, setHolding] = useState(false);
  const [savingTactic, setSavingTactic] = useState(false);
  const [chosenShift, setChosenShift] = useState<MatchPlan | null>(null);
  const [shiftAppliedAtPoint, setShiftAppliedAtPoint] = useState<number | null>(null);
  const highlights = highlightMode ? highlightPoints(match.events) : null;
  const done = shown >= match.events.length;
  const titleRef = useRef<HTMLHeadingElement>(null);
  const resultRef = useRef<HTMLHeadingElement>(null);
  const jumpedToResult = useRef(false);
  const victorySoundPlayed = useRef(false);

  const changeSpeed = (nextSpeed: PlaybackSpeed) => {
    setSpeed(nextSpeed);
    saveUiPrefs({ playbackSpeed: nextSpeed });
  };

  useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    titleRef.current?.focus({ preventScroll: true });
  }, []);

  useLayoutEffect(() => {
    if (!done || (!careerPlayback && !jumpedToResult.current)) return;
    jumpedToResult.current = false;
    resultRef.current?.scrollIntoView({ block: careerPlayback ? 'start' : 'center', behavior: 'instant' });
    resultRef.current?.focus({ preventScroll: true });
  }, [done]);

  useEffect(() => {
    if (done && !victorySoundPlayed.current) {
      victorySoundPlayed.current = true;
      if (match.winner === 'player_pair') {
        soundFx.playTone('victory');
      } else {
        soundFx.playTone('point_loss');
      }
    } else if (!done) {
      victorySoundPlayed.current = false;
    }
  }, [done, match.winner]);

  useEffect(() => {
    if (done) onPlaybackComplete?.();
  }, [done, onPlaybackComplete]);

  const tacticalPoint = onTactic
    ? match.events.findIndex((e) => e.scoreAfter.gamesPlayer + e.scoreAfter.gamesOpponent === 2) + 1
    : 0;
  const awaitingTactic = Boolean(tacticalPoint && shown === tacticalPoint && !done);
  const upcoming = match.events[shown];
  const stroke = upcoming?.rally?.strokes[step];
  const nextStroke = upcoming?.rally?.strokes[step + 1];
  const previousStroke = step > 0 ? upcoming?.rally?.strokes[step - 1] : undefined;
  const activeStroke =
    !done && !awaitingTactic && !holding && (playing || step > 0 || presentationTier !== undefined) ? stroke : undefined;

  const priorPoint=match.events[shown-1];
  const previousScore=match.events[shown-2]?.scoreAfter??initialPracticeScore();
  const keyHold=Boolean(priorPoint&&(priorPoint.scoreAfter.gamesPlayer!==previousScore.gamesPlayer||priorPoint.scoreAfter.gamesOpponent!==previousScore.gamesOpponent||previousScore.isTieBreak||previousScore.pointDisplayPlayer==='40'&&previousScore.pointDisplayOpponent==='40'||priorPoint.perkActivation||priorPoint.causalExchange?.net?.steps.some(z=>z.action==='lob'&&z.actor==='player_pair'&&!z.terminal&&z.before.net!=='player_pair'&&z.after.net==='player_pair')));
  // Isolated pilot: one normalized presentation phase for progression and court.
  // No mutation of recorded events, scoring or persistence.
  const motionRig =
    integratedMatch ||
    (artDirection === 'raster' &&
      typeof window !== 'undefined' &&
      [
        'bplus-sport-motion-rig',
        'bplus-sport-formative-vfx',
        'bplus-sport-vertical-slice',
        'bplus-sport-art-acceptance',
        'bplus-sport-living-world',
        'bplus-sport-premium-diorama',
        'bplus-sport-canonical-home',
        'bplus-sport-premium-equipment',
        'bplus-sport-premium-racket',
        'bplus-sport-collection-identity',
        'bplus-sport-shoes-art',
        'bplus-sport-representative-kit',
        'bplus-sport-athlete-identity',
        'bplus-sport-hybrid-art',
        'bplus-sport-integrated-match',
      ].includes(new URLSearchParams(window.location.search).get('sportfirst') ?? ''));
  const integratedSearch = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
  const framingParam = integratedSearch?.get('framing');
  const integratedFraming =
    framingParam === 'B'
      ? ('B' as const)
      : framingParam === 'C'
        ? ('C' as const)
        : ('Cplus' as const);
  const integratedMatchDebug = integratedSearch?.get('matchDebug') === '1';
  const integratedForceLegacy = integratedSearch?.get('renderer') === 'legacy';
  const motionPhase = useRef(0);
  const motionDisplayed = useRef(0);
  const motionPaused = useRef(false);
  const motionKey = shown+':'+step+':'+holding;
  const priorMotionKey = useRef('');
  if(priorMotionKey.current!==motionKey){priorMotionKey.current=motionKey;motionPhase.current=0;motionDisplayed.current=0;}
  // Shot-aware readable cadence at 1x, scaling cleanly for 2x (W17 candidate default) and 4x
  useEffect(() => {
    if (!playing || done || awaitingTactic) return;
    const length = upcoming?.rally?.strokes.length ?? 0;
    const delayMs = holding
      ? Math.max(260, Math.round((refinedPresentation&&!keyHold?640:1050) / speed))
      : length
        ? integratedMatch
          ? integratedStrokeDurationMs(stroke, nextStroke, speed)
          : strokeDurationMs(stroke, nextStroke, speed)
        : Math.max(260, Math.round(860 / speed));

    const advance = () => {
      if (holding) {
        setHolding(false);
        setShown((n) =>
          nextPlaybackPoint(
            n,
            match.events.length,
            highlightMode ? highlightPoints(match.events) : null,
          ),
        );
      } else if (step + 1 < length) {
        setStep((n) => n + 1);
      } else {
        setStep(0);
        setShown((n) => Math.min(n + 1, match.events.length));
        setHolding(true);
      }
    };
    if(motionRig){
      motionPaused.current=false;
      let raf=0,last=performance.now();
      const tick=(now:number)=>{
        if(motionPaused.current)return;
        motionPhase.current=Math.min(1,motionPhase.current+Math.max(0,Math.min(64,now-last))/delayMs);
        last=now;
        if(motionPhase.current>=1)advance();else raf=window.requestAnimationFrame(tick);
      };
      raf=window.requestAnimationFrame(tick);
      return ()=>window.cancelAnimationFrame(raf);
    }
    const timer=window.setTimeout(advance,delayMs);
    return () => window.clearTimeout(timer);
  }, [
    playing,
    done,
    shown,
    step,
    speed,
    upcoming,
    stroke,
    nextStroke,
    match.events,
    holding,
    highlightMode,
    awaitingTactic,
    refinedPresentation, keyHold, motionRig, integratedMatch,
  ]);

  const event = match.events[shown - 1];
  const netRecord=(activeStroke?upcoming:event)?.causalExchange?.net;
  const netStep=netRecord&&(activeStroke?[netRecord.setup,...netRecord.steps].find(x=>x.strokeIndex===step):netRecord.steps.at(-1)??netRecord.setup);
  const netClosing=netRecord?.closing;
  const netPosition=activeStroke?(step>=2?(netStep?.before.net??(netClosing&&step>=netClosing.strokeIndex?netClosing.before.net:undefined)):undefined):netClosing?.before.net??netStep?.before.net;
  const netName=(p:'player_pair'|'opponent_pair'|'neutral')=>p==='neutral'?t('Net contested','Борьба за сетку'):p==='player_pair'?t('Your pair at net','Ваша пара у сетки'):t('Rivals at net','Соперники у сетки');
  const lastEvaluated = netRecord && (activeStroke ? [netRecord.setup, ...netRecord.steps].find(x => x.strokeIndex === step - 1) : netRecord.steps.at(-1));
  const minorNames = {power:t('Contact timing','Тайминг удара'),control:t('Deep placement','Глубина удара'),agility:t('Recovery footwork','Работа ног в защите')};
  const perkNames: Record<string,string> = {perk_net_poach:t('Net Poach Timing','Перехват у сетки'),perk_precision_lob:t('Precision Lob','Точный лоб'),perk_glass_retriever:t('Double-Glass Rescue','Спасение от двойного стекла')};
  const talentCue = consolidatedPresentation && lastEvaluated?.actor==='player_pair' && (lastEvaluated.perk ? perkNames[lastEvaluated.perk.id] : lastEvaluated.minor ? minorNames[lastEvaluated.minor.axis] : undefined);
  const notable = consolidatedPresentation && lastEvaluated && (refinedPresentation&&lastEvaluated.actor==='player_pair'&&!lastEvaluated.terminal&&lastEvaluated.before.net!=='player_pair'&&lastEvaluated.after.net==='player_pair'&&lastEvaluated.action==='lob'?t('Net reclaimed!','Сетка возвращена!'):lastEvaluated.action === 'smash' && lastEvaluated.terminal === lastEvaluated.actor && lastEvaluated.roll.success ? t('Smash winner!','Победный смэш!') : lastEvaluated.action === 'glass_return' && lastEvaluated.quality === 'excellent' ? t('Great save!','Отличное спасение!') : lastEvaluated.action === 'lob' && lastEvaluated.quality === 'excellent' && lastEvaluated.after.ball === 'deep_lob' ? t('Excellent lob!','Отличный лоб!') : null);
  const playedCue = useRef<string | undefined>(undefined);

  // Sync racket strike, glass rebound ping, and point win/loss tones to animation milestones
  useEffect(() => {
    if ((motionRig && !integratedMatch) || !playing || speed === 4 || document.hidden) return;
    const cue =
      holding && event
        ? 'point:' + shown
        : activeStroke
          ? 'stroke:' + shown + ':' + step
          : undefined;
    if (!cue || cue === playedCue.current) return;

    const durMs = integratedMatch
      ? integratedStrokeDurationMs(activeStroke, nextStroke, speed)
      : strokeDurationMs(activeStroke, nextStroke, speed);
    const contactRatio =
      integratedMatch && activeStroke ? getStrokeContactPhase(activeStroke.shot) : 0.22;
    const contactDelay = holding ? 0 : Math.round(durMs * contactRatio);
    const depth = consolidatedPresentation ? recordedLobDepth(activeStroke,netStep || undefined) : undefined;
    const flight = activeStroke ? rallyFlight(activeStroke, nextStroke,depth) : undefined;

    const timer = window.setTimeout(() => {
      if (document.hidden) return;
      playedCue.current = cue;
      if (holding && event) {
        if(refinedPresentation&&!keyHold)return;
        soundFx.playTone(event.winningPair === 'player_pair' ? 'point_win' : 'point_loss');
      } else if (activeStroke) {
        if (activeStroke.shot === 'smash' || activeStroke.shot === 'vibora') {
          soundFx.playTone('smash');
        } else if (activeStroke.shot === 'lob') {
          soundFx.playTone('lob');
        } else {
          soundFx.playTone('racket');
        }
      }
    }, contactDelay);

    const surfaceTimers: number[] = [];
    if (integratedMatch) {
      // Derive bounce & glass audio cues strictly from the exact same shared presentation contact knots!
      if (!holding && !reducedMotion && upcoming?.rally?.strokes) {
        const cues = getIntegratedStrokeAudioCues(
          upcoming.rally.strokes,
          step,
          speed,
          upcoming.rally.finish,
          integratedFraming,
        );
        for (const c of cues) {
          surfaceTimers.push(
            window.setTimeout(() => {
              if (!document.hidden) soundFx.playTone(c.tone);
            }, c.delayMs),
          );
        }
      }
    } else {
      if (!holding && flight?.glass) {
        const glassDelay = Math.round(durMs * (contactRatio + (1 - contactRatio) * 0.68));
        surfaceTimers.push(
          window.setTimeout(() => {
            if (!document.hidden) soundFx.playTone('glass');
          }, glassDelay),
        );
      }
      if (!holding && depth === 'deep' && flight?.glass && !reducedMotion) {
        surfaceTimers.push(
          window.setTimeout(() => {
            if (!document.hidden) soundFx.playTone('bounce');
          }, Math.round(durMs * 0.64)),
        );
      }
    }
    return () => {
      window.clearTimeout(timer);
      for (const id of surfaceTimers) window.clearTimeout(id);
    };
  }, [activeStroke, nextStroke, upcoming, event, holding, playing, shown, speed, step, consolidatedPresentation, netStep, reducedMotion, refinedPresentation, keyHold, motionRig, integratedMatch, integratedFraming]);

  const chooseTactic = async (choice: MatchPlan, jump = false) => {
    if (savingTactic) return;
    soundFx.playTone('chime');
    let resultLength = match.events.length;
    if (onTactic) {
      setSavingTactic(true);
      try {
        const selected = await onTactic(choice);
        if (!selected) return;
        if (typeof selected === 'number') resultLength = selected;
        setChosenShift(choice);
        setShiftAppliedAtPoint(shown);
      } finally {
        setSavingTactic(false);
      }
    }
    if (jump) {
      jumpedToResult.current = true;
      setPlaying(false);
      setHolding(false);
      setStep(0);
      setShown(resultLength);
    }
  };

  const restart = (keyPoints: boolean) => {
    if (done && careerReplay !== undefined) setRepeatedPlayback(true);
    playedCue.current = undefined;
    victorySoundPlayed.current = false;
    setHighlightMode(keyPoints);
    setShown(0);
    setStep(0);
    setHolding(false);
    setPlaying(!reducedMotion);
    if (done) {
      window.scrollTo({ top: 0, behavior: 'instant' });
      titleRef.current?.focus({ preventScroll: true });
    }
  };

  const score = event?.scoreAfter ?? initialPracticeScore();
  const history = Boolean(careerReplay || repeatedPlayback);
  const extra = typeof experimentalReceipt?.extra === 'function' ? experimentalReceipt.extra(history) : experimentalReceipt?.extra;
  const ResultDetails = visual ? 'details' : 'div';
  const results = match.events.slice(0, shown);
  const won = results.filter((e) => e.winningPair === 'player_pair').length;
  const losses = results.filter((e) => e.winningPair === 'opponent_pair');
  const errors = losses.filter((e) => e.shotType === 'unforced_error').length;
  const leftName = match.playerSide === 'left' ? match.playerName : match.partnerName;
  const rightName = match.playerSide === 'right' ? match.playerName : match.partnerName;
  const rivalPair = match.opponentName.split(' & ');
  const rivalNames = rivalPair.length === 2 ? rivalPair : ['Rival A', 'Rival B'];
  const lostByShot = Object.entries(
    losses.reduce<Record<string, number>>((counts, e) => {
      counts[e.shotType] = (counts[e.shotType] ?? 0) + 1;
      return counts;
    }, {}),
  ).sort((a, b) => b[1] - a[1]);
  const leadingLoss = lostByShot[0];
  const winners = results.filter(
    (e) => e.winningPair === 'player_pair' && e.shotType !== 'unforced_error',
  );
  const longRallies = results.filter((e) => e.rallyLength >= 6);
  const longWon = longRallies.filter((e) => e.winningPair === 'player_pair').length;
  const perkCount = results.filter((e) => e.perkActivation).length;
  const skillXp = receipt?.skillXp ?? cupReceipt?.skillXp;
  const teamCovers = results.filter(
    (e) => e.coordination && e.coordination.kind !== 'side_gap',
  ).length;
  const teamGaps = results.filter((e) => e.coordination?.kind === 'side_gap').length;
  const ownReturns = results.filter((e) => e.returnSetup?.receivingPair === 'player_pair');
  const deepReturns = ownReturns.filter((e) => e.returnSetup?.quality === 'deep').length;
  const opening = activeStroke && step === 1 ? upcoming?.returnSetup : undefined;
  const reply = activeStroke && step === 2 ? upcoming?.returnSetup?.transition : undefined;

  // Match tension readout (Golden Point / Tiebreak / Match Point)
  const isGoldenPoint =
    !done &&
    !score.isTieBreak &&
    score.pointDisplayPlayer === '40' &&
    score.pointDisplayOpponent === '40';
  const isMatchPoint =
    !done &&
    ((score.isTieBreak &&
      (refinedPresentation ? (Number(score.pointDisplayPlayer)>=6&&Number(score.pointDisplayPlayer)>Number(score.pointDisplayOpponent)||Number(score.pointDisplayOpponent)>=6&&Number(score.pointDisplayOpponent)>Number(score.pointDisplayPlayer)) : (Number(score.pointDisplayPlayer) >= 6 || Number(score.pointDisplayOpponent) >= 6))) ||
      (!score.isTieBreak &&
        ((score.gamesPlayer >= 3 && (!refinedPresentation||score.gamesPlayer>score.gamesOpponent) && score.pointDisplayPlayer === '40') ||
          (score.gamesOpponent >= 3 && (!refinedPresentation||score.gamesOpponent>score.gamesPlayer) && score.pointDisplayOpponent === '40'))));
  const breakPoint=refinedPresentation&&!done&&!score.isTieBreak&&(score.servingPair==='player_pair'?score.pointDisplayOpponent==='40':score.pointDisplayPlayer==='40');
  const tensionLabel = isMatchPoint
    ? t('MATCH POINT','МАТЧБОЛ')
    : score.isTieBreak && !done
      ? t('TIEBREAK','ТАЙ-БРЕЙК')
      : isGoldenPoint
        ? t('GOLDEN POINT','РЕШАЮЩЕЕ ОЧКО')
        : breakPoint ? t('BREAK POINT','БРЕЙК-ПОЙНТ') : undefined;

  const activeShift = (!onTactic && match.tacticalShift) || chosenShift;
  const justShifted = Boolean(
    activeShift &&
      shiftAppliedAtPoint !== null &&
      shown >= shiftAppliedAtPoint &&
      shown <= shiftAppliedAtPoint + 2,
  );

  // Changeover narrative summary from recorded first 2 games
  const changeoverHeadline = finalUx ? t('Games: ','Геймы: ')+score.gamesPlayer+'–'+score.gamesOpponent :
    score.gamesPlayer > score.gamesOpponent
      ? t(`Ahead ${score.gamesPlayer}-${score.gamesOpponent} — keep them pinned`, `Ведёте ${score.gamesPlayer}-${score.gamesOpponent} — удержите преимущество`)
      : score.gamesPlayer < score.gamesOpponent
        ? t(`Trailing ${score.gamesPlayer}-${score.gamesOpponent} — flip the momentum`, `Уступаете ${score.gamesPlayer}-${score.gamesOpponent} — измените ход сета`)
        : t(`All square at ${score.gamesPlayer}-${score.gamesOpponent} — seize the set`, `Равный счёт ${score.gamesPlayer}-${score.gamesOpponent} — всё впереди`);

  const practiceHints: Record<string, string> = {
    unforced_error: 'Try control drills or arrive fresher to reduce errors.',
    smash: 'Experiment with power training or a partner who covers overheads.',
    vibora: 'Experiment with overhead skills or a complementary partner.',
    glass_return: 'Experiment with agility and footwork training.',
    lob: 'Try tactical IQ training or a control-focused partner.',
    bandeja: 'Try technical training or a control-focused racket.',
    chiquita: 'Try tactical IQ and a partner who controls the net.',
    serve: 'Try court technique training.',
    volley: 'Try court technique or a more stable net partner.',
  };

  const integratedEquipment = mapNativeArchiveToEquipmentLoadout(heroEquipment?.artLoadout);
  const integratedEquipReport = integratedMatch
    ? buildEquipmentCoverageReport(integratedEquipment)
    : [];
  const integratedTitle = cupReceipt
    ? cupName(cupReceipt.tier) + ' - ' + cupRoundName(cupReceipt.tier, cupReceipt.round)
    : receipt
      ? (receipt.competitionName ?? t('Local league', 'Местная лига'))
      : (fixturePreview ?? t('Club doubles', 'Клубный парный сет'));
  const integratedRacketLabel =
    integratedEquipment.racket === 'backyard'
      ? t('Backyard Rally', 'Бэкъярд Ралли')
      : integratedEquipment.racket === 'graphite_pro'
        ? t('Graphite Pro', 'Графит Про')
        : t('Northglass', 'Северное стекло');
  const partnerFirstName = match.partnerName.split(' ')[0] ?? match.partnerName;
  const activeHitterName = activeStroke
    ? activeStroke.pair === 'player_pair'
      ? activeStroke.from.startsWith(match.playerSide)
        ? match.playerName
        : partnerFirstName
      : activeStroke.from.startsWith('left')
        ? (rivalNames[0] ?? t('Rival A', 'Соперник 1'))
        : (rivalNames[1] ?? t('Rival B', 'Соперник 2'))
    : null;
  const integratedBanner = (() => {
    if (holding && event) {
      const wonPoint = event.winningPair === 'player_pair';
      return {
        title: wonPoint ? t('+1 PT', '+1 ОЧКО') : t('Rivals +1', 'Соперники +1'),
        detail: wonPoint
          ? `${match.playerName} & ${partnerFirstName}`
          : match.opponentName,
        tone: wonPoint ? ('hero' as const) : ('rival' as const),
      };
    }
    if (notable || talentCue) {
      return {
        title: (notable || talentCue) as string,
        detail: notable && talentCue ? talentCue : undefined,
        tone: 'gold' as const,
      };
    }
    if (activeStroke && activeHitterName) {
      const isHeroStroke =
        activeStroke.pair === 'player_pair' && activeStroke.from.startsWith(match.playerSide);
      const isSpecialShot =
        activeStroke.shot === 'smash' ||
        activeStroke.shot === 'vibora' ||
        activeStroke.shot === 'bandeja' ||
        activeStroke.shot === 'glass_return' ||
        activeStroke.shot === 'lob' ||
        activeStroke.shot === 'serve';
      if (isHeroStroke || isSpecialShot) {
        return {
          title: activeHitterName,
          detail: formatShotBadge(activeStroke, locale),
          tone:
            activeStroke.pair === 'player_pair'
              ? isHeroStroke
                ? ('hero' as const)
                : ('neutral' as const)
              : ('rival' as const),
        };
      }
    }
    return null;
  })();

  const legacySvgCourt = (
    <RallyCourt
      artDirection={artDirection}
      motionPhase={motionRig ? motionPhase : undefined}
      motionDisplayed={motionRig ? motionDisplayed : undefined}
      compact={Boolean(artDirection && awaitingTactic)}
      stroke={activeStroke}
      nextStroke={nextStroke}
      previousStroke={previousStroke}
      locale={locale}
      point={shown}
      step={step}
      moving={playing}
      speed={speed}
      reducedMotion={reducedMotion}
      tier={
        cupReceipt
          ? cupReceipt.tier === 'elite'
            ? 'champion'
            : 'regional'
          : (receipt?.competitionTier ?? presentationTier)
      }
      kitStage={kitStage}
      playerSide={match.playerSide}
      leftName={leftName}
      rightName={rightName}
      rivalNames={rivalNames}
      rivalSprites={rivalProfile?.visual.courtSprites}
      rivalAccent={rivalProfile?.visual.kitPrimary}
      isShowcase={rivalProfile?.isHeadline}
      result={event}
      tensionLabel={tensionLabel}
      productClub={productClub}
      deltaPresentation={presentationTier !== undefined}
      heroEquipment={heroEquipment}
      netPossession={netPosition}
      netTransition={consolidatedPresentation && activeStroke ? netStep : undefined}
      consolidatedPresentation={consolidatedPresentation}
      refinedPresentation={refinedPresentation}
    />
  );

  const liveCourt = (
<div
        data-art-live-court={artDirection||undefined}
        className={`rounded-2xl overflow-hidden border bg-[#0f1a20] ${done && presentationTier ? 'hidden' : ''} ${
          tensionLabel
            ? 'border-[var(--padel-sand)]/80 shadow-[0_0_24px_rgba(244,200,122,0.2)]'
            : 'border-[#7AB8EC]/30'
        }`}
      >
        {legacySvgCourt}

        <div
          className={(visual?'sunny-rally-detail ':'')+"p-3 min-h-[86px] bg-[#101a20] border-t border-[var(--padel-line)]/30"}
          aria-live={playing ? 'off' : 'polite'}
        >
          <div className="flex items-center justify-between gap-2 text-xs text-[var(--padel-muted)]">
            <span>
              {careerPlayback ? t('Points played','Сыграно очков') + ' ' + shown : t('Point','Очко') + ' ' + shown + '/' + match.events.length}
              {score.isTieBreak ? (locale === 'ru' ? ' · Тай-брейк' : ' · Tiebreak') : ''}
              {activeStroke && !consolidatedPresentation ? ` · ${locale === 'ru' ? 'Удар' : 'Shot'} ${step + 1}/${upcoming?.rally?.strokes.length}` : ''}
            </span>
            {activeStroke && !consolidatedPresentation && (
              <span className="font-mono-nums text-[11px] font-bold text-[var(--padel-sand)]">
                {formatShotBadge(activeStroke,locale)}
              </span>
            )}
          </div>
          {!careerPlayback && <div
            className="mt-1.5 h-1.5 rounded-full bg-[#223437]"
            role="progressbar"
            aria-label={visual ? t('Match playback','Просмотр матча') : 'Match playback'}
            aria-valuemin={0}
            aria-valuemax={match.events.length}
            aria-valuenow={shown}
          >
            <div
              className="h-full rounded-full bg-[#62BF94] transition-all duration-200"
              style={{ width: (100 * shown) / Math.max(1, match.events.length) + '%' }}
            />
          </div>}

          {justShifted && activeShift && (
            <p
              data-testid="tactical-shift-callout"
              className="mt-1.5 text-[11px] font-semibold text-[#F7D496] bg-[#242016] border border-[var(--padel-sand)]/45 rounded-lg px-2 py-1"
            >
              {planMeta(activeShift).shiftCallout}
            </p>
          )}

          <p className="font-semibold text-sm mt-1.5 text-[#FFF4E4] leading-snug">
            {activeStroke
              ? finalUx ? (activeStroke.pair==='player_pair'?t('Your pair','Ваша пара'):t('Opponents','Соперники'))+' · '+formatShotBadge(activeStroke,locale) : consolidatedPresentation ? null : describeStrokeLine(activeStroke, leftName, rightName, rivalNames, locale)
              : event ? (locale === 'ru' || consolidatedPresentation ? (event.winningPair === 'player_pair' ? t('Your pair won the point','Ваша пара взяла очко') : t('Opponents won the point','Очко соперников')) : event.commentary) : t('Step up to the service line — ready to play.','Игроки готовы к подаче.')}
          </p>
          {finalUx && activeStroke && netPosition && <p data-testid="final-ux-live-position" className="text-xs text-[#a6e2ef]">{netPosition==='player_pair'?t('Your pair at net','Ваша пара у сетки'):netPosition==='opponent_pair'?t('Rivals at net','Соперники у сетки'):t('Net contested','Борьба за сетку')}</p>}
          {!consolidatedPresentation && presentationTier && activeStroke && <p data-testid="delta-shot-route" className="text-xs text-[#a6e2ef] mt-1">
            {activeStroke.from.startsWith('left') === activeStroke.to.startsWith('left') ? (locale === 'ru' ? 'По линии' : 'Down the line') : (locale === 'ru' ? 'По диагонали' : 'Crosscourt')}
            {' · '}{activeStroke.to.endsWith('net') ? (locale === 'ru' ? 'К сетке' : 'Toward the net') : (locale === 'ru' ? 'В глубину' : 'Toward the back glass')}
          </p>}
          {!consolidatedPresentation && opening && (
            <p data-testid="return-setup-live" className="text-xs text-[#C6BCB0] mt-0.5">
              {opening.quality === 'deep'
                ? t('Deep return: receiving pair has more room.','Глубокий приём: у принимающей пары больше пространства.')
                : t('Short return: serving pair has an opening.','Короткий приём: у подающих есть возможность атаковать.')}
            </p>
          )}
          {!consolidatedPresentation && reply && (
            <p data-testid="opening-response-live" className="text-xs text-[#C6BCB0] mt-0.5">
              {reply.response === 'lob'
                ? t('A defensive lob resets the exchange.','Защитная свеча возвращает равновесие.')
                : t('The serving pair steps in for a volley.','Подающая пара выходит на воллей.')}
            </p>
          )}
          {refinedPresentation&&!activeStroke&&event?.causalExchange?.net&&holding&&(()=>{
            const steps=event.causalExchange.net.steps;
            const gain=steps.find(z=>z.actor==='player_pair'&&!z.terminal&&z.before.net!=='player_pair'&&z.after.net==='player_pair');
            const short=steps.find(z=>z.actor==='player_pair'&&z.action==='lob'&&!z.roll.success&&z.after.ball==='high');
            const cue=gain?t('Your pair took the net.','Ваша пара заняла сетку.'):short?t('A short lob gave rivals an overhead chance.','Короткая свеча дала соперникам шанс атаковать сверху.'):null;
            return cue&&<p className="text-xs" data-testid="refined-point-recap">{cue}</p>;
          })()}
          {(notable || talentCue) && <p data-testid="consolidation-event-cue" className="text-xs font-bold text-[#a6e2ef]">{notable || talentCue}{notable && talentCue ? ' · '+talentCue : ''}</p>}
          {!consolidatedPresentation && netRecord && netPosition && <p data-testid="causal-exchange-live" className="text-xs text-[#a6e2ef] mt-0.5">
            <span data-testid="net-possession-live">{netName(netPosition)}</span>
            {netStep&&!netStep.terminal&&netStep.before.net!==netStep.after.net?' · '+netName(netStep.after.net):''}
            {netStep?.quality==='scramble'?' · '+t('Saved under pressure','Спасение под давлением'):netStep?.action==='glass_return'&&netStep.roll.success?' · '+t('Glass recovery','Приём от стекла'):netStep?.action==='lob'&&netStep.roll.success?' · '+t('Deep lob','Глубокий лоб'):netStep?.action==='smash'?' · '+t('Overhead chance','Шанс для смеша'):''}
            {netStep?.minor?' · '+t('Talent assisted','Помог талант'):''}{netStep?.perk?' · '+t('Signature assisted','Помог фирменный приём'):''}
            {netStep?.terminal?' · '+t('Point decided','Очко завершено'):netClosing&&activeStroke&&step>=netClosing.strokeIndex?' · '+t('Finishing contest','Завершающий обмен'):''}
          </p>}
          {!consolidatedPresentation && match.sportingEngine && !netRecord && (activeStroke ? upcoming?.causalExchange : event?.causalExchange) && (() => {
            const exchange = (activeStroke ? upcoming?.causalExchange : event?.causalExchange)!;
            if (activeStroke && (exchange.strokeIndex === null || step !== exchange.strokeIndex)) return null;
            const calibrated=exchange.calibration;
            const who = exchange.actor === 'player_pair' ? t('Your pair','Ваша пара') : t('Rivals','Соперники');
            const cue = exchange.action === 'lob' ? exchange.execution.success ? t('Deep lob: pushes opponents back','Глубокий лоб: соперники отступают') : t('Short lob: overhead opening','Короткий лоб: шанс для смеша')
              : exchange.action === 'glass_return' ? exchange.execution.success ? calibrated?.quality==='excellent'?t('Clean glass recovery: chance to reclaim the net','Чистое спасение: шанс вернуть сетку'):t('Glass recovery: rally continues','Приём от стекла: розыгрыш продолжается') : calibrated?.quality==='scramble'?t('Scraped back: still under pressure','Мяч спасён, но пара под давлением'):t('Glass recovery failed under pressure','Не удалось принять от стекла')
              : exchange.execution.success ? t('Smash converts a short lob','Смеш после короткого лоба') : t('Smash returned: rally continues','Смеш принят: розыгрыш продолжается');
            return <p data-testid="causal-exchange-live" className="text-xs text-[#a6e2ef] mt-0.5">{who}: {cue}{exchange.signature ? ' · '+t('Signature assisted','Помог фирменный приём') : ''}{calibrated?.initiative===exchange.actor&&exchange.action==='lob'? ' · '+t('Initiative gained','Перехват инициативы'):''}</p>;
          })()}
          {match.sportingEngine && !activeStroke && event && !event.causalExchange && <p className="text-xs text-[#C6BCB0] mt-0.5">{t('Illustrative movement','Иллюстративное движение')}</p>}
          {!consolidatedPresentation && !activeStroke && event?.coordination && (
            <p className="text-xs text-[#62BF94] mt-0.5">{event.coordination.summary}</p>
          )}
          {!activeStroke && event?.perkActivation && event.causalExchange?.version!=='causal_v2' && event.causalExchange?.version!=='causal_v3' && event.causalExchange?.version!=='causal_v4' && (
            <p className="text-xs text-[var(--padel-sand)] mt-0.5 inline-flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>
                {event.perkActivation.perkId.replace('perk_', '').replaceAll('_', ' ')}: chance
                boosted
                {event.perkActivation.synergyId === 'recovery_reset'
                  ? ' + Recovery & Reset'
                  : ''}
              </span>
            </p>
          )}
        </div>
      </div>
  );

  return (
    <section
      className={
        integratedMatch && !done
          ? `integrated-match-shell ${integratedFraming === 'Cplus' ? 'integrated-match-shell-cplus' : ''} text-[var(--padel-paper)]`
          : 'flex flex-col gap-2.5 px-3 py-3 text-[var(--padel-paper)]' +
            (visual ? ' sunny-match-shell' : '')
      }
      data-art-match={artDirection}
      data-integrated-match={integratedMatch ? 'true' : undefined}
      data-integrated-framing={integratedMatch ? integratedFraming : undefined}
      data-art-changeover={artDirection && awaitingTactic ? true : undefined}
      data-testid="practice-match"
      data-career-consolidation={careerConsolidation || undefined}
    >
      {integratedMatch && !done ? (
        <>
          {/* Consolidated Broadcast Score Header (Single-Athlete Centered) */}
          <header className="integrated-score-header" data-testid="integrated-score-header">
            <div className="integrated-header-top">
              <div className="integrated-header-meta">
                <h2 ref={titleRef} tabIndex={-1} className="integrated-header-title">
                  {integratedTitle}
                </h2>
                {match.plan && (
                  <span className="integrated-pill integrated-pill-plan" data-testid="integrated-active-plan">
                    {planMeta(activeShift ?? match.plan).title}
                  </span>
                )}
                {tensionLabel && (
                  <span className="integrated-pill integrated-pill-tension" data-testid="match-tension-badge">
                    {tensionLabel}
                  </span>
                )}
              </div>
              <div className="integrated-header-actions">
                {onToggleMute && (
                  <button
                    type="button"
                    data-testid="match-mute-toggle"
                    onClick={onToggleMute}
                    aria-label={muted ? t('Unmute match sound', 'Включить звук матча') : t('Mute match sound', 'Выключить звук матча')}
                    className="integrated-icon-btn"
                  >
                    {muted ? (
                      <VolumeX className="w-4 h-4 text-[var(--padel-muted)]" aria-hidden="true" />
                    ) : (
                      <Volume2 className="w-4 h-4 text-[#62BF94]" aria-hidden="true" />
                    )}
                  </button>
                )}
                <button
                  ref={rulesButton}
                  type="button"
                  className="integrated-icon-btn"
                  aria-label={t('Match details and gear', 'Детали матча и экипировка')}
                  aria-expanded={rulesOpen}
                  aria-controls="integrated-match-details"
                  onClick={() => setRulesOpen((x) => !x)}
                >
                  <Info className="w-4 h-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="integrated-icon-btn"
                  aria-label={careerPlayback === 'pending' ? t('Leave set', 'Выйти из сета') : t('Back to Court', 'На корт')}
                >
                  <span>{careerPlayback === 'pending' ? t('Leave', 'Выйти') : t('Back', 'Назад')}</span>
                </button>
              </div>
            </div>

            <div className="integrated-scorebug" role="region" aria-label={t('Live score', 'Текущий счёт')}>
              <div
                className={`integrated-score-row integrated-score-row-hero ${
                  holding && event?.winningPair === 'player_pair' ? 'integrated-score-row-pulse' : ''
                }`}
              >
                <div className="integrated-pair-cell">
                  <span className="integrated-bar integrated-bar-hero" aria-hidden="true" />
                  <span className="integrated-pair-label">
                    {match.playerName}{' '}
                    <span className="integrated-pair-partner">· {partnerFirstName}</span>
                  </span>
                  {score.servingPair === 'player_pair' && (
                    <span className="integrated-serve-dot" role="img" title={t('Serving', 'Подача')} aria-label={t('Serving', 'Подача')} />
                  )}
                </div>
                <span className="integrated-score-games" data-testid="integrated-games-player">
                  {score.gamesPlayer}
                </span>
                <span className="integrated-score-pts integrated-score-pts-hero" data-testid="integrated-pts-player">
                  {score.pointDisplayPlayer}
                </span>
              </div>
              <div
                className={`integrated-score-row ${
                  holding && event?.winningPair === 'opponent_pair' ? 'integrated-score-row-rival-pulse' : ''
                }`}
              >
                <div className="integrated-pair-cell">
                  <span className="integrated-bar integrated-bar-rival" aria-hidden="true" />
                  <span className="integrated-pair-label">{match.opponentName}</span>
                  {score.servingPair === 'opponent_pair' && (
                    <span className="integrated-serve-dot" role="img" title={t('Serving', 'Подача')} aria-label={t('Serving', 'Подача')} />
                  )}
                </div>
                <span className="integrated-score-games" data-testid="integrated-games-opponent">
                  {score.gamesOpponent}
                </span>
                <span className="integrated-score-pts integrated-score-pts-rival" data-testid="integrated-pts-opponent">
                  {score.pointDisplayOpponent}
                </span>
              </div>
            </div>
          </header>

          {resumedOpening && (
            <p className="text-xs text-[var(--padel-muted)] px-1" data-testid="v9a-resume-opening">
              {t(
                'Saved opponent and preparation restored. Playback restarts; you can skip to the same result.',
                'Соперник и подготовка сохранены. Показ начинается сначала; можно сразу увидеть тот же итог.',
              )}
            </p>
          )}

          {rulesOpen && (
            <section
              id="integrated-match-details"
              className="integrated-details-sheet"
              data-testid="integrated-match-details"
            >
              <div className="flex items-center justify-between gap-2">
                <h3>{t(`${match.playerName}'s Match Setup`, `Подготовка: ${match.playerName}`)}</h3>
                <button
                  type="button"
                  className="integrated-icon-btn"
                  onClick={() => {
                    setRulesOpen(false);
                    rulesButton.current?.focus();
                  }}
                >
                  {t('Close', 'Закрыть')}
                </button>
              </div>
              <p className="leading-snug">
                {t(
                  `Court side: ${match.playerSide === 'left' ? 'Left (Revés)' : 'Right (Drive)'} · Partner: ${match.partnerName} (autonomous teammate). Short set to 4 games, golden point at 40–40, tiebreak at 4–4.`,
                  `Сторона корта: ${match.playerSide === 'left' ? 'Слева' : 'Справа'} · Партнёр: ${match.partnerName} (автономный напарник). Короткий сет до 4 геймов, решающее очко при 40–40, тай-брейк при 4–4.`,
                )}
              </p>
              {athleteAxes && (
                <p className="text-xs text-[#a9e6f2]">
                  {match.playerName}: {t('PWR', 'СИЛ')} {athleteAxes.power} · {t('AGI', 'ЛОВ')} {athleteAxes.agility} · {t('CTL', 'КНТ')} {athleteAxes.control}
                </p>
              )}
              <div>
                <h3 className="mb-1">{t('On-Court Gear Visual Coverage', 'Отображение экипировки на корте')}</h3>
                <div className="integrated-equip-grid">
                  {integratedEquipReport.map((slot) => (
                    <div key={slot.channel} className="integrated-equip-cell" data-equip-slot={slot.channel} data-equip-mode={slot.renderMode}>
                      <div className="text-[11px] font-bold capitalize text-[#f4efe6]">
                        {slot.channel}: <span className="text-[#a9e6f2]">{slot.visualId.replaceAll('_', ' ')}</span>
                      </div>
                      <div className="text-[10px] text-[#9bb3c9]">
                        {slot.renderMode === 'authored_geometry'
                          ? t('Authored art', 'Уникальная графика')
                          : slot.renderMode === 'palette_layer'
                            ? t('Color layer', 'Цветовой слой')
                            : slot.renderMode === 'fallback_base'
                              ? t('Base fallback', 'Базовая замена')
                              : t('Base sprite (unsupported)', 'Базовый спрайт (без слоя)')}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          )}

          {/* Mid-Set Bench Changeover Framed Around Alex's Personal Build & Game */}
          {awaitingTactic && (
            <div
              className="rounded-2xl border-2 border-[var(--padel-sand)]/75 bg-gradient-to-b from-[#1a2833] to-[#101922] p-3 shadow-[0_10px_28px_rgba(0,0,0,0.45)] flex flex-col gap-2"
              data-testid="tactical-changeover"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--padel-sand)]">
                  {t('Bench Changeover · 2 Games', 'Смена сторон · 2 гейма')}
                </span>
                <span className="text-[11px] font-mono-nums text-[var(--padel-muted)]">
                  {t('Points', 'Очки')} {won}/{shown}
                </span>
              </div>
              <div>
                <h3 className="font-bold text-sm text-[#FFF1DD] leading-snug">{changeoverHeadline}</h3>
                <p className="text-xs text-[#D8C1AC] mt-0.5 leading-snug">
                  {t(
                    `Call ${match.playerName}'s approach for the rest of the set while ${partnerFirstName} supports.`,
                    `Выберите план для ${match.playerName} на остаток сета — ${partnerFirstName} подстроится автоматически.`,
                  )}
                </p>
                {athleteAxes && (
                  <p className="text-[11px] text-[#a9e6f2] mt-1">
                    {match.playerName}: {t('PWR', 'СИЛ')} {athleteAxes.power} · {t('AGI', 'ЛОВ')} {athleteAxes.agility} · {t('CTL', 'КНТ')} {athleteAxes.control} · {integratedRacketLabel}
                  </p>
                )}
              </div>
              <div className="flex flex-col gap-1.5">
                {(
                  [
                    { id: 'balanced' as const, Icon: Compass },
                    { id: 'net_pressure' as const, Icon: Flame },
                    { id: 'patient_defense' as const, Icon: Shield },
                  ] as const
                ).map(({ id, Icon }) => {
                  const meta = planMeta(id);
                  const isCurrent = match.plan === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      disabled={savingTactic}
                      aria-pressed={isCurrent}
                      data-testid={`changeover-choice-${id}`}
                      onClick={() => void chooseTactic(id)}
                      className="min-h-[52px] w-full rounded-xl border bg-[#16232a] hover:bg-[#1f313a] px-3 py-2 text-left disabled:opacity-50 flex items-start gap-2.5"
                      style={{ borderColor: isCurrent ? meta.accent : 'rgba(244, 200, 122, 0.22)' }}
                    >
                      <span
                        className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5"
                        style={{ backgroundColor: `${meta.accent}22`, color: meta.accent }}
                      >
                        <Icon className="w-4 h-4" aria-hidden="true" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center justify-between gap-2">
                          <strong className="text-xs font-bold text-[#FFF1DD]">{meta.title}</strong>
                          <span className="text-[10px] font-semibold shrink-0" style={{ color: meta.accent }}>
                            {isCurrent ? t('Current', 'Текущая') : meta.keyStat}
                          </span>
                        </span>
                        <span className="block text-[11px] text-[#E5DACB] leading-snug mt-0.5">
                          {meta.subtitle}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Hero Court-First 2.5D Stage (with automatic legacy SVG fallback) */}
          {!awaitingTactic && (
            <div
              className={`integrated-court-frame ${tensionLabel ? 'integrated-court-frame-tension' : ''}`}
              data-art-live-court={artDirection || undefined}
            >
              <Suspense fallback={legacySvgCourt}><IntegratedMatchStage
                match={match}
                pointIndex={shown}
                strokeIndex={step}
                phaseRef={motionPhase}
                holding={holding}
                playing={playing}
                reducedMotion={reducedMotion}
                framing={integratedFraming}
                heroEquipment={integratedEquipment}
                netPossession={netPosition}
                netTransition={consolidatedPresentation && activeStroke ? netStep : undefined}
                locale={locale}
                activeBanner={integratedBanner}
                matchDebug={integratedMatchDebug}
                forceLegacy={integratedForceLegacy}
                legacyFallback={legacySvgCourt}
              /></Suspense>
            </div>
          )}

          {/* Slim Single-Athlete Identity Strip (recorded native loadout, build axes & point counter only) */}
          {!awaitingTactic && (
            <div className="integrated-hero-strip" data-testid="integrated-hero-strip">
              <span className="integrated-hero-identity">
                <strong>{match.playerName}</strong> · {integratedRacketLabel}
                {athleteAxes ? ` · ${t('PWR', 'СИЛ')} ${athleteAxes.power} ${t('AGI', 'ЛОВ')} ${athleteAxes.agility} ${t('CTL', 'КНТ')} ${athleteAxes.control}` : ''}
              </span>
              <span className="font-mono-nums text-[#a9e6f2] shrink-0">
                {t('Pt', 'Очк')} {shown}/{match.events.length}
              </span>
            </div>
          )}

          {/* Single Compact Playback Dock */}
          <div
            className="integrated-controls-dock"
            role="group"
            aria-label={t('Playback controls', 'Управление показом матча')}
          >
            <button
              type="button"
              disabled={awaitingTactic}
              data-testid="match-play-pause"
              aria-label={playing ? (locale === 'ru' ? 'Пауза' : 'Pause') : (locale === 'ru' ? 'Играть' : 'Play')}
              className="integrated-ctrl-btn"
              onClick={() => {
                if (motionRig && playing) {
                  motionPaused.current = true;
                }
                setPlaying((v) => !v);
              }}
            >
              {playing ? (
                <>
                  <Pause className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span className="integrated-ctrl-text">{locale === 'ru' ? 'Пауза' : 'Pause'}</span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span className="integrated-ctrl-text">{locale === 'ru' ? 'Играть' : 'Play'}</span>
                </>
              )}
            </button>

            <button
              type="button"
              disabled={awaitingTactic}
              aria-label={locale === 'ru' ? (highlightMode ? 'Следующий момент' : 'Следующее очко') : highlightMode ? 'Next key point' : 'Next point'}
              className="integrated-ctrl-btn"
              onClick={() => {
                setPlaying(false);
                setHolding(false);
                setStep(0);
                setShown((n) => advancePlaybackPoint(n, match.events.length, highlights));
              }}
            >
              <SkipForward className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="integrated-ctrl-text">{locale === 'ru' ? (highlightMode ? 'Момент' : 'Далее') : highlightMode ? 'Key' : 'Next'}</span>
            </button>

            <div
              className="integrated-speed-group"
              role="group"
              aria-label={t('Playback speed', 'Скорость показа')}
              data-testid="playback-speed-group"
            >
              {SPEEDS.map((s) => {
                const active = speed === s;
                return (
                  <button
                    key={s}
                    type="button"
                    data-testid={`speed-${s}x`}
                    aria-pressed={active}
                    onClick={() => changeSpeed(s)}
                    className={`integrated-speed-btn ${active ? 'integrated-speed-btn-active' : ''}`}
                  >
                    {s}x
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              aria-pressed={highlightMode}
              onClick={() => restart(!highlightMode)}
              className={`integrated-ctrl-btn ${highlightMode ? 'integrated-ctrl-btn-active' : ''}`}
              title={t('Toggle key points mode', 'Переключить ключевые очки')}
            >
              {highlightMode ? t('Key', 'Ключ.') : t('Full', 'Весь')}
            </button>

            <button
              type="button"
              className="integrated-ctrl-btn ml-auto"
              disabled={savingTactic}
              onClick={() => void chooseTactic(match.plan ?? 'balanced', true)}
            >
              {locale === 'ru' ? 'Итог' : 'Result'}
            </button>
          </div>
        </>
      ) : (
        <>
          {/* Match Header */}
          <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <h2 ref={titleRef} tabIndex={-1} className={"text-base font-bold leading-tight "+(careerConsolidation?"break-words":"truncate")}>
            {cupReceipt
              ? cupName(cupReceipt.tier) + ' - ' + cupRoundName(cupReceipt.tier, cupReceipt.round)
              : receipt
                ? (receipt.competitionName ?? 'Local league')
                : (fixturePreview ?? 'Club practice')}
          </h2>
          {match.plan && (
            <p className="text-xs text-[var(--padel-muted)] flex flex-wrap items-center gap-1 mt-0.5">
              <span>{t('Plan','Тактика')}: {planMeta(match.plan).title}</span>
              {activeShift && (!careerPlayback || activeShift !== match.plan) && (
                <span
                  data-testid="active-tactical-shift"
                  className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 bg-[#252218] border border-[var(--padel-sand)]/60 text-[11px] font-bold text-[#F7D496]"
                >
                  → {planMeta(activeShift).title}
                </span>
              )}
            </p>
          )}
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {onToggleMute && (
            <button
              type="button"
              data-testid="match-mute-toggle"
              onClick={onToggleMute}
              aria-label={muted ? t('Unmute match sound','Включить звук матча') : t('Mute match sound','Выключить звук матча')}
              className="min-w-[44px] min-h-[44px] rounded-xl padel-control inline-flex items-center justify-center"
            >
              {muted ? (
                <VolumeX className="w-4 h-4 text-[var(--padel-muted)]" aria-hidden="true" />
              ) : (
                <Volume2 className="w-4 h-4 text-[#62BF94]" aria-hidden="true" />
              )}
            </button>
          )}
          {refinedPresentation?<button ref={rulesButton} type="button" className={buttonStyle+' min-w-[44px]'} aria-label={t('Match rules','Правила матча')} aria-expanded={rulesOpen} aria-controls="refined-match-rules" onClick={()=>{setRulesOpen(x=>!x);setFormationOpen(false);}}><Info size={17} aria-hidden="true"/></button>:<details className="match-rules">
            <summary aria-label={t('Match rules','Правила матча')} className="padel-control">
              <Info size={17} aria-hidden="true" />
            </summary>
            <p>
              {t('Short set with golden points and a tiebreak at 4–4. Key points shows selected rallies and counts every point in the score.',
                'Короткий сет с решающими очками и тай-брейком при 4:4. Режим ключевых очков показывает избранные розыгрыши, сохраняя полный счёт.')}
              {!careerPlayback && !competitivePending && !receipt && !cupReceipt && !experimentalReceipt &&
                ' ' + t('No career rewards.','Без карьерных наград.')}
            </p>
          </details>}
          {!done && <button type="button" aria-expanded={formationOpen} aria-controls="match-formation"
            onClick={() => {setFormationOpen(open => !open);if(refinedPresentation)setRulesOpen(false);}} className={buttonStyle}>
            {t('Formation','Расстановка')}
          </button>}
          {!done && <button type="button" onClick={onClose} className={buttonStyle}>
            {careerPlayback === 'pending' ? t('Leave set','Выйти из сета') : t('Back to Court','На корт')}
          </button>}
        </div>
      </div>
      {refinedPresentation&&rulesOpen&&<section id="refined-match-rules" className="rounded-xl padel-inset p-3 text-sm"><p>{t('Short set: four games with a two-game lead, golden point at 40–40, tiebreak at 4–4. Key points show selected rallies; every point counts.','Короткий сет: четыре гейма с преимуществом в два, решающее очко при 40:40, тай-брейк при 4:4. В ключевых моментах учитываются все очки.')}</p><button className={buttonStyle} onClick={()=>{setRulesOpen(false);rulesButton.current?.focus();}}>{t('Close','Закрыть')}</button></section>}
      {!done && resumedOpening && <p className="text-xs text-[var(--padel-muted)]" data-testid="v9a-resume-opening">
        {refinedPresentation?t('Saved opponent and build restored. Playback restarts; you can skip to the same result.','Соперник и подготовка сохранены. Показ начинается сначала; можно сразу увидеть тот же итог.'):t('This saved set restarts from the opening. Its result is still pending.','Сохранённый сет начинается сначала. Итог ещё не записан.')}
      </p>}
      {!done && formationOpen && <section id="match-formation" className="rounded-xl padel-inset p-3 text-sm" aria-label={t('Pair formation','Расстановка пары')}>
        <div className="grid grid-cols-2 gap-2 text-center">
          <div>{t('Left','Слева')}<strong className="block">{leftName}</strong></div>
          <div>{t('Right','Справа')}<strong className="block">{rightName}</strong></div>
        </div>
        <p className="mt-2 text-xs text-[var(--padel-muted)]">{t('Court sides are set for this match.','Стороны пары зафиксированы на этот матч.')}{refinedPresentation&&' '+t('Your permanent abilities and equipped gear shape pair execution together with your partner. Individual movement is illustrative.','Ваши постоянные характеристики и экипировка вместе с партнёром определяют исполнение пары. Индивидуальные движения иллюстративны.')}</p>
      </section>}

      {/* Live Scoreboard with Rival Identity Portrait */}
      <div className={done && careerPlayback ? 'hidden' : 'match-scoreboard'}>
        <div
          className={`match-score match-score-home ${
            holding && event?.winningPair === 'player_pair' ? 'match-score-pulse' : ''
          }`}
        >
          <div className="min-w-0">
            <div className="text-xs font-semibold truncate">{locale === 'ru' ? 'Ваша пара' : 'Your pair'}</div>
            <div className={visual ? 'sunny-score-names font-semibold' : 'text-[10px] text-[#B8DFCE] ' + (presentationTier ? 'break-words' : 'truncate')}>
              {leftName} &amp; {rightName}
            </div>
          </div>
          <div className="text-2xl font-bold font-mono-nums shrink-0">
            {score.gamesPlayer}{' '}
            <span className="text-base text-[var(--padel-sand)]">{score.pointDisplayPlayer}</span>
          </div>
        </div>
        <div
          className={`match-score match-score-away ${
            holding && event?.winningPair === 'opponent_pair' ? 'match-score-pulse' : ''
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            {rivalProfile && !presentationTier && <RivalPairPortrait profile={rivalProfile} size="sm" />}
            <div className="min-w-0">
              <div className={visual ? 'sunny-score-names font-semibold' : 'text-xs font-semibold ' + (presentationTier ? 'break-words' : 'truncate')}>{match.opponentName}</div>
              <div className={visual ? 'sunny-score-names' : 'text-[10px] text-[#E5B8AD] truncate'}>
                {rivalProfile
                  ? careerStyle ?? rivalProfile.styleLabel
                  : rivalAxes
                    ? `PWR ${rivalAxes.power} · AGI ${rivalAxes.agility} · CTL ${rivalAxes.control}`
                    : 'Opponents'}
              </div>
            </div>
          </div>
          <div className="text-2xl font-bold font-mono-nums shrink-0">
            {score.gamesOpponent}{' '}
            <span className="text-base text-[#F7D496]">{score.pointDisplayOpponent}</span>
          </div>
        </div>
      </div>

      {artDirection&&awaitingTactic && (typeof window!=='undefined'&&window.matchMedia('(max-width:359px)').matches?<details className="art-changeover-preview"><summary className="min-h-[44px] cursor-pointer font-semibold">{t('Court view','Вид корта')}</summary>{liveCourt}</details>:liveCourt)}

      {/* Dramatic Mid-Set Tactical Changeover Moment */}
      {awaitingTactic && (
        <div
          className={(visual ? "sunny-changeover " : "") + "rounded-2xl border-2 border-[var(--padel-sand)]/75 bg-gradient-to-b from-[#1e2d34] to-[#111b21] p-3.5 shadow-[0_10px_28px_rgba(0,0,0,0.45)] flex flex-col gap-2.5"}
          data-testid="tactical-changeover"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              {rivalProfile && <RivalPairPortrait profile={rivalProfile} size="sm" />}
              <span className={'text-[11px] font-extrabold uppercase tracking-wider text-[var(--padel-sand)] '+(visual?'break-words':'truncate')}>
                {t('Bench Changeover · 2 Games','Смена сторон · 2 гейма')}
              </span>
            </div>
            <span className="text-[11px] font-mono-nums text-[var(--padel-muted)] shrink-0">
              {t('Points won','Выиграно очков')} {won}/{shown}
            </span>
          </div>
          <div>
            <h3 className="font-bold text-base text-[#FFF1DD] leading-snug">{changeoverHeadline}</h3>
            <p className="text-xs text-[#D8C1AC] mt-0.5 leading-snug">
              {finalUx?t('Keep or change your plan.','Сохраните или смените тактику.'):t('Adjust your plan for the decisive stretch — your call directly shapes shot selection and odds for the rest of the set.','Выберите план на оставшуюся часть сета. Тактика меняет выбор ударов и вероятность победы.')}
            </p>
            {rivalProfile && (
              <p
                className="text-[11px] text-[#B8DFCE] mt-1 leading-snug"
                data-testid="changeover-rival-hint"
              >
                <strong className="text-[#F7D496]">{careerStyle ?? rivalProfile.styleLabel}:</strong>{' '}
                {finalUx ? t('No reliable counter by style alone.','Стиль не определяет контртактику.') : careerPlayback || locale === 'ru'
                  ? (refinedPresentation?t('Style-based option: ','Вариант против стиля: '):t('Suggested plan: ','Рекомендуемая тактика: ')) + planMeta(rivalProfile.recommendedPlan).title
                  : rivalProfile.counterHint}
              </p>
            )}
          </div>

          {finalUx && <div className="final-observation-strip"><p>{t('Winners','Виннеры')}: {winners.length} · {t('Errors','Ошибки')}: {errors}</p><PrefixObservations events={match.events.slice(0,shown)} t={t}/></div>}
          {/* Live First-2-Games Scouting Strip */}
          {!finalUx && <div className="grid grid-cols-3 gap-1.5 text-center rounded-xl padel-inset border p-2">
            <div>
              <div className="text-sm font-bold font-mono-nums text-[#62BF94]">{winners.length}</div>
              <div className="text-[10px] text-[var(--padel-muted)]">{t('Winners','Виннеры')}</div>
            </div>
            <div>
              <div className="text-sm font-bold font-mono-nums text-[#E37A74]">{errors}</div>
              <div className="text-[10px] text-[var(--padel-muted)]">{t('Your errors','Ошибки')}</div>
            </div>
            <div>
              <div className="text-xs font-bold text-[#F7D496] truncate">
                {leadingLoss ? visual && locale === 'ru' ? (leadingLoss[0] === 'unforced_error' ? 'Ошибки' : formatShotBadge({pair:'player_pair',from:'left_back',to:'right_back',shot:leadingLoss[0] as RallyStroke['shot']},locale)) : leadingLoss[0].replaceAll('_', ' ') : visual ? t('Even play','Равная игра') : 'Even play'}
              </div>
              <div className="text-[10px] text-[var(--padel-muted)]">{finalUx?t('Most points lost by','Частые проигрыши'):t('Rival threat','Угроза')}</div>
            </div>
          </div>}

          {/* 3 Expressive Tactical Decision Cards */}
          <div className="flex flex-col gap-2">
            {(
              [
                {
                  id: 'balanced' as const,
                  Icon: Compass,
                  statHint: visual ? undefined : athleteAxes
                    ? `PWR ${athleteAxes.power} · AGI ${athleteAxes.agility} · CTL ${athleteAxes.control}`
                    : 'Steady all-round',
                },
                {
                  id: 'net_pressure' as const,
                  Icon: Flame,
                  statHint: visual ? undefined : athleteAxes ? `Your Power ${athleteAxes.power}` : 'Tests Power & net',
                },
                {
                  id: 'patient_defense' as const,
                  Icon: Shield,
                  statHint: visual ? undefined : athleteAxes
                    ? `Your Agility ${athleteAxes.agility} · Control ${athleteAxes.control}`
                    : 'Tests Agility & Control',
                },
              ] as const
            ).map(({ id, Icon, statHint }) => {
              const meta = planMeta(id);
              const isCurrent = match.plan === id;
              return (
                <button
                  key={id}
                  type="button"
                  disabled={savingTactic}
                  aria-pressed={finalUx?isCurrent:undefined}
                  data-testid={`changeover-choice-${id}`}
                  onClick={() => void chooseTactic(id)}
                  className="min-h-[58px] w-full rounded-xl border bg-[#16232a] hover:bg-[#1f313a] active:scale-[0.99] px-3 py-2.5 text-left transition-all disabled:opacity-50 flex items-start gap-2.5"
                  style={{ borderColor: isCurrent ? meta.accent : 'rgba(244, 200, 122, 0.22)' }}
                >
                  <span
                    className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5"
                    style={{ backgroundColor: `${meta.accent}22`, color: meta.accent }}
                  >
                    <Icon className="w-4 h-4" aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center justify-between gap-2">
                      <strong className="text-xs font-bold text-[#FFF1DD]">{meta.title}</strong>
                      <span
                        className="text-[10px] font-semibold shrink-0"
                        style={{ color: meta.accent }}
                      >
                        {isCurrent ? visual ? t('Current','Текущая') : t('Keep · ','Оставить · ') : ''}
                        {statHint}
                      </span>
                    </span>
                    <span className="block text-[11px] text-[#E5DACB] leading-snug mt-0.5">
                      {meta.subtitle}
                    </span>
                    {!finalUx&&<span className="block text-[10px] text-[var(--padel-muted)] mt-0.5">
                      {meta.tradeoff}
                    </span>}
                  </span>
                </button>
              );
            })}
          </div>
          {finalUx && athleteAxes && rivalAxes && <details><summary className="min-h-[44px] cursor-pointer text-sm">{t('Pair context','Контекст пары')}</summary><PlanContext t={t} plan={match.plan} player={athleteAxes} rival={rivalAxes} partner={match.partnerName} partnerAxes={results.find(e=>e.causalExchange?.calibration)?.causalExchange?.calibration?.input.partner} compact/></details>}
        </div>
      )}

      {!(artDirection&&awaitingTactic) && liveCourt}

      {/* Playback Controls with 1-Tap Segmented Speed Toggle */}
      {!done && (
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label={visual ? t('Playback controls','Управление показом матча') : 'Playback controls'}>
          <button
            type="button"
            disabled={awaitingTactic}
            data-testid="match-play-pause"
            className={`${buttonStyle} inline-flex items-center gap-1.5`}
            onClick={() => {
              if(motionRig&&playing){motionPaused.current=true;if(!reducedMotion)motionPhase.current=motionDisplayed.current;}
              setPlaying((v) => !v);
            }}
          >
            {playing ? (
              <>
                <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{locale === 'ru' ? 'Пауза' : 'Pause'}</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{locale === 'ru' ? 'Играть' : 'Play'}</span>
              </>
            )}
          </button>

          <button
            type="button"
            disabled={awaitingTactic}
            className={`${buttonStyle} inline-flex items-center gap-1`}
            onClick={() => {
              setPlaying(false);
              setHolding(false);
              setStep(0);
              setShown((n) => advancePlaybackPoint(n, match.events.length, highlights));
            }}
          >
            <SkipForward className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{locale === 'ru' ? (highlightMode ? 'Момент' : 'Далее') : highlightMode ? 'Next key' : 'Next'}</span>
          </button>

          <div
            className="inline-flex items-center rounded-xl padel-inset border p-0.5 gap-0.5"
            role="group"
            aria-label={visual ? t('Playback speed','Скорость показа') : 'Playback speed'}
            data-testid="playback-speed-group"
          >
            {SPEEDS.map((s) => {
              const active = speed === s;
              return (
                <button
                  key={s}
                  type="button"
                  data-testid={`speed-${s}x`}
                  aria-pressed={active}
                  onClick={() => changeSpeed(s)}
                  className={`min-h-[40px] min-w-[38px] px-2 rounded-lg text-xs font-bold font-mono-nums transition-colors ${
                    active
                      ? 'bg-[var(--padel-sand)] text-[#111b21]'
                      : 'text-[var(--padel-muted)] hover:text-[var(--padel-paper)]'
                  }`}
                >
                  {s}x
                </button>
              );
            })}
          </div>

          <button
            type="button"
            className={buttonStyle + ' ml-auto'}
            disabled={savingTactic}
            onClick={() => void chooseTactic(match.plan ?? 'balanced', true)}
          >
            {locale === 'ru' ? 'Показать итог' : 'See result'}
          </button>
        </div>
      )}

      {(!onTactic || done) && (!presentationTier || !done) && (
        <div className="flex items-center gap-1.5" role="group" aria-label={visual ? t('Playback mode','Режим показа') : 'Playback mode'}>
          <button
            type="button"
            aria-pressed={!highlightMode}
            onClick={() => restart(false)}
            className={buttonStyle + (!highlightMode ? ' border-[var(--padel-sand)]' : '')}
          >
            {t('Full set','Весь сет')}
          </button>
          <button
            type="button"
            aria-pressed={highlightMode}
            onClick={() => restart(true)}
            className={buttonStyle + (highlightMode ? ' border-[var(--padel-sand)]' : '')}
          >
            {t('Key points','Ключевые очки')}
          </button>
          <span className="text-xs text-[var(--padel-muted)] ml-auto">
            {highlightMode ? (highlights?.length ?? 0) + t(' highlights',' моментов') : t('Every point','Каждое очко')}
          </span>
        </div>
      )}
        </>
      )}

      {/* Post-Match Result & Reward Celebration Card */}
      {done && (careerPlayback === 'pending' || careerPlayback === 'blocked') ? (
        <div className="rounded-xl padel-inset p-3" role="status" data-testid="match-reward-pending">
          <h3 ref={resultRef} tabIndex={-1}>{careerPlayback === 'blocked'
            ? t('Result could not be saved.','Не удалось сохранить итог.')
            : t('Saving set result…','Сохраняем итог сета…')}</h3>
          {careerPlayback === 'blocked' && <button type="button" className={buttonStyle} onClick={onClose}>{t('Back to Court','На корт')}</button>}
        </div>
      ) : done ? (
        <div
          data-outcome={experimentalReceipt?.title ? 'title' : match.winner === 'player_pair' ? 'win' : 'loss'}
          className={visual ? 'sunny-result' : `rounded-2xl p-4 border ${presentationTier && !reducedMotion && match.winner === 'player_pair' ? 'masterclass-reward' : ''} ${
            experimentalReceipt?.title ? 'bg-gradient-to-b from-[#332719] to-[#171e24] border-[var(--padel-sand)]/65'
              : match.winner === 'player_pair'
              ? 'bg-gradient-to-b from-[#173028] to-[#111b21] border-[#62BF94]/60'
              : 'bg-gradient-to-b from-[#2a1d1f] to-[#111b21] border-[#E37A74]/45'
          }`}
        >
          <div className={"flex items-center justify-between gap-2" + (visual ? " sunny-result-hero" : "")}>
            <div className="flex items-center gap-2.5 min-w-0">
              {match.winner === 'player_pair' ? (
                <span className={'w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ' + (visual ? 'sunny-medal ' : '') + (experimentalReceipt?.title
                  ? 'bg-[#4A3522] border-[var(--padel-sand)]/60 text-[var(--padel-sand)]'
                  : 'bg-[#62BF94]/20 border-[#62BF94]/50 text-[#62BF94]')}>
                  <Trophy className="w-4 h-4" aria-hidden="true" />
                </span>
              ) : rivalProfile ? (
                <RivalPairPortrait profile={rivalProfile} size="sm" />
              ) : null}
              <div className="min-w-0">
                <h3 ref={resultRef} tabIndex={-1} className={visual ? 'sunny-result-title scroll-mt-2' : 'font-bold text-lg leading-tight scroll-mt-2'}>
                  {experimentalReceipt?.title ?? (match.winner === 'player_pair' ? (locale === 'ru' ? 'Сет выигран!' : 'Set won!') : (locale === 'ru' ? 'Сет проигран' : 'Set lost'))}
                </h3>
                {visual ? <>
                  <p className="sunny-result-score" aria-label={t('Final score','Итоговый счёт') + ' ' + match.finalScore.gamesPlayer + '–' + match.finalScore.gamesOpponent}>{match.finalScore.gamesPlayer}–{match.finalScore.gamesOpponent}</p>
                  <p className="text-xs text-[var(--padel-muted)]">{t('Points won','Выиграно очков')} {won}/{shown} · {t('Errors','Ошибки')} {errors}</p>
                </> : <p className="text-xs text-[#C6BCB0]">
                  {t('Final','Итог')} {match.finalScore.gamesPlayer}-{match.finalScore.gamesOpponent} · {t('Set points won','Выиграно очков за сет')}: {won}/{shown} · {t('Errors','Ошибки')}: {errors}
                </p>}
              </div>
            </div>
            {presentationTier && <MasterclassResultScene artDirection={artDirection} won={match.winner === 'player_pair'} celebration={experimentalReceipt?.celebration} kit={kitStage} partner={match.partnerName} heroEquipment={heroEquipment} visual={visual} product={productClub!==undefined}/>}
          </div>

          {experimentalReceipt?.priorityReward && extra}
          {priorityFeedback}
          {refinedPresentation&&match.sportingEngine==='causal_v4'&&<details className="rounded-lg padel-inset p-2" data-testid="refined-pair-contribution"><summary className="min-h-[44px] cursor-pointer font-semibold">{t('How your build played','Как сыграла ваша подготовка')}</summary><p className="text-xs">{t('Your attributes, racket and partner contribute to the evaluated pair actions; a recorded action does not identify the individual hitter.','Ваши характеристики, ракетка и партнёр влияют на оценённые действия пары; запись действия не определяет, кто именно ударил.')}</p>{(()=>{const evaluated=match.events.flatMap(e=>e.causalExchange?.net?.steps??[]).filter(z=>z.actor==='player_pair');return <p className="text-xs">{t('Evaluated actions with a talent effect','Оценённые действия с эффектом таланта')}: {evaluated.filter(z=>z.minor||z.perk).length}/{evaluated.length}</p>;})()}</details>}
          {refinedPresentation&&experimentalReceipt?.title&&match.winner==='player_pair'&&<div className="refined-achievement" data-testid="refined-title-celebration"><Trophy size={28} aria-hidden="true"/><strong>{experimentalReceipt.awardKind==='cup'?t('A cup earned together','Кубок завоёван вместе'):t('A title earned together','Титул завоёван вместе')}</strong><p>{experimentalReceipt.awardKind==='cup'?t('Your cup joins your permanent trophy collection.','Кубок остаётся в вашей коллекции трофеев.'):t('Your training and partnership earned access to the next sporting challenge. Your trophy stays with you.','Тренировки и игра в паре открыли следующий спортивный вызов. Трофей останется с вами.')}</p></div>}
          {/* Career / Cup Reward Highlight Banner */}
          {receipt && (
            <div
              data-testid="career-receipt"
              className="mt-3 rounded-xl bg-[#112520] border border-[#62BF94]/45 px-3 py-2.5 flex flex-wrap items-center justify-between gap-2"
            >
              <span className="text-sm font-bold text-[#62BF94] font-mono-nums">
                {formatCashCents(receipt.cashCents)} · +{receipt.xp} XP · Rating{' '}
                {receipt.ratingDelta > 0 ? '+' : ''}
                {receipt.ratingDelta}
              </span>
              {match.winner === 'player_pair' && (
                <span className="text-[11px] font-bold text-[#F7D496]">
                  +Fans &amp; club buzz
                </span>
              )}
            </div>
          )}

          {cupReceipt && (
            <p
              data-testid="cup-receipt"
              className="mt-3 rounded-xl bg-[#112520] border border-[#62BF94]/45 px-3 py-2.5 text-sm font-bold text-[#62BF94]"
            >
              {formatCashCents(cupReceipt.cashCents)} · +{cupReceipt.xp} XP ·{' '}
              {cupReceipt.match.winner === 'opponent_pair'
                ? 'Eliminated'
                : cupReceipt.round === cupRoundCount(cupReceipt.tier) - 1
                  ? 'Cup champion!'
                  : 'Next round qualified!'}
            </p>
          )}

          {experimentalReceipt && (
            <MasterclassRewardFeedback testId="delta-receipt" tone={match.winner === 'player_pair' ? 'milestone' : 'setback'} reducedMotion={reducedMotion}>
              {history && <p data-testid="v9a-already-earned" className="text-xs mb-1">
                {t('Replay · already earned','Повтор · уже получено')}
              </p>}
              {experimentalReceipt.purse ? <>
                <PurseBreakdown {...experimentalReceipt.purse} t={t}/>
                <span className="text-xs">+{experimentalReceipt.xp} XP</span>
              </> : <>{formatCashCents(experimentalReceipt.cashCents)} · +{experimentalReceipt.xp} {t('Development XP','XP развития')}</>}
              {experimentalReceipt.detail && <p className="text-xs text-[#D4C9BC] mt-1">{experimentalReceipt.detail}</p>}
            </MasterclassRewardFeedback>
          )}

          {visual && experimentalReceipt?.featuredReward && !experimentalReceipt.priorityReward && extra}
          {nextStep && experimentalReceipt?.compact && (
            <button
              type="button"
              data-testid="post-match-next-step"
              onClick={nextStep.onAction}
              className={`${visual && experimentalReceipt?.featuredReward ? "sunny-next-secondary " : ""}mt-3 w-full min-h-[50px] rounded-xl border px-3.5 py-2.5 text-left flex items-center justify-between gap-2 transition-colors ${
                nextStep.tone === 'emerald'
                  ? 'bg-[#173028] hover:bg-[#1E3D33] border-[#62BF94]/55 text-[#FFF1DD]'
                  : nextStep.tone === 'gold'
                    ? 'bg-[#2a2214] hover:bg-[#362c1a] border-[var(--padel-sand)]/60 text-[#FFF1DD]'
                    : 'bg-[#1a2930] hover:bg-[#22353d] border-[var(--padel-sand)]/45 text-[#FFF1DD]'
              }`}
            >
              <span className="min-w-0">
                <span className="block text-xs font-bold break-words">{nextStep.label}</span>
                <span className="block text-[11px] text-[#D4C9BC] break-words">{nextStep.detail}</span>
              </span>
              <ArrowRight className="w-4 h-4 text-[var(--padel-sand)] shrink-0" aria-hidden="true" />
            </button>
          )}

          {(!visual || !experimentalReceipt?.featuredReward) && !experimentalReceipt?.priorityReward && extra}
          {careerFeedback}

          {receipt?.contractReward && (
            <p
              data-testid="contract-receipt"
              className="text-xs font-semibold text-[var(--padel-sand)] mt-2"
            >
              Season contract:{' '}
              {receipt.contractReward.cashCents
                ? formatCashCents(receipt.contractReward.cashCents) + ' earned!'
                : 'Target not met. No penalty.'}
            </p>
          )}

          {match.winner === 'opponent_pair' && comebackPlaybook && (
            <div
              data-testid="comeback-playbook"
              className="mt-3 rounded-xl padel-inset border border-[var(--padel-sand)]/40 p-3 flex flex-col gap-1.5"
            >
              <div className="text-xs font-bold text-[#F7D496]">
                {locale === 'ru' ? 'План реванша · ' + planMeta(comebackPlaybook.recommendedPlan).title : 'Comeback playbook · ' + comebackPlaybook.headline}
              </div>
              <p className="text-xs text-[#D4C9BC] leading-snug">{locale === 'ru' ? 'Учитывайте ошибки, стиль соперника и подстраховку партнёра. Выберите подготовку перед следующим сетом.' : comebackPlaybook.causeSummary}</p>
              <ul className="mt-0.5 flex flex-col gap-1 text-xs text-[#E5DACB] list-disc pl-4">
                {(locale === 'ru' ? ['Рекомендованная тактика: '+planMeta(comebackPlaybook.recommendedPlan).title, 'Используйте бесплатный разбор или тренировку.'] : comebackPlaybook.counterMoves).map((move) => (
                  <li key={move} className="leading-snug">
                    {move}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <ResultDetails className={visual ? 'sunny-result-details' : undefined}>
          {visual && <summary>{t('Match review','Разбор сета')}</summary>}
          <div
            className="grid grid-cols-3 gap-1.5 mt-3 text-center text-xs"
            data-testid="match-insights"
          >
            <div className="rounded-lg padel-inset p-2 border">
              <strong className="block text-lg font-mono-nums text-[#62BF94]">
                {winners.length}
              </strong>
              {t('Winners','Виннеры')}
            </div>
            <div className="rounded-lg padel-inset p-2 border">
              <strong className="block text-lg font-mono-nums text-[var(--padel-muted)]">
                {longWon}/{longRallies.length}
              </strong>
              {t('Long rallies','Длинные розыгрыши')}
            </div>
            <div className="rounded-lg padel-inset p-2 border">
              <strong className="block text-lg font-mono-nums text-[var(--padel-sand)]">
                {perkCount}
              </strong>
              {t('Techniques','Приёмы')}
            </div>
          </div>

          <p className="text-xs text-[var(--padel-muted)] mt-2">
            {t('Team coverage boosts','Удачная подстраховка')}: {teamCovers}. {t('Side gaps','Открытые зоны')}: {teamGaps}.
          </p>

          {skillXp && Object.keys(skillXp).length > 0 && (
            <div
              data-testid="match-skill-experience"
              className="mt-3 rounded-xl padel-inset border border-[var(--padel-sand)]/30 p-2.5"
            >
              <h4 className="text-xs font-bold text-[var(--padel-sand)]">Experience from play</h4>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {Object.entries(skillXp).map(([id, xp]) => (
                  <span
                    key={id}
                    className="rounded-md bg-[#16232a] border border-[var(--padel-line)]/45 px-2 py-1 text-xs font-semibold text-[var(--padel-paper)]"
                  >
                    {id.replaceAll('_', ' ')} +{xp} XP
                  </span>
                ))}
              </div>
              <p className="text-[11px] text-[var(--padel-muted)] mt-1">
                Earned from evaluated point contexts and team coverage. Already saved; replay does
                not award it again.
              </p>
            </div>
          )}

          {ownReturns.length > 0 && (
            <details
              data-testid="return-setup-review"
              className="mt-2.5 rounded-lg padel-inset border px-2.5"
            >
              <summary className="min-h-[44px] cursor-pointer flex items-center text-xs font-bold text-[var(--padel-sand)]">
                {t('Deep returns','Глубокие приёмы')}: {deepReturns}/{ownReturns.length}
              </summary>
              <p className="text-xs text-[#C6BCB0] pb-2">
                {t('Deep returns can draw a defensive lob; short returns invite a volley. ','Глубокий приём может вынудить соперников сыграть свечу, а короткий даёт им возможность ударить с лёта.')}
              </p>
            </details>
          )}

          </ResultDetails>

          {!careerPlayback && !(match.winner === 'opponent_pair' && comebackPlaybook) && leadingLoss ? (
            <div className="mt-3 rounded-xl padel-inset border p-2.5">
              <div className="text-xs font-semibold text-[var(--padel-sand)]">
                {t("Coach's takeaway · Most points lost to",'Совет тренера · Основной тип потерь')}{' '}
                {locale === 'ru' ? (leadingLoss[0] === 'unforced_error' ? 'невынужденные ошибки' : formatShotBadge({pair:'player_pair',from:'left_back',to:'right_back',shot:leadingLoss[0] as RallyStroke['shot']},locale)) : leadingLoss[0].replaceAll('_', ' ')} ({leadingLoss[1]})
              </div>
              <p className="text-xs text-[#D4C9BC] mt-1">{locale === 'ru' ? 'Разберите статистику и выберите подходящую тренировку перед следующим сетом.' : practiceHints[leadingLoss[0]]}</p>
            </div>
          ) : null}

          {!careerPlayback && <p className="text-[11px] text-[var(--padel-muted)] mt-2">
            {receipt || cupReceipt || experimentalReceipt
              ? t('Recorded in your career log. Replaying never grants duplicate rewards.','Записано в карьеру. Повтор не начисляет награды.')
              : t('Free club practice — no cash, XP or rating changed.','Бесплатная практика — деньги, опыт и рейтинг не изменились.')}
          </p>}

          {nextStep && !experimentalReceipt?.compact && (
            <button
              type="button"
              data-testid="post-match-next-step"
              onClick={nextStep.onAction}
              className={`mt-3 w-full min-h-[50px] rounded-xl border px-3.5 py-2.5 text-left flex items-center justify-between gap-2 transition-colors ${
                nextStep.tone === 'emerald'
                  ? 'bg-[#173028] hover:bg-[#1E3D33] border-[#62BF94]/55 text-[#FFF1DD]'
                  : nextStep.tone === 'gold'
                    ? 'bg-[#2a2214] hover:bg-[#362c1a] border-[var(--padel-sand)]/60 text-[#FFF1DD]'
                    : 'bg-[#1a2930] hover:bg-[#22353d] border-[var(--padel-sand)]/45 text-[#FFF1DD]'
              }`}
            >
              <span className="min-w-0">
                <span className="block text-xs font-bold break-words">{nextStep.label}</span>
                <span className="block text-[11px] text-[#D4C9BC] break-words">{nextStep.detail}</span>
              </span>
              <ArrowRight className="w-4 h-4 text-[var(--padel-sand)] shrink-0" aria-hidden="true" />
            </button>
          )}

          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] flex-1 rounded-xl padel-cta-emerald px-4 py-2 text-xs font-bold"
            >
              {locale === 'ru' ? 'На корт' : 'Back to Court'}
            </button>
            {presentationTier && <button type="button" className={buttonStyle} onClick={() => restart(true)}>{t('Key points','Ключевые очки')}</button>}
            {match.winner === 'opponent_pair' && onSparRematch && (
              <button
                type="button"
                data-testid="post-match-spar-rematch"
                className={buttonStyle}
                onClick={onSparRematch}
              >
                Spar rematch
              </button>
            )}
            <button
              type="button"
              className={buttonStyle}
              onClick={() => restart(highlightMode)}
            >
              {t('Replay same set','Повторить сет')}
            </button>
          </div>
        </div>
      ) : null}
    </section>
  );
}
