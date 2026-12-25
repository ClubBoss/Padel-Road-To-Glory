import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { Check, ChevronRight, Dumbbell, HeartHandshake, House, Lock, Medal, Play, Shirt, Sparkles, Star, Swords, Trophy, Users, Video, X, GraduationCap, Building2, Coins, type LucideIcon } from 'lucide-react';
import type { IncState } from '../incrementalV02/state';
import { duetMatchdayBackdrop } from '../duetVisualExcellence/matchdayArt';
import { OpeningBoard } from '../livingStory/StoryOpening';
import { livingStory } from '../livingStory/storyModel';
import { clubMentor } from '../livingWorld7/boardModel';
import type { DeltaState } from '../w19/deltaEngine';
import { partnerPortrait } from '../waveX2/PlaytestKit';
import type { HorizonGoal } from '../waveX2/careerHorizonPlan';
import { resolveX3PairArt } from '../waveX3/waveX3Assets';
import { clubLayers } from './clubs';
import type { Feature, Opening } from './opening';
import type { Chapter, QuestKind } from './quests';
import { BEATS, CHAPTER_CLUB, CHAPTER_FACE, NAMES, type Prop, type Who } from './storyBeats';
import { faceArt } from './careerArt';
import './story.css';

type T = (en: string, ru: string) => string;
const pairFace = (pair: string, second: boolean) => { const art = resolveX3PairArt(pair, true, true, true); return art.kind === 'busts' ? second ? art.thumbB : art.thumbA : undefined; };
/** Everyone in the story wears the face they already have in the career. */
const FACE: Readonly<Record<Who, () => string | undefined>> = {
  elena: () => clubMentor(0, false)?.face.src, nora: () => faceArt('Nora', '/assets/max-art/nora.webp'), mia: () => pairFace('Mia & Leo', false), leo: () => pairFace('Mia & Leo', true),
  sofia: () => partnerPortrait('partner_sofia', true), lucas: () => partnerPortrait('partner_lucas', true), mateo: () => partnerPortrait('partner_mateo', true),
  helena: () => pairFace('Helena & Marco', false), marco: () => pairFace('Helena & Marco', true),
};
const stage = (club: number, funded: number): CSSProperties => ({ '--stage': clubLayers(club, funded) }) as CSSProperties;
const part = (n: number): CSSProperties => ({ '--part': `${Math.round(Math.max(0, Math.min(1, n)) * 100)}%` }) as CSSProperties;

function Invitation({ signed, ru }: { signed: boolean; ru: boolean }) {
  return <div className="cw-invite" role="img" aria-label={signed ? (ru ? 'Приглашение на финал: две подписи' : 'Final invitation with both signatures') : ru ? 'Приглашение на финал: подписал только Марко' : 'Final invitation signed by Marco only'}>
    <strong>{ru ? 'Приглашение на финал' : 'Final invitation'}</strong><i /><i /><span><b>{NAMES.marco[ru ? 1 : 0]}</b><b data-empty={!signed || undefined}>{signed ? NAMES.elena[ru ? 1 : 0] : ''}</b></span></div>;
}
function PropArt({ prop, ru }: { prop: Prop; ru: boolean }) {
  return prop === 'board' || prop === 'score' ? <div className="cw-board"><OpeningBoard beat={prop === 'board' ? 0 : 1} /></div> : <Invitation signed={prop === 'signed'} ru={ru} />;
}

/** One chapter as a short scene: the place, the people and one line at a time. It can be left at any moment and seen again later. */
export function StoryScene({ state, inc, chapter, onClose, ru }: { state: DeltaState; inc: IncState | undefined; chapter: number; onClose: () => void; ru: boolean }) {
  const box = useRef<HTMLDialogElement>(null), next = useRef<HTMLButtonElement>(null), [at, setAt] = useState(0);
  useLayoutEffect(() => { const node = box.current; if (node && !node.open) node.showModal?.(); return () => node?.close?.(); }, []);
  useEffect(() => { next.current?.focus({ preventScroll: true }); }, []);
  const beats = BEATS[chapter] ?? BEATS[0]!, beat = beats[Math.min(at, beats.length - 1)]!, last = at >= beats.length - 1;
  const entry = livingStory(state, ru, true)[chapter], l = (p: readonly [string, string]) => p[ru ? 1 : 0];
  if (!entry) return null;
  const forward = () => last ? onClose() : setAt(at + 1);
  // The clubs have portrait paintings of their courts; the hometown hall has its own stage picture.
  const club = CHAPTER_CLUB[chapter] ?? 0, court = club > 0 ? duetMatchdayBackdrop(club) : null;
  const place = court ? { '--stage': `url("${court}")` } as CSSProperties : stage(club, inc?.career?.projects ?? 0);
  return <dialog ref={box} className="cw-scene" data-court={court ? '' : undefined} data-testid="cw-scene" data-chapter={chapter} aria-label={entry.title} style={place} onCancel={e => { e.preventDefault(); onClose(); }}>
    <header><ol aria-hidden="true">{beats.map((b, i) => <li key={b.text[0]} data-on={i <= at || undefined} />)}</ol>
      <div><span><small>{ru ? `Глава ${chapter + 1}` : `Chapter ${chapter + 1}`}</small><strong>{entry.title}</strong></span>
        <button type="button" className="cw-scene-x" data-testid="cw-scene-close" aria-label={ru ? 'Пропустить сцену' : 'Skip the scene'} onClick={onClose}><X size={22} aria-hidden="true" /></button></div></header>
    <div className="cw-scene-stage" key={at} data-prop={beat.prop} onClick={forward}>
      {beat.prop && <PropArt prop={beat.prop} ru={ru} />}
      {beat.who.length > 0 && <div className="cw-scene-cast" data-many={beat.who.length > 1 || undefined}>{beat.who.map(who => <figure key={who}><img src={FACE[who]()} alt="" decoding="async" /><figcaption>{l(NAMES[who])}</figcaption></figure>)}</div>}
    </div>
    <footer><p aria-live="polite" data-testid="cw-scene-line">{l(beat.text)}</p>
      <button ref={next} type="button" className="x2-cta is-block" data-testid="cw-scene-next" onClick={forward}>{last ? <><Play size={18} aria-hidden="true" />{ru ? 'Играть дальше' : 'Play on'}</> : <>{ru ? 'Дальше' : 'Next'}<ChevronRight size={18} aria-hidden="true" /></>}</button></footer>
  </dialog>;
}

const KIND: Readonly<Record<QuestKind, LucideIcon>> = { match: Swords, title: Trophy, gear: Shirt, train: Dumbbell, points: Star, lesson: GraduationCap, partner: Users, home: House, club: Building2, medal: Medal, cup: Trophy };
/** Home: the chapter being lived, its steps as marks on a road, and the one to do now. */
export function QuestCard({ state, inc, chapter, unread, onScene, onGo, disabled = false, ru }: { state: DeltaState; inc: IncState; chapter: Chapter; unread: boolean; onScene: (chapter: number) => void; onGo?: (goal: HorizonGoal, keyboard: boolean) => void; disabled?: boolean; ru: boolean }) {
  const [picked, pick] = useState<string>(), l = (p: readonly [string, string]) => p[ru ? 1 : 0];
  const entry = livingStory(state, ru, true)[chapter.id], shown = chapter.quests.find(q => q.id === picked) ?? chapter.now, face = FACE[CHAPTER_FACE[chapter.id]!]();
  if (!entry) return null;
  return <section className="x2-card cw-story" data-testid="cw-quests" data-chapter={chapter.id} aria-label={ru ? 'История карьеры' : 'Career story'}>
    <button type="button" className="cw-story-head" data-testid="cw-story-open" data-unread={unread || undefined} style={stage(CHAPTER_CLUB[chapter.id]!, inc.career?.projects ?? 0)} onClick={() => onScene(chapter.id)}>
      <img src={face} alt="" width={64} height={64} decoding="async" /><span><small>{ru ? `Глава ${chapter.id + 1} из 7` : `Chapter ${chapter.id + 1} of 7`}</small><strong>{entry.title}</strong></span>
      <i aria-hidden="true"><Play size={18} fill="currentColor" /></i><span className="cw-sr">{ru ? 'Смотреть сцену' : 'Watch the scene'}</span></button>
    <ol className="cw-steps" aria-label={ru ? 'Шаги главы' : 'Chapter steps'}>{chapter.quests.map(q => { const Icon = KIND[q.kind]; return <li key={q.id} data-done={q.done || undefined}>
      <button type="button" data-testid={`cw-quest-${q.id}`} data-now={q === shown || undefined} data-main={q.main} aria-pressed={q === shown} aria-label={`${l(q.name)}. ${q.done ? (ru ? 'Готово' : 'Done') : `${q.have}/${q.need}`}`} style={part(q.have / q.need)} onClick={() => pick(q.id)}>
        <Icon size={22} aria-hidden="true" />{q.done && <b aria-hidden="true"><Check size={12} strokeWidth={4} /></b>}</button></li>; })}</ol>
    {shown && (shown.done ? <p className="cw-step-done" data-testid="cw-quest-done"><Check size={18} strokeWidth={3} aria-hidden="true" />{l(shown.name)}</p>
      : <button type="button" className="cw-step-go" data-testid="cw-quest-go" disabled={disabled || !onGo} onClick={e => onGo?.(shown.goal, e.detail === 0)}><strong>{l(shown.name)}</strong>{shown.need > 1 && <span className="x2-num">{shown.have}/{shown.need}</span>}<ChevronRight size={20} aria-hidden="true" /></button>)}
  </section>;
}

/** Result: the same road, with the steps this set has finished already ticked. */
export function ResultSteps({ chapter, onGo, busy, ru }: { chapter: Chapter | undefined; onGo?: (goal: HorizonGoal, keyboard: boolean) => void; busy?: boolean; ru: boolean }) {
  if (!chapter?.now) return null;
  const { quests, now } = chapter;
  return <button type="button" className="cw-result-steps" data-testid="cw-result-steps" disabled={busy || !onGo} onClick={e => onGo?.(now.goal, e.detail === 0)}>
    <span className="cw-result-marks" role="img" aria-label={ru ? `Шаги главы: ${quests.filter(q => q.done).length} из ${quests.length}` : `Chapter steps: ${quests.filter(q => q.done).length} of ${quests.length}`}>{quests.map(q => { const Icon = q.done ? Check : KIND[q.kind]; return <i key={q.id} data-done={q.done || undefined} data-now={q === now || undefined}><Icon size={15} strokeWidth={q.done ? 4 : 2} aria-hidden="true" /></i>; })}</span>
    <strong>{now.name[ru ? 1 : 0]}</strong><ChevronRight size={18} aria-hidden="true" /></button>;
}

/** Career: all seven chapters on one shelf. A chapter still ahead shows only what opens it. */
export function StoryShelf({ state, inc, seen, onScene, ru }: { state: DeltaState; inc: IncState | undefined; seen: number; onScene: (chapter: number) => void; ru: boolean }) {
  const open = livingStory(state, ru, true), l = (p: readonly [string, string]) => p[ru ? 1 : 0], list = useRef<HTMLOListElement>(null), count = open.length;
  // Start at the newest chapter, so a long career does not open on its first page.
  useLayoutEffect(() => { const box = list.current, card = box?.children[count - 1] as HTMLElement | undefined; if (box && card) box.scrollLeft = Math.max(0, card.offsetLeft - 48); }, [count]);
  return <section className="x2-card cw-shelf-story" data-testid="cw-story-shelf" aria-label={ru ? 'История' : 'Story'}>
    <div className="cw-head"><strong>{ru ? 'Несыгранный финал' : 'Unfinished Final'}</strong><span className="cw-aside">{count}/7</span></div>
    <ol ref={list}>{AHEAD.map((ahead, id) => { const entry = open[id]; return <li key={id}>
      {entry ? <button type="button" data-testid={`cw-chapter-${id}`} data-unread={id >= seen || undefined} style={stage(CHAPTER_CLUB[id]!, inc?.career?.projects ?? 0)} onClick={() => onScene(id)}><img src={FACE[CHAPTER_FACE[id]!]()} alt="" width={56} height={56} decoding="async" loading="lazy" /><strong>{entry.title}</strong></button>
        : <span className="cw-chapter-ahead"><Lock size={20} aria-hidden="true" /><strong>{l(ahead)}</strong></span>}</li>; })}</ol>
  </section>;
}
const AHEAD: readonly (readonly [string, string])[] = [['Start', 'Начало'], ['First win', 'Первая победа'], ['Club title', 'Титул клуба'], ['Regional title', 'Титул региона'], ['Masters title', 'Титул мастеров'], ['Arena title', 'Титул Арены'], ['Three Arena cups', 'Три кубка Арены']];

const FEATURE: Readonly<Record<Feature, LucideIcon>> = { gear: Shirt, mentors: GraduationCap, invest: Coins, talents: Sparkles, clips: Video, pairs: Swords, goals: Star, partner: HeartHandshake };
/** What has just opened, or what opens next. One line, and a way to have everything at once. */
export function OpeningStrip({ opening, onLook, onAll, t, ru }: { opening: Opening; onLook?: (id: Feature, keyboard: boolean) => void; onAll?: () => void; t: T; ru: boolean }) {
  const l = (p: readonly [string, string]) => p[ru ? 1 : 0], fresh = opening.fresh[0], next = opening.next;
  if (fresh && onLook) { const Icon = FEATURE[fresh.id];
    return <button type="button" className="cw-opened" data-testid="cw-opened" data-feature={fresh.id} onClick={e => onLook(fresh.id, e.detail === 0)}><i><Icon size={22} aria-hidden="true" /></i><span><small>{t('Now open', 'Открылось')}</small><strong>{l(fresh.name)}</strong></span><ChevronRight size={20} aria-hidden="true" /></button>; }
  if (!next) return null;
  const Icon = FEATURE[next.id];
  return <div className="cw-ahead" data-testid="cw-ahead" data-feature={next.id}><i><Icon size={18} aria-hidden="true" /><Lock size={11} aria-hidden="true" /></i><span><strong>{l(next.name)}</strong><small>{l(next.after)}</small></span>
    {onAll && <button type="button" className="x2-btn is-small is-quiet" data-testid="cw-open-all" onClick={onAll}>{t('Open all', 'Открыть всё')}</button>}</div>;
}
