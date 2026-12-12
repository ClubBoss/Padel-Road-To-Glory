import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Pause, Play, RotateCcw, Settings, X } from 'lucide-react';
import { PadelMatchRenderer } from '../integratedMatch/PadelMatchRenderer';
import type { StageRect } from '../integratedMatch/courtProjection';
import { computeCourtStageRect } from '../integratedMatch/courtProjection';
import { loadPadelSpritePack, type PadelSpritePack } from '../integratedMatch/spriteAtlas';
import { soundFx } from '../../adapters/audio/soundFx';
import { CourtSound, type CourtAudioMode } from '../../adapters/audio/courtSound';
import { CourtJoystick } from './joystick';
import { LiveMatchRecorder, type RecorderCheckpoint, type LiveMatchRecord } from '../liveSettlement/record';
import { restoreCheckpoint } from '../liveSettlement/isolation';
import { loadSetup, unifiedCareerSetup, type LoadedSetup } from './careerSetup';
import { LiveSet } from './liveSet';
import { LocomotionTracker, resolveAll } from './locomotion';
import { practiceFrame, type BallGuide, type ContactEvent } from './practiceFrame';
import { HOLDOUT_SCENARIOS, type ActorId, PointClosure, PracticePoint, replayPoint, SCENARIOS, STEP, STYLES, BUILD_PRESETS, type Authority, type Scenario, type ScenarioId, type Style, type Styles } from './simulation';
import type { Finish, PointResult } from './ball';
import { baselineTone, courtImpact, FootstepTracker, racketHaptic } from './sportingFeedback';
import './livePractice.css';

type Locale = 'en' | 'ru';
type Phase = 'loading' | 'ready' | 'live' | 'paused' | 'ended' | 'error';
type Cue = 'fault' | 'floor' | 'rearGlass' | 'recovery' | 'downgrade' | 'smash' | 'recoveryWin' | 'winner';
type Tier = 'normal' | 'strong' | 'exceptional';
const copy = {
  en: {
    title: 'Live padel practice', back: 'Back to club', choose: 'Practice scenario',
    near: 'Alex / Mateo', far: 'Mia / Leo', auto: 'Auto', manual: 'You move Alex',
    ready: 'Get ready', loading: 'Loading court…', paused: 'Paused',
    controls: 'Drag on the court to move Alex. Release to hand movement back to AI. Strokes are automatic.',
    menu: 'Menu', close: 'Close', pace: 'Pace', paceNames: { '1': 'Fast 1.0×', '0.85': 'Steady 0.85×', '0.75': 'Calm 0.75×' },
    buildTitle: 'Alex build', builds: { balanced: 'Balanced', power: 'Power', agility: 'Agility', control: 'Control' },
    styleTitle: 'Tactics', styleNear: 'Alex & Mateo', styleFar: 'Mia & Leo',
    styleNames: { balanced: 'Balanced', attacking: 'Net Pressure', defensive: 'Patient Defense' },
    modeTitle: 'Mode', modeNames: { scenario: 'Scenario', match: 'Match to 7', set: 'Live set' }, newMatch: 'New match',
    matchWon: (a: number, b: number) => `Alex & Mateo win the match ${a}–${b}`, matchLost: (a: number, b: number) => `Mia & Leo win the match ${b}–${a}`,
    feedNote: 'Feeds alternate; this is not a legal serve.',
    fault: 'Fault',
    setNote: 'Underhand serve into the diagonal box, two serves, short set to four games with a tie-break.',
    serves: (name: string, attempt: number) => `${name} serves · ${attempt === 1 ? '1st' : '2nd'} serve`, faultNote: 'Fault', doubleFault: 'Double fault',
    gamesWord: 'Games', tieBreakWord: 'Tie-break', setWon: (a: number, b: number) => `Alex & Mateo win the set ${a}–${b}`, setLost: (a: number, b: number) => `Mia & Leo win the set ${b}–${a}`, newSet: 'New set',
    names: { alex: 'Alex', mateo: 'Mateo', mia: 'Mia', leo: 'Leo' },
    youMove: 'Left: move', aimHint: 'Right: aim · up pressure · down soft', feedback: 'Sound and haptics', playAgain: 'Play again', pause: 'Pause', resume: 'Resume', restart: 'Restart',
    error: 'The court couldn’t load.', reload: 'Reload',
    arena: 'Live practice court', nearWin: 'Alex & Mateo win the point', farWin: 'Mia & Leo win the point',
    floor: 'First bounce', rearGlass: 'Rear glass', recovery: 'Returned off glass',
    downgrade: 'Pressure not possible here: placed shot', smash: 'Smash', recoveryWin: 'Great recovery', winner: 'Winner', moments: 'Moments', momentNames: { restrained: 'Restrained', enhanced: 'Enhanced' },
    guide: 'Ball guide', guideNames: { off: 'Off', landing: 'Landing', path: 'Path' }, longRally: 'shots in the rally',
    scenarios: {
      reach: ['Reach vs Miss', 'Get to the wide ball before its second bounce.'],
      glass: ['Glass Recovery', 'Read the floor bounce, then meet the ball off the rear glass.'],
      coverage: ['Partner Coverage', 'Move Alex left, then release and watch Mateo cover the opening.'],
    },
    finish: {
      service_fault: 'Service fault: the serve did not land in the diagonal service box.',
      second_bounce: 'The receiving pair did not return the ball before its second bounce.',
      own_floor: 'The shot landed on the hitter’s side.',
      direct_wall: 'The ball hit the wall before bouncing on the receiving side.',
      own_mesh: 'The shot hit the mesh on the hitter’s side.',
      net: 'The ball stayed in the net.',
      out: 'The ball left the court.',
    },
  },
  ru: {
    title: 'Живая тренировка', back: 'В клуб', choose: 'Упражнение',
    near: 'Алекс / Матео', far: 'Мия / Лео', auto: 'Авто', manual: 'Вы управляете Алексом',
    ready: 'Приготовьтесь', loading: 'Загрузка корта…', paused: 'Пауза',
    controls: 'Ведите пальцем по корту, чтобы двигать Алекса. Отпустите, и управление вернётся ИИ. Удары автоматические.',
    menu: 'Меню', close: 'Закрыть', pace: 'Темп', paceNames: { '1': 'Быстрый 1.0×', '0.85': 'Ровный 0.85×', '0.75': 'Спокойный 0.75×' },
    buildTitle: 'Сборка Алекса', builds: { balanced: 'Ровная', power: 'Сила', agility: 'Ловкость', control: 'Контроль' },
    styleTitle: 'Тактика', styleNear: 'Алекс и Матео', styleFar: 'Мия и Лео',
    styleNames: { balanced: 'Сбалансированная', attacking: 'Давление у сетки', defensive: 'Терпеливая защита' },
    modeTitle: 'Режим', modeNames: { scenario: 'Упражнение', match: 'Матч до 7', set: 'Живой сет' }, newMatch: 'Новый матч',
    matchWon: (a: number, b: number) => `Алекс и Матео выиграли матч ${a}–${b}`, matchLost: (a: number, b: number) => `Мия и Лео выиграли матч ${b}–${a}`,
    feedNote: 'Подачи чередуются; это не настоящая подача.',
    fault: 'Ошибка подачи',
    setNote: 'Подача снизу по диагонали, две попытки, короткий сет до четырёх геймов с тай-брейком.',
    serves: (name: string, attempt: number) => `Подаёт ${name} · ${attempt}-я подача`, faultNote: 'Ошибка', doubleFault: 'Двойная ошибка',
    gamesWord: 'Геймы', tieBreakWord: 'Тай-брейк', setWon: (a: number, b: number) => `Алекс и Матео выиграли сет ${a}–${b}`, setLost: (a: number, b: number) => `Мия и Лео выиграли сет ${b}–${a}`, newSet: 'Новый сет',
    names: { alex: 'Алекс', mateo: 'Матео', mia: 'Мия', leo: 'Лео' },
    youMove: 'Слева: движение', aimHint: 'Справа: прицел · вверх сильно · вниз мягко', feedback: 'Звук и вибрация', playAgain: 'Сыграть снова', pause: 'Пауза', resume: 'Продолжить', restart: 'Начать заново',
    error: 'Не удалось загрузить корт.', reload: 'Перезагрузить',
    arena: 'Корт для тренировки', nearWin: 'Алекс и Матео выиграли очко', farWin: 'Мия и Лео выиграли очко',
    floor: 'Первый отскок', rearGlass: 'Заднее стекло', recovery: 'Возврат от стекла',
    downgrade: 'Сильный удар здесь невозможен: обычный удар', smash: 'Смэш', recoveryWin: 'Отличный возврат', winner: 'Победный удар', moments: 'Эффекты', momentNames: { restrained: 'Сдержанно', enhanced: 'Ярче' },
    guide: 'Подсказка мяча', guideNames: { off: 'Выкл', landing: 'Приземление', path: 'Траектория' }, longRally: 'ударов в розыгрыше',
    scenarios: {
      reach: ['Успеть к мячу', 'Успейте к мячу до второго отскока.'],
      glass: ['Игра от стекла', 'Дождитесь отскока от пола и примите мяч после заднего стекла.'],
      coverage: ['Подстраховка', 'Уведите Алекса влево, отпустите и посмотрите, как Матео закрывает свободную зону.'],
    },
    finish: {
      service_fault: 'Ошибка подачи: мяч не попал в диагональный квадрат подачи.',
      second_bounce: 'Принимающая пара не успела к мячу до второго отскока.',
      own_floor: 'Мяч приземлился на стороне бьющей пары.',
      direct_wall: 'Мяч попал в стену на стороне соперников до отскока от пола.',
      own_mesh: 'Мяч попал в сетку ограждения на стороне бьющей пары.',
      net: 'Мяч не перелетел через сетку.',
      out: 'Мяч вылетел за пределы корта.',
    },
  },
} satisfies Record<Locale, { finish: Record<Finish, string> } & Record<string, unknown>>;

interface PracticeHud {
  scenario: Scenario;
  phase: Phase;
  near: number;
  far: number;
  authority: Authority;
  cue?: Cue;
  cueTier?: Tier;
  shots: number;
  matchWinner?: 'near' | 'far';
  result?: PointResult;
  /** Live-set state shown on the court: games, current point labels, who serves and which serve. */
  set?: { games: [number, number]; points: [string, string]; tieBreak: boolean; server: ActorId; attempt: 1 | 2; winner?: 'near' | 'far'; fault?: 'fault' | 'double' };
}

interface Controls {
  start: (scenario: Scenario) => void;
  startMatch: () => void;
  startSet: () => void;
  togglePause: () => void;
}

const INITIAL_HUD: PracticeHud = { scenario: 'reach', phase: 'loading', authority: 'auto', near: 0, far: 0, shots: 0 };
const PACES = ['1', '0.85', '0.75'] as const;
const DEFAULT_PACE = 0.85;
const params = () => new URLSearchParams(location.search);
const getPace = () => {
  const raw = Number(params().get('pace'));
  return raw >= 0.5 && raw <= 1.25 ? raw : DEFAULT_PACE;
};
const getStyle = (key: string): Style => {
  const raw = params().get(key);
  return (STYLES as readonly string[]).includes(raw ?? '') ? raw as Style : 'balanced';
};
/** Court-first fixed framing: the accepted C+ stage, scaled just enough to reclaim empty margins without cropping any court line. */
export const COURT_FIRST_SCALE = 1.07;
export function courtFirstStage(width: number, height: number, base: StageRect): StageRect {
  if (base.x > 0.5) return base; // height-limited (wide) viewports keep the unscaled stage
  const w = base.width * COURT_FIRST_SCALE;
  const h = base.height * COURT_FIRST_SCALE;
  return { x: (width - w) / 2, y: (height - h) / 2, width: w, height: h };
}
/** Split between the movement zone and the aiming zone, as a fraction of court width. */
const AIM_ZONE_START = 0.6;
function vibrate(pattern: number | number[]): void {
  if (typeof navigator.vibrate !== 'function' || (pattern !== 0 && document.hidden)) return;
  try { navigator.vibrate(pattern); } catch { /* Optional platform feedback. */ }
}
/** Match-like slice: alternating feeds (not a legal serve) over six start states, first to MATCH_TARGET points. */
const MATCH_TARGET = 7;
const MATCH_ORDER: readonly ScenarioId[] = [...SCENARIOS, ...HOLDOUT_SCENARIOS];
/** Real-time pause between a settled point and the next feed in match mode. */
const NEXT_POINT_DELAY_MS = 700;
const getLocale = (): Locale => new URLSearchParams(location.search).get('lang') === 'ru' ? 'ru' : 'en';

export interface DisposableLiveSet {
  loaded: LoadedSetup;
  checkpoint?: RecorderCheckpoint;
  onAttempt: (checkpoint: RecorderCheckpoint, finished?: LiveMatchRecord) => void;
  onBack: () => void;
  notice: string;
}

export function LivePractice({ disposable }: { disposable?: DisposableLiveSet } = {}) {
  const [locale, setLocale] = useState(getLocale);
  const [hud, setHud] = useState(INITIAL_HUD);
  const [recordLimit, setRecordLimit] = useState(false);
  const controls = useRef<Controls | null>(null);
  const surface = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const stick = useRef<HTMLDivElement>(null);
  const aimStick = useRef<HTMLDivElement>(null);
  const [feedback, setFeedback] = useState(() => params().get('fx') !== '0');
  const feedbackRef = useRef(feedback);
  const [compareAudio] = useState(() => params().get('audio') === 'compare');
  const [audioMode, setAudioMode] = useState<CourtAudioMode>('synth');
  const [volume, setVolume] = useState(100);
  const [muted, setMuted] = useState(() => params().get('fx') === '0');
  const [haptics, setHaptics] = useState(false);
  const hapticsRef = useRef(false);
  const audioSession = useRef<CourtSound | null>(null);
  useEffect(() => {
    feedbackRef.current = feedback;
    if (!compareAudio) soundFx.setMuted(!feedback);
  }, [compareAudio, feedback]);
  useEffect(() => {
    hapticsRef.current = haptics;
    if (compareAudio && !haptics) vibrate(0);
  }, [compareAudio, haptics]);
  const proof = useRef<HTMLOutputElement>(null);
  const isProof = new URLSearchParams(location.search).get('proof') === '1';
  const rendererLocale = useRef(locale);
  const [menuOpen, setMenuOpen] = useState(false);
  const [pace, setPace] = useState(getPace);
  const [styles, setStyles] = useState<Styles>(() => ({ near: getStyle('near'), far: getStyle('far') }));
  const [alexBuild, setAlexBuild] = useState<keyof typeof BUILD_PRESETS>(() => { const b = params().get('build'); return b && b in BUILD_PRESETS ? b as keyof typeof BUILD_PRESETS : 'balanced'; });
  const [guide, setGuide] = useState<BallGuide>(() => { const g = params().get('guide'); return g === 'off' || g === 'path' ? g : 'landing'; });
  const guideRef = useRef(guide);
  useEffect(() => { guideRef.current = guide; lastFrameReset.current?.(); }, [guide]);
  const lastFrameReset = useRef<(() => void) | null>(null);
  const buildRef = useRef(alexBuild);
  useEffect(() => { buildRef.current = alexBuild; }, [alexBuild]);
  const careerEntry = Boolean(disposable) || params().get('entry') === 'career';
  const [loadedSetup] = useState(() => disposable?.loaded ?? (careerEntry ? unifiedCareerSetup(params()) : loadSetup(params().get('setup'), params().get('savekey'))));
  const loaded = useRef(loadedSetup);
  const careerEntryRef = useRef(careerEntry);
  const [exhibition] = useState(() => {
    if (!loadedSetup?.equipment) return undefined;
    const [mia, leo] = loadedSetup.setup.rivalName.split(' & ');
    return { equipment: loadedSetup.equipment, names: {
      alex: loadedSetup.setup.athletes[0].name, mateo: loadedSetup.setup.athletes[1].name,
      mia: mia ?? loadedSetup.setup.rivalName, leo: leo ?? loadedSetup.setup.rivalName,
    } };
  });
  const exhibitionRef = useRef(exhibition);
  const [mode, setMode] = useState<'scenario' | 'match' | 'set'>(() => { if (careerEntry) return 'set'; const m = params().get('mode') ?? (params().get('setup') ? 'set' : null); return m === 'match' || m === 'set' ? m : 'scenario'; });
  const modeRef = useRef(mode);
  useEffect(() => { modeRef.current = mode; }, [mode]);
  const [moments, setMoments] = useState<'restrained' | 'enhanced'>(() => params().get('moments') === 'enhanced' ? 'enhanced' : 'restrained');
  const momentsRef = useRef(moments);
  useEffect(() => { momentsRef.current = moments; }, [moments]);
  const paceRef = useRef(pace);
  const stylesRef = useRef(styles);
  useEffect(() => { paceRef.current = pace; }, [pace]);
  useEffect(() => { stylesRef.current = styles; }, [styles]);
  const t = copy[locale];

  useEffect(() => {
    rendererLocale.current = locale;
    document.documentElement.lang = locale;
    document.title = copy[locale].title + ' · Padel';
  }, [locale]);

  useEffect(() => {
    const court = surface.current!;
    const courtCanvas = canvas.current!;
    const ctx = courtCanvas.getContext('2d');
    if (!ctx) {
      setHud({ ...INITIAL_HUD, phase: 'error' });
      return;
    }
    const audit = proof.current;
    const abort = new AbortController();
    const renderer = new PadelMatchRenderer();
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let pack: PadelSpritePack | null = null;
    const tracker = new LocomotionTracker();
    const audio = compareAudio ? new CourtSound() : null;
    audioSession.current = audio;
    const feet = new FootstepTracker();
    let closure: PointClosure | null = null;
    let closureDoneAt = 0;
    let matchIndex = 0;
    let liveSet: LiveSet | null = null;
    let recorder: LiveMatchRecorder | null = null;
    let point = new PracticePoint('reach', undefined, stylesRef.current, { alex: BUILD_PRESETS[buildRef.current] });
    let display = INITIAL_HUD;
    let contacts: ContactEvent[] = [];
    let eventIndex = 0;
    let auditTick = -1;
    let lastTime: number | null = null;
    let accumulator = 0;
    let raf = 0;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let lastFrame: { point: PracticePoint; tick: number; locale: Locale; reducedMotion: boolean } | null = null;

    function update(change: Partial<PracticeHud>) {
      display = { ...display, ...(change.cue !== undefined && !('cueTier' in change) ? { cueTier: undefined, ...change } : change) };
      setHud(display);
    }

    function resize() {
      ({ width, height } = court.getBoundingClientRect());
      dpr = Math.min(2, devicePixelRatio || 1);
      courtCanvas.width = Math.round(width * dpr);
      courtCanvas.height = Math.round(height * dpr);
      lastFrame = null;
    }
    lastFrameReset.current = () => { lastFrame = null; };

    const active = () => display.phase === 'ready' || display.phase === 'live';
    // Independent pointer ownership: left of the split steers Alex, right of it aims his next shot.
    const joystick = new CourtJoystick(court, stick.current!, active, x => x < AIM_ZONE_START);
    const aimer = new CourtJoystick(court, aimStick.current!, active, x => x >= AIM_ZONE_START);
    const observer = new ResizeObserver(resize);
    observer.observe(court);
    resize();

    function pause() {
      audio?.stop();
      if (audio && hapticsRef.current) vibrate(0);
      joystick.release();
      aimer.release();
      if (display.phase !== 'live' && display.phase !== 'ready') return;
      update({ phase: 'paused', authority: 'auto' });
      lastTime = null;
      accumulator = 0;
    }

    controls.current = {
      startMatch() {
        matchIndex = 0;
        begin('reach', { match: true, keepScore: false });
      },
      startSet() {
        matchIndex = 0;
        const setup = loaded.current?.setup;
        const saved = disposable?.checkpoint;
        recorder = careerEntryRef.current && setup
          ? (saved && restoreCheckpoint(saved, setup)) || new LiveMatchRecorder(setup)
          : null;
        liveSet = recorder?.set ?? new LiveSet(params().get('first') === 'far' ? 'far' : 'near');
        if (audit) delete audit.dataset.record;
        begin('reach', { match: false, keepScore: false, set: true });
      },
      start(scenario) {
        begin(scenario, { match: false, keepScore: scenario === display.scenario });
      },
      togglePause() {
        if (display.phase === 'paused') {
          update({ phase: point.ready ? 'ready' : 'live' });
          lastTime = null;
        } else pause();
      },
    };

    const setStatus = (set: LiveSet, fault?: 'fault' | 'double'): NonNullable<PracticeHud['set']> => {
      const next = set.next();
      const label = (n: number) => set.tieBreak ? String(n) : ['0', '15', '30', '40'][n] ?? '';
      return { games: [set.games.near, set.games.far], points: [label(set.points.near), label(set.points.far)], tieBreak: set.tieBreak,
        server: next.server, attempt: next.attempt, ...(set.winner ? { winner: set.winner } : {}), ...(fault ? { fault } : {}) };
    };

    function begin(scenario: Scenario, opts: { match: boolean; keepScore: boolean; set?: boolean }) {
      {
        if (!pack) return;
        const same = opts.keepScore;
        joystick.release();
        aimer.release();
        closure = null;
        const feed: ScenarioId = opts.match ? MATCH_ORDER[matchIndex % MATCH_ORDER.length] : scenario;
        const receiver = opts.match && matchIndex % 2 === 1 ? 'far' : 'near';
        const spec = opts.set && liveSet ? liveSet.next() : undefined;
        point = recorder && opts.set ? recorder.newPoint() : spec
          ? new PracticePoint('serve', 16 + matchIndex * 7, loaded.current?.setup.styles ?? stylesRef.current, loaded.current?.builds ?? { alex: BUILD_PRESETS[buildRef.current] }, 'near', { server: spec.server, attempt: spec.attempt, deuce: spec.deuce })
          : new PracticePoint(feed, opts.match ? 16 + matchIndex * 7 : undefined, stylesRef.current, { alex: BUILD_PRESETS[buildRef.current] }, receiver);
        tracker.reset();
        feet.reset();
        contacts = [];
        eventIndex = 0;
        auditTick = -1;
        if (audit) {
          audit.value = '';
          delete audit.dataset.replay;
        }
        lastTime = null;
        accumulator = 0;
        update({ ...INITIAL_HUD, cue: undefined, result: undefined, matchWinner: undefined, phase: 'ready', scenario, near: same ? display.near : 0, far: same ? display.far : 0,
          ...(spec && liveSet ? { set: setStatus(liveSet) } : {}) });
      }
    }

    function render(now: number) {
      raf = requestAnimationFrame(render);
      if (!pack || !width || !height) return;
      const elapsed = lastTime === null ? 0 : Math.min(0.1, (now - lastTime) / 1000);
      lastTime = now;
      if (display.phase === 'ready' || display.phase === 'live') {
        accumulator += elapsed * paceRef.current;
        while (accumulator >= STEP && !point.result) {
          const aimSample = aimer.sample();
          point.step(joystick.sample(), aimSample && { x: aimSample.x, y: aimSample.z });
          if (audio && !point.ready && !point.result) {
            const footstep = feet.step(point.athletes[0]!);
            if (footstep) audio.play(undefined, footstep);
          }
          accumulator -= STEP;
          if (recorder && !recorder.withinBudget(point)) {
            joystick.release();
            aimer.release();
            setRecordLimit(true);
            update({ phase: 'error', authority: 'auto' });
            return;
          }
        }
        if (display.authority !== point.authority) update({ authority: point.authority });
        if (display.phase === 'ready' && !point.ready) update({ phase: 'live' });
        for (; eventIndex < point.events.length; eventIndex += 1) {
          const event = point.events[eventIndex];
          if (event.kind === 'surface') {
            contacts.push(event);
            if (event.surface === 'floor' && !point.result && !display.cue) update({ cue: 'floor' });
            if (event.surface === 'glass' && event.wall?.startsWith('rear') && !point.result) update({ cue: 'rearGlass' });
          }
          if (event.kind === 'stroke' && event.offGlass) update({ cue: 'recovery' });
          if (audio) {
            audio.play(baselineTone(event), courtImpact(event));
            if (hapticsRef.current) {
              const pattern = racketHaptic(event);
              if (pattern) vibrate(pattern);
            }
          } else if (feedbackRef.current) {
            const tone = baselineTone(event);
            if (tone) soundFx.playTone(tone);
            const pattern = racketHaptic(event);
            if (pattern) vibrate(pattern);
          }
          if (event.kind === 'stroke') {
            // Authentic cues only: each comes from a real contact, never from presentation alone.
            if (event.actor === 'alex' && event.requested === 'pressure' && event.resolved !== 'pressure') update({ cue: 'downgrade' });
            else {
              // Intensity comes from the real ball speed of the real contact: normal, strong (over 24 m/s), exceptional (over 30).
              const tier: Tier = event.speed > 30 ? 'exceptional' : event.speed > 24 ? 'strong' : 'normal';
              if (tier === 'exceptional' || (tier === 'strong' && momentsRef.current === 'enhanced')) update({ cue: 'smash', cueTier: tier });
            }
          }
        }
        contacts = contacts.filter(contact => point.tick - contact.tick < 24);
        if (point.result) {
          joystick.release();
          aimer.release();
          const near = display.near + Number(point.result.winner === 'near');
          const far = display.far + Number(point.result.winner === 'far');
          const lastStroke = [...point.events].reverse().find(e => e.kind === 'stroke');
          if (lastStroke?.kind === 'stroke' && point.result.reason === 'second_bounce') {
            if (lastStroke.offGlass) update({ cue: 'recoveryWin', cueTier: 'exceptional' });
            else if (lastStroke.speed > 30) update({ cue: 'winner', cueTier: 'exceptional' });
            else if (momentsRef.current === 'enhanced') update({ cue: 'winner', cueTier: 'strong' });
          }
          const over = modeRef.current === 'match' && Math.max(near, far) >= MATCH_TARGET;
          if (liveSet && modeRef.current === 'set') {
            const attempt = liveSet.next().attempt;
            if (recorder) {
              recorder.complete(point);
              const record = recorder.finished ? recorder.build() : undefined;
              if (record && audit) audit.dataset.record = JSON.stringify(record);
              disposable?.onAttempt(recorder.checkpoint(), record);
            } else liveSet.record(point.result, point.hits);
            const fault = point.result.reason === 'service_fault' ? (attempt === 2 ? 'double' : 'fault') : undefined;
            if (fault) update({ cue: 'fault' });
            update({ phase: 'ended', authority: 'auto', result: point.result, shots: point.hits, near: liveSet.games.near, far: liveSet.games.far,
              set: setStatus(liveSet, fault), cue: fault ? 'fault' : display.cue });
          } else
          update({ phase: 'ended', authority: 'auto', result: point.result, shots: point.hits, near, far,
            matchWinner: over ? (near > far ? 'near' : 'far') : undefined });
          // Natural closure: the point is scored and frozen; the ball and athletes settle on their own.
          closure = new PointClosure(point);
          closureDoneAt = 0;
          matchIndex += 1;
        }
      }
      if (display.phase === 'ended' && closure) {
        accumulator += elapsed * paceRef.current;
        while (accumulator >= STEP && !closure.done) { closure.step(); accumulator -= STEP; }
        if (closure.done && !closureDoneAt) closureDoneAt = now;
        if (closure.done && modeRef.current === 'match' && !display.matchWinner && now - closureDoneAt > NEXT_POINT_DELAY_MS) {
          begin('reach', { match: true, keepScore: true });
        }
        if (closure.done && modeRef.current === 'set' && liveSet && !liveSet.winner && now - closureDoneAt > NEXT_POINT_DELAY_MS) {
          begin('reach', { match: false, keepScore: true, set: true });
        }
      }
      const locale = rendererLocale.current;
      const reducedMotion = reduced.matches;
      const shown = closure && display.phase === 'ended' ? closure.view() : point;
      if (lastFrame?.point === point && lastFrame.tick === shown.tick
        && lastFrame.locale === locale && lastFrame.reducedMotion === reducedMotion) return;
      lastFrame = { point, tick: shown.tick, locale, reducedMotion };
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      const frame = practiceFrame(shown, display.near + display.far - Number(Boolean(point.result)), pack, contacts, locale,
        resolveAll(tracker, shown), tracker.ballTrail(shown), guideRef.current, exhibitionRef.current);
      renderer.render(ctx!, frame, pack, width, height, courtFirstStage(width, height, computeCourtStageRect(width, height, 'Cplus')), {
        locale, reducedMotion, showContactOverlay: false, elapsedSec: shown.tick * STEP,
      });
      if (audit && auditTick !== point.tick) {
        const trace = (p: PracticePoint) => JSON.stringify({ ...p.replayData(), result: p.result, athletes: p.athletes, ball: p.ball });
        const live = trace(point);
        audit.value = live;
        if (point.result) audit.dataset.replay = String(live === trace(replayPoint(point.replayData())));
        else delete audit.dataset.replay;
        auditTick = point.tick;
      }
    }

    if (careerEntryRef.current && !loaded.current) {
      update({ phase: 'error' });
    } else loadPadelSpritePack(exhibitionRef.current?.equipment).then(loaded => {
      if (abort.signal.aborted) return;
      pack = loaded;
      update({ phase: 'ready' });
      raf = requestAnimationFrame(render);
      if (modeRef.current === 'match') controls.current?.startMatch();
      else if (modeRef.current === 'set') controls.current?.startSet();
    }).catch(() => {
      if (!abort.signal.aborted) update({ phase: 'error' });
    });

    const options = { signal: abort.signal };
    if (audio) {
      const activate = (event: Event) => {
        if (event.isTrusted) audio.activate();
      };
      document.addEventListener('pointerup', activate, options);
      document.addEventListener('keydown', activate, options);
    }
    window.addEventListener('blur', pause, options);
    window.addEventListener('pagehide', pause, options);
    window.addEventListener('orientationchange', pause, options);
    document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); }, options);
    return () => {
      abort.abort();
      audio?.stop();
      audioSession.current = null;
      observer.disconnect();
      joystick.destroy();
      aimer.destroy();
      cancelAnimationFrame(raf);
      controls.current = null;
    };
  }, [compareAudio]);

  useEffect(() => {
    audioSession.current?.configure(audioMode, muted ? 0 : volume / 100);
  }, [audioMode, muted, volume]);

  const exhibitionSetup = careerEntry ? loadedSetup?.setup : undefined;
  const translated = (en: string, ru: string) => locale === 'ru' ? ru : en;
  const nearName = exhibitionSetup ? exhibitionSetup.athletes[0].name + ' & ' + exhibitionSetup.athletes[1].name : t.near;
  const farName = exhibitionSetup?.rivalName ?? t.far;
  const exhibitionNote = translated('Exhibition · no career rewards', 'Показательный сет · без наград карьеры');
  const score = hud.set?.winner === 'near' ? `${hud.near}–${hud.far}` : `${hud.far}–${hud.near}`;
  const available = hud.phase !== 'loading' && hud.phase !== 'error';
  const live = hud.phase === 'live' || hud.phase === 'ready';
  const restart = (scenario: Scenario) => { setMenuOpen(false); controls.current?.start(scenario); };
  return (
    <main className="live-practice" lang={locale} data-phase={hud.phase} data-menu={menuOpen} data-exhibition={careerEntry && !disposable || undefined}>
      <div className="live-practice-court" data-testid="live-practice-court" ref={surface} aria-label={t.arena}>
        <canvas ref={canvas} aria-hidden="true" />
        <div className="live-practice-stick" ref={stick} hidden aria-hidden="true" />
        <div className="live-practice-stick live-practice-aim" ref={aimStick} hidden aria-hidden="true" />
        <header className="live-practice-top">
          <a href={disposable ? (locale === 'ru' ? '/?liveCareer=1&lang=ru' : '/?liveCareer=1') : (locale === 'ru' ? '/?lang=ru' : '/')}
            onClick={disposable && (event => { event.preventDefault(); disposable.onBack(); })}
            aria-label={t.back}><ArrowLeft size={18} aria-hidden="true" /></a>
          <div className="live-practice-score" role="status" aria-label={`${translated('Your pair', 'Ваша пара')} (${nearName}) ${hud.near}, ${farName} ${hud.far}`}>
            <span className="live-practice-own-score">
              <small aria-hidden="true">{translated('You', 'Вы')}</small>{hud.near}
            </span><i aria-hidden="true">–</i><span>{hud.far}</span>
            {hud.set && <small className="live-practice-points" data-tie={hud.set.tieBreak}>{hud.set.tieBreak ? t.tieBreakWord + ' ' : ''}{hud.set.points[0]}–{hud.set.points[1]}</small>}
            <div data-mode={hud.authority} className="live-practice-authority" aria-label={hud.authority === 'auto' ? t.auto : t.manual}>
              <i aria-hidden="true" />{hud.authority === 'auto' ? '' : t.manual}
            </div>
          </div>
          <div className="live-practice-tools">
            <button type="button" disabled={!available || hud.phase === 'ended'} aria-label={hud.phase === 'paused' ? t.resume : t.pause}
              onClick={() => controls.current?.togglePause()}>
              {hud.phase === 'paused' ? <Play size={17} aria-hidden="true" /> : <Pause size={17} aria-hidden="true" />}
            </button>
            <button type="button" aria-label={t.menu} aria-expanded={menuOpen} onClick={() => { if (!menuOpen && live) controls.current?.togglePause(); setMenuOpen(o => !o); }}>
              <Settings size={17} aria-hidden="true" />
            </button>
          </div>
        </header>
        {exhibitionSetup && <span className="live-practice-exhibition">{disposable ? translated('Disposable career set', 'Тестовый сет карьеры') : exhibitionNote}</span>}
        {hud.phase === 'loading' && <span className="live-practice-float" role="status">{t.loading}</span>}
        {hud.set && !hud.set.winner && (hud.phase === 'ready' || hud.phase === 'live') && <span className="live-practice-serve" role="status">{t.serves(exhibition?.names[hud.set.server] ?? t.names[hud.set.server], hud.set.attempt)}{loaded.current ? ` · ${loaded.current.setup.rivalName}` : ''}</span>}
        {hud.phase === 'ready' && <span className="live-practice-float live-practice-hint">{t.youMove}</span>}
        {hud.phase === 'ready' && <span className="live-practice-aim-hint" aria-hidden="true">{t.aimHint}</span>}
        {hud.phase === 'paused' && !menuOpen && <button type="button" className="live-practice-float live-practice-float-button"
          onClick={() => controls.current?.togglePause()}><Play size={15} aria-hidden="true" />{t.resume}</button>}
        {hud.phase === 'error' && <button type="button" className="live-practice-float live-practice-float-button"
          onClick={() => location.reload()}>{t.reload}</button>}
        {hud.cue && (hud.phase === 'live' || (hud.phase === 'ended' && hud.cueTier)) && <span className="live-practice-cue" data-tier={hud.cueTier ?? 'normal'}>{t[hud.cue]}</span>}
        {hud.result && <div className="live-practice-result" role="status">
          <strong>{exhibitionSetup ? translated(hud.result.winner === 'near' ? 'Your pair wins the point' : 'Opponents win the point', hud.result.winner === 'near' ? 'Ваша пара выиграла очко' : 'Соперники выиграли очко') : hud.result.winner === 'near' ? t.nearWin : t.farWin}</strong>
          <span>{t.finish[hud.result.reason]}{hud.shots >= 15 ? ` · ${hud.shots} ${t.longRally}` : ''}</span>
          {hud.set?.fault && <strong>{hud.set.fault === 'double' ? t.doubleFault : t.faultNote}</strong>}
          {hud.set?.winner && <strong data-testid="live-set-result">{exhibitionSetup
            ? translated(hud.set.winner === 'near' ? 'Set won' : 'Set lost', hud.set.winner === 'near' ? 'Сет выигран' : 'Сет проигран') + ' · ' + score
            : hud.set.winner === 'near' ? t.setWon(hud.near, hud.far) : t.setLost(hud.near, hud.far)}</strong>}
          {hud.matchWinner && <strong>{hud.matchWinner === 'near' ? t.matchWon(hud.near, hud.far) : t.matchLost(hud.near, hud.far)}</strong>}
          {!disposable && (mode === 'scenario' || hud.matchWinner || hud.set?.winner) && <button type="button" onClick={() => mode === 'set' ? controls.current?.startSet() : mode === 'match' ? controls.current?.startMatch() : controls.current?.start(hud.scenario)}><RotateCcw size={16} aria-hidden="true" />{mode === 'set' ? t.newSet : mode === 'match' ? t.newMatch : t.playAgain}</button>}
        </div>}
        {disposable?.notice && <p role="status" className="live-practice-help">{disposable.notice}</p>}
        {hud.phase === 'error' && <p className="live-practice-help">{recordLimit
          ? (disposable ? translated('This rally exceeded the live recording limit. Return to resume or choose the canonical result.', 'Розыгрыш превысил лимит записи. Вернитесь, чтобы продолжить или выбрать обычный результат.') : translated('This set exceeded the recording limit. Restart the set.', 'Сет превысил лимит записи. Начните сет заново.'))
          : careerEntry && !exhibitionSetup ? translated('Open the exhibition from Play after loading your career.', 'Откройте показательный сет в разделе «Играть» после загрузки карьеры.') : t.error}</p>}
      </div>
      {menuOpen && <aside className="live-practice-menu" aria-label={t.menu}>
        <div className="live-practice-menu-head">
          <h1>{t.title}</h1>
          <button type="button" aria-label={t.close} onClick={() => setMenuOpen(false)}><X size={18} aria-hidden="true" /></button>
        </div>
        {!careerEntry && <><div className="live-practice-scenarios" role="group" aria-label={t.choose}>
          {SCENARIOS.map(id => (
            <button key={id} type="button" data-scenario={id} aria-pressed={id === hud.scenario}
              disabled={!available} onClick={() => { if (id !== hud.scenario) restart(id); }}>
              {t.scenarios[id][0]}
            </button>
          ))}
        </div>
        <p className="live-practice-goal">{t.scenarios[hud.scenario][1]}</p>
        <p className="live-practice-help">{t.controls}</p>
        <fieldset><legend>{t.modeTitle}</legend>
          {(['scenario', 'match', 'set'] as const).map(m => <button key={m} type="button" data-mode-choice={m} aria-pressed={mode === m}
            onClick={() => { setMode(m); modeRef.current = m; setMenuOpen(false); if (m === 'match') controls.current?.startMatch(); else if (m === 'set') controls.current?.startSet(); else controls.current?.start(hud.scenario); }}>{t.modeNames[m]}</button>)}
        </fieldset></>}
        {mode === 'match' && <p className="live-practice-help">{t.feedNote}</p>}
        {mode === 'set' && <p className="live-practice-help">{t.setNote}</p>}
        {exhibition && <p className="live-practice-help">{translated('Court art uses representative portraits and equipment.', 'На корте используются типовые изображения игроков и экипировки.')}</p>}
        <fieldset><legend>{t.guide}</legend>
          {(['off', 'landing', 'path'] as const).map(g => <button key={g} type="button" aria-pressed={guide === g} onClick={() => setGuide(g)}>{t.guideNames[g]}</button>)}
        </fieldset>
        <fieldset><legend>{t.moments}</legend>
          {(['restrained', 'enhanced'] as const).map(m => <button key={m} type="button" aria-pressed={moments === m} onClick={() => setMoments(m)}>{t.momentNames[m]}</button>)}
        </fieldset>
        {compareAudio ? <>
          <fieldset><legend>{translated('Court sound', 'Звук корта')}</legend>
            <button type="button" aria-pressed={audioMode === 'synth'} onClick={() => setAudioMode('synth')}>{translated('Original synth', 'Исходный звук')}</button>
            <button type="button" aria-pressed={audioMode === 'court'} onClick={() => setAudioMode('court')}>{translated('Court impacts', 'Звуки ударов')}</button>
            <button type="button" aria-pressed={muted} onClick={() => setMuted(value => !value)}>{translated('Mute', 'Без звука')}</button>
          </fieldset>
          <label className="live-practice-volume">
            {translated('Volume', 'Громкость')}
            <input type="range" min={0} max={100} value={volume} onChange={event => setVolume(Number(event.target.value))} />
          </label>
          {typeof navigator.vibrate === 'function' && <fieldset><legend>{translated('Racket haptics', 'Вибрация при ударе')}</legend>
            <button type="button" aria-pressed={haptics} onClick={() => setHaptics(value => !value)}>{haptics ? translated('On', 'Вкл') : translated('Off', 'Выкл')}</button>
          </fieldset>}
        </> : <fieldset><legend>{t.feedback}</legend>
          <button type="button" aria-pressed={feedback} onClick={() => setFeedback(f => !f)}>{feedback ? translated('On', 'Вкл') : translated('Off', 'Выкл')}</button>
        </fieldset>}
        <fieldset><legend>{t.pace}</legend>
          {PACES.map(p => <button key={p} type="button" aria-pressed={Number(p) === pace} onClick={() => setPace(Number(p))}>{t.paceNames[p]}</button>)}
        </fieldset>
        {!careerEntry && <><fieldset className="live-practice-four"><legend>{t.buildTitle}</legend>
          {(Object.keys(BUILD_PRESETS) as Array<keyof typeof BUILD_PRESETS>).map(b => <button key={b} type="button" data-build={b} aria-pressed={alexBuild === b}
            onClick={() => setAlexBuild(b)}>{t.builds[b]}</button>)}
        </fieldset>
        {(['near', 'far'] as const).map(team => (
          <fieldset key={team}><legend>{t.styleTitle} · {team === 'near' ? t.styleNear : t.styleFar}</legend>
            {STYLES.map(st => <button key={st} type="button" data-style={`${team}-${st}`} aria-pressed={styles[team] === st}
              onClick={() => setStyles(prev => ({ ...prev, [team]: st }))}>{t.styleNames[st]}</button>)}
          </fieldset>
        ))}</>}
        <div className="live-practice-menu-foot">
          {!disposable && <button type="button" disabled={!available} onClick={() => careerEntry ? controls.current?.startSet() : restart(hud.scenario)}><RotateCcw size={15} aria-hidden="true" />{t.restart}</button>}
          <div className="live-practice-language" aria-label={locale === 'en' ? 'Language' : 'Язык'}>
            <button type="button" lang="en" aria-label="English" aria-pressed={locale === 'en'} onClick={() => setLocale('en')}>EN</button>
            <button type="button" lang="ru" aria-label="Русский" aria-pressed={locale === 'ru'} onClick={() => setLocale('ru')}>RU</button>
          </div>
          <button type="button" onClick={() => { setMenuOpen(false); if (hud.phase === 'paused') controls.current?.togglePause(); }}><Play size={15} aria-hidden="true" />{t.resume}</button>
        </div>
      </aside>}
      {isProof && <output hidden ref={proof} data-testid="live-practice-proof" />}
    </main>
  );
}
