import { BookOpen, Check, ChevronRight, Lock, Star } from 'lucide-react';
import type { CupProgress } from '../careerReputation/model';
import type { IncState } from '../incrementalV02/state';
import type { DeltaState } from '../w19/deltaEngine';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { venueName } from '../waveX2/waveX2Model';
import { X3PairArt } from '../waveX3/X3PairArt';
import type { Chapter } from './quests';
import { rivalBook } from './rivalStars';
import { FACE, stage } from './Story';
import { AHEAD } from './StoryBoard';
import { CHAPTER_COUNT, chapterTitle, chapterClub, chapterFace, storyCount } from './storyline';
import './careerRoad.css';
import { alphaTest } from './alphaTest';
import { ALPHA_CHAPTERS, alphaMainQuest, alphaStoryCount, alphaStoryNext, type AlphaInterlude } from './alphaStoryContent';
import type { RatingV1 } from '../liveSettlement/ratingLedger';

export type RoadProps = Readonly<{ state: DeltaState; inc: IncState; cups?: CupProgress; rating?: RatingV1; chapter?: Chapter; /** Chapters already watched. */ seen: number; onScene: (chapter: number) => void; moment?: AlphaInterlude; onMoment?: (moment: AlphaInterlude) => void; onRivals: (keyboard: boolean) => void; ru?: boolean; courtNoir?: boolean; /** The club draw below shows the pairs, so the map does not repeat them. */ drawn?: boolean }>;
type Point = readonly [x: number, y: number];
/** Seven stops across the court, in % of the picture. */
const STOPS: readonly Point[] = [[10, 82], [27, 66], [44, 80], [67, 58], [41, 38], [68, 24], [90, 12]];
const NOIR_STOPS: readonly Point[] = [[12, 82], ...STOPS.slice(1, -1), [88, 12]];
const BESIDE: readonly Point[] = [[88, 40], [13, 32]];

/** Which seven chapters the picture shows: up to three behind the current one, the rest ahead. */
export function roadWindow(count: number, total = CHAPTER_COUNT, stops = STOPS.length) {
  const from = Math.max(0, Math.min(total - stops, count - 4));
  return { from, now: Math.max(0, count - 1 - from) };
}
const line = (to: number, stops = STOPS) => stops.slice(0, to + 1).map(([x, y], i) => {
  if (!i) return `M${x} ${y}`;
  const [a, b] = stops[i - 1]!;
  return `C${(a + x) / 2} ${b} ${(a + x) / 2} ${y} ${x} ${y}`;
}).join('');

/** The career as one picture: the chapters behind, the one being lived, what waits ahead and the pairs beside the road. */
export function CareerRoad({ state, inc, cups, rating, chapter, seen, onScene, moment, onMoment, onRivals, ru = false, courtNoir = false, drawn = false }: RoadProps) {
  if (!inc.world) return null;
  const alpha=alphaStoryCount(state,rating,cups,ru)!==undefined, count = Math.max(1, storyCount(state, cups,rating,ru)), { from, now } = roadWindow(count), rivals = drawn ? [] : rivalBook(state, inc.world).slice(-BESIDE.length).reverse();
  const noir = courtNoir && !ru, stops = noir ? NOIR_STOPS : STOPS, pending=alpha?alphaStoryNext(count,seen):count-1, newStory = noir && alphaTest() && seen < count;
  const ahead=(id:number)=>alpha?ALPHA_CHAPTERS[id]!.ahead:AHEAD[id]![0];
  const quest=alphaMainQuest(state,rating,cups,ru);
  const club = state.cleared < FRONTIERS.length ? venueName(FRONTIERS[state.cleared]!.name, false) : 'World Circuit';
  return <><section className="cw-map" data-court-noir-road={noir || undefined} data-drawn={drawn || undefined} data-testid="cw-career-road" aria-label={`Career road: chapter ${count} of ${CHAPTER_COUNT}`} style={stage(chapterClub(count-1,alpha), inc.career?.projects ?? 0)}>
    {noir && <div className="cw-map-stage" data-testid="cw-road-stage"><b>{alpha?'Main Quest':club}</b><span className="x2-num">Ch. {count}/{CHAPTER_COUNT}</span></div>}
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path d={line(stops.length - 1, stops)} />{now > 0 && <path className="is-done" d={line(now, stops)} />}</svg>
    <ol>{stops.map(([x, y], i) => {
      const id = from + i, at = { left: `${x}%`, top: `${y}%` }, sealed = !alpha&&chapter?.sealed.includes(id);
      if (id >= count) return <li key={id} className="cw-stop" data-ahead style={at}><Lock size={16} aria-hidden="true" />{i === now + 1 && !noir ? <strong>{ahead(id)}</strong> : <span className="cw-sr">{ahead(id)}</span>}</li>;
      return <li key={id} className="cw-stop" data-now={i === now || undefined} style={at}>
        <button type="button" data-testid={`cw-road-${id}`} data-unread={id >= seen || undefined} aria-current={i === now ? 'step' : undefined} aria-label={`${chapterTitle(id,alpha)[0]}${id >= seen ? ', new' : sealed ? ', every step done' : ''}`} onClick={() => onScene(id)}>
          <img src={FACE[chapterFace(id,alpha)]()} alt="" width={78} height={78} decoding="async" />{i < now && <i>{sealed ? <Star size={13} aria-hidden="true" /> : <Check size={13} strokeWidth={4} aria-hidden="true" />}</i>}</button>
        {i === now && !noir && <strong aria-hidden="true">{chapterTitle(id,alpha)[0]}</strong>}</li>;
    })}</ol>
    {rivals.map((r, i) => <button key={r.name} type="button" className="cw-map-rival" data-testid={`cw-road-rival-${i}`} aria-label={`Rivals: ${r.name}`} style={{ left: `${BESIDE[i]![0]}%`, top: `${BESIDE[i]![1] + (noir ? 3 : 0)}%` }} onClick={e => onRivals(e.detail === 0)}><X3PairArt name={r.name} eager /></button>)}
  </section>{newStory && <button type="button" className="alpha-story-current" data-testid="alpha-story-current" onClick={()=>onScene(pending??count-1)}>
      <BookOpen size={20} aria-hidden="true"/><span><small>{alpha?'Continue story':'New story'} · Chapter {(pending??count-1)+1}</small><strong>{chapterTitle(pending??count-1,alpha)[0]}</strong></span><ChevronRight size={18} aria-hidden="true"/>
    </button>}{noir && alphaTest() && !newStory && moment && onMoment && <button type="button" className="alpha-story-current" data-testid="alpha-story-moment" onClick={()=>onMoment(moment)}>
      <BookOpen size={20} aria-hidden="true"/><span><small>New story moment</small><strong>{moment.title}</strong></span><ChevronRight size={18} aria-hidden="true"/>
    </button>}{noir && !newStory && !moment && <div className="cn-career-map-caption"><span>Current · <strong>{chapterTitle(count - 1,alpha)[0]}</strong></span>{count < CHAPTER_COUNT && <span>Next · <strong>{ahead(count)}</strong>{quest?.detail&&<small> · {quest.detail}</small>}</span>}</div>}</>;
}
