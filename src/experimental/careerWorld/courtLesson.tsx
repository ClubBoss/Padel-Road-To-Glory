import { Check, X } from 'lucide-react';
import type { MatchPlan } from '../../core/match/rallyTrace';
import type { PracticeEvent } from '../livePractice/simulation';
import type { LessonId } from './lessons';
import { readSetForm, type SetForm } from './model';

/**
 * The mentor watches the set: after a point that moved the running lesson, and at the end of every game, the court shows the
 * mentor's face and how the lesson stands. Reading only. The lesson itself is still settled from the verified set (lessons.ts).
 */
export type CourtLesson = Readonly<{ id: LessonId; face?: string; title: string; /** Sets already counted, for a lesson of several. */ marks: number; need: number }>;
let running: CourtLesson | undefined;
export const bringLesson = (lesson: CourtLesson | undefined) => { running = lesson; };
export const courtLesson = () => running;

export type LessonState = Readonly<{ kind: 'count' | 'limit' | 'share' | 'sets'; have: number; need: number; label: string; /** This set can no longer finish the lesson. */ lost: boolean }>;
export type LessonGames = Readonly<{ near: number; far: number }>;
const PLAN: Partial<Record<LessonId, MatchPlan>> = { 'tide-1': 'patient_defense', 'tide-5': 'patient_defense', 'tide-6': 'patient_defense', 'kiln-1': 'net_pressure', 'kiln-3': 'net_pressure', 'kiln-5': 'net_pressure', 'kiln-6': 'net_pressure' };
const REACH = 35;
const count = (label: string, have: number, need: number): LessonState => ({ kind: 'count', have, need, label, lost: false });
const limit = (label: string, have: number, need: number): LessonState => ({ kind: 'limit', have, need, label, lost: have > need });
/** How the lesson stands inside this set. `plan` is the pair's plan for the whole set, or undefined once it was changed: such a set counts for no plan. */
export function lessonState(lesson: CourtLesson, form: SetForm, games: LessonGames, plan: MatchPlan | undefined): LessonState | undefined {
  if (lesson.id === 'tide-4') return limit('Your errors', form.errors, 2);
  if (lesson.id === 'kiln-2') return limit('Games lost', games.far, 1);
  if (lesson.id === 'kiln-4') return count('Your winners', form.winners, 3);
  if (lesson.id === 'slipstream-4') return form.strokes ? { kind: 'share', have: Math.floor((form.strokes - form.stretched) / form.strokes * 100), need: REACH, label: 'Reached in time', lost: false } : undefined;
  const asked = PLAN[lesson.id];
  if (asked && plan !== asked) return undefined;
  return { kind: 'sets', have: lesson.marks, need: lesson.need, label: lesson.title, lost: false };
}

const EMPTY: SetForm = { strokes: 0, stretched: 0, errors: 0, winners: 0, speedSum: 0 };
/** Follows one set from its first point. A set opened in the middle is not followed: its earlier points are not here to count. */
export class LessonWatch {
  private form = EMPTY; private seen = false; private whole = true;
  constructor(readonly lesson: CourtLesson) {}
  /** After a scored point: the state to show, or undefined when there is nothing new to say. */
  add(events: readonly PracticeEvent[], first: boolean, game: boolean, games: LessonGames, plan: MatchPlan | undefined): LessonState | undefined {
    if (!this.seen) { this.seen = true; this.whole = first; }
    if (!this.whole) return undefined;
    const before = lessonState(this.lesson, this.form, games, plan), now = readSetForm([{ events } as Parameters<typeof readSetForm>[0][number]]);
    this.form = { strokes: this.form.strokes + now.strokes, stretched: this.form.stretched + now.stretched, errors: this.form.errors + now.errors, winners: this.form.winners + now.winners, speedSum: 0 };
    const state = lessonState(this.lesson, this.form, games, plan);
    return state && (game || state.kind !== 'share' && before?.have !== state.have) ? state : undefined;
  }
}

/** Face, one word and dots; a share gets a bar with the mark to reach. */
export function LessonNote({ lesson, state }: { lesson: CourtLesson; state: LessonState }) {
  const { kind, have, need, label, lost } = state, met = !lost && (kind === 'count' || kind === 'share') && have >= need;
  return <div className="cw-court-lesson" data-testid="live-lesson" data-kind={kind} data-lost={lost || undefined} data-met={met || undefined}>
    {lesson.face && <img src={lesson.face} alt="" width={34} height={34} />}
    <b>{label}</b>
    {kind === 'share' ? <i className="cw-lesson-bar" role="img" aria-label={`${have}% of ${need}%`}><u style={{ width: `${have}%` }} /><s style={{ left: `${need}%` }} /></i>
      : need > 1 || kind === 'limit' ? <i className="cw-lesson-dots" role="img" aria-label={`${have} of ${need}`}>{Array.from({ length: need }, (_, i) => <u key={i} data-on={i < have || undefined} />)}</i> : null}
    {lost ? <X size={18} aria-label="Not in this set" /> : met && <Check size={18} aria-label="Enough. Now win the set" />}
  </div>;
}
