import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { ListChecks, Check, ChevronLeft, ChevronRight, Dumbbell, HeartHandshake, House, Lock, Medal, Play, Shield, Shirt, Sparkles, Star, Swords, Trophy, Users, Video, X, GraduationCap, Building2, Coins, type LucideIcon, Target } from 'lucide-react';
import type { IncState } from '../incrementalV02/state';
import { duetMatchdayBackdrop } from '../duetVisualExcellence/matchdayArt';
import { OpeningBoard } from '../livingStory/StoryOpening';
import { clubMentor } from '../livingWorld7/boardModel';
import { partnerPortrait } from '../waveX2/PlaytestKit';
import type { HorizonGoal } from '../waveX2/careerHorizonPlan';
import { pairFace } from './pairFace';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { clubLayers } from './clubs';
import type { Feature, Opening } from './opening';
import type { Chapter, QuestKind } from './quests';
import { TitleArt } from './CareerWorld';
import { BEATS, NAMES, PEOPLE_BEATS, type Prop, type Who } from './storyBeats';
import { BOOK_ONE, CHAPTER_COUNT, chapterTitle, chapterClub, chapterFace, pageRows, personScene, type SceneId } from './storyline';
import { titleName } from './view';
import { BAKERY, chapterPlace, faceArt, GIRL_FACE, STORY_FACE } from './careerArt';
import { openSheet, Sheet } from './Sheet';
import { alphaTest } from './alphaTest';
import type { AlphaInterlude, AlphaMainQuest } from './alphaStoryContent';
import type { Beat } from './storyBeats';
import { venueName } from '../waveX2/waveX2Model';
import { DuckRacket, LostPair, RaffleTicket, type Peel } from './Keepsake';
import './story.css';
import './alphaStory.css';

type T = (en: string, ru: string) => string;
/** Everyone in the story wears the face they already have in the career. */
export const FACE: Readonly<Record<Who, () => string | undefined>> = {
  rosa: () => STORY_FACE.rosa, maestro: () => STORY_FACE.maestro,
  elena: () => clubMentor(0, false)?.face.src, nora: () => faceArt('Nora', '/assets/max-art/nora.webp'), sam: () => pairFace('Nora & Sam', true), girl: () => GIRL_FACE, mia: () => pairFace('Mia & Leo', false), leo: () => pairFace('Mia & Leo', true),
  sofia: () => partnerPortrait('partner_sofia', true), lucas: () => partnerPortrait('partner_lucas', true), mateo: () => partnerPortrait('partner_mateo', true),
  helena: () => pairFace('Helena & Marco', false), marco: () => pairFace('Helena & Marco', true),
};
export const stage = (club: number, funded: number): CSSProperties => ({ '--stage': clubLayers(club, funded) }) as CSSProperties;
export const part = (n: number): CSSProperties => ({ '--part': `${Math.round(Math.max(0, Math.min(1, n)) * 100)}%` }) as CSSProperties;

function Invitation({ signed, ru }: { signed: boolean; ru: boolean }) {
  return <div className="cw-invite" role="img" aria-label={signed ? (ru ? 'Приглашение на финал: две подписи' : 'Final invitation with both signatures') : ru ? 'Приглашение на финал: подписал только Марко' : 'Final invitation signed by Marco only'}>
    <strong>{ru ? 'Приглашение на финал' : 'Final invitation'}</strong><i /><i /><span><b>{NAMES.marco[ru ? 1 : 0]}</b><b data-empty={!signed || undefined}>{signed ? NAMES.elena[ru ? 1 : 0] : ''}</b></span></div>;
}
/** The cup each chapter of the second book was won with: the last line written on its page. */
const PAGE_CUP: Readonly<Record<number, string>> = { 8: 'cup-open', 9: 'cup-regional', 10: 'cup-national', 11: 'cup-world' };
/** The best pairs of the hometown club. The player is not there yet, then last, then first. */
const LADDER = FRONTIERS[0]!, CLUB_PAIRS = [LADDER.champion.name, ...[...LADDER.ordinaryRivals].reverse().map(r => r.name)];
function NameBoard({ place, you = 'You & Mateo' }: { place: 0 | 1 | 2; you?: string }) {
  const rows = place === 2 ? [you, ...CLUB_PAIRS] : place === 1 ? [...CLUB_PAIRS, you] : CLUB_PAIRS;
  return <div className="cw-page is-names" role="img" aria-label={`Club board: ${rows.join(', ')}`}><ol>{rows.map((name, i) => <li key={name} data-you={name === you || undefined}><b className="x2-num">{i + 1}</b><strong>{name}</strong>{i === 0 && <Trophy size={20} aria-hidden="true" />}</li>)}
    {place === 0 && <li data-blank=""><b className="x2-num">{rows.length + 1}</b></li>}</ol></div>;
}
/** The clean page Elena left for future matches, filled with the player's own titles and scores. */
function BoardPage({ inc, chapter, ru }: { inc: IncState | undefined; chapter: number; ru: boolean }) {
  const cup = PAGE_CUP[chapter], rows = pageRows(inc?.world, cup, chapter === BOOK_ONE), missing = cup && rows.at(-1)?.[0] !== cup;
  return <div className="cw-page"><ol>{(missing ? rows.slice(-3) : rows).map(row => <li key={row[0]}><TitleArt id={row[0]} /><strong>{titleName(row[0])[ru ? 1 : 0].split(': ').at(row[0].startsWith('club') ? 0 : -1)}</strong><b className="x2-num">{row[3]}:{row[4]}</b></li>)}
    {missing && <li><TitleArt id={cup} /><strong>{titleName(cup)[ru ? 1 : 0].split(': ').at(-1)}</strong></li>}
    {chapter === BOOK_ONE && <li data-small=""><Swords aria-hidden="true" /><strong>First cup set won</strong><Check size={18} strokeWidth={4} aria-hidden="true" /></li>}
    <li data-blank="" aria-hidden="true" /></ol></div>;
}
function PropArt({ prop, inc, chapter, ru, individual }: { prop: Prop; inc: IncState | undefined; chapter: number; ru: boolean; individual?: boolean }) {
  if (prop === 'page') return <BoardPage inc={inc} chapter={chapter} ru={ru} />;
  if (prop.startsWith('names')) return <NameBoard place={Number(prop.at(-1)) as 0 | 1 | 2} you={individual?'You':undefined} />;
  if (prop.startsWith('duck')) return <div className="cw-keepsake" role="img" aria-label="A pink racket with a duck on it"><DuckRacket peel={Number(prop.at(-1)) as Peel} /></div>;
  if (prop === 'ticket') return <div className="cw-keepsake" role="img" aria-label="Raffle ticket number one"><RaffleTicket /></div>;
  if (prop === 'pair' || prop === 'weight') return <div className="cw-board is-pair" role="img" aria-label="An old photo: two shadows at the net"><LostPair {...(prop === 'weight' ? { score: '3:2' } : {})} /></div>;
  if (prop === 'paper') return <div className="cw-page is-paper" aria-hidden="true"><small>The Morning Set</small><strong>Local player wins a set</strong><i /><i /><span>Weather: page 7</span></div>;
  if (prop === 'closed') return <div className="cw-page is-closed" aria-hidden="true"><strong>Closed</strong><span>Gone to a match</span></div>;
  if (prop === 'newcomer') return <div className="cw-page is-new" role="img" aria-label={ru ? 'Чистая карточка новичка' : 'A newcomer’s blank card'}><Users aria-hidden="true" /><i /><i /></div>;
  return prop === 'invitation' || prop === 'signed' ? <Invitation signed={prop === 'signed'} ru={ru} />
    : <div className="cw-board"><OpeningBoard beat={prop === 'board' ? 0 : 1} {...(prop === 'filled' ? { score: '4:6' } : {})} /></div>;
}

/** Where a person's scene stands: at home for old friends, in their own club for the others. */
const PERSON_CLUB: Readonly<Partial<Record<Who, number>>> = { sofia: 1, lucas: 2, marco: 3 };
/** Present only the artefact in the current authored beat; never preview the next clue. */
const PROP_LABEL: Readonly<Record<Prop, string>> = {
  names0:'Club noticeboard',names1:'Club noticeboard',names2:'Club noticeboard',
  duck0:'Raffle racket',duck1:'Raffle racket',duck2:'Raffle racket',duck3:'Raffle racket',
  paper:'The Morning Set',pair:'Old photograph',closed:'Notice',ticket:'Raffle ticket',
  weight:'Old photograph',board:'Old photograph',score:'Blank final score',
  invitation:'Final invitation',signed:'Signed invitation',page:'Title record',
  filled:'Recorded score',newcomer:'New player card',
};
/** One chapter, or one scene of a person, as a short scene: the place, the people and one line at a time. It can be left at any moment and seen again later. */
export function StoryScene({ inc, scene, interlude, replacement, onClose, ru, courtNoir = false }: { courtNoir?: boolean; inc: IncState | undefined; scene?: SceneId; interlude?: AlphaInterlude; replacement?: readonly Beat[]; onClose: () => void; ru: boolean }) {
  const box = useRef<HTMLDialogElement>(null), next = useRef<HTMLButtonElement>(null), [at, setAt] = useState(0);
  useLayoutEffect(() => { const node = box.current; if (node && !node.open) node.showModal?.(); return () => node?.close?.(); }, []);
  useEffect(() => { next.current?.focus({ preventScroll: true }); }, []);
  const noirScene = courtNoir && !ru, cinematic = noirScene && alphaTest();
  const person = scene===undefined?undefined:personScene(scene), chapter = typeof scene === 'number' ? scene : -1, l = (p: readonly [string, string]) => p[ru ? 1 : 0];
  const beats = cinematic&&interlude ? interlude.beats : cinematic&&replacement ? replacement : person ? PEOPLE_BEATS[person[0]][person[1] - 1] : BEATS[chapter];
  if (!beats) return null;
  const beat = beats[Math.min(at, beats.length - 1)]!, last = at >= beats.length - 1, title = interlude?.title ?? (person ? l(NAMES[person[0]]) : l(chapterTitle(chapter,Boolean(replacement))));
  const forward = () => last ? onClose() : setAt(n => Math.min(n + 1, beats.length - 1));
  const back = () => setAt(n => Math.max(0,n - 1));
  // The clubs have portrait paintings of their courts; the hometown hall has its own stage picture.
  const club = interlude?.club ?? (person ? PERSON_CLUB[person[0]] ?? 0 : (chapter>=0?chapterClub(chapter,Boolean(replacement)):0)), court = (replacement&&chapter<8?undefined:chapterPlace(chapter)) ?? (club > 0 ? duetMatchdayBackdrop(club) : null);
  const place = beat.place === 'bakery' ? { '--stage': `url("${BAKERY}")` } as CSSProperties : court ? { '--stage': `url("${court}")` } as CSSProperties : stage(club, inc?.career?.projects ?? 0);
  const where = beat.place === 'bakery' ? 'Rosa’s bakery' : venueName(FRONTIERS[club]?.name ?? FRONTIERS[0]!.name, false);
  return <dialog ref={box} className="cw-scene" data-alpha-story={cinematic || undefined} data-cn-story={noirScene || undefined} data-court={court || beat.place ? '' : undefined} data-testid="cw-scene" data-chapter={person || interlude ? undefined : chapter} data-scene={interlude?.id??scene} aria-label={title} style={place} onCancel={e => { e.preventDefault(); onClose(); }}>
    <header><ol aria-hidden="true">{beats.map((b, i) => <li key={b.text[0]} data-on={i <= at || undefined} data-current={cinematic && i===at || undefined} />)}</ol>
      <div><span><small>{interlude?'Story moment':person ? (ru ? `Сцена ${person[1]} из 3` : `Scene ${person[1]} of 3`) : ru ? `Глава ${chapter + 1}` : `Chapter ${chapter + 1}`}</small><strong>{title}</strong></span>
        <button type="button" className="cw-scene-x" data-testid="cw-scene-close" aria-label={ru ? 'Пропустить сцену' : 'Skip the scene'} title={cinematic?'Replay any earned scene in Story':undefined} onClick={onClose}>{cinematic || chapter === 0 && !ru ? 'Skip' : <X size={22} aria-hidden="true" />}</button></div></header>
    <div className="cw-scene-stage" key={at} data-prop={beat.prop} data-cast={cinematic?beat.who.length:undefined} onClick={forward}>
      {cinematic && <small className="alpha-story-location" data-testid="alpha-story-location">{where}</small>}
      {beat.prop && (cinematic?<div className="alpha-story-prop" data-testid="alpha-story-prop">
        <PropArt prop={beat.prop} inc={inc} chapter={chapter} ru={ru} individual={Boolean(replacement)}/><span>{PROP_LABEL[beat.prop]}</span>
      </div>:<PropArt prop={beat.prop} inc={inc} chapter={chapter} ru={ru} />)}
      {beat.who.length > 0 && <div className="cw-scene-cast" data-many={beat.who.length > 1 || undefined}>{beat.who.map(who => <figure key={who}><img src={FACE[who]()} alt="" decoding="async" /><figcaption>{l(NAMES[who])}</figcaption></figure>)}</div>}
    </div>
    <footer>
      {noirScene ? <div className="cw-scene-dialogue">
        <span className="cw-scene-counter x2-num" aria-hidden="true">{cinematic?'Moment ':''}{at + 1} / {beats.length}</span>
        <p aria-live="polite" data-testid="cw-scene-line">{l(beat.text)}</p>
      </div> : <p aria-live="polite" data-testid="cw-scene-line">{l(beat.text)}</p>}
      {cinematic ? <div className="alpha-story-controls"><button type="button" className="alpha-story-back" data-testid="cw-scene-back" aria-label="Previous moment" disabled={at===0} onClick={back}><ChevronLeft size={18} aria-hidden="true"/>Back</button>
        <button ref={next} type="button" className="x2-cta is-block" data-testid="cw-scene-next" onClick={forward}>{last ? 'Return to game' : <>Next<ChevronRight size={18} aria-hidden="true"/></>}</button>
      </div>:<button ref={next} type="button" className="x2-cta is-block" data-testid="cw-scene-next" onClick={forward}>{last ? <><Play size={18} aria-hidden="true" />{ru ? 'Играть дальше' : 'Play on'}</> : <>{ru ? 'Дальше' : 'Next'}<ChevronRight size={18} aria-hidden="true" /></>}</button>}</footer>
  </dialog>;
}

export const KIND: Readonly<Record<QuestKind, LucideIcon>> = { match: Swords, title: Trophy, gear: Shirt, train: Dumbbell, points: Star, lesson: GraduationCap, partner: Users, home: House, club: Building2, medal: Medal, cup: Trophy, tour: Medal, defence: Shield, rival: Swords, clips: Video };
/** Home: the chapter being lived, its steps as marks on a road, and the one to do now. */
export function QuestCard({ inc, chapter, storyChapter, mainQuest, unread, person, onScene, onGo, disabled = false, ru }: { inc: IncState; chapter: Chapter; storyChapter?: number; mainQuest?: AlphaMainQuest; unread: boolean; /** A person whose new scene is waiting. */ person?: SceneId; onScene: (scene: SceneId) => void; onGo?: (goal: HorizonGoal, keyboard: boolean) => void; disabled?: boolean; ru: boolean }) {
  const sheet = useRef<HTMLDialogElement>(null), [picked, pick] = useState<string>(), l = (p: readonly [string, string]) => p[ru ? 1 : 0];
  const alpha=storyChapter!==undefined, scene=storyChapter??chapter.id;
  const shown = chapter.quests.find(q => q.id === picked) ?? chapter.now, face = FACE[chapterFace(scene,alpha)](), who = person === undefined ? undefined : personScene(person)?.[0];
  const card = <section className="x2-card cw-story" data-testid="cw-quests" data-chapter={scene} aria-label={ru ? 'История карьеры' : 'Career story'}>
    <button type="button" className="cw-story-head" data-testid="cw-story-open" data-unread={unread || undefined} style={stage(chapterClub(scene,alpha), inc.career?.projects ?? 0)} onClick={() => onScene(scene)}>
      <img src={face} alt="" width={64} height={64} decoding="async" /><span><small>{ru ? `Глава ${scene + 1} из ${CHAPTER_COUNT}` : `Chapter ${scene + 1} of ${CHAPTER_COUNT}`}</small><strong>{l(chapterTitle(scene,alpha))}</strong></span>
      <i aria-hidden="true"><Play size={18} fill="currentColor" /></i><span className="cw-sr">{ru ? 'Смотреть сцену' : 'Watch the scene'}</span></button>
    {mainQuest && <p className="cw-main-quest-note" data-testid="alpha-main-quest-detail"><strong>{mainQuest.next}</strong>{mainQuest.detail ? <small>{mainQuest.detail}</small> : null}<small>Optional career activities below</small></p>}
    <ol className="cw-steps" aria-label={ru ? 'Шаги главы' : alpha?'Optional career activities':'Chapter steps'}>{chapter.quests.map(q => { const Icon = KIND[q.kind]; return <li key={q.id} data-done={q.done || undefined}>
      <button type="button" data-testid={`cw-quest-${q.id}`} data-now={q === shown || undefined} data-main={!alpha&&q.main||undefined} aria-pressed={q === shown} aria-label={`${l(q.name)}. ${q.done ? (ru ? 'Готово' : 'Done') : `${q.have}/${q.need}`}`} style={part(q.have / q.need)} onClick={() => pick(q.id)}>
        <Icon size={22} aria-hidden="true" />{q.done && <b aria-hidden="true"><Check size={12} strokeWidth={4} /></b>}</button></li>; })}</ol>
    {shown && (shown.done ? <p className="cw-step-done" data-testid="cw-quest-done"><Check size={18} strokeWidth={3} aria-hidden="true" />{l(shown.name)}</p>
      : <button type="button" className="cw-step-go" data-testid="cw-quest-go" disabled={disabled || !onGo} onClick={e => onGo?.(shown.goal, e.detail === 0)}><img src={FACE[shown.who]()} alt={l(NAMES[shown.who])} width={36} height={36} decoding="async" /><strong>{l(shown.name)}</strong>{shown.need > 1 && <span className="x2-num">{shown.have}/{shown.need}</span>}<ChevronRight size={20} aria-hidden="true" /></button>)}
    {who && person !== undefined && !unread && <button type="button" className="cw-visit" data-testid="cw-visit" onClick={() => onScene(person)}><img src={FACE[who]()} alt="" width={36} height={36} decoding="async" /><strong>{l(NAMES[who])}</strong><Play size={16} fill="currentColor" aria-hidden="true" /><span className="cw-sr">{ru ? 'Новая сцена' : 'New scene'}</span></button>}
  </section>;
  const news = unread || person !== undefined, next = chapter.now;
  // The match button right above already names the next set, so the row keeps to the story.
  const said = alpha || next && (next.kind === 'title' || next.id === 'first-set' || next.id.startsWith('medal-'));
  return <>
    <button type="button" className="cw-story-row" data-testid="cw-story-row" aria-haspopup="dialog" data-alpha-main-quest={Boolean(mainQuest)||undefined} aria-label={mainQuest?`Main Quest: ${mainQuest.count} of 12 chapters unlocked. ${mainQuest.count===CHAPTER_COUNT?'':'Next: '}${mainQuest.next}`:undefined} data-mark={news || undefined} onClick={() => openSheet(sheet.current)}>
      <img src={news && who ? FACE[who]() : face} alt="" width={44} height={44} decoding="async" /><span><small>{mainQuest?`Main Quest${mainQuest.count===CHAPTER_COUNT?' complete':''} · ${mainQuest.count}/12`:said ? (ru ? `Глава ${scene + 1}` : `Chapter ${scene + 1}`) : l(chapterTitle(scene,alpha))}</small><strong>{mainQuest?.next??l(said ? chapterTitle(scene,alpha) : (next ?? shown)?.name ?? chapterTitle(scene,alpha))}</strong></span>
      {news && <span className="cw-sr">{ru ? 'Новая сцена' : 'New scene'}</span>}<ChevronRight size={20} aria-hidden="true" /></button>
    <Sheet ref={sheet} id="cw-story-sheet" title={ru ? `Глава ${scene + 1}` : `Chapter ${scene + 1}`}>{card}</Sheet>
  </>;
}

/** Result: a page that this set has turned comes first; otherwise the same road, with the steps it has finished already ticked. */
export function ResultSteps({ chapter, scene, moment, onMoment, onScene, onGo, busy, ru, alphaStory=false }: { moment?: AlphaInterlude; onMoment?: (moment:AlphaInterlude)=>void; alphaStory?: boolean; chapter: Chapter | undefined; scene?: SceneId; onScene?: (scene: SceneId) => void; onGo?: (goal: HorizonGoal, keyboard: boolean) => void; busy?: boolean; ru: boolean }) {
  if (scene !== undefined && onScene) {
    const person = personScene(scene), who = person?.[0] ?? chapterFace(scene as number,alphaStory), name = person ? NAMES[person[0]] : chapterTitle(scene as number,alphaStory);
    return <button type="button" className="cw-new-page" data-testid="cw-result-scene" data-scene={scene} disabled={busy} onClick={() => onScene(scene)}><img src={FACE[who]()} alt="" width={56} height={56} decoding="async" />
      <span><small>{person ? (ru ? 'Новая сцена' : 'New scene') : ru ? 'Новая глава' : alphaStory?'Earned chapter':'New chapter'}</small><strong>{name[ru ? 1 : 0]}</strong></span><i><Play size={18} fill="currentColor" aria-hidden="true" /></i></button>;
  }
  if (alphaStory&&moment&&onMoment) {
    const who=moment.beats[0]?.who[0]??'elena';
    return <button type="button" className="cw-new-page" data-testid="cw-result-moment" data-story-moment={moment.id} disabled={busy} onClick={()=>onMoment(moment)}><img src={FACE[who]()} alt="" width={56} height={56} decoding="async"/>
      <span><small>Story moment</small><strong>{moment.title}</strong></span><i><Play size={18} fill="currentColor" aria-hidden="true"/></i></button>;
  }
  if (!chapter?.now || !onGo) return null;
  const { quests, now } = chapter;
  return <button type="button" className="cw-result-steps" data-testid="cw-result-steps" disabled={busy} onClick={e => onGo(now.goal, e.detail === 0)}>
    <span className="cw-result-marks" role="img" aria-label={ru ? `Шаги главы: ${quests.filter(q => q.done).length} из ${quests.length}` : `Chapter steps: ${quests.filter(q => q.done).length} of ${quests.length}`}>{quests.map(q => { const Icon = q.done ? Check : KIND[q.kind]; return <i key={q.id} data-done={q.done || undefined} data-now={q === now || undefined}><Icon size={15} strokeWidth={q.done ? 4 : 2} aria-hidden="true" /></i>; })}</span>
    <strong>{alphaStory?'Optional · ':''}{now.name[ru ? 1 : 0]}</strong><ChevronRight size={18} aria-hidden="true" /></button>;
}

const FEATURE: Readonly<Record<Feature, LucideIcon>> = { gear: Shirt, mentors: GraduationCap, invest: Coins, talents: Sparkles, clips: Video, pairs: Swords, practice: Target, tasks: ListChecks, goals: Star, partner: HeartHandshake };
/** What has just opened, or what opens next. One line, and a way to have everything at once. */
export function OpeningStrip({ opening, onLook, onAll, t, ru }: { opening: Opening; onLook?: (id: Feature, keyboard: boolean) => void; onAll?: () => void; t: T; ru: boolean }) {
  const l = (p: readonly [string, string]) => p[ru ? 1 : 0], fresh = opening.fresh[0], next = opening.next;
  if (fresh && onLook) { const Icon = FEATURE[fresh.id];
    return <button type="button" className="cw-opened" data-testid="cw-opened" data-feature={fresh.id} onClick={e => onLook(fresh.id, e.detail === 0)}><i><Icon size={22} aria-hidden="true" /></i><span><small>{t('Now open', 'Открылось')}</small><strong>{l(fresh.name)}</strong></span><ChevronRight size={20} aria-hidden="true" /></button>; }
  if (!next) return null;
  const Icon = FEATURE[next.id];
  return <div className="cw-ahead" data-testid="cw-ahead" data-feature={next.id}><i><Icon size={18} aria-hidden="true" /><Lock size={11} aria-hidden="true" /></i><span><strong>{l(next.name)}</strong><small>{l(next.after)}</small></span>
    {onAll && <button type="button" className="x2-btn is-small is-quiet" data-testid="cw-open-all" onClick={onAll}>{t('Show all sections', 'Открыть всё')}</button>}</div>;
}
