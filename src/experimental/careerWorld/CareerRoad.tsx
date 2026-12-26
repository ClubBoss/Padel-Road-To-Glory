import { Check, Lock, Star } from 'lucide-react';
import type { CupProgress } from '../careerReputation/model';
import type { IncState } from '../incrementalV02/state';
import type { DeltaState } from '../w19/deltaEngine';
import { X3PairArt } from '../waveX3/X3PairArt';
import type { Chapter } from './quests';
import { rivalBook } from './rivalStars';
import { FACE, stage } from './Story';
import { AHEAD } from './StoryBoard';
import { CHAPTER_CLUB, CHAPTER_FACE } from './storyBeats';
import { CHAPTER_COUNT, chapterTitle, storyCount } from './storyline';
import './careerRoad.css';

export type RoadProps = Readonly<{ state: DeltaState; inc: IncState; cups?: CupProgress; chapter?: Chapter; /** Chapters already watched. */ seen: number; onScene: (chapter: number) => void; onRivals: (keyboard: boolean) => void }>;
type Point = readonly [x: number, y: number];
/** Seven stops across the court, in % of the picture. */
const STOPS: readonly Point[] = [[10, 82], [27, 66], [44, 80], [67, 58], [41, 38], [68, 24], [90, 12]];
const BESIDE: readonly Point[] = [[88, 40], [13, 32]];

/** Which seven chapters the picture shows: up to three behind the current one, the rest ahead. */
export function roadWindow(count: number, total = CHAPTER_COUNT, stops = STOPS.length) {
  const from = Math.max(0, Math.min(total - stops, count - 4));
  return { from, now: Math.max(0, count - 1 - from) };
}
const line = (to: number) => STOPS.slice(0, to + 1).map(([x, y], i) => {
  if (!i) return `M${x} ${y}`;
  const [a, b] = STOPS[i - 1]!;
  return `C${(a + x) / 2} ${b} ${(a + x) / 2} ${y} ${x} ${y}`;
}).join('');

/** The career as one picture: the chapters behind, the one being lived, what waits ahead and the pairs beside the road. */
export function CareerRoad({ state, inc, cups, chapter, seen, onScene, onRivals }: RoadProps) {
  if (!inc.world) return null;
  const count = Math.max(1, storyCount(state, cups)), { from, now } = roadWindow(count), rivals = rivalBook(state, inc.world).slice(-BESIDE.length).reverse();
  return <section className="cw-map" data-testid="cw-career-road" aria-label={`Career road: chapter ${count} of ${CHAPTER_COUNT}`} style={stage(CHAPTER_CLUB[count - 1]!, inc.career?.projects ?? 0)}>
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false"><path d={line(STOPS.length - 1)} />{now > 0 && <path className="is-done" d={line(now)} />}</svg>
    <ol>{STOPS.map(([x, y], i) => {
      const id = from + i, at = { left: `${x}%`, top: `${y}%` }, sealed = chapter?.sealed.includes(id);
      if (id >= count) return <li key={id} className="cw-stop" data-ahead style={at}><Lock size={16} aria-hidden="true" />{i === now + 1 ? <strong>{AHEAD[id]![0]}</strong> : <span className="cw-sr">{AHEAD[id]![0]}</span>}</li>;
      return <li key={id} className="cw-stop" data-now={i === now || undefined} style={at}>
        <button type="button" data-testid={`cw-road-${id}`} data-unread={id >= seen || undefined} aria-current={i === now ? 'step' : undefined} aria-label={`${chapterTitle(id)[0]}${id >= seen ? ', new' : sealed ? ', every step done' : ''}`} onClick={() => onScene(id)}>
          <img src={FACE[CHAPTER_FACE[id]!]()} alt="" width={78} height={78} decoding="async" />{i < now && <i>{sealed ? <Star size={13} aria-hidden="true" /> : <Check size={13} strokeWidth={4} aria-hidden="true" />}</i>}</button>
        {i === now && <strong aria-hidden="true">{chapterTitle(id)[0]}</strong>}</li>;
    })}</ol>
    {rivals.map((r, i) => <button key={r.name} type="button" className="cw-map-rival" data-testid={`cw-road-rival-${i}`} aria-label={`Rivals: ${r.name}`} style={{ left: `${BESIDE[i]![0]}%`, top: `${BESIDE[i]![1]}%` }} onClick={e => onRivals(e.detail === 0)}><X3PairArt name={r.name} eager /></button>)}
  </section>;
}
