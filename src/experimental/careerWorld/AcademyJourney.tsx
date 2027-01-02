/** DEV Academy inside the Practice sheet: a path of four lessons, and one lesson's situation and goal before the court.
 * A view over the existing learning map: it records and awards nothing. */
import { Eye, Play } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { AimPad, CourtPlan, LevelMark, LevelName, SidePlan, type MarkState } from '../livePractice/AcademyArt';
import { LESSONS, lessonLine } from '../livePractice/academyLessons';
import { SCENARIO_STAGE_NAME, type ScenarioLevel } from '../livePractice/practiceScenarioGate';
import { SHOT_NAME, type ShotDrill } from '../livePractice/ShotDrillResult';
import { readAimOnLeft } from '../livePractice/touchLayout';
import type { ControlMode } from './controlMode';
import { elenaPortrait } from '../waveX2/completePortraits';
import { completedStages, nextLesson, nextStage, tierLimit, type LearningProgress } from './practiceLearningMap';
import { SHOT_DRILLS } from './shotStars';

export type Learning = Readonly<{ control: ControlMode; progress: LearningProgress; tiered?: boolean; storageProblem?: boolean; onStage: (drill: ShotDrill, level: ScenarioLevel) => void; onDemo: () => void }>;
const STAGES = [1, 2, 3] as const;
export type Lesson = Readonly<{ drill: ShotDrill; level?: ScenarioLevel }>;

const stateOf = (level: ScenarioLevel, done: readonly ScenarioLevel[], pending: ScenarioLevel | undefined): MarkState =>
  done.includes(level) ? 'done' : level === pending ? 'next' : 'locked';

export function AcademyMap({ stars, recommended, learning, open }: { stars: readonly ShotDrill[]; recommended?: ShotDrill; learning: Learning; open: (lesson: Lesson) => void }) {
  const next = nextLesson(stars, learning.progress, recommended, learning.tiered);
  const earned = SHOT_DRILLS.reduce((sum, drill) => sum + completedStages(drill, stars, learning.progress).length, 0);
  const allMastered = earned === 12;
  const tier = tierLimit(stars, learning.progress);
  const tierEarned = SHOT_DRILLS.filter(drill => completedStages(drill, stars, learning.progress).includes(tier)).length;
  const coach = allMastered ? 'Keep your rhythm sharp.' : tier === 1 ? 'Start with clean contact.' : tier === 2 ? 'Aim for the green zone.' : 'Refine your placement.';
  const demo = <button type="button" className="ac-demo" data-testid="practice-learning-watch" onClick={e => { e.currentTarget.closest('dialog')?.close(); learning.onDemo(); }}>
    <Eye size={20} aria-hidden="true" /><span><strong>Watch Auto</strong><small>Back-glass return · a demo, no stars</small></span></button>;
  return <section className="ac ac-map" aria-label="Practice learning map" data-testid="practice-learning-map">
    <div className="ac-hero" style={{ backgroundImage: `linear-gradient(180deg,#0b152266,#0b1522f2 78%),url(/assets/career-art/stages/stage-club-0.webp)` }}>
      <div className="ac-hero-head" data-coach={learning.tiered || undefined}>
        <img src={learning.tiered ? elenaPortrait() : '/assets/career-art/awards/lessons.webp'} alt="" width={52} height={52} decoding="async" />
        <div><h3>{learning.tiered ? 'Coach Elena' : 'Academy'}</h3><p>{learning.tiered ? allMastered ? 'All three tiers mastered' : SCENARIO_STAGE_NAME[tier] + ' · ' + tierEarned + '/4 complete' : 'Four shots. Three steps each.'}</p>
          {learning.tiered && <p className="ac-coach-tip" data-testid="academy-coach-tip">{coach}</p>}</div>
        <span className="ac-total"><b>{earned}</b>/12 stars</span>
      </div>
      <div className="ac-total-bar" aria-hidden="true">{SHOT_DRILLS.map(drill => STAGES.map(level =>
        <i key={drill + level} className={`is-${level}`} data-done={completedStages(drill, stars, learning.progress).includes(level) || undefined} />))}</div>
      <button type="button" className="ac-go" data-testid="practice-learning-continue" onClick={() => open(next)}>
        <strong>{allMastered ? 'Practice again' : 'Continue'}</strong><span>{SHOT_NAME[next.drill]} · {SCENARIO_STAGE_NAME[next.level]}</span><Play size={18} aria-hidden="true" /></button>
    </div>
    {learning.control === 'auto' && <>{demo}<p className="ac-note">You play the stars yourself: aim with your thumb.</p></>}
    <ol className="ac-path">
      {SHOT_DRILLS.map(drill => {
        const done = completedStages(drill, stars, learning.progress), pending = nextStage(drill, stars, learning.progress, learning.tiered);
        const mastered = done.length === 3, level = pending ?? (learning.tiered ? done.at(-1) : 1) ?? 1;
        const replay = mastered ? 'Mastered · Replay' : pending === undefined ? SCENARIO_STAGE_NAME[level] + ' complete · Replay' : SCENARIO_STAGE_NAME[level];
        const here = !allMastered && drill === next.drill;
        return <li key={drill}><button type="button" className="ac-lesson" data-testid={`practice-skill-${drill}`} data-next={here || undefined} data-mastered={mastered || undefined}
          aria-label={SHOT_NAME[drill] + ', ' + done.length + ' of 3 stages, ' + (mastered ? 'Mastered, replay ' + SCENARIO_STAGE_NAME[level] : replay)}
          onClick={() => open({ drill, level })}>
          <span className="ac-thumb" aria-hidden="true"><CourtPlan drill={drill} level={level} small /></span>
          <span className="ac-lesson-words"><strong>{SHOT_NAME[drill]}</strong><small>{replay}</small></span>
          <span className="ac-track" aria-hidden="true">{STAGES.map(stage => <LevelMark key={stage} level={stage} state={stateOf(stage, done, pending)} />)}</span>
        </button></li>;
      })}
    </ol>
    {learning.control !== 'auto' && demo}
    <p className="ac-note">{learning.tiered ? learning.storageProblem ? 'Stars could not be saved. They stay for this visit only.' : allMastered ? 'Stars save with this career. Replay any lesson.' : 'Stars save with this career. Finish all four shots to unlock the next tier.' : 'A Tutorial star you already earned counts. New stars stay for this visit only.'}</p>
  </section>;
}

export function AcademyLesson({ lesson, stars, learning, back, open }: { lesson: Lesson; stars: readonly ShotDrill[]; learning: Learning; back: () => void; open: (lesson: Lesson) => void }) {
  const { drill } = lesson, words = LESSONS[drill];
  const done = completedStages(drill, stars, learning.progress), pending = nextStage(drill, stars, learning.progress, learning.tiered);
  const tier = tierLimit(stars, learning.progress);
  // A passed stage moves the lesson on by itself: the player comes back from the court to the next one.
  const [picked, setPicked] = useState<{ level: ScenarioLevel; at: number }>({ level: lesson.level ?? pending ?? 1, at: done.length });
  const available = (level: ScenarioLevel) => done.includes(level) || level === pending;
  const level = picked.at === done.length && available(picked.level) ? picked.level : pending ?? done.at(-1) ?? 1;
  const side = readAimOnLeft() ? 'left' : 'right';
  const first = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    // A lesson opened from far down the path starts at its top.
    const body = first.current?.closest('.cw-sheet-body');
    if (body) body.scrollTop = 0;
    first.current?.focus({ preventScroll: true });
  }, []);
  // After a mastered shot the road goes on: the next open lesson, if there is one.
  const onward = pending === undefined ? nextLesson(stars, learning.progress, undefined, learning.tiered) : undefined;
  const further = onward && onward.drill !== drill && nextStage(onward.drill, stars, learning.progress, learning.tiered) !== undefined ? onward : undefined;
  // The court opens over the sheet and comes back to it: leave it at the top, where the stars are.
  const leave = (node: HTMLElement) => { const body = node.closest('.cw-sheet-body'); if (body) body.scrollTop = 0; node.closest('dialog')?.close(); };
  return <section className="ac ac-brief" aria-label={`${SHOT_NAME[drill]} lesson`} data-testid="practice-lesson" data-drill={drill} data-level={level}>
    <div className="ac-brief-head">
      <button type="button" ref={first} className="ac-back" data-testid="practice-lesson-back" onClick={back} aria-label="Back to the Academy">‹ Academy</button>
      <h3>{SHOT_NAME[drill]}</h3>
    </div>
    <div className="ac-steps" role="group" aria-label="Stage">
      {STAGES.map(stage => {
        const state = stateOf(stage, done, pending);
        return <button key={stage} type="button" className={`ac-step is-${stage}`} data-testid={`practice-level-${stage}`} data-state={state} aria-pressed={stage === level} disabled={state === 'locked'}
          aria-label={SCENARIO_STAGE_NAME[stage] + (state === 'done' ? ', star earned' : state === 'locked' ? learning.tiered ? ', locked, finish all four shots at ' + SCENARIO_STAGE_NAME[tier] : ', locked, pass ' + SCENARIO_STAGE_NAME[pending ?? 1] + ' first' : '')}
          onClick={() => setPicked({ level: stage, at: done.length })}>
          <LevelMark level={stage} state={state} size={34} /><LevelName level={stage} /></button>;
      })}
    </div>
    {learning.tiered && pending === undefined && done.length < 3 && <p className="ac-note">Complete all four {SCENARIO_STAGE_NAME[tier]} lessons to unlock the next tier.</p>}
    <div className="ac-scene">
      <figure className="ac-scene-court"><CourtPlan drill={drill} level={level} />
        <figcaption><span className="is-ball">Ball</span><span className="is-shot">Your shot</span>{level > 1 && <span className="is-zone">Goal</span>}</figcaption></figure>
      <div className="ac-scene-words">
        <p>{words.situation}</p>
        <SidePlan drill={drill} />
        <p className="ac-goal" data-testid="practice-lesson-goal"><b>Your goal</b>{lessonLine(drill, level, 'goal')}</p>
      </div>
    </div>
    <div className="ac-how"><AimPad drill={drill} level={level} /><p><b>Aim on the {side} side</b>{lessonLine(drill, level, 'how')}</p></div>
    {further && <button type="button" className="ac-go ac-start" data-testid="practice-lesson-next" onClick={e => { const body = e.currentTarget.closest('.cw-sheet-body'); if (body) body.scrollTop = 0; open(further); }}>
      <strong>Next lesson</strong><span>{SHOT_NAME[further.drill]} · {SCENARIO_STAGE_NAME[further.level]}</span><Play size={18} aria-hidden="true" /></button>}
    <button type="button" className={further ? 'ac-again' : 'ac-go ac-start'} data-testid="practice-lesson-start"
      disabled={!available(level)} onClick={e => { if (available(level)) { leave(e.currentTarget); learning.onStage(drill, level); } }}>
      <strong>{done.includes(level) ? 'Replay' : 'Start'} {SCENARIO_STAGE_NAME[level]}</strong><Play size={18} aria-hidden="true" /></button>
    <p className="ac-note">{level === 1 ? 'Any legal one counts.' : 'The star needs the ball in the green area.'} Winning the point is not needed.</p>
    {drill === 'glass' && <button type="button" className="ac-demo" data-testid="practice-lesson-watch" onClick={e => { leave(e.currentTarget); learning.onDemo(); }}>
      <Eye size={20} aria-hidden="true" /><span><strong>Watch Auto first</strong><small>A demo, no stars</small></span></button>}
  </section>;
}
