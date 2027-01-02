import { arenaCopy } from './alphaArenaLabels';
import { startHomeProgram } from '../v10c/development';
import { formatCashCents } from '../../core/economy/ledger';
import './eventBoard.css';
import './mentorResultRecognition.css';
import './resultRecognition.css';
import { resultRecognition } from './resultRecognition';
import { sportMasteryEnrolled } from './sportMastery';
import { MasteryGain, MasteryTrack } from './SportMasteryView';
import { NextHome } from './NextHome';
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { ArrowRight, BarChart3, BookOpen, CalendarDays, Check, ChevronDown, Coins, Crosshair, Dumbbell, Flame, Footprints, GraduationCap, HeartHandshake, House, Images, Lock, Medal, Play, Plus, RotateCcw, Shield, Shirt, Square, Star, Swords, Trophy, Users, Video, X, Zap, type LucideIcon } from 'lucide-react';
import type { MatchPlan } from '../../core/match/rallyTrace';
import type { PrimaryAxisId } from '../../core/types';
import { PARTNERS_CATALOG } from '../../content/catalogs/gameCatalog';
import { careerView, deedById, PROJECTS, type CupProgress } from '../careerReputation/model';
import { DUET_CLUB_EMBLEMS } from '../duetVisualExcellence/careerArt';
import { configOf, incCurve, sponsorCentsH, type IncOp, type IncState } from '../incrementalV02/state';
import { clubMentor } from '../livingWorld7/boardModel';
import { openClubRivals } from '../livingWorld7/LivingWorld';
import { ClubDraw } from './ClubDraw';
import { clubDraw, sinceLastTry } from './clubPairs';
import { recordedSets } from '../livingWorld7/worldModel';
import { useLongTerm } from '../longTerm/context';
import { around, duoLog, personalRanking, type RankedPerson } from '../longTerm/personalRank';
import { AXES, effortProgress } from '../v10c/development';
import { titleArt } from './titleStake';
import { DIVISION_WINS } from '../longTerm/rankedWorld';
import { tourCupArt } from '../visualWorld/visualWorldAssets';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import type { DeltaState } from '../w19/deltaEngine';
import { followGoal, type HorizonRoutes } from '../waveX2/CareerHorizonCard';
import type { HorizonGoal } from '../waveX2/careerHorizonPlan';
import { hasGoalProgress } from '../waveX2/goalProgress';
import { homeEvolution } from '../waveX2/HomeEvolution';
import { mobileRoomThumbnail } from '../waveX2/mobileRoomThumbnail';
import { venueName } from '../waveX2/waveX2Model';
import { useHeroFace } from '../heroLook/HeroFace';
import { X3PairArt } from '../waveX3/X3PairArt';
import { peakDrillsAllowed } from '../economyPilot/profileMarker';
import { PEAK_ROMAN, peakMastery } from '../peakMastery/peakMastery';
import type { LiveMatchRecord } from '../liveSettlement/record';
import { clubLayers, clubStyle, PROJECT_PLACE, projectArt } from './clubs';
import { partnerPortrait } from '../waveX2/PlaytestKit';
import { mentorNotice } from './mentorEye';
import { peopleOf } from './storyline';
import { Bracket, Chips, chipsOf, PersonArt } from './Visual';
import { AlbumPage } from './Album';
import { awardArt } from './careerArt';
import { CareerNumbers, NUMBERS_FROM } from './Numbers';
import type { RpgState } from '../../lib/legacies/progression';
import { ResultDeal, ResultVoice } from './OffCourt';
import { RivalStars } from './RivalBook';
import { CrownResult } from './CrownCard';
import { freshStars } from './rivalStars';
import { ClubsWon, GROUND_NAME } from './GroundStrip';
import { netTimeOf, type NetTime } from './netTime';
import { diagnosisAction, diagnosisOf, verifiedLossFactsOf, type MatchDiagnosis } from './matchDiagnosis';
import { pointLossLesson } from '../livePractice/liveMatchReadout';
import { pointFeedback, isDecisiveGlassReturn } from '../waveX3/playtestFeedback';
import { rivalTendency, seasonEventReadiness } from './matchupScout';
import { albumPage, pairPage } from './albumPage';
import { ambitionChoices, chosen, type Ambition, type CareerGoals } from './ambition';
import { sideRoad } from './roadGuide';
import { lessonNeeds, lessonStart, lessonWaits, runLost, tourHoldsLesson, readLoss, type Fix, type LossRead, type Need, type Setup } from './coach';
import { lessonById, LESSONS, nextLessons, type LessonLock, type Pair } from './lessons';
import { GrowthLine } from './GrowthNote';
import { growthOfSet } from './growthShot';
import { bestPlan, formValue, lessonsDone, pathGames, settledFact, trainingTransfer, type Transfer, type AmbitionId, type DrillChoice, type WorldBlock , type RivalMemory } from './model';
import { momentOf, type Moment } from './moments';
import { worldPlace } from './worldPlace';
import { CUP_CHAIN, seasonEvents, type SeasonEvent, type SeasonEventId, type SeasonSources } from './season';
import { queueSlots } from './queue';
import { CareerRoad, type RoadProps } from './CareerRoad';
import { Deck, type DeckCard } from './Deck';
import { Sheet, openSheet } from './Sheet';
import { AXIS_NAME, chronicle, drillGain, factText, PLAN_NAME, rankOf, rivalGap, rivalStory, ruCount, setDate, setLabel, spendPlan, titleName, tourPlan, type Entry, DIVISION_ROMAN } from './view';
import './careerWorld.css';
import './careerUx.css';
import './rarity.css';
import './portraitUx.css';
import './homeResultUx.css';
import './courtNoirCareer.css';
import { rivalShown } from './rivalIdentity';

type T = (en: string, ru: string) => string;
type Act = (op: IncOp) => unknown;
const dollars = (cents: number) => `$${Math.ceil(cents / 100).toLocaleString('en-US')}`;
const clock = (ms: number) => `${Math.floor(Math.ceil(ms / 1000) / 60)}:${String(Math.ceil(ms / 1000) % 60).padStart(2, '0')}`;
const AXIS_ICON: Readonly<Record<PrimaryAxisId, LucideIcon>> = { power: Dumbbell, agility: Footprints, control: Crosshair };
const PLAN_ICON: Readonly<Record<MatchPlan, LucideIcon>> = { balanced: Crosshair, net_pressure: Zap, patient_defense: Shield };
const part = (n: number): CSSProperties => ({ '--part': `${Math.round(Math.max(0, Math.min(1, n)) * 100)}%` }) as CSSProperties;

/** A new career first learns to play; planning cards join Home after these sets. */
const FIRST_SETS = 3;
/** Runs one saved command at a time and says so when it was refused. */
function useCommand(act: Act | undefined, t: T) {
  const [failed, setFailed] = useState(false);
  return { run: (op: IncOp) => { setFailed(false); void Promise.resolve(act?.(op)).then(ok => { if (ok === false) setFailed(true); }, () => setFailed(true)); },
    note: failed && <p role="status" className="x2-small">{t('Not saved. Try again.', 'Не сохранено. Попробуйте ещё раз.')}</p> };
}
function Fold({ id, icon, title, aside, open, children }: { id: string; icon: ReactNode; title: string; aside?: ReactNode; open?: boolean; children: ReactNode }) {
  return <details className="x2-card cw-fold" data-testid={id} open={open}>
    <summary>{icon}<strong role="heading" aria-level={2}>{title}</strong>{aside && <span className="cw-aside">{aside}</span>}<ChevronDown size={16} aria-hidden="true" /></summary>
    <div className="cw-body">{children}</div>
  </details>;
}
function Pips({ have, need, label }: { have: number; need: number; label: string }) {
  return <span className="cw-pips" role="img" aria-label={`${label}: ${have}/${need}`}>{Array.from({ length: need }, (_, i) => <i key={i} data-on={i < have || undefined} />)}</span>;
}
/** The object a title was won for: the club's own trophy, the Arena medal or a cup in its metal. */
export function TitleArt({ id }: { id: string }) {
  const src = titleArt(id);
  return src ? <img src={src} alt="" loading="lazy" decoding="async" /> : <Trophy strokeWidth={1.4} aria-hidden="true" />;
}

const LESSON_ICON: Readonly<Record<string, LucideIcon>> = { 'tide-1': Shield, 'tide-2': Swords, 'tide-3': RotateCcw, 'tide-4': Check, 'tide-5': Shield, 'tide-6': Trophy, 'slipstream-1': Users, 'slipstream-2': Users, 'slipstream-3': Footprints, 'slipstream-4': Footprints, 'slipstream-5': Users, 'slipstream-6': Swords,
  'kiln-1': Zap, 'kiln-2': Star, 'kiln-3': Dumbbell, 'kiln-4': Crosshair, 'kiln-5': Zap, 'kiln-6': Trophy, 'bedrock-1': Swords, 'bedrock-2': Crosshair, 'bedrock-3': Trophy, 'bedrock-4': Swords, 'bedrock-5': Trophy, 'bedrock-6': Star };
const LOCK: Readonly<Record<LessonLock, Pair>> = {
  done: ['Done', 'Пройден'], previous: ['After the previous lesson', 'После прошлого урока'],
  club: ['Opens with the club', 'Откроется вместе с клубом'], crown: ['Opens after the Crown', 'Откроется после Короны'],
  renown: ['Opens at reputation rank 3', 'Откроется на 3-м ранге репутации'], career: ['Meet more pairs and partners', 'Познакомьтесь с другими парами и партнёрами'],
};
const NEED_ICON: Readonly<Record<Need['id'], LucideIcon>> = { plan: Shield, side: Footprints, partner: Users, drill: Dumbbell, rival: Swords, stage: Trophy, live: Play };
/** What the chosen lesson needs before the set. A tap sets that one thing; a tick means it is set. */
function NeedList({ needs, onFix, disabled, ru }: { needs: readonly Need[]; onFix?: (fix: Fix, keyboard: boolean) => void; disabled?: boolean; ru: boolean }) {
  if (!needs.length) return null;
  return <ul className="cw-needs" data-testid="cw-needs">{needs.map(n => { const Icon = n.id === 'plan' && n.plan ? PLAN_ICON[n.plan] : NEED_ICON[n.id], body = <><Icon size={15} aria-hidden="true" /><span>{n.label[ru ? 1 : 0]}</span>{n.ok ? <Check size={15} strokeWidth={3} aria-label={ru ? 'Готово' : 'Set'} /> : n.wait ? <small>{ru ? 'идёт' : 'running'}</small> : null}</>;
    return <li key={n.id} data-ok={n.ok || undefined}>{n.fix && onFix && !n.ok ? <button type="button" data-testid={`cw-need-${n.id}`} disabled={disabled} onClick={e => onFix(n.fix!, e.detail === 0)}>{body}</button> : <span data-testid={`cw-need-${n.id}`}>{body}</span>}</li>; })}</ul>;
}
/** Four mentors in their own clubs. Tapping one shows the single thing they ask for next. */
export function MentorBoard({ notebook=false, first, state, inc, act, disabled, onPrepare, t, ru }: { notebook?:boolean; /** Shown first unless a lesson is under way. */ first?: number; state: DeltaState; inc: IncState | undefined; act?: Act; disabled: boolean; /** Opens Matchday with the lesson's setup in place. It never starts a match. */ onPrepare?: (needs: readonly Need[], keyboard: boolean) => void; t: T; ru: boolean }) {
  const { run, note } = useCommand(act, t), world = inc?.world, funded = inc?.career?.projects ?? 0;
  const active = world?.active && lessonById(world.active.id), next = world ? nextLessons(state, world, rankOf(inc)) : [];
  const [picked, pick] = useState<number>();
  if (!world) return null;
  const shown = picked ?? active?.mentor ?? (first !== undefined && next.some(n => n.lesson.mentor === first && !n.lock) ? first : undefined) ?? next.find(n => !n.lock)?.lesson.mentor ?? 0;
  const l = (p: Pair) => p[ru ? 1 : 0], busy = disabled || !act || Boolean(state.draft), row = next.find(n => n.lesson.mentor === shown), mine = Boolean(row && active?.id === row.lesson.id);
  const Icon = row ? LESSON_ICON[row.lesson.id]! : Check, notice = mentorNotice(world, shown);
  const needs = mine && row && !row.lock ? lessonNeeds(row.lesson.id, state, world) : [], start = lessonStart(needs);
  if (notebook && !ru) {
    const coach=clubMentor(shown,false)!, completed=lessonsDone(world,shown);
    return <section className="cn-mentor-panel" data-testid="cw-mentors">
      <div className="cn-mentor-focus" data-testid="cn-mentor-focus">
        <header style={{backgroundImage:`linear-gradient(90deg,rgba(10,24,30,.2),rgba(10,24,30,.9)), ${clubLayers(shown,funded)}`}}>
          <img src={coach.face.src} alt="" width={96} height={96} decoding="async"/>
          <span><small>{coach.school}</small><strong>{coach.face.name}</strong><small>{completed}/6 lessons complete</small><span className="cn-mentor-steps" role="img" aria-label={`${completed} of 6 lessons completed`}>{LESSONS.filter(l=>l.mentor===shown).map(l=>{const earned=world.lessons.some(([id])=>id===l.id);return <i key={l.id} data-lesson-step={l.step} data-lesson-earned={earned||undefined} data-lesson-current={row?.lesson.id===l.id&&!row.lock||undefined}>{earned?<Check size={13} aria-hidden="true"/>:l.step}</i>;})}</span></span>
        </header>
        <div className="cn-mentor-lesson" data-testid="cw-lesson" data-active={mine||undefined}>
          <small>{mine?'Active lesson':row?`Lesson ${row.lesson.step} of 6`:'School completed'}</small>
          <h3><Icon size={22} aria-hidden="true"/>{row?row.lesson.title[0]:'All six lessons done'}</h3>
          {row&&<p>{row.lesson.task[0]}</p>}
          {row&&!row.lock&&<div className="cn-chapter-progress"><progress max={row.lesson.need} value={mine?world.active!.marks.length:0} aria-label="Lesson progress"/><span>{mine?world.active!.marks.length:0}/{row.lesson.need}</span></div>}
          {row?.lock&&<p className="cn-mentor-lock"><Lock size={16} aria-hidden="true"/>{arenaCopy(LOCK[row.lock][0])}</p>}
          {row&&!row.lock&&!mine&&<><button type="button" className="x2-cta is-block" data-testid={`cw-lesson-${row.lesson.id}`} disabled={busy} onClick={()=>run({op:'world-lesson',id:row.lesson.id})}>Take lesson</button></>}
          {mine&&row&&!row.lock&&<><NeedList needs={needs} ru={false}/><button type="button" className="x2-cta is-block" data-testid="cw-lesson-go" disabled={busy||start.kind==='wait'||(start.kind==='match'&&!onPrepare)} onClick={e=>start.kind==='drill'?run({op:'world-drill',drill:[start.axis,0]}):onPrepare?.(needs,e.detail===0)}>{start.kind==='drill'?'Start drill · 1 min':start.kind==='wait'?'Drill running':'Prepare the set'}</button><button type="button" className="x2-btn is-quiet" data-testid={`cw-lesson-${row.lesson.id}`} disabled={busy} onClick={()=>run({op:'world-lesson',id:null})}>Leave lesson</button></>}
          {notice&&<blockquote className="cn-mentor-note" data-testid="cw-mentor-eye">{notice}</blockquote>}
          {note}
        </div>
      </div>
      <small className="cn-mentor-sub">Mentors · {world.lessons.length}/{LESSONS.length} lessons complete</small>
      <div className="cn-mentor-choices">{[0,1,2,3].map(m=>{const teacher=clubMentor(m,false)!,closed=m>state.cleared;return <button key={m} type="button" data-testid={`cw-mentor-${m}`} data-active={active?.mentor===m||undefined} aria-pressed={shown===m} disabled={closed} onClick={()=>pick(m)}>{closed?<Lock size={25} aria-hidden="true"/>:<img src={teacher.face.src} alt="" width={46} height={46} decoding="async"/>}<span><strong>{closed?`Club ${m+1}`:teacher.face.name}</strong><small>{closed?'Locked':active?.mentor===m?'Active lesson':`${lessonsDone(world,m)}/6 lessons`}</small></span></button>;})}</div>
    </section>;
  }
  return <Fold id="cw-mentors" open icon={<GraduationCap size={20} aria-hidden="true" />} title={t('Mentors', 'Наставники')} aside={`${world.lessons.length}/${LESSONS.length}`}>
    <div className="cw-mentors">{[0, 1, 2, 3].map(m => { const mentor = clubMentor(m, ru)!, closed = m > state.cleared, done = lessonsDone(world, m); return <button key={m} type="button" data-testid={`cw-mentor-${m}`} data-active={active?.mentor === m || undefined} aria-pressed={shown === m} disabled={closed}
      style={{ backgroundImage: `linear-gradient(180deg, rgba(8, 18, 30, .1), rgba(8, 18, 30, .88)), ${clubLayers(m, funded)}` }} onClick={() => pick(m)}>
      {closed ? <Lock size={26} aria-label={l(LOCK.club)} /> : <img className="cw-face" src={mentor.face.src} alt="" width={72} height={72} decoding="async" />}
      <strong>{mentor.face.name}</strong><Pips have={done} need={6} label={t('Lessons', 'Уроки')} /></button>; })}</div>
    {notice && <blockquote className="cw-mentor-eye" data-testid="cw-mentor-eye">{notice}</blockquote>}
    <div className="cw-lesson" data-testid="cw-lesson" data-active={mine || undefined}>
      <Icon size={30} strokeWidth={1.6} aria-hidden="true" />
      <div><strong>{row ? l(row.lesson.title) : t('All six lessons done', 'Все шесть уроков пройдены')}</strong>{row && <p>{l(row.lesson.task)}</p>}
        {mine && row!.lesson.need > 1 && <Pips have={world.active!.marks.length} need={row!.lesson.need} label={t('Lesson progress', 'Ход урока')} />}
        {row?.lock && <small><Lock size={13} aria-hidden="true" /> {ru?l(LOCK[row.lock]):arenaCopy(LOCK[row.lock][0])}</small>}</div>
      {row && !row.lock && <button type="button" className={`x2-btn is-small${mine ? ' is-quiet' : ' is-gold'}`} disabled={busy} data-testid={`cw-lesson-${row.lesson.id}`} aria-label={mine ? t('Leave lesson', 'Отложить урок') : `${t('Take lesson', 'Взять урок')}: ${l(row.lesson.title)}`}
        onClick={() => run({ op: 'world-lesson', id: mine ? null : row.lesson.id })}>{mine ? <X size={18} aria-hidden="true" /> : t('Take', 'Взять')}</button>}
      {mine && row && !row.lock && <div className="cw-lesson-next"><NeedList needs={needs} ru={ru} />
        <button type="button" className="x2-btn is-gold cw-wide" data-testid="cw-lesson-go" disabled={busy || start.kind === 'wait' || (start.kind === 'match' && !onPrepare)}
          onClick={e => start.kind === 'drill' ? run({ op: 'world-drill', drill: [start.axis, 0] }) : onPrepare?.(needs, e.detail === 0)}>
          {start.kind === 'match' ? <Swords size={17} aria-hidden="true" /> : <Dumbbell size={17} aria-hidden="true" />}{start.kind === 'drill' ? t('Start drill · 1 min', 'Начать тренировку · 1 мин') : start.kind === 'wait' ? t('Drill running', 'Тренировка идёт') : t('Prepare the set', 'Подготовить сет')}</button></div>}
    </div>
    {note}
  </Fold>;
}

const EVENT: Readonly<Record<string, Pair>> = { league: ['League', 'Лига'], open: ['Open', 'Открытый'], regional: ['Region', 'Регион'], national: ['Nation', 'Страна'], world: ['World', 'Мир'],
  'Indoor Major': ['Indoor Major', 'Мэйджор в зале'], 'Outdoor Major': ['Outdoor Major', 'Мэйджор под небом'], 'Glass Court Major': ['Glass Major', 'Стеклянный мэйджор'], 'Finals Major': ['Finals Major', 'Финальный мэйджор'] };
/** What a goal is about, as a picture: a pair, a room, a club, a cup, an attribute or a piece of gear. */
function GoalArt({ goal, career, state, inc, ru }: { goal: HorizonGoal; career?: CareerGoals; state: DeltaState; inc: IncState; ru: boolean }) {
  if (goal.mine && career?.mine) return <AmbitionArt id={career.mine.id} goal={goal} state={state} inc={inc} ru={ru} />;
  const rival = goal.veteran?.rival ?? (goal.choice && 'name' in goal.choice ? goal.choice.name : undefined), event = goal.choice && 'event' in goal.choice ? String(goal.choice.event) : undefined;
  if (rival) return <X3PairArt name={rival} />;
  if (goal.id.startsWith('deed-')) return <DeedArt id={goal.id.slice(5)} count={false} />;
  if (/^(next-home|legacy-wing|wing-)/.test(goal.id)) return <AmbitionArt id="home" goal={goal} state={state} inc={inc} ru={ru} />;
  if (goal.id.startsWith('project-')) return <AmbitionArt id="project" goal={goal} state={state} inc={inc} ru={ru} />;
  const axis = AXES.find(a => goal.id.includes(a));
  if (axis) return <AmbitionArt id={`skill-${axis}`} goal={goal} state={state} inc={inc} ru={ru} />;
  if (goal.route === 'gear') return <img src="/assets/career-art/awards/collection.webp" alt="" width={44} height={44} loading="lazy" decoding="async" />;
  if (goal.route === 'partner') return <AmbitionArt id="partner" goal={goal} state={state} inc={inc} ru={ru} />;
  return <TitleArt id={event ? `medal-${event}` : state.cleared < FRONTIERS.length ? `club-${state.cleared}` : goalTitle(goal, state)} />;
}
/** The count sits on the picture, so the title does not repeat it. */
const COUNT = / \((\d+\/\d+)\)$/;
const countOf = (goal: HorizonGoal, ru: boolean) => goal.title[ru ? 1 : 0].match(COUNT)?.[1];
const shortTitle = (goal: HorizonGoal, ru: boolean) => goal.title[ru ? 1 : 0].replace(COUNT, '');
/** Home: the goal that matters now as one large button, the others as pictures one swipe away. */
export function HomeGoals({ noir = false, career, state, inc, routes, disabled = false, canChoosePersonalGoal = false, t, ru }: { noir?: boolean; canChoosePersonalGoal?: boolean; career: CareerGoals; state: DeltaState; inc: IncState; routes: HorizonRoutes; disabled?: boolean; t: T; ru: boolean }) {
  const [next, ...rest] = career.goals, may = (g: HorizonGoal) => !disabled && Boolean(g.panel ? routes.panel : g.veteran ? routes.veteran : g.choice ? routes.choose : routes[g.route]);
  if (!next) return null;
  const tile = (g: HorizonGoal, big: boolean) => {
    const axis=AXES.find(a=>g.id.includes(a));
    const kind=g.mine&&career.mine?.id?career.mine.id:axis?`skill-${axis}`:g.route==='gear'?'collection':undefined;
    return <button type="button" className={big ? 'cw-goal-big' : 'cw-goal-tile'} data-testid={`career-horizon-go-${g.id}`} disabled={!may(g)} onClick={e => followGoal(g, routes, e.detail === 0)}>
      <span className="cw-goal-art" data-ambition-kind={noir&&(kind?.startsWith('skill-')||kind==='collection')?kind:undefined}><GoalArt goal={g} career={career} state={state} inc={inc} ru={ru} />{countOf(g, ru) && <em className="x2-num">{countOf(g, ru)}</em>}</span>
      <span className="cw-goal-text">{big && (g.mine ? <small className="cw-mine"><Star size={13} fill="currentColor" aria-hidden="true" />{t('My goal', 'Моя цель')}</small> : noir && <small className="cn-home-goal-kicker">Next goal</small>)}<strong>{shortTitle(g, ru)}</strong>{big && <Chips text={g.brings} ru={ru} named={noir} />}{hasGoalProgress(g) && <span className="cw-bar" style={part(amount(g))} aria-hidden="true"><i /></span>}</span>
      {!big && noir && !ru && <small className="cn-home-other-route">{may(g)?goalActionLabel(g):"View only"}{may(g)&&<ArrowRight size={14} aria-hidden="true" />}</small>}
      {big && (noir ? <span className="cn-home-goal-route">{may(g)?goalActionLabel(g):'View only'}{may(g)&&<ArrowRight size={18} aria-hidden="true"/>}</span> : <Play size={20} fill="currentColor" aria-hidden="true" />)}</button>;
  };
  const shelf = <ul className="cw-goal-shelf" data-testid="career-horizon-more" aria-label={t('More goals', 'Другие цели')}>{rest.slice(0, 7).map(g => <li key={g.id}>{tile(g, false)}</li>)}</ul>;
  return <section className="x2-card cw-goals" data-noir={noir||undefined} data-testid="career-horizon" aria-label={t('Career goals', 'Цели карьеры')}>
    <div data-testid="career-horizon-next">{tile(next, true)}</div>
    {noir && !ru && canChoosePersonalGoal && inc.world && state.matchSeq >= FIRST_SETS && !disabled && routes.career && <button type="button" className="x2-btn is-quiet cn-home-choose-goal" data-testid="cn-home-choose-goal" onClick={e=>routes.career?.(e.detail === 0)}>Choose my goal in Career <ArrowRight size={16} aria-hidden="true" /></button>}
    {rest.length > 0 && (noir ? <details className="cn-home-fold" data-testid="cn-home-other-goals"><summary>Other goals <span>{Math.min(7, rest.length)}</span></summary>{shelf}</details> : shelf)}
  </section>;
}
/** The top of Career: the road of four clubs and the one goal that matters now, with the pair or the object it is about. */
/** The club as it stands, with the next project drawn faintly in its place until it is paid for. */
function ProjectPicture({ number, done = false }: { number: number; done?: boolean }) {
  return <span className="cw-club" data-done={done || undefined} style={clubStyle(PROJECT_PLACE[number - 1]!, number - 1)}><i style={{ backgroundImage: `url("${projectArt(number)}")` }} /></span>;
}
const gymSpriteStage = (inc: IncState | undefined, track: string) => {
  const lvl = inc && (track === 'power' || track === 'agility' || track === 'control' || track === 'endurance') ? inc.local[track] + inc.tier * 25 : 0;
  return lvl >= 100 ? 3 : lvl >= 50 ? 2 : lvl >= 10 ? 1 : 0;
};
const AMBITION_ICON: Readonly<Record<string, LucideIcon>> = { 'skill-power': Dumbbell, 'skill-agility': Footprints, 'skill-control': Crosshair, collection: Medal };
/** The picture an ambition is about: the pair, the partner, the next room, the club stage or the cup itself. */
function AmbitionArt({ id, goal, state, inc, ru }: { id: AmbitionId; goal: HorizonGoal; state: DeltaState; inc: IncState; ru: boolean }) {
  if (id.startsWith('rival:')) return <X3PairArt name={id.slice(6)} />;
  if (id === 'partner') { const src = partnerPortrait(state.athlete.selectedPartnerId, true); return src ? <img className="cw-face" src={src} alt="" width={64} height={64} decoding="async" /> : <Users aria-hidden="true" />; }
  if (id === 'home' || id === 'project') {
    const funded = inc.career?.projects ?? 0;
    if (id === 'project') return <ProjectPicture number={Math.min(funded + 1, PROJECTS.length)} />;
    const home = homeEvolution(Math.min(inc.tier + 1, configOf(inc).maxTiers - 1), configOf(inc).maxTiers, ru, true), src = home && (mobileRoomThumbnail(home.plate.src) ?? home.plate.src);
    return <span className="cw-thumb" style={src ? { backgroundImage: `url("${src}")` } : undefined} />;
  }
  if (id.startsWith('cup:')) return <TitleArt id={`cup-${id.slice(4)}`} />;
  if (id === 'sport') return <TitleArt id={goalTitle(goal, state)} />;
  if (id === 'collection') return <img src="/assets/career-art/awards/collection.webp" alt="" width={44} height={44} loading="lazy" decoding="async" />;
  if (id.startsWith('skill-')) {
    const axis = id.slice(6);
    if (axis === 'power' || axis === 'agility' || axis === 'control') {
      return <img src={`/assets/career-art/gym/${axis}-${gymSpriteStage(inc, axis)}.webp`} alt="" width={44} height={44} loading="lazy" decoding="async" />;
    }
  }
  const Icon = AMBITION_ICON[id] ?? Star;
  return <Icon size={44} strokeWidth={1.5} aria-hidden="true" />;
}
/** The trophy a sporting goal is played for. */
function goalTitle(goal: HorizonGoal, state: DeltaState): string {
  const event = goal.choice && 'event' in goal.choice ? String(goal.choice.event) : /(glass|overhead|precision)/.exec(goal.id)?.[1], cup = /(?:cup|crown)-(open|regional|national|world)/.exec(goal.id)?.[1];
  const league = /^(?:resume-)?(league-[123])$/.exec(goal.id)?.[1];
  return league ? league : event ? `medal-${event}` : cup ? `cup-${cup}` : state.cleared < FRONTIERS.length ? `club-${state.cleared}` : 'cup-open';
}
const amount = (goal: HorizonGoal) => { const from = goal.from ?? 0; return (goal.have - from) / Math.max(1, goal.need - from); };
/** Choose what this career is for. Every tile is a goal that is open today; changing it costs nothing. */
export function AmbitionPicker({ notebook=false, next, career, state, inc, act, onDone, disabled, t, ru }: { notebook?:boolean; next?: HorizonGoal; career: CareerGoals; state: DeltaState; inc: IncState; act?: Act; onDone: () => void; disabled: boolean; t: T; ru: boolean }) {
  const { run, note } = useCommand(act, t), list = career.sources ? ambitionChoices(career.sources) : [], mine = chosen(inc);
  const [saving,setSaving]=useState(false),[failed,setFailed]=useState(false),lock=useRef(false);
  const commit=async(id:AmbitionId|null)=>{
    if(!act||disabled||lock.current)return;
    if(id===mine){onDone();return;}
    lock.current=true;setSaving(true);setFailed(false);
    try { if(await act({op:'world-ambition',id})===false){setFailed(true);return;}onDone(); }
    catch {setFailed(true);} finally {lock.current=false;setSaving(false);}
  };
  if(notebook) {
    // This is a presentation of the existing road, not a new goal-selection rule.
    // Highlight a choice only if its exact open step is the current one. A shared
    // step (such as a title that also opens a club project) is not enough to guess.
    const current=next??career.goals[0],selected=list.find(a=>a.id===mine);
    const matches=current?list.filter(a=>a.goal&&a.goal.id===current.id&&a.goal.route===current.route&&a.goal.have===current.have&&a.goal.need===current.need&&a.goal.title[0]===current.title[0]&&JSON.stringify(a.goal.choice)===JSON.stringify(current.choice)&&JSON.stringify(a.goal.veteran)===JSON.stringify(current.veteran)&&a.goal.tier===current.tier&&a.goal.panel===current.panel):[];
    const exact=matches.filter(a=>a.goal?.brings?.[0]===current?.brings?.[0]);
    const suggested=!mine?(matches.length===1?matches[0]:exact.length===1?exact[0]:undefined):undefined;
    const focus=selected??suggested, other=list.filter(a=>a!==focus), unavailable=disabled||saving||!act;
    // Present distinct remaining directions without changing their authoritative order or availability.
    const groups=new Set<string>(), quick=other.filter(a=>{const group=a.id.startsWith('skill-')?'skill':a.id;if(groups.has(group))return false;groups.add(group);return true;}).slice(0,3);
    const remaining=other.filter(a=>!quick.includes(a));
    const art=(a:Ambition)=><i data-ambition-kind={a.id.startsWith('skill-')||a.id==='collection'?a.id:undefined}><AmbitionArt id={a.id} goal={a.goal!} state={state} inc={inc} ru={ru}/></i>;
    const progress=(g:HorizonGoal)=>hasGoalProgress(g)&&g.have<g.need?<span className="cw-bar" style={part(amount(g))} aria-hidden="true"><i /></span>:null;
    const row=(a:Ambition)=> <li key={a.id}><button type="button" data-testid={`cw-ambition-${a.id}`} disabled={unavailable} aria-pressed={mine===a.id} onClick={()=>void commit(a.id)}>{art(a)}<span><strong>{a.name[0]}</strong><small>{a.goal!.title[0]}</small></span>{mine===a.id?<Check size={19} aria-hidden="true"/>:<ChevronDown size={15} style={{transform:'rotate(-90deg)'}} aria-hidden="true"/>}</button></li>;
    return <div className="cn-goal-list" data-testid="cn-ambitions">
      {focus?<section className="cn-goal-focus" data-testid="cn-goal-focus" data-spotlight={selected?'chosen':'suggested'}>
        <small>{selected?'Your goal':'Next on your road'}</small>
        <div className="cn-goal-focus-body">{art(focus)}<span><strong>{focus.goal!.title[0]}</strong>{!focus.goal!.title[0].startsWith(focus.name[0])&&<small>{focus.name[0]}</small>}{progress(focus.goal!)}</span></div>
        <button className={selected?'x2-btn is-quiet':'x2-cta is-block'} type="button" data-testid={`cw-ambition-${focus.id}`} disabled={unavailable} aria-pressed={mine===focus.id} onClick={()=>void commit(focus.id)}>{selected?<><Check size={17} aria-hidden="true"/> Current goal</>:'Set this goal'}</button>
      </section>:career.mine&&!career.mine.goal?<section className="cn-goal-focus" data-testid="cn-goal-focus" data-spotlight="reached"><small>Goal reached</small><strong>{career.mine.name[0]}</strong></section>:current?<section className="cn-goal-focus" data-testid="cn-goal-focus" data-spotlight="step">
        <small>Next on your road</small><div className="cn-goal-focus-body"><i><GoalArt goal={current} state={state} inc={inc} career={career} ru={ru}/></i><span><strong>{current.title[0]}</strong>{progress(current)}</span></div>
      </section>:null}
      {quick.length>0&&<section data-testid="cn-available-goals" className="cn-available-goals"><h3>{mine?'Change direction':'Choose a direction'}</h3><ul>{quick.map(row)}</ul></section>}
      {remaining.length>0&&<details data-testid="cn-other-goals" className="cn-goal-options"><summary>All other goals <span className="x2-num">{remaining.length}</span></summary><ul>{remaining.map(row)}</ul></details>}
      {mine&&<button type="button" className="x2-btn is-quiet cw-wide" data-testid="cw-ambition-clear" disabled={unavailable} onClick={()=>void commit(null)}>Clear personal goal</button>}
      {failed&&<p role="status">Not saved. Try again.</p>}
    </div>;
  }
  return <div className="cw-ambitions" data-testid="cw-ambitions">
    <ul>{list.map(a => <li key={a.id}><button type="button" data-testid={`cw-ambition-${a.id}`} aria-pressed={mine === a.id} disabled={disabled || !act} onClick={() => { if (mine !== a.id) run({ op: 'world-ambition', id: a.id }); onDone(); }}>
      <span className="cw-ambition-art"><AmbitionArt id={a.id} goal={a.goal!} state={state} inc={inc} ru={ru} /></span><strong>{a.name[ru ? 1 : 0]}</strong>
      <span className="cw-bar" style={part(amount(a.goal!))} aria-hidden="true"><i /></span></button></li>)}</ul>
    {mine && <button type="button" className="x2-btn is-quiet cw-wide" data-testid="cw-ambition-clear" disabled={disabled || !act} onClick={() => { run({ op: 'world-ambition', id: null }); onDone(); }}>{t('No goal of my own', 'Без своей цели')}</button>}
    {note}</div>;
}
/** Result: where the player's own goal stands after this set, and the way to its next step. */
export function ResultAmbition({ career, onGo, busy, ru }: { career?: CareerGoals; onGo?: (goal: HorizonGoal, keyboard: boolean) => void; busy?: boolean; ru: boolean }) {
  const mine = career?.mine, primary=career?.goals[0], goal = !ru&&primary?.id.startsWith('resume-')?primary:mine?.goal;
  if (!mine) return null;
  const l = (p: Pair) => p[ru ? 1 : 0];
  if (!goal) return <p className="cw-ambition-line" data-testid="cw-result-ambition" data-done><Check size={20} strokeWidth={3} aria-hidden="true" /><strong>{l(mine.name)}</strong><span>{ru ? 'Цель достигнута' : 'Goal reached'}</span></p>;
  return <button type="button" className="cw-ambition-line" data-testid="cw-result-ambition" disabled={busy || !onGo} onClick={e => onGo?.(goal, e.detail === 0)}><Star size={20} fill="currentColor" aria-hidden="true" /><strong>{l(goal.title)}</strong><Play size={16} aria-hidden="true" /><span className="cw-bar" style={part(amount(goal))} aria-hidden="true"><i /></span></button>;
}
/** After the last club: four cups up to the World Cup, then the three divisions of the World League. */
export function WorldRoad({ cups, t, ru }: { cups: CupProgress; t: T; ru: boolean }) {
  const at = cups.division?.div ?? 3, open = Boolean(cups.division?.open);
  const ids = [...CUP_CHAIN.map(c => `cup-${c}`), 'league-3', 'league-2', 'league-1'], won = [...CUP_CHAIN.map(c => Boolean(cups.titles[c])), ...([3, 2, 1] as const).map(div => open && at < div)], now = won.indexOf(false);
  const name = (i: number) => titleName(ids[i]!)[ru ? 1 : 0];
  return <ol className="cw-road cw-road-world" data-testid="cw-world-road" aria-label={`Road to the top of the world: ${won.filter(Boolean).length} of ${won.length}`}>
    {won.map((done, i) => <li key={i} data-state={done ? 'won' : i === now ? 'now' : undefined} data-last={i === won.length - 1 || undefined}><span role="img" title={name(i)} aria-label={`${name(i)}${done ? t(', won', ', есть победа') : ''}`}>
      <TitleArt id={ids[i]!} />{done && <Check size={13} strokeWidth={3} aria-hidden="true" />}</span></li>)}</ol>;
}
/** Describe the actual destination; followGoal never starts a set or buys anything. */
function goalActionLabel(next: HorizonGoal): string {
  if (next.earnedCase) return 'Open case';
  if (next.arena) return next.arena === 'resume' ? 'Continue Arena' : 'Open Arena';
  if (next.gearSlot) return 'Check gear';
  if (next.panel) return next.panel === 'drill' ? 'Training' : 'Home gym';
  if (next.id.startsWith('resume-')) return 'Continue event';
  if (next.choice?.kind === 'title') return 'Prepare title set';
  if (next.veteran || next.choice) return 'Matchday';
  if (next.route === 'cup') return 'Open tournament';
  if (next.route === 'match') return 'Matchday';
  if (next.route === 'athlete') return 'Training';
  if (next.route === 'gear') return 'Check gear';
  if (next.route === 'partner') return 'Check partner';
  if (next.route === 'home') return 'Home gym';
  return 'Career';
}
/** The road to the club title: the draw shows the same step with the pairs in it. */
export const clubStep = (g: HorizonGoal) => !g.mine && (g.id === 'club-title' || g.id === 'first-win');
export function CareerGoal({ side, onSide, draw, showRoad = true, worldJourney, courtNoir = false, onResume, state, inc, act, career, disabled = false, next, onNext, t, ru }: { /** A second lawful set beside the next one. */ side?: HorizonGoal; onSide?: (goal: HorizonGoal, keyboard: boolean) => void; /** The club draw. It stands for the club goal and its button; a goal the player has chosen keeps its own card above it. */ draw?: ReactNode; showRoad?: boolean; worldJourney?: ReactNode; courtNoir?: boolean; onResume?: (keyboard: boolean) => void; state: DeltaState; inc?: IncState; act?: Act; career?: CareerGoals; disabled?: boolean; next?: HorizonGoal; onNext?: (keyboard: boolean) => void; t: T; ru: boolean }) {
  const sheet=useRef<HTMLDialogElement>(null), notebook=courtNoir && !ru;
  const [open, setOpen] = useState(false), mine = career?.mine, may = Boolean(inc?.world && act && state.matchSeq >= FIRST_SETS);
  useEffect(() => {
    if (!notebook || !open) return;
    const dialog=sheet.current, closed=()=>setOpen(false);
    dialog?.addEventListener('close',closed);
    return ()=>dialog?.removeEventListener('close',closed);
  },[notebook,open]);
  const l = (p: Pair) => p[ru ? 1 : 0], from = next?.from ?? 0, rival = next && (next.pair ?? next.veteran?.rival ?? (next.choice && 'name' in next.choice ? next.choice.name : undefined));
  const club = Math.min(state.cleared, FRONTIERS.length - 1), cups = state.cleared >= FRONTIERS.length ? career?.sources?.cups : undefined, drawn = Boolean(draw && next && clubStep(next));
  const otherName = side?.veteran?.rival ?? (side?.choice && 'name' in side.choice ? side.choice.name : undefined);
  const other = Boolean(otherName) && !drawn && !state.draft && !state.tour?.active;
  return <section className="x2-card cw-goal" data-testid="wx-career-now" style={{ '--stage': clubLayers(club, inc?.career?.projects ?? 0) } as CSSProperties} aria-label={t('Career goal', 'Цель карьеры')}>
{showRoad&&(cups ? worldJourney??<WorldRoad cups={cups} t={t} ru={ru} /> : <ol className="cw-road" aria-label={t(`Club titles: ${state.cleared}/${FRONTIERS.length}`, `Титулы клубов: ${state.cleared}/${FRONTIERS.length}`)}>{FRONTIERS.map((f, i) => <li key={f.id} data-state={i < state.cleared ? 'won' : i === state.cleared ? 'now' : undefined}>
      <button type="button" disabled={i > state.cleared} title={venueName(f.name, ru)} aria-label={`${venueName(f.name, ru)}${i < state.cleared ? t(', title won', ', титул взят') : ''}`} onClick={e => openClubRivals(i, e.detail === 0)}>
        {i > state.cleared ? <Lock size={18} aria-hidden="true" /> : <img src={DUET_CLUB_EMBLEMS[i]} alt="" width={44} height={44} decoding="async" />}{i < state.cleared && <Check size={13} strokeWidth={3} aria-hidden="true" />}</button></li>)}</ol>)}
    {cups && <WorldPlaceLine state={state} inc={inc} cups={cups} />}
    {drawn && draw}
    {next && !drawn && <div className="cw-goal-now">
      {rival && !next.mine ? <X3PairArt name={rival} eager /> : <span className="cw-goal-art">{inc ? <GoalArt goal={next} career={career} state={state} inc={inc} ru={ru} /> : <TitleArt id={goalTitle(next, state)} />}{countOf(next, ru) && <em className="x2-num">{countOf(next, ru)}</em>}</span>}
      <div>{next.mine && <small className="cw-mine"><Star size={13} fill="currentColor" aria-hidden="true" />{t('My goal', 'Моя цель')}</small>}<strong>{shortTitle(next, ru)}</strong><Chips text={next.brings} ru={ru} />
        {hasGoalProgress(next) && <span className="cw-bar" style={part((next.have - from) / Math.max(1, next.need - from))} aria-hidden="true"><i /></span>}</div>
    </div>}
    {/* A ranked event cannot be entered during an Arena tour; the tour's own button stands above. */}
    {next && !drawn && !state.draft && !(next.route === 'cup' && state.tour?.active) && <button type="button" className="x2-cta is-block lc-play" data-testid="cw-goal-go" disabled={!onNext} onClick={e => onNext?.(e.detail === 0)}><Play size={18} aria-hidden="true" />{courtNoir && !ru ? goalActionLabel(next) : !ru&&next.id.startsWith('resume-')?'Continue event':t('Go', 'Вперёд')}</button>}
    {draw && !drawn && draw}
    {onResume && (state.draft || !next || next.route === 'cup' && !next.id.startsWith('resume-')) && <button type="button" className="x2-cta is-block lc-play" data-testid="cw-goal-resume" disabled={disabled} onClick={e => onResume(e.detail === 0)}><Play size={18} aria-hidden="true" />{t('To the match', 'К матчу')}</button>}
    {mine && !mine.goal && <p className="cw-ambition-line" data-testid="cw-ambition-done" data-done><Check size={20} strokeWidth={3} aria-hidden="true" /><strong>{l(mine.name)}</strong><span>{t('Goal reached', 'Цель достигнута')}</span></p>}
    {other && <button type="button" className="cw-side-road" data-testid="cw-side-road" aria-label={`Or play ${otherName}. ${side!.brings?.[0] ?? ''}`} disabled={disabled || !onSide} onClick={e => onSide?.(side!, e.detail === 0)}>
      <span><small>Or play</small><strong>{otherName}</strong></span><ArrowRight size={16} aria-hidden="true" /></button>}
    {may && <button type="button" className="x2-btn is-quiet cw-wide" data-testid="cw-ambition-open" aria-expanded={notebook?undefined:open} aria-haspopup={notebook?'dialog':undefined} disabled={disabled} onClick={() => {if(notebook){setOpen(true);openSheet(sheet.current);}else setOpen(!open);}}>{mine?.goal ? t('Change my goal', 'Сменить цель') : t('Choose my goal', 'Выбрать свою цель')}<ChevronDown size={16} aria-hidden="true" /></button>}
    {notebook && may && inc && career && <Sheet id="cn-personal-goals" ref={sheet} title="My goal">{open&&<AmbitionPicker notebook next={next} career={career} state={state} inc={inc} act={act} onDone={()=>sheet.current?.close()} disabled={disabled} t={t} ru={ru}/>}</Sheet>}
    {!notebook && open && may && inc && career && <AmbitionPicker career={career} state={state} inc={inc} act={act} onDone={() => setOpen(false)} disabled={disabled} t={t} ru={ru} />}
  </section>;
}

/** Everything a career rarely needs, folded once. It opens itself when a control elsewhere points inside it. */
export function MoreFold({ id, title, icon, open, children }: { id: string; open?: boolean; title: string; icon: ReactNode; children: ReactNode }) {
  const box = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const reveal = () => { if (box.current?.querySelector('[data-testid="lw-world-book"], [data-testid="cm-career-disclosure-rivals"]')) box.current.open = true; };
    window.addEventListener('lw-focus-pair', reveal, true);
    return () => window.removeEventListener('lw-focus-pair', reveal, true);
  }, []);
  return <details ref={box} className="x2-card cw-fold cw-more" data-testid={id} open={open}>
    <summary>{icon}<strong role="heading" aria-level={2}>{title}</strong><ChevronDown size={16} aria-hidden="true" /></summary>
    <div className="cw-body">{children}</div>
  </details>;
}

/** The personal list of this career, with the partner who stands beside the player now. */
export function personalOf(view: Parameters<typeof personalRanking>[0], state: DeltaState, inc: IncState | undefined, ru: boolean, you = ru ? 'Вы' : 'You') {
  return personalRanking(view, duoLog(inc?.world?.duos, state.athlete.story.pairHistory), you, state.athlete.selectedPartnerId, id => PARTNERS_CATALOG[id]?.name.split(' ')[0] ?? id);
}
const PersonFace = ({ person: p }: { person: RankedPerson }) => { const own = useHeroFace(); return <PersonArt pair={p.pair} side={p.side} name={p.name} src={p.you ? own : p.partner ? partnerPortrait(p.partner, true) ?? undefined : undefined} />; };
const START = { seasonStandings: [], seasonCycle: 0, seasonRank: null, bestRank: null, events: [] };
/** The list around the player, from the first day after the Crown on. */
export const listOf = (long: ReturnType<typeof useLongTerm>, state: DeltaState, inc: IncState | undefined, ru: boolean) => personalOf(long?.actualRank ?? (long?.startRank && { ...START, ...long.startRank }), state, inc, ru);
/** The place in the world and the place the next title would bring, in one line. */
function WorldPlaceLine({ state, inc, cups }: { state: DeltaState; inc: IncState | undefined; cups: CupProgress }) {
  const long = useLongTerm(), at = worldPlace(long, listOf(long, state, inc, false), cups);
  return at ? <p className="cw-place" data-testid="cw-world-place"><b className="x2-num">#{at.place}</b><span>in the world</span>{at.next && <><ArrowRight size={16} aria-hidden="true" /><b className="x2-num">~#{at.next.place}</b><span>{at.next.name}</span></>}</p> : null;
}
/** Result of the last club title: the career is no longer about clubs, and this is where the world begins. */
export function WorldEntry({ state, inc }: { state: DeltaState; inc: IncState | undefined }) {
  const long = useLongTerm(), last = inc?.world?.titles.at(-1), fresh = last?.[0] === `club-${FRONTIERS.length - 1}` && last[1] === state.matchSeq;
  const at = fresh ? worldPlace(long, listOf(long, state, inc, false), { titles: {}, open: [] }) : undefined;
  return at ? <section className="cw-entry" data-testid="cw-world-entry" aria-label="Your place in the world">
    <b className="x2-num">#{at.place}</b><div><strong>You enter the world list</strong><span>#1 is {at.leader}</span></div>
    {at.next && <p><TitleArt id="cup-open" /><span>Win the Open Cup and you are about <b className="x2-num">#{at.next.place}</b></span></p>}</section> : null;
}
/** Result of a League set: the wins that carry the player out of the division. A defeat takes none away. */
export function DivisionLine({ div, road }: { /** The division the set was played in. */ div: 1 | 2 | 3 | undefined; road: CupProgress['division'] }) {
  if (!div || !road) return null;
  const need = DIVISION_WINS[div], have = road.div === div ? road.have : need;
  return <p className="cw-event-way" data-testid="cw-division-line"><strong>{have >= need ? `Division ${DIVISION_ROMAN[div]} won` : `Division ${DIVISION_ROMAN[div]}: sets won`}</strong><b className="x2-num">{have}/{need}</b><Pips have={have} need={need} label="Sets won in the division" /></p>;
}
/** Result of a finished event: the same points go to both players, each onto their own total. */
export function RankGain({ state, inc, ru }: { state: DeltaState; inc: IncState | undefined; ru: boolean }) {
  const view = useLongTerm()?.actualRank, rank = view?.last.seq === state.matchSeq ? personalOf(view, state, inc, ru) : undefined;
  const both = rank ? rank.people.filter(p => p.gain !== undefined) : [];
  if (!inc?.world || !both.length) return null;
  return <ul className="cw-gain" data-testid="cw-rank-gain" aria-label={ru ? 'Очки мирового рейтинга' : 'World ranking points'}>{both.map(p => <li key={p.key}><PersonFace person={p} /><span><strong>{p.name}</strong><small className="x2-num">#{p.place} · {p.points}</small></span><b className="x2-num">+{p.gain}</b></li>)}</ul>;
}

/** The season as a track, the ranking as a ladder around the player, and the points each title is worth. */
export function TourBoard({ courtNoir = false, state, inc, rpg, act, season, disabled = false, t, ru, onCompete, onGear, onLeaveTour, onTraining }: { courtNoir?: boolean; /** Career progress and medals stay; only the open tour ends. */ onLeaveTour?: () => void; /** Looks at the kit first; the event is entered later. */ onGear?: (tier: SeasonEventId, keyboard: boolean) => void; /** Opens running home training when it is what holds event entry. */ onTraining?: (keyboard: boolean) => void; state: DeltaState; inc?: IncState; rpg?: RpgState; act?: Act; season?: SeasonSources; disabled?: boolean; t: T; ru: boolean; onCompete?: (tier: SeasonEventId, keyboard: boolean) => void }) {
  const long = useLongTerm(), l = (p: Pair) => p[ru ? 1 : 0], [picked, pick] = useState<SeasonEventId>();
  const eventLead=useRef<HTMLDivElement>(null);
  const chooseEvent=(id:SeasonEventId)=>{pick(id);if(courtNoir&&!ru)requestAnimationFrame(()=>{eventLead.current?.scrollIntoView({block:'nearest'});eventLead.current?.focus({preventScroll:true});});};

  if (state.cleared < FRONTIERS.length || !long?.actualCompetitionWorld) return null;
  const view = long.actualRank, plan = tourPlan(view, season?.road?.division?.div), at = 20 - plan.seasonLeft;
  const rank = listOf(long, state, inc, ru), list = rank ? around(rank) : [], best = Math.max(1, ...list.map(p => p.points));
  const events = season ? seasonEvents(season) : [], mine = chosen(inc), prizeArt = (id: SeasonEventId) => id === 'league' && season?.road?.division ? `league-${season.active?.division || season.road.division.div || 1}` : id;
  // The event being played, the player's own cup, then the next stage of the road, open or not.
  const leagueGoalOpen=!ru&&Boolean(season?.road?.division?.open&&season.road.division.div);
  const at0 = events.find(e => e.id === picked) ?? events.find(e => e.state === 'playing') ?? events.find(e => mine === `cup:${e.id}` || leagueGoalOpen&&mine==='sport'&&e.id==='league') ?? events.find(e => !e.titles) ?? events[0];
  const leagueDiv = season?.active?.id === 'league' ? season.active.division : (season?.road?.division?.div || undefined) as 1 | 2 | 3 | undefined;
  const ladder=list.length > 0 && <ol className="cw-ladder" data-testid="cw-tour-ladder" aria-label={t('Personal world list. Each player keeps their own points.', 'Личный мировой рейтинг. Очки у каждого свои.')}>{list.map((p, i) => <li key={p.key} data-you={p.you} data-mate={p.partner} data-join={list[i - 1]?.place === p.place || undefined} data-gap={(i > 0 && rank!.people.indexOf(p) !== rank!.people.indexOf(list[i - 1]!) + 1) || undefined} style={part(p.points / best)}><b className="x2-num">{p.place}</b>
      <PersonFace person={p} /><strong>{p.name}</strong>{p.gain !== undefined && <em className="x2-num" title={t('Last event', 'Последний турнир')}>+{p.gain}</em>}<span className="x2-num">{p.points}</span></li>)}</ol>;
  const calendar = <div><ol className="cw-track" aria-label={t(`${plan.seasonLeft} events left in the season`, `До конца сезона: ${ruCount(plan.seasonLeft, 'турнир', 'турнира', 'турниров')}`)}>{Array.from({ length: 20 }, (_, i) => <li key={i} data-state={i < at ? 'done' : i === at ? 'now' : undefined} data-major={i % 5 === 4 || undefined}>{i % 5 === 4 && <Trophy size={15} aria-hidden="true" />}</li>)}</ol>
      <p className="cw-caption"><Trophy size={14} aria-hidden="true" />{l(EVENT[plan.major.name]!)} · {plan.major.events === 1 ? t('next event', 'следующий турнир') : t(`in ${plan.major.events} events`, `через ${ruCount(plan.major.events, 'турнир', 'турнира', 'турниров')}`)}</p></div>;
  const prizes = <ul className="cw-prizes" aria-label={t('Ranking points for a title', 'Очки рейтинга за титул')}>{plan.worth.map(w => <li key={w.id}><SeasonPick event={events.find(e => e.id === w.id)} on={at0?.id === w.id} own={mine === `cup:${w.id}`} label={l(EVENT[w.id]!)} onPick={chooseEvent} t={t}>{tourCupArt(prizeArt(w.id)) ? <img src={tourCupArt(prizeArt(w.id))} alt="" width={40} height={40} loading="lazy" decoding="async" /> : <Medal size={28} strokeWidth={1.5} aria-hidden="true" />}<b className="x2-num">+{w.points}</b><small>{l(EVENT[w.id]!)}</small></SeasonPick></li>)}</ul>;
  const currentCard = at0 && <SeasonCard courtNoir={courtNoir} event={at0} titlePoints={plan.worth.find(w=>w.id===at0.id)?.points} state={state} rpg={rpg} division={leagueDiv} own={mine === `cup:${at0.id}` || leagueGoalOpen&&mine==='sport'&&at0.id==='league'} leagueGoalOpen={leagueGoalOpen} act={act} disabled={disabled} onCompete={onCompete} onGear={onGear} onLeaveTour={onLeaveTour} onTraining={onTraining} t={t} ru={ru} />;
  const seasonYou=rank?.season?.find(p=>p.you);
  const competitionMenu=<ol className="cn-season-menu cn-trophy-road" data-testid="cn-season-menu" aria-label="Competition selection">{plan.worth.map(w=>{const event=events.find(e=>e.id===w.id);const own=mine===`cup:${w.id}`||leagueGoalOpen&&mine==='sport'&&w.id==='league';return <li key={w.id} data-current={at0?.id===w.id||undefined} data-earned={Boolean(event?.titles)||undefined}><SeasonPick event={event} on={at0?.id===w.id} own={own} label={l(EVENT_NAME[w.id]!)} onPick={chooseEvent} t={t}><span className="cn-road-emblem">{tourCupArt(prizeArt(w.id))?<img src={tourCupArt(prizeArt(w.id))} alt="" width={74} height={74} loading="lazy" decoding="async"/>:<Medal size={40} aria-hidden="true"/>}{event?.titles?<Check size={16} aria-hidden="true"/>:event?.state==='locked'?<Lock size={15} aria-hidden="true"/>:null}</span><strong>{l(EVENT_NAME[w.id]!)}</strong>{(event?.state!=='locked'||event?.titles||own)?<small>{event?.state==='playing'?'Active':event?.state==='open'?'Open':event?.state==='locked'?'':'Unavailable'}{event?.titles?` Won ×${event.titles}`:''}{own?' · My goal':''}</small>:null}</SeasonPick></li>;})}</ol>;
  if(courtNoir&&!ru)return <section className="cn-season-world cn-championship-road" data-testid="cw-tour">
    <div ref={eventLead} tabIndex={-1}>{currentCard}</div>
    <section className="cn-road-selector" data-testid="cn-season-events"><h3>Championship road</h3>{competitionMenu}</section>
    {rank&&<div className="cn-world-rank" data-testid="cn-world-rank">
      <PersonFace person={rank.you}/><span><small>World ranking</small><strong>#{rank.you.place}</strong><small data-testid="cn-world-rank-context">{rank.you.points} points · {rank.people.length} players</small></span>
      {rank.bestPlace!==null&&rank.bestPlace!==rank.you.place&&<span className="cn-world-best"><small>Best rank</small><b>#{rank.bestPlace}</b></span>}
      {seasonYou&&seasonYou.points>0&&<div className="cn-season-rank" data-testid="cn-season-rank"><span>Season {view?.season??1} ranking</span><b>#{seasonYou.place}</b><span>{seasonYou.points} pts</span></div>}
    </div>}
    {rank&&ladder&&<details className="cn-book-fold" data-testid="cn-standings"><summary>Nearby standings · #{rank.you.place}</summary><div className="cn-standings-label" aria-hidden="true"><span>Rank · Athlete</span><span>Points</span></div>{ladder}<small className="cw-quiet">Other pairs’ results are simulated.</small></details>}
    <details className="cn-book-fold" data-testid="cn-season-calendar"><summary>Season {view?.season??1} calendar</summary>{calendar}</details>
  </section>;
  return <Fold id="cw-tour" open icon={<CalendarDays size={20} aria-hidden="true" />} title={t(`Season ${view?.season ?? 1}`, `Сезон ${view?.season ?? 1}`)} aside={rank ? `#${rank.you.place}` : undefined}>{calendar}{ladder}{prizes}{currentCard}<small className="cw-quiet">{t('Other pairs’ results are simulated', 'Результаты других пар моделируются')}</small></Fold>;
}

function SeasonPick({ event, on, own, label, onPick, t, children }: { event?: SeasonEvent; on: boolean; own: boolean; label: string; onPick: (id: SeasonEventId) => void; t: T; children: ReactNode }) {
  if (!event) return <>{children}</>;
  return <button type="button" aria-pressed={on} data-tier={event.id} data-state={event.state} data-testid={`cw-event-${event.id}`} aria-label={`${label}${event.state === 'locked' ? t(', closed', ', закрыт') : ''}${event.titles ? t(`, titles: ${event.titles}`, `, титулов: ${event.titles}`) : ''}`} onClick={() => onPick(event.id)}>{children}
    {(own || event.titles > 0 || event.state === 'locked') && <i>{own ? <Star size={12} fill="currentColor" aria-hidden="true" /> : event.titles > 0 ? <Check size={12} strokeWidth={3} aria-hidden="true" /> : <Lock size={12} aria-hidden="true" />}</i>}</button>;
}
/** One event of the season: the drawn pairs with your own score against each, how the last run ended and the one way on. */
function SeasonCard({ courtNoir = false, event, titlePoints, state, rpg, division, own, leagueGoalOpen, act, disabled, onCompete, onGear, onLeaveTour, onTraining, t, ru }: { courtNoir?: boolean; onLeaveTour?: () => void; onTraining?: (keyboard: boolean) => void; onGear?: (tier: SeasonEventId, keyboard: boolean) => void; event: SeasonEvent; titlePoints?: number; state: DeltaState; rpg?: RpgState; division?: 1 | 2 | 3; own: boolean; leagueGoalOpen?:boolean; act?: Act; disabled: boolean; onCompete?: (tier: SeasonEventId, keyboard: boolean) => void; t: T; ru: boolean }) {
  const { run, note } = useCommand(act, t), l = (p: Pair) => p[ru ? 1 : 0], cup = event.id !== 'league' && !event.titles;
  const readyRead = !ru && event.state !== 'locked' && state.archive ? seasonEventReadiness(state, rpg, event.id, division) : undefined;
  const statusLabel = event.state === 'playing' ? 'Active' : event.state === 'locked' ? 'Locked' : event.titles > 0 ? `Won ×${event.titles}` : 'Open';
  return <div className="cw-event" data-testid="cw-event" data-tier={event.id} data-state={event.state}>
    {courtNoir && !ru ? <div className="cn-season-hero" style={{backgroundImage:`linear-gradient(90deg,#15282c33,#122127e8), ${clubLayers(FRONTIERS.length-1,0)}`}}><span className="cn-season-trophy" data-testid="cn-season-trophy">{event.id==='league'&&!division?<Medal size={60} aria-hidden="true"/>:<TitleArt id={event.id==='league'?`league-${division}`:`cup-${event.id}`}/>}</span><div><small>Championship</small><strong>{l(EVENT_NAME[event.id])}</strong>{event.now&&<small>{l(event.now)}</small>}<span className="cw-event-badge" data-testid="cw-event-status">{statusLabel}</span>{titlePoints!==undefined&&<small data-testid="cn-selected-title-points">+{titlePoints} title points</small>}</div></div> : <strong>{l(EVENT_NAME[event.id])}{event.now && <small>{l(event.now)}</small>}</strong>}
    {event.field.length>0&&(courtNoir&&!ru&&event.state!=='playing'?<details className="cn-book-fold" data-testid="cn-event-field"><summary>Drawn rivals · {event.field.length}</summary>{<ul className="cw-field">{event.field.map(name => { const sets = recordedSets(state, name), style = !ru ? rivalTendency(name)?.label : undefined; return <li key={name}><X3PairArt name={name} /><span>{name}{!ru && <small className="cw-field-style">{style ?? 'Unscouted'}</small>}</span>{sets && sets.played > 0 ? <b className="x2-num">{sets.won}:{sets.lost}</b> : <small>{t('New', 'Впервые')}</small>}</li>; })}</ul>}</details>:<ul className="cw-field">{event.field.map(name => { const sets = recordedSets(state, name), style = !ru ? rivalTendency(name)?.label : undefined; return <li key={name}><X3PairArt name={name} /><span>{name}{!ru && <small className="cw-field-style">{style ?? 'Unscouted'}</small>}</span>{sets && sets.played > 0 ? <b className="x2-num">{sets.won}:{sets.lost}</b> : <small>{t('New', 'Впервые')}</small>}</li>; })}</ul>)}
    {readyRead && <p className="cw-event-readiness" data-testid="cw-event-readiness" data-band={readyRead.band}><strong>{readyRead.label}</strong><small>{readyRead.detail}</small></p>}
    {event.run && <Bracket legs={event.run} art={<TitleArt id={`cup-${event.id}`} />} ru={ru} />}
    {event.need && <p className="cw-page-fact" data-testid="cw-event-need"><Lock size={18} aria-hidden="true" /><span>{l(event.need)}</span></p>}
    {event.way && <p className="cw-event-way" data-testid="cw-event-way"><strong>{event.division ? `World League, ${event.division}` : event.way.kind==='rating'?'Best qualification rating':arenaCopy('Sets won for the Crown')}</strong><b className="x2-num">{event.way.have}/{event.way.need}</b><span className="cw-bar" style={part(event.way.have / event.way.need)} aria-hidden="true"><i /></span></p>}
    <div className="cw-event-go">
      {event.state !== 'locked' && onCompete && <button type="button" className="x2-cta is-block" data-testid="cw-tour-go" disabled={disabled} onClick={e => onCompete(event.id, e.detail === 0)}><Swords size={17} aria-hidden="true" />{event.state === 'playing' ? t('Continue', 'Продолжить') : t(`Enter ${EVENT_NAME[event.id][0]}`, 'К турниру')}</button>}
      {event.tour && onLeaveTour && <button type="button" className="x2-btn is-quiet" data-testid="cw-event-leave-tour" disabled={disabled} onClick={onLeaveTour}>Leave the tour</button>}
      {!ru && event.blocker === 'drill' && onTraining && <button type="button" className="x2-btn is-quiet" data-testid="cw-event-training" disabled={disabled} onClick={e => onTraining(e.detail === 0)}>Go to training</button>}
      {(cup || own || leagueGoalOpen&&event.id==='league') && act && <button type="button" className="x2-btn is-quiet" aria-pressed={own} data-testid="cw-event-goal" disabled={disabled} onClick={() => run({ op: 'world-ambition', id: own ? null : event.id==='league'?'sport':`cup:${event.id}` })}><Star size={17} fill={own ? 'currentColor' : 'none'} aria-hidden="true" />{own ? t('My goal', 'Моя цель') : t('Set as goal', 'Сделать целью')}</button>}
    </div>
    {event.state === 'open' && <p className="cw-event-prep">Gear, talents and partner stay as they are until the event ends.{onGear && <button type="button" data-testid="cw-event-gear" disabled={disabled} onClick={e => onGear(event.id, e.detail === 0)}>Check gear</button>}</p>}{note}
  </div>;
}
const EVENT_NAME: Readonly<Record<SeasonEventId, Pair>> = { league: ['World League', 'Мировая лига'], open: ['Open Cup', 'Открытый кубок'], regional: ['Regional Cup', 'Региональный кубок'], national: ['National Cup', 'Национальный кубок'], world: ['World Cup', 'Мировой чемпионат'] };

const DEED_ICON: Readonly<Record<string, LucideIcon>> = { clips: Video, collection: Shirt, defence: Shield, tours: Swords, home: House };
const DEED_ART: Readonly<Record<string, string>> = {
  clips: '/assets/career-art/awards/clips.webp',
  collection: '/assets/career-art/awards/collection.webp',
  defence: '/assets/career-art/awards/defence.webp',
  tours: '/assets/career-art/awards/tours.webp',
  home: '/assets/career-art/awards/home.webp',
  lessons: '/assets/career-art/awards/lessons.webp',
  tactics: '/assets/career-art/awards/tactics.webp',
  team: '/assets/career-art/awards/team.webp',
  character: '/assets/career-art/awards/character.webp',
  arena: '/assets/career-art/awards/arena.webp',
};
/** The person, the object or the club a deed was done for, with the number that was reached. */
export function DeedArt({ id, count: counted = true }: { id: string; count?: boolean }) {
  const deed = deedById(id);
  if (!deed) return <Star strokeWidth={1.4} aria-hidden="true" />;
  const count = counted && deed.need > 1 && deed.family !== 'projects' ? <em className="x2-num">{deed.need}</em> : null, face = deed.family === 'partners' && deed.who ? partnerPortrait(deed.who, true) : undefined, Icon = DEED_ICON[deed.family] ?? Trophy;
  const awardImg = DEED_ART[deed.family];
  if (deed.family === 'projects') return <ProjectPicture number={deed.need} done />;
  return <>{deed.family === 'rivals' && deed.who ? <X3PairArt name={deed.who} /> : face ? <img className="cw-face" src={face} alt="" loading="lazy" decoding="async" />
    : deed.event ? <TitleArt id={`medal-${deed.event}`} /> : deed.cup ? <TitleArt id={`cup-${deed.cup}`} /> : deed.family === 'clubs' ? <TitleArt id={`club-${Math.min(deed.need, FRONTIERS.length) - 1}`} /> : awardImg ? <img className="cw-award-art" src={awardImg} alt="" loading="lazy" decoding="async" /> : <Icon strokeWidth={1.4} aria-hidden="true" />}{count}</>;
}
const MOMENT_ICON: Readonly<Record<Moment['kind'], LucideIcon>> = { run: Flame, lead: Swords, gap: RotateCcw, peak: Dumbbell, century: CalendarDays, wins: Swords, pair: HeartHandshake, skill: Crosshair };
const MOMENT_ART: Readonly<Partial<Record<Moment['kind'], string>>> = {
  run: '/assets/career-art/awards/tactics.webp',
  lead: '/assets/career-art/awards/arena.webp',
  gap: '/assets/career-art/awards/defence.webp',
  peak: '/assets/career-art/awards/character.webp',
  century: '/assets/career-art/awards/clubs.webp',
  wins: '/assets/career-art/awards/rivals.webp',
  pair: '/assets/career-art/awards/team.webp',
};
function MomentArt({ moment: { kind, count, rival, axis, partner } }: { moment: Moment }) {
  const Icon = axis ? AXIS_ICON[axis] : MOMENT_ICON[kind];
  const face = partner && partnerPortrait(partner, true);
  if (face) return <img className="cw-face" src={face} alt="" loading="lazy" decoding="async" />;
  if (rival) return <X3PairArt name={rival} />;
  const img = axis ? `/assets/career-art/gym/${axis}-1.webp` : MOMENT_ART[kind];
  return <>{img ? <img className="cw-award-art" src={img} alt="" loading="lazy" decoding="async" /> : <Icon strokeWidth={1.4} aria-hidden="true" />}{count > 0 && <em className="x2-num">{count}</em>}</>;
}
function EntryArt({ row, ru }: { row: Entry; ru: boolean }) {
  if (row.kind === 'title') return <TitleArt id={row.id.slice(6)} />;
  if (row.kind === 'rival') return <X3PairArt name={rivalShown(row.id.slice(6))} />;
  if (row.deed) return <DeedArt id={row.deed} />;
  if (row.moment) return <MomentArt moment={row.moment} />;
  const lesson = row.kind === 'lesson' ? lessonById(row.id.slice(7)) : undefined, face = lesson && clubMentor(lesson.mentor, ru)?.face.src;
  return face ? <img className="cw-face" src={face} alt="" loading="lazy" decoding="async" /> : <Star strokeWidth={1.4} aria-hidden="true" />;
}
/** Type-specific artwork for memories which are not about a particular person. */
const MOMENT_TYPE: Readonly<Record<Moment['kind'],string>> = {
  run:'Winning streak',lead:'Rival milestone',gap:'Comeback',peak:'Athlete growth',century:'Career milestone',wins:'Rival milestone',pair:'Partnership',skill:'Sporting feat'
};
function memoryType(row:Entry):string {
  if(row.moment) return MOMENT_TYPE[row.moment.kind];
  if(row.kind==='title') return 'Title';
  if(row.kind==='lesson') return 'Lesson completed';
  if(row.kind==='rival') return 'Rival breakthrough';
  return 'Achievement';
}
function memoryHasPortrait(row:Entry):boolean {
  const deed=row.deed?deedById(row.deed):undefined;
  return row.kind==='lesson'||row.kind==='rival'||Boolean(row.moment?.partner||row.moment?.rival||(deed?.who&&(deed.family==='partners'||deed.family==='rivals')));
}
function MemoryEmblem({row}:{row:Entry}) {
  if(memoryHasPortrait(row))return <EntryArt row={row} ru={false}/>;
  if(row.kind==='title') return <EntryArt row={row} ru={false}/>;
  const m=row.moment, deed=row.deed?deedById(row.deed):undefined;
  const art=m?(m.axis? `/assets/career-art/gym/${m.axis}-1.webp`:MOMENT_ART[m.kind]??awardArt('tactics')):
    row.kind==='lesson'?awardArt('lessons'):row.kind==='rival'?awardArt('rivals'):deed?awardArt(deed.family):awardArt('character');
  return <img className="cw-award-art" src={art} alt="" loading="lazy" decoding="async"/>;
}
/** The career as a shelf of moments, newest first. The first place is kept for the next one. */
export type AlbumProps = Readonly<{ state: DeltaState; season?: SeasonSources; record?: LiveMatchRecord; onNext?: (goal: HorizonGoal, keyboard: boolean) => void }>;
/** One open page at a time, for the cabinet on Home and the story on Career. */
function useAlbum(album: AlbumProps | undefined, world: WorldBlock | undefined, ru: boolean) {
  const [selected, select] = useState<{ row: Entry; opener: HTMLButtonElement }>();
  const row = selected?.row;
  if (!album || !world) return {};
  const close = () => select(undefined);
  const page = row && albumPage(row, { state: album.state, world, ru, cups: album.season?.history, cupOpen: row.kind === 'title' && album.season?.can.includes(row.id.slice(10) as SeasonEventId) });
  return { open: (row: Entry, opener: HTMLButtonElement) => select({ row, opener }), page: page && <AlbumPage key={page.id} page={page} art={ru ? <EntryArt row={row} ru={ru} /> : <MemoryEmblem row={row} />} kicker={ru ? undefined : memoryType(row)} state={album.state} world={world} record={album.record} returnFocus={selected?.opener} onClose={close} onNext={album.onNext} ru={ru} /> };
}
const MANNER: Readonly<Record<string, readonly [LucideIcon, string, string]>> = {
  partner_mateo: [Flame, 'Attacks first', 'Бьёт первым'], partner_sofia: [Shield, 'Keeps the ball', 'Держит мяч'], partner_lucas: [Star, 'Reads the game', 'Играет по ситуации'] };
/** How this partner plays on court and, on tap, what the pair has been through together. */
export function PairStory({ id, inc, state, ru }: { id: string; inc: IncState; state: DeltaState; ru: boolean }) {
  const [opener, setOpener] = useState<HTMLButtonElement>(), world = inc.world, page = world && pairPage(id, { state, world, ru }), manner = MANNER[id], Icon = manner?.[0];
  const face = partnerPortrait(id, true), tale = world && peopleOf(state, world).find(p => p.person.key === id && p.open < 3);
  return <span className="cw-pair-story">{manner && Icon && <span className="cw-pair-manner" data-testid={`cw-manner-${id}`}><Icon size={14} aria-hidden="true" />{manner[ru ? 2 : 1]}</span>}
    {tale && <span className="cw-pair-tale" data-testid={`cw-tale-${id}`}><BookOpen size={14} aria-hidden="true" />Next story<b className="x2-num">{tale.have}/{tale.need} sets</b></span>}
    {page && <button type="button" className="cw-pair-open" aria-haspopup="dialog" data-testid={`cw-pair-${id}`} onClick={e => setOpener(e.currentTarget)}><HeartHandshake size={16} aria-hidden="true" />{ru ? 'Наша история' : 'Our story'}</button>}
    {opener && page && world && <AlbumPage page={page} art={face ? <img className="cw-face" src={face} alt="" /> : null} titleArt={x => <TitleArt id={x} />} state={state} world={world} returnFocus={opener} onClose={() => setOpener(undefined)} ru={ru} />}</span>;
}
function AlbumButton({ onOpen, children }: { onOpen?: (opener: HTMLButtonElement) => void; children: ReactNode }) {
  return onOpen ? <button type="button" className="cw-moment-open" aria-haspopup="dialog" onClick={e => onOpen(e.currentTarget)}>{children}</button> : <>{children}</>;
}
/** The newest moments first; the rest of a long career opens on tap. */
const SHELF_FIRST = 10;
export function Chronicle({ notebook=false, inc, album, t, ru }: { notebook?:boolean; inc: IncState | undefined; album?: AlbumProps; t: T; ru: boolean }) {
  const [all, setAll] = useState(false);
  const world = inc?.world, { open, page } = useAlbum(album, world, ru);
  if (!inc || !world) return null;
  const l = (p: readonly [string, string]) => p[ru ? 1 : 0];
  const deeds = (inc.career?.log ?? []).map(([id, seq]) => { const deed = deedById(id)!; return [deed.title, seq, deed.family === 'clubs' || /^(medal|cup)-/.test(id), id] as const; });
  const rows = chronicle(world, deeds);
  const shown = all ? rows : rows.slice(0, SHELF_FIRST);
  const mastery = album && !ru && sportMasteryEnrolled(album.state) ? <MasteryTrack state={album.state} world={world}/> : undefined;
  if (!rows.length) return mastery ?? null; // An empty shelf says nothing on day one.
  if (notebook&&!ru) {
    const lead=rows.find(row=>row.kind==='title')??rows[0]!, other=rows.filter(row=>row!==lead);
    const item=(row:Entry,feature=false)=><li key={row.id} data-kind={row.kind} data-memory-type={memoryType(row)} data-memory-portrait={memoryHasPortrait(row)||undefined} data-testid={feature?'cn-album-feature':undefined}><AlbumButton onOpen={open&&(opener=>open(row,opener))}>
      <span className="cw-art"><MemoryEmblem row={row}/></span><span className="cn-album-copy"><small className="cn-memory-type">{feature?(row.kind==='title'?'Latest title':'Latest moment · '+memoryType(row)):memoryType(row)}</small><strong>{l(row.title).split(': club title')[0]}</strong>{row.score&&<b>{row.score}</b>}<small>{setLabel(world,row.seq,false)}</small></span>{open&&<span className="cn-album-open">{feature?'Open memory':<ArrowRight size={16} aria-hidden="true"/>}</span>}
    </AlbumButton></li>;
    return <section className="cn-album-list" data-testid="cw-chronicle">{mastery}<ol aria-label="Featured earned memory">{item(lead,true)}</ol>{other.length>0&&<><h3>Career memories · {other.length}</h3><ol className="cn-album-memories" aria-label="Earned memories">{(all?other:other.slice(0,6)).map(row=>item(row))}</ol>{!all&&other.length>6&&<button type="button" className="x2-btn is-quiet" data-testid="cw-chronicle-all" onClick={()=>setAll(true)}>All {other.length} memories</button>}</>}{page}</section>;
  }
  return <Fold id="cw-chronicle" open icon={<BookOpen size={20} aria-hidden="true" />} title={t('Album', 'Летопись')} aside={rows.length || undefined}>
    {mastery}<ol className="cw-shelf" tabIndex={0} aria-label={t('Career moments, newest first', 'Моменты карьеры, сначала новые')}>
      {shown.map(row => <li key={row.id} data-kind={row.kind}><AlbumButton onOpen={open && (opener => open(row, opener))}><span className="cw-art"><EntryArt row={row} ru={ru} /></span>{row.score && <b className="x2-num">{row.score}</b>}<strong>{l(row.title)}</strong><small>{setDate(world, row.seq, ru)}</small></AlbumButton></li>)}
    </ol>{shown.length < rows.length && <button type="button" className="x2-btn is-small is-quiet" data-testid="cw-chronicle-all" onClick={() => setAll(true)}>{t('Whole story', 'Вся история')}</button>}{page}
  </Fold>;
}

/** Matchday, right above the plan: the balance with this pair, the current run and the plan that works. */
export function RivalMemoryCard({ state, inc, rival, known = rival, setup, record, onFix, disabled, t, ru }: { state: DeltaState; inc: IncState | undefined; rival: string | undefined; /** Memory key of the pair on screen (rivalIdentity.ts). */ known?: string;
  setup?: Setup; /** The last settled Live set, for the lesson of a defeat. */ record?: LiveMatchRecord; onFix?: (fix: Fix, keyboard: boolean) => void; disabled?: boolean; t: T; ru: boolean }) {
  const world = inc?.world, memory = world && known && Object.hasOwn(world.rivals, known) ? world.rivals[known] : undefined;
  const sets = recordedSets(state, known), story = rival ? rivalStory(rival, memory, sets?.played ?? 0) : undefined, plan = bestPlan(memory);
  const running = world?.active && lessonById(world.active.id), active = running && !lessonWaits(running.id, state, setup) ? running : undefined, l = (p: Pair) => p[ru ? 1 : 0];
  const loss = world && setup && lossOf(state, inc, record), again = loss && loss.rival === rival ? loss.read : undefined, change = again?.advice.find(a => a.id === 'plan');
  if (!world || (!story && !active && !change)) return null;
  const held = Boolean(active && setup?.stage && tourHoldsLesson(active.id, state));
  const needs = active && setup && !held ? lessonNeeds(active.id, state, world, setup) : [];
  const Lesson = active && LESSON_ICON[active.id]!, Plan = plan && PLAN_ICON[plan.plan];
  return <div className="cw-match">
    {story && memory && sets && <aside className="cw-rival" data-testid="cw-rival-memory" data-tone={story.tone} aria-label={t('Rivalry', 'Соперничество')}>
      <span className="cw-score x2-num" role="img" aria-label={t(`${sets.won} won, ${sets.lost} lost`, `Побед ${sets.won}, поражений ${sets.lost}`)}><b>{sets.won}</b><small>{t('won', 'побед')}</small><i /><b>{sets.lost}</b><small>{t('lost', 'поражений')}</small></span>
      <div>{memory.run <= -2 && memory.near?.[2] ? <ClosestSet memory={memory} /> : <span className="cw-run" data-won={memory.run > 0 || undefined} role="img" aria-label={memory.run > 0 ? t(`${memory.run} wins in a row`, `Побед подряд: ${memory.run}`) : t(`${-memory.run} losses in a row`, `Поражений подряд: ${-memory.run}`)}>{Array.from({ length: Math.min(8, Math.abs(memory.run)) }, (_, i) => <i key={i} />)}</span>}
        <strong className="cw-sr">{l(story.line)}</strong></div>
      {plan && Plan && <span className="cw-plan" data-testid="cw-rival-plan" title={t('Your best plan here', 'Ваш лучший план здесь')}><Plan size={18} aria-hidden="true" /><b className="x2-num">{plan.won}–{plan.lost}</b><small>{l(PLAN_NAME[plan.plan])}</small></span>}
    </aside>}
    {change?.id === 'plan' && setup && <p className="cw-again" data-testid="cw-match-change"><RotateCcw size={18} aria-hidden="true" /><span>{again!.facts[0] ? l(again!.facts[0]) : l(change.why)}</span>
      {setup.plan === change.plan ? <b><Check size={15} strokeWidth={3} aria-hidden="true" /> {l(PLAN_NAME[change.plan])}</b> : onFix && <button type="button" className="x2-btn is-small is-quiet" disabled={disabled} data-testid="cw-match-change-plan" onClick={e => onFix({ do: 'plan', plan: change.plan }, e.detail === 0)}>{t('Try', 'Попробовать')}: {l(PLAN_NAME[change.plan])}</button>}</p>}
    {active && Lesson && <div className="cw-match-lesson" data-testid="cw-match-lesson"><Lesson size={18} aria-hidden="true" /><span>{held ? `Lesson “${active.title[0]}” waits: this tour has already used its plan` : l(active.task)}</span>{active.need > 1 && <Pips have={world.active!.marks.length} need={active.need} label={t('Lesson progress', 'Ход урока')} />}
      <NeedList needs={needs} onFix={onFix} disabled={disabled} ru={ru} /></div>}
  </div>;
}
/** The set drawn from its own points: the line climbs with ours and falls with theirs, each game takes its winner's colour. */
function SetFlow({ path, ru }: { path: string; ru: boolean }) {
  const games = pathGames(path), all = games.join(''), W = 320, H = 92;
  let lead = 0; const leads = [0, ...[...all].map(p => (lead += p === 'a' ? 1 : -1))];
  const top = Math.max(...leads, 1), low = Math.min(...leads, -1), x = (i: number) => i / all.length * W, y = (v: number) => 8 + (top - v) / (top - low) * (H - 16);
  let at = 0, ours = 0, theirs = 0;
  const cells = games.map(g => { const from = at, won = g.at(-1) === 'a'; at += g.length; if (won) ours++; else theirs++; return { from, to: at, won, score: `${ours}:${theirs}` }; });
  const line = leads.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' '), end = leads.at(-1)!;
  return <figure className="cw-flow" data-testid="cw-result-flow" aria-label={`${ru ? 'Ход сета по геймам' : 'The set game by game'}: ${cells.map(c => c.score).join(', ')}`}>
    <svg viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
      {cells.map(c => <rect key={c.from} x={x(c.from) + 1} width={x(c.to) - x(c.from) - 2} y="0" height={H} rx="4" data-won={c.won || undefined} />)}
      <line x1="0" x2={W} y1={y(0)} y2={y(0)} />
      <polyline points={line} pathLength="1" />
      <circle cx={Math.min(W - 6, x(all.length))} cy={y(end)} r="5" />
    </svg>
    <ol aria-hidden="true" style={{ gridTemplateColumns: cells.map(c => `minmax(0, ${c.to - c.from}fr)`).join(' ') }}>{cells.map(c => <li key={c.from} className="x2-num" data-won={c.won || undefined}>{c.score}</li>)}</ol>
  </figure>;
}
/** The lost set just settled, read from its own saved record, or undefined when the last set was won or has no record. */
function lossOf(state: DeltaState, inc: IncState | undefined, record: LiveMatchRecord | undefined, direction?: readonly PrimaryAxisId[]): { rival: string; read: LossRead } | undefined {
  const world = inc?.world, slot = `${state.athlete.createdAtMs}:delta:${state.matchSeq}`, live = record?.setup.seed === slot;
  const fact = world && settledFact({ delta: state, result: live ? { source: 'live', record } : { source: 'canonical' } }), read = fact && readLoss(state, world, fact, direction);
  return fact && read ? { rival: fact.rival, read } : undefined;
}
/** A losing run shown by its closest set: games won out of the games it took. `fresh` when the set just played is that one. */
export function ClosestSet({ memory, fresh = false }: { memory: RivalMemory | undefined; fresh?: boolean }) {
  const near = memory && memory.run <= -2 ? memory.near : undefined;
  if (!near || near[2] === 0) return null;
  const [, , won, need] = near;
  return <p className="cw-near" data-testid="cw-near" data-fresh={fresh || undefined}><strong>{fresh ? 'Closest yet' : 'Closest so far'}</strong>
    <span role="img" aria-label={`${won} games of ${need}`}>{Array.from({ length: need }, (_, i) => <i key={i} data-on={i < won || undefined} />)}</span><b className="x2-num">{won}:{need}</b></p>;
}
/** Beside the rematch after several losses to one pair: another pair of the club, whose win counts just as much. */
export function OtherPairRow({ pair, disabled, onFix, compact = false }: { pair: Extract<LossRead['advice'][number], { id: 'pair' }>; disabled?: boolean; compact?: boolean; onFix: (fix: readonly Fix[], keyboard: boolean) => void }) {
  return <button type="button" data-testid="cw-other-pair" disabled={disabled} onClick={e => onFix([{ do: 'choose', choice: pair.choice }], e.detail === 0)}><Users size={22} aria-hidden="true" />
    <span><strong>Play {pair.rival}</strong>{!compact && <small>{pair.why[0]}</small>}</span><Play size={16} aria-hidden="true" /></button>;
}
/** Result after a defeat: what happened by the numbers, and one or two things to change. The lesson is never marked as done here. */
function LossCoach({ read, part, onFix, busy, ru, living = false, diagnosis, observation, practiceAllowed = true, canTrainDiagnosis = false, planInCta = false }: { planInCta?: boolean; read: LossRead; /** Result shows the first advice; its details show the rest. */ part?: 'advice' | 'rest'; onFix?: (fix: readonly Fix[], keyboard: boolean) => void; busy?: boolean; ru: boolean; living?: boolean; diagnosis?: MatchDiagnosis; observation?:Readonly<{label:string;detail:string}>; practiceAllowed?: boolean; canTrainDiagnosis?: boolean }) {
  const l = (p: Pair) => p[ru ? 1 : 0], rest = part !== 'advice', face = read.lesson && clubMentor(read.lesson.lesson.mentor, ru)?.face;
  const showDiagnosis = !ru && Boolean(diagnosis);
  // A measured weakness gets one primary action. Keep the original alternatives in Details.
  const action = showDiagnosis ? diagnosisAction(diagnosis, canTrainDiagnosis, practiceAllowed) : undefined;
  const primary = action && onFix && (!part || part === 'advice') ? action : undefined;
  const advice = showDiagnosis && onFix
    ? (part === 'advice' ? [] : read.advice.filter(a => !(a.id === 'drill' && action?.kind === 'drill' && a.axis === action.axis)))
    : part ? read.advice.filter((a, i) => (i === 0 || a.id === 'pair') === (part === 'advice') && !(planInCta && a.id === 'plan')) : read.advice;
  if (planInCta && !advice.length && !observation) return null;
  return <div className="cw-loss" data-testid="cw-result-loss" data-recovery-action={primary?.kind}>
    {showDiagnosis && (!part || part === 'advice') && <p className="cw-loss-diagnosis" data-testid="cw-loss-diagnosis"><strong>{diagnosis!.fact}</strong><small>{diagnosis!.cue}</small></p>}
    {!showDiagnosis && !rest && observation && <div className="cw-loss-observation" data-testid="cw-loss-final-point"><span>{observation.label}</span><strong>{observation.detail}</strong></div>}
    {rest && read.facts.length > 0 && <ul>{read.facts.map(f => <li key={f[0]}>{l(f)}</li>)}</ul>}
    {advice.map(a => { if (a.id === 'pair') return onFix ? <OtherPairRow key={a.id} pair={a} disabled={busy} onFix={onFix} /> : null;
      const Icon = a.id === 'plan' ? PLAN_ICON[a.plan] : AXIS_ICON[a.axis], fixes: readonly Fix[] | undefined = a.id === 'drill' ? [{ do: 'drill', axis: a.axis }] : a.choice ? [{ do: 'choose', choice: a.choice }, { do: 'plan', plan: a.plan }] : undefined;
      const what = a.id === 'plan' ? (ru ? `Реванш · ${l(PLAN_NAME[a.plan])}` : `Rematch · ${l(PLAN_NAME[a.plan])}`) : living && !ru ? `Train ${l(AXIS_NAME[a.axis])}` : `${l(AXIS_NAME[a.axis])} · ${ru ? '1 мин' : '1 min'}`;
      const body = <><Icon size={22} aria-hidden="true" /><span><strong>{what}</strong><small>{l(a.why)}</small></span></>;
      return fixes && onFix ? <button key={a.id} type="button" data-testid={`cw-loss-${a.id}`} disabled={busy} onClick={e => onFix(fixes, e.detail === 0)}>{body}<Play size={16} aria-hidden="true" /></button> : <p key={a.id} data-testid={`cw-loss-${a.id}`}>{body}</p>; })}
    {primary?.kind === 'practice' && onFix && <button type="button" data-testid="cw-loss-practice" disabled={busy} onClick={e => onFix([{ do: 'practice' }], e.detail === 0)}>
      <Crosshair size={22} aria-hidden="true" /><span><strong>Try in Practice</strong><small>30s · no score</small></span><Play size={16} aria-hidden="true" />
    </button>}
    {primary?.kind === 'drill' && onFix && <button type="button" data-testid="cw-loss-drill" disabled={busy} onClick={e => onFix([{ do: 'drill', axis: primary.axis }], e.detail === 0)}>
      <span><strong>Train {l(AXIS_NAME[primary.axis])}</strong><small>{living ? 'Choose your exercise' : '1 min at home'}</small></span><Play size={16} aria-hidden="true" />
    </button>}
    {rest && read.lesson && <p className="cw-loss-lesson" data-testid="cw-loss-lesson">{face?.src && <img className="cw-face" src={face.src} alt="" width={36} height={36} />}<span><strong>{l(read.lesson.lesson.title)}</strong><small>{l(read.lesson.note)}</small></span></p>}
  </div>;
}
const share = ([net, all]: readonly [number, number]) => Math.round(net / all * 100);
/** Result: did the plan change the set? Who held the net, and how each plan has done against this very pair. It recommends nothing. */
function PlanRead({ net, plan, plans, ru }: { net?: NetTime; plan?: MatchPlan; plans?: WorldBlock['rivals'][string]['plans']; ru: boolean }) {
  const l = (p: Pair) => p[ru ? 1 : 0], tried = (['balanced', 'net_pressure', 'patient_defense'] as const).filter(p => plans?.[p]);
  const rows = net && [['You', share(net.ours)], ['They', share(net.theirs)]] as const;
  return <div className="cw-plan-read" data-testid="cw-plan-read">
    {rows && <figure aria-label={`Time at the net. ${rows.map(([who, n]) => `${who} ${n}%`).join(', ')}`}><figcaption>Time at the net</figcaption>
      {rows.map(([who, n]) => <div key={who} data-who={who} aria-hidden="true"><span>{who}</span><i style={part(n / 100)} /><b className="x2-num">{n}%</b></div>)}</figure>}
    {tried.length > 0 && <ul aria-label="Your plans against this pair, won and lost">{tried.map(p => { const Icon = PLAN_ICON[p], [won, lost] = plans![p]!;
      return <li key={p} data-now={p === plan || undefined}><Icon size={18} aria-hidden="true" /><span>{l(PLAN_NAME[p])}</span><b className="x2-num">{won}–{lost}</b></li>; })}</ul>}
  </div>;
}
/** A few sets against a stronger pair can read lower after training. That is the pair, not the training, so only a clear gain is shown. */
const paidOff = (m: Transfer) => Math.round(m.after) > Math.round(m.before);
/** Result: the lesson this set moved, the rivalry it turned and what training changed on court. Nothing when nothing did. */
export function ResultWorld({ part: piece, road, state, inc, record, direction, onFix, busy, you, ru, practiceAllowed, planInCta }: { /** The main button already offers the counter-plan, so the advice line leaves it out. */ planInCta?: boolean; /** `advice`: the one line of the first screen, what to do after a defeat or a first win at a club. `rest`: everything but that. */ part?: 'advice' | 'rest'; /** What wins for the Crown open. */ road?: Pick<CupProgress, 'gate' | 'open' | 'ratingJourney' | 'ratingGate'>; /** Name on the fans' banners. */ you?: string; state: DeltaState; inc: IncState | undefined; record?: LiveMatchRecord; direction?: readonly PrimaryAxisId[]; onFix?: (fix: readonly Fix[], keyboard: boolean) => void; busy?: boolean; ru: boolean; practiceAllowed?: boolean }) {
  const world = inc?.world;
  if (!world || world.seq !== state.matchSeq) return null;
  const l = (p: Pair) => p[ru ? 1 : 0], seq = state.matchSeq;
  const done = world.lessons.find(row => row[1] === seq), lesson = done && lessonById(done[0]), mentor = lesson && clubMentor(lesson.mentor, ru);
  const active = world.active && lessonById(world.active.id), counted = active && active.need > 1 && world.active!.marks.length > 0, coach = active && clubMentor(active.mentor, ru);
  const turned = Object.entries(world.rivals).find(([, m]) => m.broke?.[0] === seq);
  const move = trainingTransfer(world), shown = move && world.form.at(-1)?.[0] === seq && move.setsAfter <= 3 && paidOff(move) ? move : undefined, Axis = shown && AXIS_ICON[shown.axis];
  const path = world.path?.[0] === seq ? world.path[1] : undefined;
  const loss = lossOf(state, inc, record, direction)?.read;
  // A first club title is the only sponsor milestone a set can reach; both rates come from the same rule the bank uses.
  const club = world?.titles.some(row => row[1] === state.matchSeq && row[0] === `club-${state.cleared - 1}`), was = club ? sponsorCentsH({ ...state, cleared: state.cleared - 1 }) : 0, pays = club ? sponsorCentsH(state) : 0;
  const sponsor = pays > was ? `${dollars(was)} → ${dollars(pays)}${ru ? '/ч' : '/h'}` : undefined;
  // The first win is what starts the income that runs while the player is away: the first reason to come back.
  const live = record?.setup.seed === `${state.athlete.createdAtMs}:delta:${seq}`, wonNow = live ? record!.outcome.winner === 'near' : state.last?.match.winner === 'player_pair';
  const signed = state.wins === 1 && !state.cleared && wonNow ? sponsorCentsH(state) : 0;
  const moments = (world.moments ?? []).filter(row => row[1] === seq).map(momentOf);
  const fact = settledFact({ delta: state, result: live ? { source: 'live', record: record! } : null }), stars = freshStars(world, fact), known = fact?.key ?? fact?.rival ?? '';
  const recognition=!ru?resultRecognition(state,world,fact):undefined;
  const masteryGain=!ru && fact?.live && sportMasteryEnrolled(state) && world.sportMasteryV1?.last[0]===seq ? <MasteryGain state={state} world={world}/> : undefined;
  const here = fact?.won && fact.ground !== undefined && Object.hasOwn(world.rivals, known) && world.rivals[known]!.last[0] === fact.seq && world.rivals[known]!.at?.[fact.ground] === 1 ? fact.ground : undefined;
  const lost = fact && !fact.won && Object.hasOwn(world.rivals, known) ? world.rivals[known] : undefined;
  const net = live ? netTimeOf(record?.matchId) : undefined, plans = fact && Object.hasOwn(world.rivals, known) ? world.rivals[known]!.plans : undefined, tried = Object.keys(plans ?? {}).length > 1;
  const grew = live ? growthOfSet(record, world.grown) : undefined;
  const diagnosis = live && !wonNow ? diagnosisOf(record) : undefined;
  // The base-axis benchmark is not a measured cause of a set loss. Reuse
  // a single actual observation when the verified set is still in memory.
  const lossFacts = live && !wonNow && !ru && !diagnosis && state.cleared===0 &&
    !record?.setup.champion && !record?.setup.bo3Leg && !record?.setup.rankedEventV1 && !record?.setup.rankedCupEventV1 && !state.tour?.active
      ? verifiedLossFactsOf(record) : undefined;
  let observation:Readonly<{label:string;detail:string}>|undefined;
  if (lossFacts && record) {
    const lesson=pointLossLesson(lossFacts.readout,en=>en,true);
    if(lesson) observation={label:'Observed in this set',detail:lesson.fact};
    else if(lossFacts.last?.result.winner==='far'){
      const last=lossFacts.last, terminal=last.events.find(e=>e.kind==='point')?.terminal;
      const stroke=last.events.slice().reverse().find(e=>e.kind==='stroke');
      const far=record.setup.rivalName.split(' & ');
      const detail=pointFeedback(last.result,terminal,last.result.reason==='service_fault'?'double':undefined,
        {alex:record.setup.athletes[0].name,mateo:record.setup.athletes[1].name,mia:far[0],leo:far[1]},record.setup.rivalName,en=>en,
        isDecisiveGlassReturn(last.result,terminal,stroke?.kind==='stroke'?stroke:undefined)).detail;
      if(detail) observation={label:'Final point',detail};
    }
  }
  const living = Boolean(state.livingV1);
  const canTrainDiagnosis = diagnosis?.action.kind === 'drill' && state.athlete.axes[diagnosis.action.axis] < 30 &&
    (living || Boolean(loss?.advice.some(a => a.id === 'drill') && startHomeProgram(state, diagnosis.action.axis) !== state));
  const deal = world.deals?.now && world.deals.now.from < seq, voice = world.said?.[0] === seq;
  if (!stars.length && !world.crown && here === undefined && !deal && !voice && !path && !lost && !moments.length && !lesson && !counted && !turned && !shown && !loss && !diagnosis && !club && !signed && !net && !tried && !grew && !recognition && !masteryGain) return null;
  // The first screen of the result holds one line: what to do after a defeat, the Crown, the club where this pair was beaten for the first time, or what growth has won.
  const clubLine = fact && here !== undefined && <p data-testid="cw-result-ground"><strong>First win over them at {GROUND_NAME[here]}</strong><ClubsWon rival={fact.rival} memory={world.rivals[known]} here={here} /></p>;
  const crownLine = CrownResult({ state, world, fact, road }), entry = club && state.cleared === FRONTIERS.length && <WorldEntry state={state} inc={inc} />;
  // A learner should see their earned lesson without opening Details. Only the
  // exact winning settled ordinary set may take the first-screen feedback line;
  // Crown, title and ranked milestones retain their existing priority.
  const lessonRecognition = !ru && lesson && mentor && fact?.won && !fact.champion && !fact.event && !fact.ranked &&
    !crownLine && !entry && <div className="cw-lesson-recognition" data-testid="cw-result-lesson-recognition"
      aria-label={`Lesson complete: ${lesson.title[0]}, ${mentor.face.name}, ${lessonsDone(world, lesson.mentor)} of 6 lessons`}>
      <img src={mentor.face.src} alt="" width={32} height={32} decoding="async" />
      <span><small>{mentor.face.name} · Lesson complete</small><strong>{lesson.title[0]}</strong></span>
      <span className="cw-lesson-recognition-count"><Check size={15} aria-hidden="true"/>{lessonsDone(world, lesson.mentor)}/6</span>
    </div>;
  const earnedRecognition = recognition && !crownLine && !entry && <div className="cw-earned-recognition" data-testid="cw-earned-recognition" data-kind={recognition.kind}>
    <Medal size={21} aria-hidden="true"/><span><strong>{recognition.title}</strong><small>{recognition.detail}</small></span>
  </div>;
  if (piece === 'advice' && entry) return entry;
  if (piece === 'advice') { const first = loss && (loss.advice.length || diagnosis) ? <LossCoach read={loss} part="advice" planInCta={planInCta} onFix={onFix} busy={busy} ru={ru} living={living} diagnosis={diagnosis} observation={observation} practiceAllowed={practiceAllowed} canTrainDiagnosis={canTrainDiagnosis} /> : crownLine ? null : lessonRecognition || earnedRecognition || clubLine || (grew && <GrowthLine growth={grew} />); return crownLine || first || (!wonNow && masteryGain) ? <div className="cw-result">{crownLine}{first}{!wonNow && masteryGain}</div> : null; }
  const top = shown ? Math.max(shown.before, shown.after) * 1.15 : 1;
  return <div className="cw-result" data-testid="cw-result">
    {!piece && entry}
    {/* A defeat asks "what now": the advice first, the course of the set after it. */}
    {loss && <LossCoach read={loss} part={piece} onFix={onFix} busy={busy} ru={ru} living={living} diagnosis={diagnosis} observation={observation} practiceAllowed={practiceAllowed} canTrainDiagnosis={canTrainDiagnosis} />}
    {(!piece || wonNow) && masteryGain}
    {path && <SetFlow path={path} ru={ru} />}
    {lost && <ClosestSet memory={lost} fresh={lost.near?.[0] === seq} />}
    {grew && (piece !== 'rest' || Boolean(loss?.advice.length || crownLine || clubLine || lessonRecognition || earnedRecognition)) && <GrowthLine growth={grew} />}
    {(net || tried) && <PlanRead net={net} plan={fact?.plan} plans={tried ? plans : undefined} ru={ru} />}
    {fact && stars.length > 0 && <p data-testid="cw-result-stars"><strong>{fact.rival}</strong><RivalStars memory={world.rivals[known]} fresh={stars} /></p>}
    {piece !== 'rest' && crownLine}
    {(piece !== 'rest' || crownLine || lessonRecognition || earnedRecognition) && clubLine}
    {voice && <ResultVoice state={state} world={world} partner={fact?.partner} />}
    {deal && <ResultDeal world={world} />}
    {lesson && <div className="cw-earned" data-testid="cw-result-lesson" style={{ backgroundImage: `linear-gradient(90deg, rgba(10, 20, 32, .35), rgba(10, 20, 32, .9) 45%), ${clubLayers(lesson.mentor, inc?.career?.projects ?? 0)}` }}><img className="cw-face" src={mentor?.face.src} alt="" width={72} height={72} />
      <div><strong>{l(lesson.title)}</strong><Pips have={lesson.step} need={6} label={ru ? `Урок пройден, ${mentor?.face.name}` : `Lesson done, ${mentor?.face.name}`} /><p>{l(lesson.done)}</p></div></div>}
    {sponsor && <p data-testid="cw-result-sponsor"><Coins size={20} aria-hidden="true" /><strong>{ru ? 'Спонсор платит больше' : 'Your sponsor pays more'}</strong><span className="x2-num">{sponsor}</span></p>}
    {club && <p data-testid="cw-result-fans"><Users size={20} aria-hidden="true" /><strong>{state.cleared > 1 ? 'More fans at your courts' : 'Fans now bring your name'}</strong><b className="cw-banner">{you ?? state.athlete.athleteName}</b></p>}
    {signed > 0 && <p data-testid="cw-result-signed"><Coins size={20} aria-hidden="true" /><strong>First sponsor. Pays even while you are away</strong><span className="x2-num">{dollars(signed)}/h</span></p>}
    {counted && !loss && <p data-testid="cw-result-progress">{coach?.face.src && <img className="cw-face" src={coach.face.src} alt="" width={32} height={32} />}<strong>{l(active.title)}</strong><Pips have={world.active!.marks.length} need={active.need} label={ru ? 'Ход урока' : 'Lesson progress'} /></p>}
    {active && runLost(world, fact) && <p data-testid="cw-result-run-lost">{coach?.face.src && <img className="cw-face" src={coach.face.src} alt="" width={32} height={32} />}<strong>{l(active.title)}: the run starts again</strong><Pips have={0} need={active.need} label="Lesson progress" /></p>}
    {moments.map(m => { const Icon = m.axis ? AXIS_ICON[m.axis] : MOMENT_ICON[m.kind]; return <p key={m.id} data-testid="cw-result-moment" data-kind={m.kind}><Icon size={20} aria-hidden="true" /><strong>{l(m.title)}</strong></p>; })}
    {turned && <p data-testid="cw-result-turned"><Swords size={20} aria-hidden="true" /><strong>{ru ? 'Серия прервана' : 'Run broken'}</strong><span className="cw-run">{Array.from({ length: Math.min(8, turned[1].broke![1]) }, (_, i) => <i key={i} />)}</span><Check size={18} aria-hidden="true" /></p>}
    {shown && Axis && <div className="cw-transfer" data-testid="cw-result-transfer"><p><Axis size={20} aria-hidden="true" /><strong>{l(AXIS_NAME[shown.axis])} {shown.from} → {shown.to}</strong></p>
      {([['before', shown.before, shown.setsBefore], ['after', shown.after, shown.setsAfter]] as const).map(([k, value, n]) => <div key={k} data-k={k} style={part(value / top)}><i /><span>{l(factText(shown.axis, value))}</span><small>{ru ? ruCount(n, 'сет', 'сета', 'сетов') : `${n} sets`}</small></div>)}</div>}
  </div>;
}

/** Home: three attributes to train, the running drill and the places in the queue the home has earned. */
export function DrillQueueCard({ state, inc, act, disabled, rival, direction = [], own, t, ru }: { /** Points the player added to an attribute, so that Home shows the number Athlete shows. */ own?: Partial<Record<PrimaryAxisId, number>>; state: DeltaState; inc: IncState | undefined; act?: Act; disabled: boolean; rival?: string; /** Attributes of the build the player chose on Athlete. */ direction?: readonly PrimaryAxisId[]; t: T; ru: boolean }) {
  const { run, note } = useCommand(act, t);
  const [long, setLong] = useState<0 | 1>(0);
  const world = inc?.world;
  if (!inc || !world || !state.development || state.matchSeq < FIRST_SETS) return null;
  const l = (p: Pair) => p[ru ? 1 : 0], home = state.development.home, slots = queueSlots(inc.tier), curve = incCurve(configOf(inc), inc);
  const blocked = disabled || !act || Boolean(state.draft || state.training || state.development.coach);
  const length = (big: 0 | 1) => big ? t('5 min', '5 мин') : t('1 min', '1 мин'), label = ([axis, big]: DrillChoice) => `${l(AXIS_NAME[axis])}, ${length(big)}`;
  const single = world.singleDrillOnly === true;
  const full = Boolean(home) && (single || world.queue.length >= slots), gap = rivalGap(state, rival), last = world.lastDrill, recent = world.form.slice(-5);
  const Now = home && AXIS_ICON[home.axis], Last = last && AXIS_ICON[last[0]], peakOpen = peakDrillsAllowed(state.archive), peak = peakMastery(state, inc);
  const grown = [...direction, ...AXES.filter(a => !direction.includes(a))].map(a => trainingTransfer(world, a)).find(m => m && paidOff(m));
  return <section className="x2-card cw-drills" data-testid="cw-drills" aria-label={t('Training', 'Тренировка')}>
    <div className="cw-head"><strong>{t('Training', 'Тренировка')}</strong>
      <div className="cw-length" role="group" aria-label={t('Drill length', 'Длительность')}>{([0, 1] as const).map(v => <button key={v} type="button" aria-pressed={long === v} onClick={() => setLong(v)}>{length(v)}</button>)}</div></div>
    <div className="cw-axes">{AXES.map(axis => { const Icon = AXIS_ICON[axis], value = state.athlete.axes[axis], total = value + (own?.[axis] ?? 0), p = effortProgress(state, axis, curve), fact = recent.length > 1 ? formValue(recent, axis) : undefined, top = value >= 30 ? peak?.axes.find(x => x.axis === axis) : undefined, mine = direction.includes(axis), gain = drillGain(state, inc, axis) * (long ? 5 : 1);
      return <button key={axis} type="button" data-testid={`cw-drill-${axis}`} disabled={blocked || full || (value >= 30 && !home && !peakOpen)} data-now={home?.axis === axis || undefined} data-mine={mine || undefined} onClick={() => run(single ? { op: 'world-drill', drill: [axis, long] } : { op: 'world-queue', queue: [...world.queue, [axis, long]] })}
        aria-label={`${home && !single ? t('Add to queue', 'В очередь') : t('Start', 'Начать')}: ${label([axis, long])}. ${l(AXIS_NAME[axis])} ${total}. ${t(`+${gain} effort`, `+${gain} усилия`)}${fact === undefined ? '' : `. ${l(factText(axis, fact))}`}${mine ? t('. Your direction', '. Ваше направление') : ''}`}>
        <span className="cw-ring" style={part(top?.next ? top.effort / top.next : p.goal ? p.effort / p.goal : 1)}><Icon size={18} aria-hidden="true" /><b className="x2-num">{total}</b></span><strong>{l(AXIS_NAME[axis])}{mine && <Star size={12} fill="currentColor" aria-hidden="true" />}</strong><small className="x2-num">{top ? `${t('Peak', 'Пик')} ${top.tier ? PEAK_ROMAN[top.tier - 1] : '0'} · ` : ''}+{gain}</small>
        {gap?.axis === axis && <em title={rival}><Swords size={12} aria-hidden="true" />{gap.theirs}</em>}</button>; })}</div>
    <div className="cw-slots">
      {home && Now ? <button type="button" className="cw-slot" data-now="" data-testid="cw-drill-stop" disabled={blocked} style={part(1 - home.remainingMs / home.durationMs)} aria-label={single ? t('Stop training', 'Остановить тренировку') : t('Stop training and clear the queue', 'Остановить тренировку и очистить очередь')} onClick={() => run({ op: 'world-stop' })}><Now size={20} aria-hidden="true" /><small className="x2-num">{home.paused ? t('Pause', 'Пауза') : clock(home.remainingMs)}</small><Square size={11} aria-hidden="true" /></button>
        : last && Last && (peakOpen || state.athlete.axes[last[0]] < 30) && <button type="button" className="x2-btn is-gold cw-wide" data-testid="cw-drill-repeat" disabled={blocked} aria-label={`${t('Repeat', 'Повторить')}: ${label(last)}`} onClick={() => run(single ? { op: 'world-drill', drill: last } : { op: 'world-queue', queue: [last] })}><RotateCcw size={16} aria-hidden="true" />{t('Repeat', 'Повторить')}<Last size={17} aria-hidden="true" />{length(last[1])}</button>}
      {home && !single && [0, 1, 2].map(i => { const q = world.queue[i], Icon = q && AXIS_ICON[q[0]]; return q && Icon ? <button key={i} type="button" className="cw-slot" disabled={blocked} aria-label={`${t('Remove', 'Убрать')}: ${label(q)}`} onClick={() => run({ op: 'world-queue', queue: world.queue.filter((_, k) => k !== i) })}><Icon size={20} aria-hidden="true" /><small>{length(q[1])}</small><X size={11} aria-hidden="true" /></button>
        : <span key={i} className="cw-slot" data-empty={i < slots || undefined} data-locked={i >= slots || undefined}>{i < slots ? <Plus size={18} aria-label={t('Free place', 'Свободное место')} /> : <><Lock size={15} aria-hidden="true" /><small>{t(`Home ${[3, 5, 7][i]}`, `Дом ${[3, 5, 7][i]}`)}</small></>}</span>; })}
    </div>
    {grown && <p className="cw-grown" data-testid="cw-grown"><strong>{l(AXIS_NAME[grown.axis])} {grown.from} → {grown.to}</strong><span>{l(factText(grown.axis, grown.before))} → {l(factText(grown.axis, grown.after)).match(/[\d]+(%| \S+)?/)?.[0]}</span></p>}
    {home && state.cleared >= FRONTIERS.length && <small className="cw-quiet">{t('Ranked events start after training', 'Рейтинговые турниры — после тренировки')}</small>}
    {note}
  </section>;
}

/** Home: the three uses of Cash as things to buy, each filling up toward its price. */
/** Something larger than a trainer's level can be paid for right now. */
export const bigBuyReady = (state: DeltaState, inc: IncState, direction?: readonly PrimaryAxisId[], focus?: string) => Boolean(inc.world && inc.career && state.matchSeq >= FIRST_SETS) &&
  spendPlan(state, inc, direction, focus).some(r => r.id !== 'trainer' && state.athlete.economy.cashCents >= r.cents);
export const drillsOpen = (state: DeltaState) => Boolean(state.development) && state.matchSeq >= FIRST_SETS;
export function SpendCard({ noir = false, state, inc, act, disabled = false, direction, focus, t, ru, routes }: { noir?: boolean; direction?: readonly PrimaryAxisId[]; /** The career goal the player chose. */ focus?: string; state: DeltaState; inc: IncState | undefined; act?: Act; disabled?: boolean; t: T; ru: boolean; routes: HorizonRoutes }) {
  const { run, note } = useCommand(act, t), [looking, look] = useState(false);
  if (!inc?.world || !inc.career || state.matchSeq < FIRST_SETS) return null;
  const rows = spendPlan(state, inc, direction, focus), l = (p: Pair) => p[ru ? 1 : 0], cash = state.athlete.economy.cashCents, home = homeEvolution(Math.min(inc.tier + 1, configOf(inc).maxTiers - 1), configOf(inc).maxTiers, ru, true);
  if (!rows.length) return null;
  const nextHome = rows.find(r => r.id === 'home');
  if (looking && nextHome) return <NextHome noir={noir} state={state} inc={inc} spend={nextHome} act={act} disabled={disabled} onBack={() => look(false)} />;
  const choices = <ul className="cw-spend">{rows.map(r => { const Icon = r.id === 'trainer' ? AXIS_ICON[r.track as PrimaryAxisId] : HeartHandshake, room = (r.id === 'home' || r.id === 'wing') && home ? mobileRoomThumbnail(home.plate.src) ?? home.plate.src : undefined, project = r.id === 'project' ? Number(r.number) : undefined;
      const trainerImg = r.id === 'trainer' && (r.track === 'power' || r.track === 'agility' || r.track === 'control') ? `/assets/career-art/gym/${r.track}-${gymSpriteStage(inc, r.track)}.webp` : undefined;
      return <li key={r.id} data-kind={r.id} data-best={r.best} data-testid={`cw-spend-${r.id}`}><button type="button" disabled={disabled || Boolean(state.draft) || (project ? !act || cash < r.cents : !routes.home)} onClick={e => project ? run({ op: 'career-project', number: project }) : r.id === 'home' ? look(true) : r.id !== 'project' && routes.buy ? routes.buy(r.id, r.track, e.detail === 0) : routes.home?.(e.detail === 0)}>
        {project ? <ProjectPicture number={project} /> : <span className="cw-thumb" style={room ? { backgroundImage: `url("${room}")` } : undefined}>{!room && (trainerImg ? <img src={trainerImg} alt="" width={40} height={40} loading="lazy" decoding="async" /> : <Icon size={30} strokeWidth={1.5} aria-hidden="true" />)}</span>}
        <span className="cw-offer"><strong>{r.id === 'home' && home ? home.name : l(r.title)}</strong> {noir ? <small className="cn-invest-benefit">{r.gives[0]}</small> : <Chips text={r.gives} ru={ru}>{r.after && cash < r.cents && chipsOf(l(r.after)).map(c => <span key={c.label} role="img" aria-label={c.label} title={c.label}><c.icon size={15} aria-hidden="true" /><b className="x2-num">{c.value}</b></span>)}</Chips>}{(!noir||ru||cash<r.cents)&&<span className="cw-bar" style={part(cash / r.cents)} aria-hidden="true"><i /></span>}{noir&&!ru&&<small className="cn-invest-state" data-testid={`cn-invest-shortfall-${r.id}`}>{r.best&&<strong className="cn-invest-suggested">Best now · </strong>}{cash<r.cents?`${formatCashCents(r.cents-cash)} to save`:r.id==='trainer'?(nextHome?'Helps move':'Ready to review'):r.id==='home'||r.id==='wing'?'Total covered':'Ready to fund'}</small>}</span>
        <b className="x2-num">{noir && <small>{r.id === 'home' || r.id === 'wing' ? (!ru?'Review plan':'Plan total') : r.id === 'trainer' ? (!ru?'Review':'Next level') : !ru?(cash>=r.cents?'Fund now':'Goal'):'Fund'}</small>}{noir ? formatCashCents(r.cents) : dollars(r.cents)}{r.best && <Star size={14} fill="currentColor" aria-label={t('Best use now', 'Лучшее сейчас')} />}</b></button></li>; })}</ul>;
  if (noir) return <section className="cn-invest" data-testid="cw-spend"><header><span>Available cash</span><strong>{formatCashCents(cash)}</strong></header>{choices}{note}</section>;
  return <Fold id="cw-spend" open icon={<Coins size={20} aria-hidden="true" />} title={t('Invest', 'Вложить деньги')}>{choices}{note}</Fold>;
}

/** Home: the cabinet. Every title with its own trophy, the score, the pair it was won against and the day. */
export function TitleLog({ notebook=false, inc, owned, album, t, ru }: { notebook?:boolean; inc: IncState | undefined; owned?: readonly string[]; album?: AlbumProps; t: T; ru: boolean }) {
  const world = inc?.world, { open, page } = useAlbum(album, world, ru);
  if (!world) return null;
  const ids = new Set(owned ?? world.titles.map(row => row[0]));
  if (!ids.size) return null;
  const recorded = [...world.titles].reverse().filter(row => ids.has(row[0]));
  const undated = [...ids].filter(id => !recorded.some(row => row[0] === id));
  if(notebook&&!ru){
    const focus=recorded[0];
    const known=(row:typeof recorded[number],lead=false)=><li key={row[0]} data-testid={lead?'cn-cabinet-focus':undefined}><AlbumButton onOpen={open&&(opener=>open({id:`title-${row[0]}`,kind:'title',seq:row[1],title:titleName(row[0])},opener))}><span className="cn-cabinet-art"><TitleArt id={row[0]}/></span><span><small>{lead?'Latest recorded title':setLabel(world,row[1],false)}</small><strong>{titleName(row[0])[0].split(':')[0]}</strong><b>{rivalShown(row[2])} · {row[3]}–{row[4]}</b>{lead&&<small>{setLabel(world,row[1],false)}</small>}</span>{open&&<ArrowRight size={17} aria-hidden="true"/>}</AlbumButton></li>;
    const clubSlots = FRONTIERS.map((f, i) => ({ id: `club-${i}`, name: f.name.replace(/^Frontier\s+\d+\s*·\s*/i, '').replace(/ Circuit| Masters| Arena/, ''), won: ids.has(`club-${i}`) }));
    const nextIdx = clubSlots.findIndex(s => !s.won);
    return <section className="cn-cabinet" data-testid="cw-titles"><div className="cn-cabinet-total"><Trophy size={20} aria-hidden="true"/><strong>{ids.size} earned {ids.size === 1 ? 'title' : 'titles'}</strong></div><ol aria-label="Earned titles">{focus&&known(focus,true)}{recorded.slice(1).map(row=>known(row))}{undated.map(id=><li key={id} data-testid="cw-undated-title"><AlbumButton onOpen={open&&(opener=>open({id:`title-${id}`,kind:'title',seq:0,title:titleName(id)},opener))}><span className="cn-cabinet-art"><TitleArt id={id}/></span><span><strong>{titleName(id)[0].split(':')[0]}</strong><small>Match not recorded</small></span>{open&&<ArrowRight size={17} aria-hidden="true"/>}</AlbumButton></li>)}</ol><div className="cn-cabinet-shelf" aria-label="Club trophy shelf"><h3>Club trophy shelf</h3><ul>{clubSlots.map((slot, i) => <li key={slot.id} data-won={slot.won || undefined} data-next={i === nextIdx || undefined}><span className="cn-shelf-cup" aria-hidden="true"><TitleArt id={slot.id} /></span><strong>{slot.name}</strong><small>{slot.won ? 'Earned' : i === nextIdx ? 'Next up' : 'Ahead'}</small></li>)}</ul></div>{page}</section>;
  }
  return <Fold id="cw-titles" open icon={<Trophy size={20} aria-hidden="true" />} title={t('Trophy cabinet', 'Витрина титулов')} aside={ids.size}>
    <ol className="cw-cabinet" tabIndex={0} aria-label={t('Earned titles', 'Заработанные титулы')}>{recorded.map(row => <li key={row[0]} title={setLabel(world, row[1], ru)}><AlbumButton onOpen={open && (opener => open({ id: `title-${row[0]}`, kind: 'title', seq: row[1], title: titleName(row[0]) }, opener))}><TitleArt id={row[0]} /><b className="x2-num">{row[3]}:{row[4]}</b><strong>{titleName(row[0])[ru ? 1 : 0].split(':')[0]}</strong><small>{rivalShown(row[2])}</small><small>{setDate(world, row[1], ru)}</small></AlbumButton></li>)}
      {undated.map(id => <li key={id} data-testid="cw-undated-title"><AlbumButton onOpen={open && (opener => open({ id: `title-${id}`, kind: 'title', seq: 0, title: titleName(id) }, opener))}><TitleArt id={id}/><strong>{titleName(id)[ru ? 1 : 0].split(':')[0]}</strong><small>{t('Match not recorded','Матч не записан')}</small></AlbumButton></li>)}</ol>{page}
  </Fold>;
}

/** The career's own chapter list on the Career tab. */
export function CareerWorldPanel({ primaryRoad, worldJourney, up, courtNoir = false, extra = [], onResume, rpg, state, inc, act, disabled, t, ru, next, onNext, onCompete, onEventGear, onLeaveTour, onTraining, onPrepare, career, season, record, onAlbum, story, life, strip, mentor, mentorsOpen = true }: { /** Unified Alpha's authoritative pre-Crown road replaces the obsolete generic primary club goal. */ primaryRoad?:ReactNode; worldJourney?:ReactNode; /** The pair Match would open now. */ up?: string; courtNoir?: boolean; /** The road of the career above the goal. */ life?: Omit<RoadProps, 'state' | 'inc'> & { unwatched?: boolean };
  /** Sections the Career tab adds: ranked events, pairs, records. */ extra?: readonly DeckCard[]; /** A started set or a running tour: the way back to it. */ onResume?: (keyboard: boolean) => void; /** The mentor the current chapter asks a lesson of. */ mentor?: number;
  /** The chapters of the story, what opens next and whether the mentors have been met. */ story?: ReactNode; strip?: ReactNode; mentorsOpen?: boolean;
  season?: SeasonSources; /** The last settled Live set, for its own replay. */ record?: LiveMatchRecord; onAlbum?: (goal: HorizonGoal, keyboard: boolean) => void;
  career?: CareerGoals;
  onPrepare?: (needs: readonly Need[], keyboard: boolean) => void; rpg?: RpgState;
  onEventGear?: (tier: SeasonEventId, keyboard: boolean) => void; onLeaveTour?: () => void; onTraining?: (keyboard: boolean) => void;
  state: DeltaState; inc: IncState | undefined; act?: Act; disabled: boolean; t: T; ru: boolean; next?: HorizonGoal; onNext?: (keyboard: boolean) => void; onCompete?: (tier: SeasonEventId, keyboard: boolean) => void;
}) {
  const long = useLongTerm();
  if (!inc?.world || !careerView(state, inc)) return null;
  const club = !primaryRoad && courtNoir && !ru && !disabled ? clubDraw(state, inc.world, inc) : undefined;
  const draw = club && <ClubDraw school={mentorsOpen ? clubMentor(club.club,false)?.school : undefined} draw={club} up={next && clubStep(next) ? up : undefined} since={sinceLastTry(state, inc.world, rpg)} onClub={openClubRivals}
    onPick={onAlbum && ((choice, keyboard) => onAlbum({ id: 'club-draw', term: 'season', route: 'match', choice, have: club.wins, need: club.needed, title: [club.name, club.name] }, keyboard))} />;
  const side = courtNoir && !ru && career?.sources?.road ? sideRoad(state, inc.world, career.sources.road, next) : undefined;
  // Name the existing doorway after the Crown instead of adding another navigation row.
  const worldReached = courtNoir && !ru && state.cleared>=FRONTIERS.length;
  const panels = worldReached ? extra.map(c=>c.id==='pairs'?{...c,label:'World rivals'}:c) : extra;
  return <>{primaryRoad&&<div className="aj-career-primary" data-testid="alpha-career-primary">{primaryRoad}</div>}
    {life && <CareerRoad {...life} state={state} inc={inc} ru={ru} courtNoir={courtNoir} drawn={Boolean(draw)||Boolean(primaryRoad)} />}
    {primaryRoad ? (career?.mine || next?.mine || Boolean(act&&state.matchSeq>=FIRST_SETS)) && <details className="x2-card aj-optional-goals" data-testid="alpha-personal-goals"><summary>Personal development goals</summary><CareerGoal showRoad={false} courtNoir={courtNoir} state={state} inc={inc} act={act} career={career} disabled={disabled} next={next?.mine?next:undefined} onNext={next?.mine&&!disabled?onNext:undefined} t={t} ru={ru}/></details>
      : <div className={life && 'cw-road-goal'}><CareerGoal side={side} onSide={disabled ? undefined : onAlbum} draw={draw} worldJourney={worldJourney} courtNoir={courtNoir} onResume={onResume} state={state} inc={inc} act={act} career={career} disabled={disabled} next={next} onNext={disabled ? undefined : onNext} t={t} ru={ru} /></div>}
    {strip}
    <Deck sheet id="cw-career-deck" label={t('Career', 'Карьера')} cards={[
      { id: 'story', label: t('Story', 'Сюжет'), icon: BookOpen, off: !story, mark: life?.unwatched, panel: story },
      { id: 'mentors', label: t('Mentors', 'Уроки'), icon: GraduationCap, off: !mentorsOpen, panel: <MentorBoard notebook={courtNoir&&!ru} first={mentor} state={state} inc={inc} act={act} disabled={disabled} onPrepare={onPrepare} t={t} ru={ru} /> },
      { id: 'season', label: t('Season', 'Сезон'), icon: CalendarDays, off: state.cleared < FRONTIERS.length || !long?.actualCompetitionWorld,
        panel: <TourBoard courtNoir={courtNoir} state={state} inc={inc} rpg={rpg} act={act} season={season} disabled={disabled} t={t} ru={ru} onCompete={onCompete} onGear={onEventGear} onLeaveTour={onLeaveTour} onTraining={onTraining} /> },
      { id: 'stats', label: t('Stats', 'Цифры'), icon: BarChart3, off: state.matchSeq < NUMBERS_FROM,
        panel: <Fold id="cw-numbers" open icon={<Medal size={20} aria-hidden="true" />} title={t('Career in numbers', 'Карьера в цифрах')}><CareerNumbers notebook={courtNoir && !ru} state={state} rpg={rpg} t={t} ru={ru} /></Fold> },
      { id: 'album', label: !ru && sportMasteryEnrolled(state) && inc.world?.sportMasteryV1 && !inc.career?.log.length && !chronicle(inc.world, []).length ? 'Mastery' : t('Album', 'Летопись'), icon: Images, off: !(sportMasteryEnrolled(state) && inc.world?.sportMasteryV1) && !inc.career?.log.length && !chronicle(inc.world, []).length,
        panel: <Chronicle notebook={courtNoir&&!ru} inc={inc} album={{ state, season, record, onNext: disabled ? undefined : onAlbum }} t={t} ru={ru} /> },
      ...panels,
    ]} /></>;
}
