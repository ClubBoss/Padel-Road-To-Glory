import { arenaCopy } from '../careerWorld/alphaArenaLabels';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { clubExhibitionGearOptions, type ClubExhibitionGear } from './clubExhibitionGear';
import type { CourtSide } from '../../core/types';
import type { TechniqueId } from '../../lib/legacies/progression';
import { LivingPlans, PLAN_LABELS } from '../waveX2/LivingPlans';
import type { MatchPlan } from '../../core/match/rallyTrace';
import type { LiveMatchRecord } from '../liveSettlement/record';
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Check, ChevronDown, ChevronRight, Crown, Dumbbell, Flag, Lock, Package, Swords, Trophy } from 'lucide-react';
import { canPlayChampion, deltaTourUnlocked, type DeltaArenaEvent, type DeltaState } from '../w19/deltaEngine';
import { collectionSummary } from '../waveX2/CollectionPanel';
import { X3PairArt } from '../waveX3/X3PairArt';
import { DUET_CLUB_EMBLEMS, DUET_CUP_MEDALS } from '../duetVisualExcellence/careerArt';
import { CareerArtImg } from '../duetVisualExcellence/CareerArtImg';
import { duetMatchdayBackdrop } from '../duetVisualExcellence/matchdayArt';
import { StoryLink } from '../livingCareerV05/LivingCareerExtras';
import { rivalChapter, titleChapter } from '../livingCareerV05/livingV05';
import { ARENA_NAMES, livingArenaAvailable, matchIntent, titleProgress, type MatchChoice, type NextMatch, type T } from '../waveX2/waveX2Model';
import { afterCrown, clubPlace, earnedClubArrival, honours, lastMeeting, liveTitleLossMoment, liveTitleWinMoment, meeting, titleMoment, worldBook, type SetRecord } from './worldModel';
import { ChapterVoice, ClubMentor } from './ClubBoard';
import { SeasonCard } from './SeasonCard';
import { cleanSweep, clubLegacy, rivalBond, rivalStrength } from './seasonModel';
import { canPlayClubExhibition, canUseClubRivalChoices, clubExhibitionEnabled, veteranClubCareer } from './clubExhibition';
import { mentorReturn } from './mentorReturn';
import { SchoolDrill, type SchoolDrillBridge } from './SchoolDrillAction';
import type { CrownMentorVisit } from './crownMentorPreparation';
import { careerChronicle } from './careerChronicle';
import { nextObjective, type ObjectiveCandidate } from './nextObjective';
import './livingWorld.css';

type OpenChapter = (chapter: number, opener: HTMLButtonElement) => void;
const FOCUS_EVENT = 'lw-focus-pair';
const openPairProfile = (name: string) => window.dispatchEvent(new CustomEvent(FOCUS_EVENT, { detail: name }));
/** Same disclosed book as pair history. This only reviews reached clubs; no selection or preparation changes. */
export const openClubRivals = (clubIndex: number, keyboard: boolean) =>
  window.dispatchEvent(new CustomEvent(FOCUS_EVENT, { detail: { clubIndex, keyboard } }));

export const ruCount = (n: number, one: string, few: string, many: string) => {
  const d = n % 10, h = n % 100;
  return `${n} ${d === 1 && h !== 11 ? one : d >= 2 && d <= 4 && (h < 12 || h > 14) ? few : many}`;
};
const tone = (r?: SetRecord) => !r ? 'none' : r.won > r.lost ? 'lead' : r.won < r.lost ? 'trail' : 'level';

/** One line under the next matchup: the saved head-to-head, and a shortcut to that pair in the world book. */
export function MeetingLine({ state, name, ru }: { state: DeltaState; name?: string; ru: boolean }) {
  const m = meeting(state, name, ru);
  if (!m || !name) return null;
  const open = () => openPairProfile(name);
  return (
    <button type="button" className="lw-meeting" data-tone={m.tone} data-testid="lw-meeting" onClick={open}
      aria-label={`${m.label}: ${m.text}. ${m.answer ? m.answer + '. ' : ''}${ru ? 'Открыть профиль пары' : 'Open pair profile'}`}>
      <Swords size={15} aria-hidden="true" />
      <div>
        <span>{m.label}</span>
        <strong>{m.text}</strong>
        {m.answer && <em data-testid="lw-meeting-answer">{m.answer}</em>}
      </div>
      <ChevronRight size={16} aria-hidden="true" className="lw-meeting-go" />
    </button>
  );
}

/** The fifth stop on the road: the three Arena cups, each lit only once won. */
function ArenaStop({ state, ru, t }: { state: DeltaState; ru: boolean; t: T }) {
  const h = honours(state);
  const names = ARENA_NAMES[ru ? 'ru' : 'en'];
  const crown = state.cleared === h.clubs.length;
  const cups = h.cups.map(cup => ({ ...cup, won: crown && cup.won, mastered: crown && cup.won && cup.mastered }));
  const won = cups.filter(cup => cup.won).length;
  const validWins = Number.isSafeInteger(state.localWins) && state.localWins >= 0;
  const entry = crown && validWins && livingArenaAvailable(state);
  const completed = crown && won === cups.length;
  const status = completed ? 'won' : entry ? 'current' : 'locked';
  const progress = titleProgress(state);
  const qualifier = crown && validWins && !progress.ready ? `${progress.wins}/${progress.needed}` : undefined;
  const count = t(`${won} of ${cups.length} won`, `Взято ${won} из ${cups.length}`);
  const label = !crown
    ? t('Arena cups: next after all four club titles', 'Кубки Арены: следующий этап после четырёх титулов клубов')
    : completed
      ? t(`Arena cups: ${count}`, `Кубки Арены: ${won} из ${cups.length} взято`)
      : qualifier
        ? t(`Arena cups locked: ${qualifier} Arena wins. ${count}.`, `Кубки Арены закрыты: побед на Арене ${qualifier}. ${count}.`)
        : entry
          ? t(`Arena cup entry available. ${count}.`, `Вход в кубки Арены доступен. ${count}.`)
          : state.draft && validWins && progress.ready
            ? t(`Arena cup entry unavailable while a set is saved. ${count}.`, `Вход в кубки Арены недоступен, пока есть сохранённый сет. ${count}.`)
            : t(`Arena cup entry unavailable. ${count}.`, `Вход в кубки Арены недоступен. ${count}.`);
  return (
    <li data-status={status} data-arena="true">
      <div className="lw-road-stop lw-road-arena" role="img" aria-label={label} data-testid="lw-road-arena">
        <span className="lw-road-cups" aria-hidden="true">
          {cups.map(cup => (
            <span key={cup.event} className="lw-road-cup" data-on={cup.won || undefined} data-mastered={cup.mastered || undefined} title={names[cup.event]}>
              {cup.won ? <CareerArtImg src={DUET_CUP_MEDALS[cup.event]} alt="" width={18} height={18} fallback={<Trophy size={12} />} /> : <span className="lw-road-cup-dot" />}
            </span>
          ))}
        </span>
        <span className="lw-road-mark" aria-hidden="true">{status === 'current' ? <span className="lw-road-you">{t('You', 'Вы')}</span>
          : status === 'won' ? <Crown size={14} /> : qualifier
            ? <small className="x2-num" data-testid="lw-arena-qualification">{qualifier}</small> : <Lock size={13} />}</span>
        <span className="lw-road-school" aria-hidden="true">{t('Cups', 'Кубки')}</span>
      </div>
    </li>
  );
}

function ClubHead({ locked, open, onToggle, children }: { locked: boolean; open: boolean; onToggle: () => void; children: ReactNode }) {
  return locked ? <div className="lw-club-head">{children}</div>
    : <button type="button" className="lw-club-head" aria-expanded={open} onClick={onToggle}>{children}</button>;
}

/** The circuit as a world: every club, its place and school, and the pairs the career has reached. */
function ClubExhibitionPreparation({ ru, t, allowSide, allowRivalChoices, gearOptions, open, veteran=false }: {
  ru: boolean; t: T; allowSide: boolean; allowRivalChoices: boolean; veteran?:boolean; gearOptions: readonly ClubExhibitionGear[];
  open: (plan: MatchPlan, side: CourtSide | undefined, rivalChoices: boolean, opener: HTMLButtonElement, keyboard: boolean, gear?: ClubExhibitionGear) => void;
}) {
  const [plan, setPlan] = useState<MatchPlan>('balanced');
  const [side, setSide] = useState<CourtSide>();
  const [gear, setGear] = useState<ClubExhibitionGear>();
  const [rivalChoices, setRivalChoices] = useState(false);
  const hintId = useId();
  return <div className="lw-exhibition-preparation" data-testid="lw-exhibition-preparation">
    <strong>{veteran?t('Veteran exhibition plan','План ветеранского сета'):t('Exhibition plan', 'План на показательный сет')}</strong>
    {veteran&&<small data-testid="lw-veteran-exhibition">{t('Familiar rivals scaled toward your current pair’s strength. Current worn equipment and learned, equipped techniques. No rewards or career progress.','Знакомые соперники, усиленные с учётом уровня вашей пары. Надетая экипировка и освоенные активные приёмы. Без наград и прогресса карьеры.')}</small>}
    <LivingPlans plan={plan} labels={PLAN_LABELS[ru ? 'ru' : 'en']} onSelect={setPlan} locked={false} t={t}
      label={t('Exhibition plan', 'План на показательный сет')} describedBy={hintId} testIdPrefix="lw-exhibition-plan" />
    {allowSide && <div role="group" className="x2-seg lw-exhibition-sides"
      aria-label={t('Exhibition receiving side', 'Сторона приёма в показательных сетах')}>
      {([undefined, 'left', 'right'] as const).map(choice =>
        <button key={choice ?? 'default'} type="button" data-testid={`lw-exhibition-side-${choice ?? 'default'}`}
          aria-pressed={side === choice} onClick={() => setSide(choice)}>
          {choice === 'left' ? t('Receive left', 'Приём слева') : choice === 'right'
            ? t('Receive right', 'Приём справа') : t('Default', 'Обычно') }
        </button>)}
    </div>}
    {gearOptions.length > 0 && <fieldset>
      <legend>{t('Exhibition kit only', 'Комплект только для показательного сета')}</legend>
      <select aria-label={t('Exhibition kit only', 'Комплект только для показательного сета')} data-testid="lw-exhibition-gear" value={gear ?? ''}
        onChange={event => setGear(gearOptions.find(choice => choice === event.currentTarget.value))}>
        <option value="">{t('Keep worn kit', 'Оставить надетый комплект')}</option>
        <option value="reach">{t('Reach kit: more agility, less control', 'Комплект на подвижность: больше ловкости, меньше контроля')}</option>
        <option value="placement">{t('Placement kit: more control, less agility', 'Комплект на точность: больше контроля, меньше ловкости')}</option>
      </select>
      <small>{t('Both trial kits are owned and have equal total bonuses. Worn gear stays unchanged.',
        'Оба комплекта уже ваши, суммарные бонусы равны. Надетая экипировка не изменится.')}</small>
    </fieldset>}
    {allowRivalChoices && <label className="lw-exhibition-style">
      <input type="checkbox" data-testid="lw-exhibition-rival-choices" checked={rivalChoices}
        onChange={event => setRivalChoices(event.currentTarget.checked)} />
      <span>{t('Try their defensive lob', 'Попробовать игру против их защитной свечи')}
        <small>{t('They may lift a low ball instead of driving it.', 'На низкий мяч соперники могут ответить свечой вместо плоского удара.')}</small>
      </span>
    </label>}
    <small id={hintId}>{t('No rewards or career progress. Your next match setup stays unchanged.',
      'Без наград и прогресса карьеры. Настройки следующего матча не изменятся.')}</small>
    <button type="button" className="x2-btn is-small lw-action-btn" data-testid="lw-play-club-exhibition"
      onClick={event => open(plan, allowSide ? side : undefined, allowRivalChoices && rivalChoices, event.currentTarget, event.detail === 0, gear && gearOptions.includes(gear) ? gear : undefined)}>
      <Swords size={15} aria-hidden="true" /> {veteran?t('Play veteran exhibition','Сыграть ветеранский сет'):t('Play exhibition set', 'Сыграть показательный сет')}
    </button>
  </div>;
}

type OpenExhibition = (club: number, rival: string, plan: MatchPlan, side: CourtSide | undefined, rivalChoices: boolean, opener: HTMLButtonElement, keyboard: boolean, gear?: ClubExhibitionGear) => void;

type DisciplineReadiness = 'rank-required' | 'learning-required' | 'fluency-required' | 'point-required' | 'ready' | 'equipped';

/** Read-only view of the real career workbench. An exhibition never learns,
 * equips or proves a discipline; only the authoritative ordinary Live path can. */
export type MentorDisciplineBridge = Readonly<{
  readiness: Readonly<Record<TechniqueId, DisciplineReadiness>>;
  open: (technique: TechniqueId, keyboard: boolean) => void;
}>;

function MentorDisciplines({ bridge, t }: { bridge: MentorDisciplineBridge; t: T }) {
  const options = [
    { id: 'angle', name: t('Water · Soft Angle', 'Вода · Мягкий угол'),
      cue: t('Look for room to place a short diagonal volley.', 'Ищите место для короткого удара с лёта по диагонали.') },
    { id: 'rush', name: t('Air · Net Rush', 'Воздух · Атака у сетки'),
      cue: t('Look for the opening into the front corner.', 'Ищите возможность сыграть в передний угол.') },
  ] as const;
  const status: Record<DisciplineReadiness, string> = {
    'rank-required': t('Needs permanent rank', 'Нужен постоянный ранг'),
    'learning-required': t('Technique not learned', 'Приём не изучен'),
    'fluency-required': t('Needs ordinary Live evidence after the fourth title', 'Нужно подтверждение в обычном Live после четвёртого титула'),
    'point-required': t('Needs a free point', 'Нужно свободное очко'),
    ready: t('Available to equip', 'Можно оснастить'),
    equipped: t('Equipped for ordinary Live', 'Оснащена для обычного Live'),
  };
  return <details className="lw-mentor-disciplines" data-testid="lw-mentor-disciplines">
    <summary data-testid="lw-mentor-disciplines-open">{t('Prepare a career specialization', 'Подготовить специализацию для карьеры')}</summary>
    <small>{t('This exhibition rehearses positioning only. Build and prove your specialization in the regular career.',
      'Здесь отрабатывается только расстановка. Развивайте и подтверждайте специализацию в обычной карьере.')}</small>
    {options.map(({id, name, cue}) => {
      const readiness = bridge.readiness[id];
      return <div className="lw-mentor-discipline" key={id}>
        <small>{cue}</small>
        <button type="button" className="x2-btn is-small" data-testid={`lw-mentor-discipline-${id}`}
          data-readiness={readiness} onClick={event => bridge.open(id, event.detail === 0)}>
          <strong>{name}</strong><span>{status[readiness]}</span>
        </button>
      </div>;
    })}
  </details>;
}

function MentorReturn({ state, club, view, t, ru, search, host, allowSide, onOpen, onOpenChapter, disciplines, rivalChoice, onRivalChoice }: {
  state: DeltaState; club: number; view: NonNullable<ReturnType<typeof mentorReturn>>;
  t: T; ru: boolean; search: string; host: string; allowSide: boolean; onOpen: OpenExhibition; onOpenChapter?: OpenChapter;
  disciplines?: MentorDisciplineBridge; rivalChoice?: string; onRivalChoice: (name: string) => void;
}) {
  const [preset, setPreset] = useState<'lesson' | 'compare' | 'custom'>('lesson');
  const rival = view.rivals.find(r => r.name === rivalChoice) ?? view.rivals[0]!;
  const planName = PLAN_LABELS[ru ? 'ru' : 'en'];
  const selected = preset === 'custom' ? undefined : view[preset];
  const chapter = onOpenChapter ? titleChapter(state, club) : undefined;
  const veteran=veteranClubCareer(state,'/playtest',host,search);
  const choices = !veteran&&canUseClubRivalChoices(state, club, rival.name, search);
  return <div className="lw-mentor-return" data-testid={`lw-mentor-return-${club}`} data-rival={rival.name}>
    <strong>{t('Return for a school challenge', 'Вернитесь на тренировку школы')}</strong>
    <span className="x2-small">{t('Compare how deep your pair waits and how much room you have to return.',
      'Сравните глубину позиции пары и свободное место на приёме.')}</span>
    {view.rivals.length > 1
      ? <label className="lw-mentor-opponent">
          <span>{t('Known opponents', 'Знакомые соперники')}</span>
          <select data-testid="lw-mentor-rival" value={rival.name} onChange={event => { if (view.rivals.some(known=>known.name===event.target.value)) onRivalChoice(event.target.value); }}>
            {view.rivals.map(r => <option key={r.name} value={r.name}>{r.name} · {r.won}–{r.lost}</option>)}
          </select>
        </label>
      : <p className="x2-small" data-testid="lw-mentor-rival">{rival.name} · {rival.won}–{rival.lost}</p>}
    <div className="lw-mentor-options" role="group" aria-label={t('School challenge setup', 'Настройки тренировки школы')}>
      <button type="button" className="x2-btn is-small" data-testid="lw-mentor-lesson"
        aria-pressed={preset === 'lesson'} onClick={() => setPreset('lesson')}>
        {planName[view.lesson]}
      </button>
      <button type="button" className="x2-btn is-small" data-testid="lw-mentor-compare"
        aria-pressed={preset === 'compare'} onClick={() => setPreset('compare')}>
        {planName[view.compare]}
      </button>
      <button type="button" className="x2-btn is-small" data-testid="lw-mentor-custom"
        aria-pressed={preset === 'custom'} onClick={() => setPreset('custom')}>{t('Custom', 'Свой план')}</button>
    </div>
    {selected
      ? <>
          <small data-testid={veteran?'lw-veteran-exhibition':undefined}>{veteran?t('Familiar rivals scaled toward your current pair’s strength, with current worn equipment and equipped techniques. No rewards or career records change.','Знакомые соперники, усиленные с учётом уровня вашей пары, с надетой экипировкой и активными приёмами. Без наград и изменений карьеры.'):t('Exhibition only: no rewards or career records change.', 'Показательный сет: без наград и изменений в истории карьеры.')}</small>
          <button type="button" className="x2-btn is-small lw-action-btn" data-testid="lw-play-club-exhibition"
            onClick={event => onOpen(club, rival.name, selected, undefined, false, event.currentTarget, event.detail === 0)}>
            <Swords size={15} aria-hidden="true" /> {veteran?t('Play veteran exhibition','Сыграть ветеранский сет'):t('Play exhibition set', 'Сыграть показательный сет')}
          </button>
        </>
      : <ClubExhibitionPreparation key={rival.name} ru={ru} t={t} allowSide={allowSide} veteran={veteran}
          allowRivalChoices={choices} gearOptions={clubExhibitionGearOptions(state, search, host)}
          open={(plan, side, rivalChoices, opener, keyboard, gear) => onOpen(club, rival.name, plan, side, rivalChoices, opener, keyboard, gear)} />}
    {disciplines && <MentorDisciplines bridge={disciplines} t={t} />}
    {chapter !== undefined && <StoryLink state={state} ru={ru} chapter={chapter} onOpen={onOpenChapter} testId="lw-mentor-chapter" />}
  </div>;
}

export type CrownMentorChoices = Readonly<{
  visits: readonly CrownMentorVisit[];
  open: (visit:CrownMentorVisit, keyboard:boolean)=>void;
}>;

export type PostCrownRivalPreparation = Readonly<{
  canPrepare: (rival: string) => boolean;
  development?: { rival:string; matchId:string; axis:'agility'|'endurance'; open:(keyboard:boolean)=>void };
  open: (rival: string, keyboard: boolean) => void;
}>;

export function WorldBook({ state, ru, t, onOpenChapter, onPreparePair, nextIntent, liveTitleRecord, latestCareerLiveRecord, disabled = false, showSeason = true, initialProfile, exhibitSearch, exhibitHost, exhibitSide = false, onExhibition, mentorInvitations = false, mentorDisciplines, crownMentorChoices, schoolDrills, postCrownRivalPreparation }: {
  state: DeltaState; ru: boolean; t: T; onOpenChapter?: OpenChapter;
  onPreparePair?: (choice: MatchChoice, keyboard: boolean) => void;
  nextIntent?: NextMatch | null;
  liveTitleRecord?: LiveMatchRecord;
  latestCareerLiveRecord?: LiveMatchRecord;
  disabled?: boolean;
  showSeason?: boolean;
  /** Static-render seam only; live views always start collapsed. */
  initialProfile?: string;
  exhibitSearch?: string;
  exhibitHost?: string;
  exhibitSide?: boolean;
  onExhibition?: OpenExhibition;
  mentorInvitations?: boolean;
  mentorDisciplines?: MentorDisciplineBridge;
  crownMentorChoices?: CrownMentorChoices;
  schoolDrills?: SchoolDrillBridge;
  postCrownRivalPreparation?: PostCrownRivalPreparation;
}) {
  const chronicle = careerChronicle(state,latestCareerLiveRecord);
  const latest = chronicle.latest;
  const title = titleMoment(state, ru) ?? liveTitleWinMoment(state, ru, liveTitleRecord ?? latestCareerLiveRecord);
  const crownRecall = latest?.ordinary && !disabled && !state.draft && !state.tour?.active && !state.trialPartner &&
    postCrownRivalPreparation?.canPrepare(latest.rival) ? latest.rival : undefined;
  const candidateDevelopment = postCrownRivalPreparation?.development;
  const chronicleDevelopment = crownRecall && latest?.won && candidateDevelopment?.rival===crownRecall &&
    candidateDevelopment.matchId===latestCareerLiveRecord?.matchId ? candidateDevelopment : undefined;
  const clubs = worldBook(state, ru);
  const reached = clubs.flatMap(c => c.pairs);
  // Link only the known, reached, ordinary pair. Reviewing history never implies rematch eligibility.
  const recordedOpponent = latest?.ordinary && reached.find(pair => !pair.champion && pair.name === latest.rival &&
    pair.record && (latest.won ? pair.record.won : pair.record.lost) > 0);
  const met = reached.filter(p => p.record).length;
  const sweeps = clubs.filter(c => c.status !== 'locked' && cleanSweep(state, c.index)).length;
  const [openClub, setOpenClub] = useState<number>(() => clubs.find(club => club.pairs.some(pair => pair.name === initialProfile))?.index ?? Math.min(state.cleared, clubs.length - 1));
  const [profile, setProfile] = useState<string | undefined>(initialProfile);
  // Ephemeral setup choice only. A club change or a stale choice may not
  // overwrite eligibility or change the actual career record.
  const [mentorOpponent, setMentorOpponent] = useState<{club:number; rival:string}>();
  const [crownMentorOpponent,setCrownMentorOpponent]=useState<{club:number;career:number;seq:number;rival:string}>();
  const book = useRef<HTMLElement>(null);
  function reviewMentorRival(club: number, rival: string, keyboard: boolean) {
    setMentorOpponent({club,rival});
    requestAnimationFrame(() => {
      const panel=book.current?.querySelector<HTMLElement>(`[data-testid="lw-mentor-return-${club}"][data-rival="${CSS.escape(rival)}"]`);
      panel?.scrollIntoView({block:'nearest'});
      if (keyboard) panel?.querySelector<HTMLElement>('select[data-testid="lw-mentor-rival"], button[data-testid="lw-mentor-lesson"]')?.focus({preventScroll:true});
    });
  }
  function jumpToClub(index: number, keyboard: boolean, fromTitle = false) {
    setOpenClub(index);
    if (fromTitle) setProfile(undefined);
    requestAnimationFrame(() => {
      const stop = book.current?.querySelector<HTMLElement>(`[data-testid="lw-club-${index}"]`);
      if (keyboard || fromTitle) stop?.querySelector<HTMLButtonElement>('button.lw-club-head')?.focus({ preventScroll: true });
      stop?.scrollIntoView({ block: 'start' });
    });
  }
  useEffect(() => {
    const onFocus = (event: Event) => {
      const request = (event as CustomEvent<unknown>).detail;
      if (request && typeof request === 'object' && 'clubIndex' in request) {
        const club = clubs.find(c => c.index === request.clubIndex && c.status !== 'locked');
        if (club) jumpToClub(club.index, 'keyboard' in request && request.keyboard === true, true);
        return;
      }
      if (typeof request !== 'string') return;
      const name = request;
      const club = clubs.find(c => c.pairs.some(p => p.name === name));
      if (!club) return;
      setOpenClub(club.index);
      setProfile(name);
      requestAnimationFrame(() => {
        const row = book.current?.querySelector<HTMLButtonElement>(`[data-lw-pair="${CSS.escape(name)}"] .lw-pair-row`);
        row?.focus({ preventScroll: true });
        row?.scrollIntoView({ block: 'center' });
      });
    };
    window.addEventListener(FOCUS_EVENT, onFocus);
    return () => window.removeEventListener(FOCUS_EVENT, onFocus);
  });
  return (
    <section ref={book} className="x2-card lw-book" data-testid="lw-book" aria-label={t('Circuit rivals', 'Соперники круга')}>
      <header className="lw-book-head">
        <p className="x2-eyebrow">{t('Living world', 'Живой мир')}</p>
        <h3 className="x2-h3">{t('Circuit rivals', 'Соперники круга')}</h3>
        <ol className="lw-road" data-testid="lw-road" aria-label={t('Road to champion', 'Путь к чемпионству')}>
          {clubs.map(club => {
            const onRoad = club.status !== 'locked';
            const teaser = !onRoad && club.index === state.cleared + 1;
            const art = onRoad || teaser ? duetMatchdayBackdrop(club.index, true) : null;
            const label = `${club.venue} · ${club.school.name}: ${club.status === 'won' ? t('title won', 'титул взят') : club.status === 'current' ? t('you are here', 'вы здесь') : t('ahead', 'впереди')}`;
            const face = <>
              {art && <CareerArtImg src={art} alt="" className="lw-road-art" aria-hidden="true" loading="lazy" decoding="async" fallback={null} />}
              <span className="lw-road-mark" aria-hidden="true">{club.status === 'won' && DUET_CLUB_EMBLEMS[club.index]
                ? <CareerArtImg src={DUET_CLUB_EMBLEMS[club.index]!} alt="" width={26} height={26} fallback={<Trophy size={14} />} />
                : club.status === 'current' ? <span className="lw-road-you">{t('You', 'Вы')}</span> : <Lock size={13} />}</span>
              <span className="lw-road-school" aria-hidden="true">{club.school.name}</span>
            </>;
            return <li key={club.index} data-status={club.status} data-school={club.school.id} data-teaser={teaser || undefined}>
              {onRoad
                ? <button type="button" className="lw-road-stop" aria-label={label} data-testid={`lw-road-${club.index}`} onClick={event => jumpToClub(club.index, event.detail === 0)}>{face}</button>
                : <div className="lw-road-stop" role="img" aria-label={label} data-testid={`lw-road-${club.index}`}>{face}</div>}
            </li>;
          })}
          <ArenaStop state={state} ru={ru} t={t} />
        </ol>
        <p className="x2-small x2-num" data-testid="lw-book-count">
          {t(`Pairs with recorded sets: ${met} of ${reached.length} you have reached`,
            `Пары с учтёнными сетами: ${met} из ${reached.length} встреченных на пути`)}
          {sweeps > 0 && <span data-testid="lw-book-sweeps">{t(` · clean sweeps ${sweeps} of ${clubs.length}`, ` · клубов, где обыграны все пары: ${sweeps} из ${clubs.length}`)}</span>}
        </p>
      </header>
      <details className="x2-inset" data-testid="lw-career-chronicle">
        <summary style={{minHeight:44,alignContent:'center'}}>
          {t('Career record', 'Летопись карьеры')}
          {chronicle.total && <> · {chronicle.total.wins}–{chronicle.total.losses}</>}
        </summary>
        <p className="x2-small" data-testid="lw-chronicle-totals">{chronicle.total
          ? t(`${chronicle.total.wins} ${chronicle.total.wins===1?'win':'wins'} · ${chronicle.total.losses} ${chronicle.total.losses===1?'loss':'losses'}`,
              `${ruCount(chronicle.total.wins,'победа','победы','побед')} · ${ruCount(chronicle.total.losses,'поражение','поражения','поражений')}`)
          : t('Career totals not recorded.', 'Итоги карьеры не записаны.')}</p>
        {chronicle.imported && <p className="x2-small" data-testid="lw-chronicle-imported">
          {t('Earlier sets count in career totals, but some individual results may be missing.',
             'Ранние сеты входят в итог карьеры, но часть отдельных результатов может отсутствовать.')}
        </p>}
        {chronicle.honors.length>0 && <p className="x2-small" data-testid="lw-chronicle-honors">
          <strong>{t('Earned honors', 'Заработанные достижения')}</strong>{': '}
          {chronicle.honors.map((honor, i) => {
            const club = honor.kind === 'club' ? clubs[honor.index] : undefined;
            const name = club?.venue ?? (honor.kind === 'club' ? honor.name : ARENA_NAMES[ru?'ru':'en'][honor.event]);
            return <span key={honor.kind === 'club' ? `club:${honor.index}` : `arena:${honor.event}`}>
              {i > 0 && ' · '}
              {club?.status === 'won'
                ? <button type="button" className="lw-record-rival" data-testid={`lw-chronicle-title-${club.index}`}
                    aria-label={t(`Review title at ${name}`, `Посмотреть титул: ${name}`)}
                    onClick={event => jumpToClub(club.index, event.detail === 0, true)}>{name}</button>
                : name}
            </span>;
          })}
        </p>}
        {latest ? <p className="x2-small" data-testid="lw-chronicle-latest">
          <strong>{t('Latest set', 'Последний сет')}</strong>{': '}{recordedOpponent
            ? <button type="button" className="lw-record-rival" data-testid="lw-chronicle-rival"
                aria-label={t(`Open pair profile: ${latest.rival}`, `Открыть профиль пары: ${latest.rival}`)}
                onClick={() => openPairProfile(latest.rival)}>{latest.rival}</button>
            : latest.rival} · {latest.score} · {latest.won ? t('Won','Победа') : t('Lost','Поражение')}
        </p> : <p className="x2-small">{state.matchSeq===0 ? t('No career sets yet.', 'В карьере пока нет сыгранных сетов.')
          : t('Latest set details not recorded.', 'Подробности последнего сета не записаны.')}</p>}
        {crownRecall && postCrownRivalPreparation && <button type="button" className="x2-btn is-small lw-action-btn" style={{minHeight:44}}
          data-testid="lw-chronicle-prepare" onClick={event=>postCrownRivalPreparation.open(crownRecall,event.detail===0)}>
          {t(`Prepare Live vs ${crownRecall}`, `Подготовка к Live против ${crownRecall}`)}
        </button>}
        {chronicleDevelopment && <button type="button" className="x2-btn is-small lw-action-btn" style={{minHeight:44}}
          data-testid="lw-chronicle-training" data-axis={chronicleDevelopment.axis}
          onClick={event=>chronicleDevelopment.open(event.detail===0)}>
          {chronicleDevelopment.axis==='agility'
            ? t('Review movement for this setup', 'Подготовка движения к этому сету')
            : t('Review endurance for this setup', 'Выносливость к этому сету')}
        </button>}
      </details>
      {showSeason && <SeasonCard state={state} ru={ru} t={t} onPreparePair={onPreparePair} disabled={disabled} />}
      <ol className="lw-clubs">
        {clubs.map(club => {
          const locked = club.status === 'locked';
          const isOpen = locked || openClub === club.index;
          const teaser = club.status === 'locked' && club.index === state.cleared + 1;
          const backdrop = club.status !== 'locked' || teaser ? duetMatchdayBackdrop(club.index, true) : null;
          const arrival = isOpen && (onOpenChapter || onPreparePair) ? earnedClubArrival(state, club, ru, liveTitleRecord) : undefined;
          const arrivalPick = arrival && !disabled && onPreparePair ? earnedArrivalPick(state, nextIntent) : undefined;
          const chapterAlreadyOpen = arrival && club.pairs.some(pair => pair.name === profile && rivalChapter(state, pair.name) === arrival.chapter);
          const sweep = !locked && cleanSweep(state, club.index);
          const invitation = isOpen && club.status === 'won' && !disabled && mentorInvitations && onExhibition &&
            clubExhibitionEnabled(exhibitSearch ?? '') ? mentorReturn(state, club.index) : undefined;
          const crownLessons = isOpen && club.status==='won' && !disabled
            ? crownMentorChoices?.visits.filter(visit=>visit.club===club.index && visit.school===club.school.id) ?? [] : [];
          const reviewedRival = crownMentorOpponent?.club===club.index && crownMentorOpponent.career===state.athlete.createdAtMs &&
            crownMentorOpponent.seq===state.matchSeq ? crownMentorOpponent.rival : undefined;
          const schoolDrill = isOpen && !locked && !disabled ? schoolDrills?.offer(club.school.id) : undefined;
          const crownLesson = crownLessons.find(visit=>visit.target.rival===reviewedRival) ?? crownLessons[0];
          return (
            <li key={club.index} data-status={club.status} data-school={club.school.id} data-testid={`lw-club-${club.index}`}>
              <ClubHead locked={locked} open={isOpen} onToggle={() => setOpenClub(isOpen ? -1 : club.index)}>
                <span className="lw-emblem" aria-hidden="true">
                  {club.status !== 'locked' && DUET_CLUB_EMBLEMS[club.index]
                    ? <CareerArtImg src={DUET_CLUB_EMBLEMS[club.index]!} alt="" width={36} height={36} fallback={<Flag size={18} />} />
                    : <Lock size={16} />}
                </span>
                <span className="lw-club-copy">
                  <strong>{club.venue}</strong>
                  <small>
                    <span className="lw-school">{club.school.name} · {club.school.focus}</span>
                    {' · '}
                    {club.status === 'won' ? t('Title won', 'Титул взят') : club.status === 'current' ? t('Current club', 'Текущий клуб')
                      : teaser ? t('Next', 'Следующий') : t('Ahead', 'Впереди')}
                  </small>
                </span>
                <span className="lw-club-side">
                  {club.record && <span className="lw-club-record x2-num" data-tone={tone(club.record)}
                    data-testid={`lw-club-record-${club.index}`} aria-hidden="true">
                    <span>{t('Sets', 'Сеты')}</span> {club.record.won}–{club.record.lost}
                  </span>}
                  {club.record && <span className="lw-sr">{t(
                    `Recorded sets here: ${club.record.won} won, ${club.record.lost} lost`,
                    `Учтённые сеты здесь: ${club.record.won}–${club.record.lost}`,
                  )}</span>}
                  {sweep && <span className="lw-sweep" data-testid={`lw-sweep-${club.index}`}>{t('Clean sweep', 'Все пары обыграны')}</span>}
                  {club.status === 'won' ? <Trophy size={16} aria-hidden="true" className="lw-state" /> : !locked && <ChevronDown size={16} aria-hidden="true" className="lw-state" data-open={isOpen || undefined} />}
                </span>
              </ClubHead>
              {isOpen && <div className="lw-club-body">
                {backdrop && <div className="lw-place" data-teaser={teaser || undefined} data-testid={`lw-place-${club.index}`}>
                  <CareerArtImg src={backdrop} alt="" className="lw-place-art" aria-hidden="true" loading="lazy" decoding="async" fallback={null} />
                  {!teaser && <p>{clubPlace(club.index, ru)}</p>}
                </div>}
                {arrival && ((!chapterAlreadyOpen && onOpenChapter) || arrivalPick) && <div className="lw-arrival" data-testid="lw-earned-arrival">
                  <span>{t(`Arrived here after your ${arrival.from} title`, `Этот клуб открылся после титула: ${arrival.from}`)}</span>
                  {onOpenChapter && !chapterAlreadyOpen && <StoryLink state={state} ru={ru} chapter={arrival.chapter} onOpen={onOpenChapter} testId="lw-arrival-chapter" />}
                  {arrivalPick && onPreparePair && <button type="button" className="x2-btn is-small lw-action-btn"
                    data-testid="lw-arrival-prepare" onClick={event => onPreparePair(arrivalPick, event.detail === 0)}>
                    <Swords size={15} aria-hidden="true" />
                    {t(`Prepare club set vs ${arrivalPick.name}`, `Подготовка к сету клуба: ${arrivalPick.name}`)}
                  </button>}
                </div>}
                {club.status === 'won' && <p className="x2-small lw-legacy" data-testid={`lw-title-memory-${club.index}`}>
                  {title?.kind === 'won' && title.clubIndex === club.index
                    ? t(`Title clincher: won ${title.score} vs ${title.opponent}.`, `Титульный сет: победа ${title.score} над ${title.opponent}.`)
                    : t('Title earned. Clinching score not recorded here.', 'Титул взят. Счёт решающего сета здесь не записан.')}
                </p>}
                {club.status !== 'locked' && <ClubMentor index={club.index} ru={ru} />}
                {schoolDrill && schoolDrills && <SchoolDrill key={schoolDrill.key} offer={schoolDrill} ru={ru} t={t} returnToMatch={schoolDrills.returnToMatch} />}
                {crownLesson && crownMentorChoices && <>
                  {crownLessons.length>1 && <label className="lw-mentor-opponent">
                    {t('Choose a familiar pair for this lesson', 'Выберите знакомую пару для этого урока')}
                    <select data-testid={`lw-crown-mentor-pair-${crownLesson.school}`} style={{minHeight:44}}
                      value={crownLesson.target.rival} onChange={event=>{
                        const selected=event.target.value;
                        if (crownLessons.some(visit=>visit.target.rival===selected))
                          setCrownMentorOpponent({club:club.index,career:state.athlete.createdAtMs,seq:state.matchSeq,rival:selected});
                      }}>
                      {crownLessons.map(visit=><option key={visit.target.rival} value={visit.target.rival}>{visit.target.rival}</option>)}
                    </select>
                  </label>}
                  <button type="button" className="x2-btn is-small lw-action-btn"
                    style={{minHeight:44}} data-testid={`lw-crown-mentor-plan-${crownLesson.school}`}
                    data-rival={crownLesson.target.rival} data-plan={crownLesson.target.plan}
                    onClick={event=>crownMentorChoices.open(crownLesson,event.detail===0)}>
                    {t(`Prepare ${PLAN_LABELS[ru?'ru':'en'][crownLesson.target.plan]} vs ${crownLesson.target.rival}`,
                      `Подготовка против ${crownLesson.target.rival}: ${PLAN_LABELS[ru?'ru':'en'][crownLesson.target.plan]}`)}
                  </button>
                </>}
                {invitation && onExhibition && <MentorReturn state={state} club={club.index} view={invitation}
                  t={t} ru={ru} host={exhibitHost ?? ''} search={exhibitSearch ?? ''} allowSide={exhibitSide} onOpen={onExhibition} onOpenChapter={onOpenChapter} disciplines={mentorDisciplines}
                  rivalChoice={mentorOpponent?.club===club.index ? mentorOpponent.rival : undefined}
                  onRivalChoice={rival=>setMentorOpponent({club:club.index,rival})} />}
                {(() => {
                  const legacy = clubLegacy(state, club.index);
                  if (!legacy) return null;
                  return <p className="x2-small lw-legacy" data-testid={`lw-legacy-${club.index}`}>
                    {legacy.unbeaten.length === 0
                      ? t(`Your legacy here: every pair beaten, title won.`, `Ваш след здесь: все пары обыграны, титул взят.`)
                      : t(`Your legacy here: ${legacy.beaten} of ${legacy.total} pairs with a recorded win · none recorded against: ${legacy.unbeaten.join(', ')}`,
                        `Ваш след здесь: есть учтённая победа над ${legacy.beaten} из ${legacy.total} пар · нет учтённой победы: ${legacy.unbeaten.join(', ')}`)}
                  </p>;
                })()}
                {club.status === 'locked' ? (
                  <p className="lw-unseen x2-small" data-testid={`lw-unseen-${club.index}`}>
                    {teaser ? t('Win your current club title to step onto these courts. Three new pairs are waiting.',
                      'Возьмите титул текущего клуба, чтобы выйти на эти корты. Здесь ждут три новые пары.')
                      : t('Three pairs wait here. You will meet them when your career reaches this club.',
                        'Здесь ждут три пары. Вы встретитесь с ними, когда карьера дойдёт до этого клуба.')}
                  </p>
                ) : (
                  <ul className="lw-pairs">
                    {club.pairs.map(pair => {
                      const shown = profile === pair.name;
                      const last = recordedOpponent && recordedOpponent.name === pair.name ? latest : lastMeeting(state, pair.name);
                      const story = rivalChapter(state, pair.name);
                      const beaten = pair.champion && club.status === 'won';
                      const bond = rivalBond(state, pair.name, ru);
                      const strength = rivalStrength(pair.name, ru);
                      return (
                        <li key={pair.name} data-champion={pair.champion || undefined} data-testid="lw-pair" data-lw-pair={pair.name} data-open={shown || undefined}>
                          <button type="button" className="lw-pair-row" aria-expanded={shown} onClick={() => setProfile(shown ? undefined : pair.name)}>
                            <span className="lw-portrait" aria-hidden="true"><X3PairArt name={pair.name} /></span>
                            <span className="lw-pair-copy">
                              <strong>{pair.name}{pair.champion && <Crown size={13} aria-hidden="true" className="lw-crown" />}</strong>
                              <small>{beaten ? t('You took their club title', 'Вы забрали у них титул клуба') : pair.champion ? t('Club champions', 'Чемпионы клуба') : pair.style}
                                {bond && <span className="lw-bond" data-bond={bond.kind} data-testid="lw-bond"> · {bond.label}</span>}</small>
                            </span>
                            <span className="lw-record x2-num" data-tone={tone(pair.record)}>{pair.record ? `${pair.record.won}–${pair.record.lost}` : '—'}</span>
                          </button>
                          {shown && <div className="lw-profile" data-testid="lw-profile">
                            {club.index === 1 && !pair.champion && (
                              <div className="lw-profile-duo" data-testid="lw-profile-duo">
                                <div className="lw-profile-busts" aria-hidden="true">
                                  <X3PairArt name={pair.name} variant="faceoff" testId="lw-profile-art" />
                                </div>
                                <div className="lw-profile-identity">
                                  <span className="lw-profile-venue">
                                    {DUET_CLUB_EMBLEMS[club.index] && (
                                      <CareerArtImg src={DUET_CLUB_EMBLEMS[club.index]!} alt="" width={16} height={16} fallback={null} />
                                  )}
                                  {club.venue}
                                </span>
                                <strong>{pair.name}</strong>
                                <small>{pair.style}</small>
                              </div>
                            </div>
                            )}
                            <dl>
                              <div><dt>{t('Recorded sets', 'Учтённые сеты')}</dt><dd className="x2-num">{pair.record
                                ? t(`${pair.record.won} won · ${pair.record.lost} lost`, `${ruCount(pair.record.won, 'победа', 'победы', 'побед')} · ${ruCount(pair.record.lost, 'поражение', 'поражения', 'поражений')}`)
                                : t('None yet', 'Пока нет')}</dd></div>
                              {strength && <div data-testid="lw-profile-strength"><dt>{t('Strongest side', 'Сильная сторона')}</dt><dd>{strength}</dd></div>}
                              {bond && <div data-testid="lw-profile-bond"><dt>{bond.label}</dt><dd>{bond.line}</dd></div>}
                              {last && <div data-testid="lw-profile-last"><dt>{t('Last set', 'Последний сет')}</dt><dd className="x2-num">{last.won ? t(`Won ${last.score}`, `Победа ${last.score}`) : t(`Lost ${last.score}`, `Поражение ${last.score}`)}</dd></div>}
                            </dl>
                            {club.status === 'current' && !state.draft && !state.tour?.active && !disabled && (() => {
                              if (pair.champion) {
                                if (canPlayChampion(state) && onPreparePair && matchIntent(state, { kind: 'title' })?.live === true) {
                                  return <button type="button" className="x2-cta is-small lw-action-btn" data-testid="lw-prepare-title"
                                    onClick={event => onPreparePair({ kind: 'title' }, event.detail === 0)}>
                                    <Trophy size={15} aria-hidden="true" /> {t('Prepare title set', 'Подготовка к титульному сету')}
                                  </button>;
                                }
                                if (!canPlayChampion(state)) {
                                  const prog = titleProgress(state);
                                  const rem = Math.max(1, prog.needed - prog.wins);
                                  return <p className="x2-small lw-title-locked" data-testid="lw-title-locked-note">
                                    {rem === 1
                                      ? t(`Win 1 more club set to unlock the title set (${prog.wins}/${prog.needed}).`, `Выиграйте ещё 1 клубный сет, чтобы открыть титульный сет (${prog.wins}/${prog.needed}).`)
                                      : t(`Win ${rem} more club sets to unlock the title set (${prog.wins}/${prog.needed}).`, `Выиграйте ещё ${rem} клубных сета, чтобы открыть титульный сет (${prog.wins}/${prog.needed}).`)}
                                  </p>;
                                }
                                return null;
                              }
                              const pick: MatchChoice = { kind: 'ordinary', name: pair.name };
                              if (!onPreparePair || matchIntent(state, pick)?.live !== true) return null;
                              return <button type="button" className="x2-btn is-small lw-action-btn" data-testid="lw-prepare-pair"
                                onClick={event => onPreparePair(pick, event.detail === 0)}>
                                <Swords size={15} aria-hidden="true" /> {t(`Prepare match vs ${pair.name}`, `Подготовка: ${pair.name}`)}
                              </button>;
                            })()}
                            {club.index === FRONTIERS.length - 1 && club.status === 'won' && pair.record &&
                              !pair.champion && !disabled && !state.draft && !state.tour?.active &&
                              postCrownRivalPreparation?.canPrepare(pair.name) &&
                              <button type="button" className="x2-btn is-small lw-action-btn" style={{minHeight:44}}
                                data-testid="lw-prepare-crown-live-rival"
                                onClick={event => postCrownRivalPreparation.open(pair.name, event.detail === 0)}>
                                <Swords size={15} aria-hidden="true" /> {t(`Prepare Live vs ${pair.name}`, `Подготовка к Live против ${pair.name}`)}
                              </button>}
                            {invitation && !pair.champion && invitation.rivals.some(rival=>rival.name===pair.name) &&
                              <button type="button" className="x2-btn is-small lw-action-btn" style={{minHeight:44}}
                                data-testid="lw-review-mentor-rival" data-rival={pair.name}
                                onClick={event=>reviewMentorRival(club.index,pair.name,event.detail===0)}>
                                {t(`Review Tide practice vs ${pair.name}`, `Тренировка Tide против ${pair.name}`)}
                              </button>}
                            {!invitation && onExhibition && !disabled && clubExhibitionEnabled(exhibitSearch ?? '') &&
                              canPlayClubExhibition(state, club.index, pair.name) &&
                              <ClubExhibitionPreparation ru={ru} t={t} allowSide={exhibitSide} veteran={veteranClubCareer(state,'/playtest',exhibitHost??'',exhibitSearch??'')}
                                allowRivalChoices={canUseClubRivalChoices(state, club.index, pair.name, exhibitSearch ?? '')}
                                gearOptions={clubExhibitionGearOptions(state, exhibitSearch ?? '', exhibitHost ?? '')}
                                open={(plan, side, rivalChoices, opener, keyboard, gear) =>
                                  onExhibition(club.index, pair.name, plan, side, rivalChoices, opener, keyboard, gear)} />}
                            {story !== undefined && <div className="lw-profile-story">
                              <span>{t('In your Journal', 'В вашем дневнике')}</span>
                              <StoryLink state={state} ru={ru} chapter={story} onOpen={onOpenChapter} testId="lw-profile-story" />
                            </div>}
                          </div>}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>}
            </li>
          );
        })}
      </ol>
      <p className="x2-small lw-note">{t('Records count sets saved since tracking began. A dash means no recorded sets.',
        'Учитываются сеты, сохранённые с начала учёта. Прочерк — учтённых сетов нет.')}</p>
    </section>
  );
}

/** The caller already proved an earned arrival. A previous club's explicit
 * title choice can become null on settlement; read the new ordinary default
 * without replacing any non-null preparation or touching career state. */
function earnedArrivalPick(state: DeltaState, preferred?: NextMatch | null) {
  if (state.draft || state.tour?.active) return;
  const intent = preferred ?? matchIntent(state);
  const name = intent?.ordinaryName;
  if (!name || !intent.live || intent.champion || intent.arenaEvent || intent.elite || intent.rivalName !== name) return;
  const pick = { kind: 'ordinary', name } as const;
  const current = matchIntent(state, pick);
  return current?.live && !current.champion && !current.arenaEvent && current.rivalName === name ? pick : undefined;
}

/** An earned title-set moment at the top of Career, from the saved last receipt only. */
export function TitleMomentCard({ state, ru, t, onOpenChapter, nextIntent, onPrepare, liveRecord }: {
  state: DeltaState; ru: boolean; t: T; onOpenChapter?: OpenChapter;
  nextIntent?: NextMatch | null; onPrepare?: (choice: MatchChoice, keyboard: boolean) => void; liveRecord?: LiveMatchRecord;
}) {
  const m = titleMoment(state, ru) ?? liveTitleWinMoment(state, ru, liveRecord) ?? liveTitleLossMoment(state, ru, liveRecord);
  if (!m) return null;
  const won = m.kind === 'won';
  const art = won && m.next ? duetMatchdayBackdrop(m.next.index, true) : duetMatchdayBackdrop(m.clubIndex, true);
  const chapter = won ? titleChapter(state, m.clubIndex) : undefined;
  const arrivalPick = won && m.next?.index === state.cleared ? earnedArrivalPick(state, nextIntent) : undefined;
  const intent = !won && !state.tour?.active && canPlayChampion(state) ? matchIntent(state, { kind: 'title' }) : undefined;
  const titleRematch = intent?.live === true && intent.rivalName === m.opponent;
  return (
    <section className="x2-card lw-moment" data-kind={m.kind} data-testid="lw-title-moment" aria-label={won ? t('Club title won', 'Титул клуба взят') : t('Title set', 'Сет за титул')}>
      {art && <CareerArtImg src={art} alt="" className="lw-moment-art" aria-hidden="true" loading="lazy" decoding="async" fallback={null} />}
      <div className="lw-moment-body">
        <span className="lw-moment-emblem" aria-hidden="true">
          {DUET_CLUB_EMBLEMS[m.clubIndex] ? <CareerArtImg src={DUET_CLUB_EMBLEMS[m.clubIndex]!} alt="" width={56} height={56} fallback={<Trophy size={28} />} /> : <Trophy size={28} />}
        </span>
        <p className="x2-eyebrow">{won ? t('Club title won', 'Титул клуба взят') : t('Title set', 'Сет за титул')} · {m.venue}</p>
        <h3 className="lw-moment-title">{won
          ? t(`You beat ${m.opponent}`, `Вы победили ${m.opponent}`)
          : t(`${m.opponent} took this one`, `${m.opponent} взяли этот сет`)}</h3>
        <p className="lw-moment-score x2-num">{m.score}</p>
        {won && m.next && <p className="lw-moment-next" data-testid="lw-moment-next">
          <Check size={15} aria-hidden="true" /> {t(`Next: ${m.next.venue} · ${m.next.school} school`, `Дальше: ${m.next.venue} · школа «${m.next.school}»`)}
        </p>}
        {arrivalPick && onPrepare && <button type="button"
          className="x2-btn is-small lw-action-btn" data-testid="lw-moment-prepare-arrival"
          onClick={event => onPrepare(arrivalPick, event.detail === 0)}>
          <Swords size={15} aria-hidden="true" />
          {t(`Prepare your club debut vs ${arrivalPick.name}`, `Подготовка к первому матчу клуба: ${arrivalPick.name}`)}
        </button>}
        {won && !m.next && <p className="lw-moment-next">{t('All four club titles are yours.', 'Все четыре клубных титула ваши.')}</p>}
        {!won && <p className="lw-moment-next" data-testid="lw-moment-record">{m.record
          ? t(`Recorded sets with them: ${m.record.won}–${m.record.lost}`, `Учтённые сеты с ними: ${m.record.won}–${m.record.lost}`)
          : t('Your first recorded title set against them.', 'Ваш первый учтённый сет за титул против них.')}</p>}
        {titleRematch && onPrepare && <button type="button"
          className="x2-btn is-small lw-action-btn" data-testid="lw-moment-prepare-title"
          onClick={event => onPrepare({ kind: 'title' }, event.detail === 0)}>
          <Trophy size={15} aria-hidden="true" />
          {t(`Prepare title set vs ${m.opponent}`, `Подготовка к титульному сету: ${m.opponent}`)}
        </button>}
        {won && <ChapterVoice key={chapter} state={state} chapter={chapter} ru={ru} />}
        {chapter !== undefined && <StoryLink state={state} ru={ru} chapter={chapter} onOpen={onOpenChapter} testId="lw-moment-story" />}
      </div>
    </section>
  );
}

/** P06: after the Crown, optional goals taken only from the saved record. No new rewards. */
export function AfterCrown({ state, ru, t, disabled = false, training, onPrepareRematch, postCrownRivalPreparation, onOpenArenaCup, onOpenArenaTours, onOpenCollection, athlete, mastery, prepared, series, titleGear }: {
  state: DeltaState; ru: boolean; t: T; disabled?: boolean;
  /** Athlete development rows (owned by the athlete layer); `open` counts toward the open-goals line. */
  athlete?: { rows: ReactNode; open: boolean; next?: ObjectiveCandidate };
  /** Unfinished Crown Mastery round, when one can be prepared now. */
  mastery?: ObjectiveCandidate;
  /** Verified existing Quick series continuation, separate from Live Crown Mastery. */
  series?: ObjectiveCandidate;
  /** Existing owned item, exact current compare-to-kit route; no cost or reward. */
  titleGear?: ObjectiveCandidate;
  /** The ordinary Live set the player already prepared (rival, plan, side), when it still applies. */
  prepared?: ObjectiveCandidate;
  training?: { rival: string; open: (keyboard: boolean) => void };
  onPrepareRematch?: (rivalName: string, keyboard: boolean) => void;
  postCrownRivalPreparation?: PostCrownRivalPreparation;
  onOpenArenaCup?: (event: DeltaArenaEvent, keyboard: boolean) => void;
  onOpenArenaTours?: (keyboard: boolean) => void;
  onOpenCollection?: (keyboard: boolean) => void;
}) {
  const items = afterCrown(state, ru);
  if (!items) return null;
  const canAct = !disabled && !state.draft && !state.tour?.active;
  const arenaOpen = livingArenaAvailable(state);
  const collection = state.archive && onOpenCollection ? collectionSummary(state) : undefined;
  const collectionOpen = collection !== undefined && collection.owned < collection.total;
  const hasOpenGoals = Boolean(series?.act || titleGear?.act) || collectionOpen || Boolean(athlete?.open) || items.some(item => !item.done);
  const pending = items.filter(item => !item.done);
  const rival = pending.find(item => item.kind === 'rival' && postCrownRivalPreparation?.canPrepare(item.id.slice('rival:'.length)));
  const cup = arenaOpen && onOpenArenaCup ? pending.find(item => item.kind === 'cup') : undefined;
  const tour = arenaOpen && deltaTourUnlocked(state) && onOpenArenaTours ? pending.find(item => item.kind === 'tour') : undefined;
  const next = canAct ? nextObjective([
    prepared,
    series,
    mastery,
    rival && { id: rival.id, kind: 'rival', title: rival.title, detail: rival.detail,
      label: t(`Prepare Live rematch vs ${rival.id.slice('rival:'.length)}`, `Подготовка к Live-реваншу против ${rival.id.slice('rival:'.length)}`),
      act: keyboard => postCrownRivalPreparation?.open(rival.id.slice('rival:'.length), keyboard) },
    athlete?.next,
    titleGear,
    collectionOpen ? { id: 'collection', kind: 'collection', title: t('Gear collection', 'Коллекция экипировки'),
      detail: t(`${collection!.owned}/${collection!.total} items`, `${collection!.owned}/${collection!.total} предм.`),
      label: t('Open gear collection', 'Открыть коллекцию экипировки'), act: onOpenCollection } : undefined,
    cup && { id: cup.id, kind: 'cup', title: cup.title, detail: cup.detail, label: t('Open cup', 'К кубку'),
      act: keyboard => onOpenArenaCup?.(cup.id.slice('cup:'.length) as DeltaArenaEvent, keyboard) },
    tour && { id: tour.id, kind: 'tour', title: tour.title, detail: tour.detail, label: t('Open tours', 'К турам'), act: onOpenArenaTours },
  ]) : undefined;
  const otherTitleGear = canAct && titleGear?.act && next?.kind !== 'title-gear' ? titleGear : undefined;
  const openCount = pending.length + (collectionOpen ? 1 : 0) + (athlete?.open ? 1 : 0) + (otherTitleGear ? 1 : 0);
  return (
    <section className="x2-card lw-after" data-testid="lw-after-crown" aria-label={t(arenaCopy('After the Crown'), 'После Короны')}>
      <p className="x2-eyebrow">{t('Four club titles won', 'Четыре клубных титула взяты')}</p>
      <h3 className="x2-h3">{t(arenaCopy('After the Crown'), 'После Короны')}</h3>
      <p className="x2-small">{hasOpenGoals
        ? t('Optional goals from your own record. They add no new rewards.', 'Цели по желанию из вашей собственной истории. Новых наград они не дают.')
        : t('Every goal in your record is complete.', 'Все цели из вашей истории выполнены.')}</p>
      {next && <div className="x2-inset" data-testid="lw-after-next" data-kind={next.kind}>
        <p className="x2-eyebrow">{t('Suggested next', 'Что дальше')}</p>
        <strong>{next.title}</strong>
        <p className="x2-small x2-num">{next.detail}</p>
        <button type="button" className="x2-btn" style={{ minHeight: 44 }} data-testid="lw-after-next-action"
          onClick={event => next.act?.(event.detail === 0)}>{next.label}</button>
        <p className="x2-small">{next.kind === 'series'
          ? t('Review your plan before playing. This does not start the set.', 'Проверьте план перед игрой. Сет не начнётся.')
          : next.kind === 'title-gear'
            ? t('Already owned. Compare first, then keep or change your kit. No set starts.', 'Предмет уже ваш. Сначала сравните, затем оставьте или смените комплект. Сет не начнётся.')
          : t('Or simply play: an ordinary Live set stays available on the Match tab.',
              'Или просто играйте: обычный сет на корте всегда доступен на вкладке «Матч».')}</p>
      </div>}
      <AfterCrownList fold={Boolean(next)} summary={next?.kind === 'series' || next?.kind === 'title-gear'
        ? t(`Other goals · ${openCount} open`, `Другие цели · открыто: ${openCount}`)
        : t(`All goals · ${openCount} open`, `Все цели · открыто: ${openCount}`)}>
        {canAct && training && (
          <li data-kind="training">
            <span className="lw-after-icon" aria-hidden="true"><Dumbbell size={15} /></span>
            <span className="lw-after-copy">
              <strong>{t(`Prepare for ${training.rival}`, `Подготовка к матчу: ${training.rival}`)}</strong>
              <small>{t('Ordinary Quick Result · not a championship event', 'Обычный матч · быстрый результат, не турнир')}</small>
              <button type="button" className="x2-btn is-small is-quiet lw-after-btn" data-testid="lw-after-training"
                aria-label={t(`Review training for ${training.rival}`, `Выбрать тренировку перед матчем: ${training.rival}`)}
                onClick={event => training.open(event.detail === 0)}>
                {t('Review training', 'Выбрать тренировку')}
              </button>
            </span>
          </li>
        )}
        {athlete?.rows}
        {otherTitleGear && (
          <li data-kind="title-gear" data-testid="lw-after-title-gear">
            <span className="lw-after-icon" aria-hidden="true"><Package size={15} /></span>
            <span className="lw-after-copy">
              <strong>{otherTitleGear.title}</strong>
              <small className="x2-num">{otherTitleGear.detail}</small>
              <button type="button" className="x2-btn is-small is-quiet lw-after-btn" style={{minHeight:44}}
                data-testid="lw-after-title-gear-action" onClick={event => otherTitleGear.act?.(event.detail===0)}>
                {otherTitleGear.label}
              </button>
            </span>
          </li>
        )}
        {items.map(item => {
          const rival = item.kind === 'rival' ? item.id.slice('rival:'.length) : undefined;
          const canPrepareLive = canAct && !item.done && rival && postCrownRivalPreparation?.canPrepare(rival);
          const action = !canAct || item.done ? null
            : item.kind === 'rival' && onPrepareRematch ? (
              <button type="button" className="x2-btn is-small is-quiet lw-after-btn" data-testid="lw-after-rival-action"
                onClick={event => onPrepareRematch(item.id.slice('rival:'.length), event.detail === 0)}>
                {t('Prepare Quick Result rematch', 'Подготовить реванш с быстрым результатом')}
              </button>
            )
            : item.kind === 'cup' && arenaOpen && onOpenArenaCup ? (
              <button type="button" className="x2-btn is-small is-quiet lw-after-btn" data-testid="lw-after-cup-action"
                onClick={click => onOpenArenaCup(item.id.slice('cup:'.length) as DeltaArenaEvent, click.detail === 0)}>
                {t('Open cup', 'К кубку')}
              </button>
            )
            : item.kind === 'tour' && arenaOpen && deltaTourUnlocked(state) && onOpenArenaTours ? (
              <button type="button" className="x2-btn is-small is-quiet lw-after-btn" data-testid="lw-after-tour-action"
                onClick={event => onOpenArenaTours(event.detail === 0)}>
                {t('Open tours', 'К турам')}
              </button>
            ) : null;
          return (
            <li key={item.id} data-kind={item.kind} data-done={item.done || undefined} data-testid="lw-after-item">
              <span className="lw-after-icon" aria-hidden="true">{item.done ? <Check size={15} /> : item.kind === 'rival' ? <Swords size={15} /> : <Flag size={15} />}</span>
              <span className="lw-after-copy">
                <strong>{item.title}</strong>
                <small>{item.detail}</small>
                {canPrepareLive && <button type="button" className="x2-btn is-small lw-after-btn" style={{minHeight:44}}
                  data-testid="lw-after-rival-live" onClick={event => postCrownRivalPreparation?.open(rival, event.detail === 0)}>
                  {t(`Prepare Live rematch vs ${rival}`, `Подготовка к Live-реваншу против ${rival}`)}
                </button>}
                {action}
              </span>
            </li>
          );
        })}
        {collection && (
          <li data-kind="collection" data-done={collection.owned >= collection.total || undefined} data-testid="lw-after-collection">
            <span className="lw-after-icon" aria-hidden="true">{collection.owned >= collection.total ? <Check size={15} /> : <Package size={15} />}</span>
            <span className="lw-after-copy">
              <strong>{t('Gear collection', 'Коллекция экипировки')}</strong>
              <small className="x2-num">{t(
                `${collection.owned}/${collection.total} items · ${collection.basic}/4 basic series`,
                `${collection.owned}/${collection.total} предм. · базовых серий: ${collection.basic}/4`,
              )}</small>
              {canAct && collectionOpen && (
                <button type="button" className="x2-btn is-small is-quiet lw-after-btn" data-testid="lw-after-collection-action"
                  onClick={event => onOpenCollection?.(event.detail === 0)}>
                  {t('Open gear collection', 'Открыть коллекцию экипировки')}
                </button>
              )}
            </span>
          </li>
        )}
      </AfterCrownList>
    </section>
  );
}

/** With a suggested objective the full goal list stays one tap away instead of competing with it. */
function AfterCrownList({ fold, summary, children }: { fold: boolean; summary: string; children: ReactNode }) {
  return fold
    ? <details data-testid="lw-after-all"><summary style={{ minHeight: 44 }}>{summary}</summary><ul>{children}</ul></details>
    : <ul>{children}</ul>;
}
