import { useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react';
import { CalendarDays, Check, ChevronLeft, ChevronRight, GraduationCap, Lock, Play, Star, Trophy, Users, type LucideIcon } from 'lucide-react';
import type { CupProgress } from '../careerReputation/model';
import type { IncState } from '../incrementalV02/state';
import type { DeltaState } from '../w19/deltaEngine';
import type { HorizonGoal } from '../waveX2/careerHorizonPlan';
import { ThingArt } from './ThingArt';
import type { ArchiveProgress } from '../bplus/archive';
import { CollectionMilestones } from './CollectionMilestones';
import { achievements, tally, type Feat, type Shelf, type ShelfId } from './achievements';
import { awardArt } from './careerArt';
import { doorOpen } from './opening';
import { DeedArt } from './CareerWorld';
import { lessonById, type Pair } from './lessons';
import type { Chapter } from './quests';
import { RivalBook } from './RivalBook';
import type { ListOffer } from './ListShelf';
import { rivalBook, starTally } from './rivalStars';
import { FACE, KIND, part, stage } from './Story';
import { BEATS, NAMES, PERSON_EVENT_LABELS, type Who } from './storyBeats';
import { CHAPTER_COUNT, chapterTitle, chapterClub, chapterFace, peopleOf, PEOPLE, sceneMark, storyCount, unwatched, type Person, type SceneId } from './storyline';
import { setLabel, titleName } from './view';
import { alphaTest } from './alphaTest';
import type { AlphaInterlude } from './alphaStoryContent';
import { ALPHA_CHAPTERS, alphaChapterBeats, alphaStoryCount, alphaStoryNext, alphaUnreadInterludes } from './alphaStoryContent';
import type { RatingV1 } from '../liveSettlement/ratingLedger';

/** The club noticeboard: chapters, people and achievements of one career in one place. */
export type BoardTab = 'chapters' | 'people' | 'rivals' | 'feats';
type Go = (goal: HorizonGoal, keyboard: boolean) => void;
export const AHEAD: readonly Pair[] = [['Start', 'Начало'], ['First win', 'Первая победа'], ['Club title', 'Титул клуба'], ['Regional title', 'Титул региона'], ['Masters title', 'Титул мастеров'], ['Arena title', 'Титул Арены'], ['Three Arena cups', 'Три кубка Арены'],
  ['First cup set', 'First cup set'], ['Open Cup', 'Открытый кубок'], ['Regional Cup', 'Региональный кубок'], ['National Cup', 'Национальный кубок'], ['World Cup', 'Кубок мира']];
const NEED: Readonly<Record<Person['by'], readonly [LucideIcon, string, string]>> = { sets: [Users, 'Sets together', 'Сеты вместе'], lessons: [GraduationCap, 'Lessons', 'Уроки'], wins: [Trophy, 'Wins', 'Победы'], career: [CalendarDays, 'Sets played', 'Сыграно сетов'] };
const MENTOR: readonly Who[] = ['elena', 'sofia', 'lucas', 'marco'];

// The rail uses its own inner leading edge, not a magic half-card offset.
export function chapterRailOffset(cardLeft:number,firstLeft:number,notebook:boolean) {
  return Math.max(0,cardLeft-(notebook?firstLeft:48));
}
function Chapters({ inc, count, chapter, seen, onScene, onGo, ru, notebook, alpha=false, currentMoments, moments=[], onMoment }: { alpha?:boolean; currentMoments?:number; moments?:readonly AlphaInterlude[]; onMoment?:(moment:AlphaInterlude)=>void; notebook?:boolean; inc: IncState | undefined; count: number; chapter?: Chapter; seen: number; onScene: (scene: SceneId) => void; onGo?: Go; ru: boolean }) {
  const list = useRef<HTMLOListElement>(null), l = (p: Pair) => p[ru ? 1 : 0], left = chapter?.left.filter(q => !q.wait).slice(0, 3) ?? [];
  // Start at the newest chapter, so a long career does not open on its first page.
  useLayoutEffect(() => {
    const box = list.current;
    if (!box) return;
    const align = () => {
      const card=box.children[count-1] as HTMLElement|undefined, first=box.firstElementChild as HTMLElement|undefined;
      if (card && first) box.scrollLeft=chapterRailOffset(card.offsetLeft,first.offsetLeft,Boolean(notebook));
    };
    if (!notebook) { align(); return; }
    // Deck mounts every panel in its closed dialog. Its first layout effect
    // measures zero width; wait for the actual visible rail, and realign only
    // on an opening or viewport width change, never during a person's swipe.
    let width=0;
    const measure=()=>{const next=box.clientWidth;if(next===width)return;width=next;if(width>0)align();};
    measure();
    if(typeof ResizeObserver==='undefined')return;
    const observer=new ResizeObserver(measure);observer.observe(box);
    return ()=>observer.disconnect();
  }, [count,notebook]);
  if (notebook) {
    const current=alpha?(alphaStoryNext(count,seen)??count-1):count-1, step=chapter?.now, sealed=!alpha&&chapter?.sealed.includes(current), unread=current>=seen, cinematic=alphaTest();
    const ahead=(id:number)=>alpha?ALPHA_CHAPTERS[id]!.ahead:AHEAD[id]![0];
    const other=Array.from({length:count},(_,id)=>id).filter(id=>id!==current);
    return <div className="cn-chapter-page">
      <section className="cn-chapter-hero" data-alpha-story-book={cinematic || undefined} data-testid="cn-chapter-hero" style={stage(chapterClub(current,alpha),inc?.career?.projects??0)}>
        <small>Chapter {current+1} of {CHAPTER_COUNT} · {alpha?(unread?'Unlocked':'Earned'):unread?'New scene':'Current chapter'}</small>
        <div className="cn-chapter-portrait"><img src={FACE[chapterFace(current,alpha)]()} alt="" width={96} height={96} decoding="async"/></div>
        <strong>{chapterTitle(current,alpha)[0]}</strong>
        {cinematic && <span className="alpha-story-chapter-note">{ahead(current)} · {currentMoments ?? BEATS[current]?.length ?? 0} moments</span>}
        <button type="button" className="x2-cta is-block" data-testid={`cw-chapter-${current}`} data-current-chapter="true" aria-current="step" data-unread={unread||undefined} data-sealed={sealed||undefined} onClick={()=>onScene(current)}><Play size={17} aria-hidden="true"/>{cinematic ? unread?'Read scene':'Replay scene' : unread?'Read chapter':'Replay chapter'}</button>
      </section>
      {cinematic && moments.length>0 && <section className="alpha-story-archive" data-testid="alpha-story-moments" aria-label="Earned story moments">
        <h3>Story moments <small>{moments.length}</small></h3>
        {moments.map(moment=>{const read=Boolean(inc?.world?.guide?.seen?.includes(moment.id));return <button type="button" key={moment.id} data-testid={`alpha-moment-${moment.id}`} className="alpha-story-current" disabled={!onMoment} onClick={()=>onMoment?.(moment)}><Play size={17} aria-hidden="true"/><span><small>{read?'Replay moment':'Read moment'}</small><strong>{moment.title}</strong></span><ChevronRight size={18} aria-hidden="true"/></button>;})}
      </section>}
      {step && !step.done && !step.wait && <div className="cn-chapter-step" data-testid="cn-chapter-step">
        <small>{cinematic?'Optional career activity':'Your next chapter goal'}</small>
        <strong>{step.name[0]}</strong>
        <div className="cn-chapter-progress"><progress value={Math.min(step.have,step.need)} max={step.need} aria-label={step.name[0]}/><span>{step.have}/{step.need}</span></div>
        {onGo&&<button type="button" className="x2-btn is-quiet" onClick={e=>onGo(step.goal,e.detail===0)}>Continue goal <ChevronRight size={16} aria-hidden="true"/></button>}
      </div>}
      {count<CHAPTER_COUNT&&<div className="cn-chapter-locked"><Lock size={18} aria-hidden="true"/><span><small>{cinematic?(alpha?'Next story unlock · Main Quest':'Next story unlock'):'Next chapter unlock'}</small><strong>{ahead(count)}</strong></span></div>}
      {other.length>0&&<details className="cn-folio-fold cn-chapter-archive" data-testid="cn-chapter-archive"><summary>{alpha?'Other earned chapters':'Earlier chapters'} · {other.length}</summary><ul>{other.map(id=><li key={id}>
        <button type="button" data-testid={`cw-chapter-${id}`} data-unread={id>=seen||undefined} data-sealed={!alpha&&chapter?.sealed.includes(id)||undefined} onClick={()=>onScene(id)}><img src={FACE[chapterFace(id,alpha)]()} alt="" width={48} height={48} loading="lazy" decoding="async"/><span><small>Chapter {id+1}</small><strong>{chapterTitle(id,alpha)[0]}</strong></span>{!alpha&&chapter?.sealed.includes(id)?<Star size={17} fill="currentColor" aria-label="All steps done"/>:<Play size={17} aria-hidden="true"/>}</button>
      </li>)}</ul></details>}
      {count+1<CHAPTER_COUNT&&<details className="cn-folio-fold cn-chapter-archive"><summary>Later milestones · {CHAPTER_COUNT-count-1}</summary><ul>{Array.from({length:CHAPTER_COUNT-count-1},(_,i)=>count+i+1).map(id=><li key={id}><span className="cn-chapter-locked"><Lock size={16} aria-hidden="true"/>{ahead(id)}</span></li>)}</ul></details>}
      {left.length>0&&<details className="cn-folio-fold" data-testid="cw-left"><summary>Unfinished earlier steps · {left.length}</summary><ul className="cw-left" aria-label="Left from earlier chapters">{left.map(q=>{const Icon=KIND[q.kind];return <li key={q.id}><button type="button" data-testid={`cw-left-${q.id}`} disabled={!onGo} onClick={e=>onGo?.(q.goal,e.detail===0)}><Icon size={20} aria-hidden="true"/><strong>{q.name[0]}</strong><span className="x2-num">{q.have}/{q.need}</span><ChevronRight size={18} aria-hidden="true"/></button></li>;})}</ul></details>}
    </div>;
  }
  return <><ol className="cw-chapters" data-notebook={notebook||undefined} ref={list}>{AHEAD.map((ahead, id) => <li key={id}>
    {id < count ? <button type="button" data-testid={`cw-chapter-${id}`} data-current-chapter={notebook&&id===count-1||undefined} aria-current={notebook&&id===count-1?'step':undefined} data-unread={id >= seen || undefined} data-sealed={!alpha&&chapter?.sealed.includes(id) || undefined} style={stage(chapterClub(id,alpha), inc?.career?.projects ?? 0)} onClick={() => onScene(id)}>
      {!alpha&&chapter?.sealed.includes(id) && <i className="cw-seal" role="img" aria-label={ru ? 'Все шаги главы сделаны' : 'Every step of the chapter is done'}><Star size={16} fill="currentColor" aria-hidden="true" /></i>}
      <img src={FACE[chapterFace(id,alpha)]()} alt="" width={56} height={56} decoding="async" loading="lazy" /><strong>{l(chapterTitle(id,alpha))}</strong></button>
      : <span className="cw-chapter-ahead"><Lock size={20} aria-hidden="true" /><strong>{alpha?ALPHA_CHAPTERS[id]!.ahead:l(ahead)}</strong></span>}</li>)}</ol>
    {left.length > 0 && <ul className="cw-left" data-testid="cw-left" aria-label={ru ? 'Осталось из прошлых глав' : 'Left from earlier chapters'}>{left.map(q => { const Icon = KIND[q.kind]; return <li key={q.id}><button type="button" data-testid={`cw-left-${q.id}`} disabled={!onGo} onClick={e => onGo?.(q.goal, e.detail === 0)}><Icon size={20} aria-hidden="true" /><strong>{l(q.name)}</strong><span className="x2-num">{q.have}/{q.need}</span><ChevronRight size={18} aria-hidden="true" /></button></li>; })}</ul>}</>;
}

const PERSON_ROLE: Readonly<Record<Person['id'], string>> = {
  mateo: 'Partner',
  nora: 'Club rival',
  elena: 'Club coach',
  sofia: 'Partner',
  lucas: 'Partner',
  marco: 'Masters coach',
  rosa: 'Town baker',
};

function People({ state, inc, onScene, ru, notebook }: { notebook?: boolean; state: DeltaState; inc: IncState; onScene: (scene: SceneId) => void; ru: boolean }) {
  const seen = inc.world!.guide?.seen ?? [], l = (p: Pair) => p[ru ? 1 : 0];
  if (notebook && !ru) {
    const rows = peopleOf(state, inc.world!), scenes = [1, 2, 3] as const;
    const unseen = (r: typeof rows[number]) => scenes.some(n => n <= r.open && !seen.includes(sceneMark(r.person.id, n)));
    const met = rows.filter(r => r.met).sort((a,b) => Number(unseen(b)) - Number(unseen(a)) || b.open - a.open);
    const later = rows.filter(r => !r.met);
    const featuredId = met.find(unseen)?.person.id;
    const personRow = ({ person, open, have, need, met: reached }: typeof rows[number]) => {
      const isSpotlight = person.id === featuredId;
      const primary = isSpotlight ? [...scenes].reverse().find(n=>n<=open&&!seen.includes(sceneMark(person.id,n))) : undefined;
      const pct = Math.min(1, have / Math.max(1, need));
      const nextText = !reached
        ? 'Later club'
        : open === 3
          ? 'All three stories earned'
          : `${person.by === 'wins' ? 'Wins vs ' + person.key : NEED[person.by][1]} · ${have}/${need}`;
      return <li key={person.id} data-testid={`cw-person-${person.id}`} data-met={reached || undefined} data-scene-count={open} data-spotlight-scene={isSpotlight || undefined}>
        <div className="cn-person-head">
          <span className="cn-person-avatar" data-earned={open > 0 || undefined}><img src={FACE[person.id]()} alt="" width={52} height={52} decoding="async" loading="lazy" /></span>
          <div className="cn-folio-person-copy">
            {isSpotlight && <span className="cn-person-new-kicker">New scene ready</span>}
            <div className="cn-person-name-row">
              <strong>{NAMES[person.id][0]}</strong>
              <span className="cn-person-role">{PERSON_ROLE[person.id]}</span>
              {reached && <span className="cn-person-pips" role="img" aria-label={`${open} of 3 stories unlocked`}>{scenes.map(n => <i key={n} data-on={n <= open || undefined} data-unread={n <= open && !seen.includes(sceneMark(person.id, n)) || undefined} />)}</span>}
            </div>
            <small>{nextText}</small>
            {reached && open < 3 && <span className="cn-person-meter" style={part(pct)} aria-hidden="true"><i /></span>}
          </div>
        </div>
        {open > 0 && <div className="cn-folio-scenes">{scenes.filter(n=>n<=open).map(n=>{const unread=!seen.includes(sceneMark(person.id,n)),label=PERSON_EVENT_LABELS[person.id][n-1]!;return <button key={n} type="button" data-testid={`cw-person-${person.id}-${n}`} aria-label={`${unread?'Read':'Replay'} ${NAMES[person.id][0]}: ${label}`} data-unread={unread||undefined} data-latest-scene={n===open||undefined} data-primary-scene={n===primary||undefined}
          onClick={()=>onScene(`${person.id}-${n}`)}>{unread ? <Play size={13} fill="currentColor" aria-hidden="true" /> : <Check size={13} aria-hidden="true" />}<span>{label}</span>{unread&&n===open&&<i className="cn-scene-new" aria-hidden="true"/>}</button>})}</div>}
      </li>;
    };
    return <div className="cn-folio"><ul className="cn-folio-people cn-contacts-list">{met.map(personRow)}</ul>{later.length > 0 && <details className="cn-folio-fold">
      <summary>Later clubs · {later.length} {later.length === 1 ? 'contact' : 'contacts'}</summary><ul className="cn-folio-people is-later">{later.map(personRow)}</ul></details>}</div>;
  }
  return <ul className="cw-people">{peopleOf(state, inc.world!).map(({ person, open, have, need, met }) => { const [Icon, en, rus] = NEED[person.by], name = l(NAMES[person.id]); return <li key={person.id} data-testid={`cw-person-${person.id}`} data-met={met || undefined}>
    <img src={FACE[person.id]()} alt="" width={56} height={56} decoding="async" loading="lazy" />
    <div><strong>{name}</strong>{open < 3 && <span className="cw-person-need" role="img" aria-label={`${ru ? rus : en}: ${have}/${need}`}><Icon size={15} aria-hidden="true" /><span className="cw-bar" style={part(have / need)}><i /></span><b className="x2-num">{have}/{need}</b></span>}</div>
    <span className="cw-person-scenes">{([1, 2, 3] as const).map(n => open >= n ? <button key={n} type="button" data-testid={`cw-person-${person.id}-${n}`} data-unread={!seen.includes(sceneMark(person.id, n)) || undefined} aria-label={ru ? `${name}: сцена ${n}` : `${name}: scene ${n}`} onClick={() => onScene(`${person.id}-${n}`)}><Play size={15} fill="currentColor" aria-hidden="true" /></button>
      : <i key={n} aria-hidden="true"><Lock size={13} /></i>)}</span></li>; })}</ul>;
}

/** The picture of one achievement: a person, a trophy, a rival pair or the sign of its shelf. */
/** Awards of the life beside the court are shown by the things themselves. */
const LIFE_ART: Readonly<Record<string, string>> = { deals: 'coffee', brands: 'onair', gifts: 'fridge', things: 'records', pets: 'dog' };
function FeatArt({ id, shelf }: { id: string; shelf: ShelfId }) {
  const who = shelf === 'lessons' ? MENTOR[lessonById(id)?.mentor ?? 0] : undefined;
  if (who) return <img className="cw-face" src={FACE[who]()} alt="" loading="lazy" decoding="async" />;
  if (shelf === 'life' && id.startsWith('first-drill')) return <img src={awardArt('character')} alt="" decoding="async" />;
  if (shelf === 'life') return <ThingArt id={LIFE_ART[id.split('-')[0]!] ?? 'dog'} />;
  return shelf === 'character' || shelf === 'tactics' || shelf === 'team' ? <img src={awardArt(shelf)} alt="" decoding="async" /> : <DeedArt id={id} count={false} />;
}
const featName=(f:Feat)=>/^club-[123]$/.test(f.id)?titleName(`club-${f.need-1}`)[0]:f.title[0];
function FeatRow({ notebook=false,feat, shelf, inc, onGo, ru }: { notebook?:boolean; feat: Feat; shelf: ShelfId; inc: IncState; onGo?: Go; ru: boolean }) {
  const body = <><span className="cw-feat-art"><FeatArt id={feat.id} shelf={shelf} /></span><span className="cw-feat-text"><strong>{notebook?featName(feat):feat.title[ru ? 1 : 0]}</strong>
    {feat.done ? feat.seq ? <small>{setLabel(inc.world!, feat.seq, ru)}</small> : null : feat.need > 1 && <span className="cw-person-need"><span className="cw-bar" style={part(feat.have / feat.need)}><i /></span><b className="x2-num">{feat.have}/{feat.need}</b></span>}</span></>;
  return <li data-done={feat.done || undefined}>{!feat.done && feat.goal && onGo ? <button type="button" data-testid={`cw-feat-${feat.id}`} onClick={e => onGo(feat.goal!, e.detail === 0)}>{body}<ChevronRight size={18} aria-hidden="true" /></button>
    : <div>{body}{feat.done ? <Check size={18} strokeWidth={3} aria-label={ru ? 'Сделано' : 'Done'} /> : <Lock size={15} aria-hidden="true" />}</div>}</li>;
}
function Feats({ whole = true, courtNoir = false, shelves, collectionArchive, inc, onGo, ru }: { collectionArchive?: ArchiveProgress; whole?: boolean; courtNoir?: boolean; shelves: readonly Shelf[]; inc: IncState; onGo?: Go; ru: boolean }) {
  const [moreOpen, setMoreOpen] = useState(false);
  const [picked, pick] = useState<ShelfId>(), shown = shelves.find(s => s.id === picked), back = useRef<HTMLButtonElement>(null), l = (p: Pair) => p[ru ? 1 : 0], from = useRef<ShelfId>(undefined), leadLink=useRef(false), grid = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    if (picked) { from.current = picked; back.current?.focus({ preventScroll: true }); }
    else if (from.current) { const prior = grid.current?.querySelector<HTMLElement>(leadLink.current?'[data-testid="cn-earned-highlight"]':`[data-testid="cw-shelf-${from.current}"]`);
      if (courtNoir && !ru) prior?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      prior?.focus({ preventScroll: true }); leadLink.current=false; from.current = undefined; }
  }, [picked]);
  const notebook=courtNoir && !ru, pickFeat=(f:Feat,id:ShelfId)=><FeatRow notebook={notebook} key={f.id} feat={f} shelf={id} inc={inc} onGo={onGo} ru={ru}/>;
  if (shown) return <div className="cw-feats-open" data-testid="cw-feats-open"><button ref={back} type="button" className="cw-feats-back" data-testid="cw-feats-back" onClick={() => pick(undefined)}><ChevronLeft size={20} aria-hidden="true" /><strong>{l(shown.name)}</strong><span className="x2-num">{shown.done}/{shown.total}</span></button>
    {notebook?<div className="cn-booklet">
      {shown.earned[0]&&<><h3>Earned</h3><ul className="cw-feat-list">{pickFeat(shown.earned[0],shown.id)}</ul></>}
      {shown.next[0]&&<><h3>Up next</h3><ul className="cw-feat-list">{pickFeat(shown.next[0],shown.id)}</ul></>}
      {shown.id==='collection'&&<CollectionMilestones archive={collectionArchive}/>}
      {shown.earned.length>1&&<details className="cn-book-fold" data-testid="cn-award-history"><summary>Other earned awards · {shown.earned.length-1}</summary><ul className="cw-feat-list">{shown.earned.slice(1).map(f=>pickFeat(f,shown.id))}</ul></details>}
      {shown.memories.length>0&&<><h3>Sporting memories</h3><ul className="cw-feat-list" data-testid="cn-sporting-memories">{shown.memories.map(f=>pickFeat(f,shown.id))}</ul></>}
      {shown.next.length>1&&<details className="cn-book-fold"><summary>More milestones</summary><ul className="cw-feat-list">{shown.next.slice(1).map(f=>pickFeat(f,shown.id))}</ul></details>}
    </div>:<ul className="cw-feat-list">{[...shown.next,...shown.latest,...shown.memories].map(f=>pickFeat(f,shown.id))}</ul>}</div>;
  const started = shelves.filter(s => s.done > 0 || s.memories.length > 0), untouched = shelves.filter(s => s.done === 0 && !s.memories.length);
  const renderShelf = (s: Shelf) => <li key={s.id}><button type="button" data-testid={`cw-shelf-${s.id}`} data-metal={s.metal} style={part(s.done / s.total) as CSSProperties} onClick={() => { if (!s.done && !(s.id==='clubs'&&!started.length)) setMoreOpen(true); pick(s.id); }}>
    <i>{s.id === 'life' ? <ThingArt id="dog" /> : <img src={awardArt(s.id)} alt="" width={42} height={42} decoding="async" />}</i><strong>{l(s.name)}</strong><span className="x2-num">{s.done}/{s.total}</span></button></li>;
  // A current-total milestone without a recorded set number is earned, but cannot honestly be called the latest.
  const dated=started.flatMap(s=>[...s.latest,...s.memories].filter(f=>f.seq!==undefined).map(f=>({s,f,memory:s.memories.includes(f)}))).sort((a,b)=>b.f.seq!-a.f.seq!)[0];
  const firstClub=!started.length?shelves.find(s=>s.id==='clubs'):undefined;
  const summary=tally(shelves), memoryCount=shelves.reduce((n,s)=>n+s.memories.length,0), nextAward=[...shelves.filter(s=>s.id==='clubs'),...shelves.filter(s=>s.id!=='clubs')].flatMap(s=>s.next.map(f=>({s,f}))).find(x=>x.f.goal);
  const ordered=[...started].sort((a,b)=>(Math.max(b.latest[0]?.seq??0,b.memories[0]?.seq??0))-(Math.max(a.latest[0]?.seq??0,a.memories[0]?.seq??0)));
  const visible=ordered.slice(0,3), otherStarted=ordered.slice(3);
  const more=[...otherStarted,...untouched.filter(s=>s!==firstClub)];
  if (!notebook) return <ul ref={e => { grid.current = e; }} className="cw-medals">{shelves.map(renderShelf)}</ul>;
  return <div className="cn-awards-board" ref={e => { grid.current = e; }}>
    <div className="cn-awards-total" data-testid="cn-awards-total"><Trophy size={26} aria-hidden="true"/><span><strong>{summary.done} earned</strong><small>{memoryCount ? `${memoryCount} sporting ${memoryCount===1?'memory':'memories'}` : whole ? `${summary.total-summary.done} to discover` : 'More as you play'}</small></span>{whole&&<span data-testid="cn-awards-progress"><b>{summary.done}/{summary.total}</b><progress value={summary.done} max={Math.max(1,summary.total)} aria-label="Achievements earned"/></span>}</div>
    {nextAward&&<section className="cn-awards-next" data-testid="cn-awards-next"><small>Next milestone</small><div><i><FeatArt id={nextAward.f.id} shelf={nextAward.s.id}/></i><span><strong>{featName(nextAward.f)}</strong><span className="cn-chapter-progress"><progress value={Math.min(nextAward.f.have,nextAward.f.need)} max={nextAward.f.need} aria-label={featName(nextAward.f)}/>{nextAward.f.have}/{nextAward.f.need}{nextAward.s.id==='clubs'?' titles':''}</span></span></div>{onGo&&<button className="x2-cta is-block" type="button" onClick={e=>onGo(nextAward.f.goal!,e.detail===0)} data-testid="cn-awards-go">Go to milestone <ChevronRight size={16} aria-hidden="true"/></button>}</section>}
    {dated&&<button type="button" className="cn-award-lead" data-testid="cn-earned-highlight" onClick={()=>{leadLink.current=true;pick(dated.s.id);}}><i><FeatArt id={dated.f.id} shelf={dated.s.id}/></i><span><small>{dated.memory?'Latest sporting memory':'Latest recorded award'}</small><strong>{featName(dated.f)}</strong><small>{setLabel(inc.world!,dated.f.seq!,false)}</small></span><ChevronRight size={18} aria-hidden="true"/></button>}
    {firstClub&&<div className="cn-booklet"><h3>First club title</h3><ul className="cw-medals">{renderShelf(firstClub)}</ul></div>}
    {visible.length>0&&<ul className="cw-medals">{visible.map(renderShelf)}</ul>}
    {more.length>0&&<details className="cw-medals-more" data-testid="cw-shelves-unstarted" open={moreOpen} onToggle={e => setMoreOpen(e.currentTarget.open)}>
      <summary><span>More categories · {more.length}{otherStarted.length?'':' not started'}</span><ChevronRight size={16} aria-hidden="true" /></summary>
      <ul className="cw-medals">{more.map(renderShelf)}</ul>
    </details>}
  </div>;
}

export function StoryBoard({ courtNoir = false, state, inc, cups, chapter, seen, tab, onTab, onScene, onGo, listOffer, collectionArchive, rating, moments=[], onMoment, ru }: { rating?:RatingV1; moments?:readonly AlphaInterlude[]; onMoment?:(moment:AlphaInterlude)=>void; collectionArchive?: ArchiveProgress; courtNoir?: boolean; state: DeltaState; inc: IncState | undefined; cups?: CupProgress; chapter?: Chapter; seen: number; tab: BoardTab; onTab: (tab: BoardTab) => void; onScene: (scene: SceneId) => void; onGo?: Go; listOffer?: ListOffer; ru: boolean }) {
  const tabs = useRef<HTMLDivElement>(null);
  if (!inc?.world) return null;
  const alpha=alphaStoryCount(state,rating,cups,ru)!==undefined, count = storyCount(state, cups,rating,ru), people = peopleOf(state, inc.world), shelves = achievements(state, inc, cups), total = tally(shelves), stars = starTally(rivalBook(state, inc.world));
  // A newcomer sees what is theirs; the totals of the whole career appear with the first title or after a few sets.
  const whole = doorOpen(state, inc, 'totals'), badge = (have: number, all: number) => whole ? `${have}/${all}` : have ? String(have) : '';
  const TABS: readonly (readonly [BoardTab, Pair, string, boolean])[] = [
    ['chapters', ['Chapters', 'Главы'], `${count}/${CHAPTER_COUNT}`, seen < count || Boolean(onMoment && (inc.world.guide?.seen?.length??0)<48 && alphaUnreadInterludes(moments,inc.world.guide?.seen).length)],
    ['people', ['People', 'Люди'], badge(people.reduce((n, p) => n + p.open, 0), PEOPLE.length * 3), unwatched(people, inc.world.guide?.seen).length > 0],
    ['rivals', ['Rivals', 'Rivals'], badge(stars.have, stars.total), false],
    ['feats', ['Awards', 'Награды'], badge(total.done, total.total), false]];
  const move = (e: KeyboardEvent) => {
    const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!step) return;
    e.preventDefault(); const next = TABS[(TABS.findIndex(x => x[0] === tab) + step + TABS.length) % TABS.length]![0];
    onTab(next); tabs.current?.querySelector<HTMLElement>(`[data-testid="cw-board-${next}"]`)?.focus();
  };
  const page: Readonly<Record<BoardTab, ReactNode>> = {
    chapters: <Chapters alpha={alpha} currentMoments={alphaChapterBeats(alpha?(alphaStoryNext(count,seen)??count-1):count-1,state,rating,ru,cups)?.length} moments={moments} onMoment={onMoment} notebook={courtNoir&&!ru} inc={inc} count={count} chapter={chapter} seen={seen} onScene={onScene} onGo={onGo} ru={ru} />,
    rivals: <RivalBook notebook={courtNoir && !ru} state={state} world={inc.world} onGo={onGo} listOffer={listOffer} />,
    people: <People notebook={courtNoir} state={state} inc={inc} onScene={onScene} ru={ru} />, feats: <Feats whole={whole} courtNoir={courtNoir} shelves={shelves} collectionArchive={collectionArchive} inc={inc} onGo={onGo} ru={ru} /> };
  return <section className="x2-card cw-club-board" data-testid="cw-story-shelf" aria-label={ru ? 'Доска клуба' : 'Club board'}>
    <div className="cw-tabs" data-tabs={TABS.length} role="tablist" aria-label={ru ? 'Доска клуба' : 'Club board'} ref={tabs} onKeyDown={move}>{TABS.map(([id, name, n, fresh]) => <button key={id} type="button" role="tab" id={`cw-tab-${id}`} aria-controls="cw-board-page" aria-selected={tab === id} tabIndex={tab === id ? 0 : -1} data-testid={`cw-board-${id}`} data-fresh={fresh || undefined} onClick={() => onTab(id)}><strong>{name[ru ? 1 : 0]}</strong><span className="x2-num">{n}</span></button>)}</div>
    <div role="tabpanel" id="cw-board-page" aria-labelledby={`cw-tab-${tab}`}>{page[tab]}</div>
  </section>;
}
