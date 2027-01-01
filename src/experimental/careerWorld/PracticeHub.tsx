import { Check, Eye, Hand, Play, Star, Timer } from 'lucide-react';
import { useState, type ReactNode, type Ref } from 'react';
import { completedStages, nextLesson, nextStage, type LearningProgress } from './practiceLearningMap';
import { SCENARIO_STAGE_NAME, scenarioGoal, scenarioTarget, type ScenarioLevel } from '../livePractice/practiceScenarioGate';
import type { ControlMode } from './controlMode';
import { SHOT_CUE, SHOT_HOW, SHOT_NAME, type ShotDrill } from '../livePractice/ShotDrillResult';
import { FACE_ART } from './careerArt';
import { paintedArt } from './paintedArt';
import { pairFace } from './pairFace';
import { Sheet } from './Sheet';
import { SHOT_DRILLS } from './shotStars';
import './practiceHub.css';
import type { PracticeTransferReview } from './practiceTransfer';

/** The court from the side: glass on the left, the net in the middle, the way of the ball in gold and the hit as a dot. */
const PATH: Readonly<Record<ShotDrill, readonly [way: string, x: number, y: number]>> = {
  glass: ['M88 14 Q52 4 22 38 L6 26 Q10 24 17 30', 17, 30],
  volley: ['M90 26 Q70 14 40 20 M40 20 L78 38', 40, 20],
  lob: ['M20 32 Q50 -16 88 36', 20, 32],
  smash: ['M84 20 Q56 -4 32 9 M32 9 L66 38', 32, 9],
};
const SITUATION: Readonly<Record<ShotDrill, string>> = {
  glass: 'Deep feed off the back glass',
  volley: 'Net ball before the bounce',
  lob: 'Rivals pressing at the net',
  smash: 'High ball ready to finish',
};
const STAGE_TIER: Readonly<Record<ScenarioLevel, string>> = { 1: 'tutorial', 2: 'challenge', 3: 'master' };
const ACADEMY_STAGES = [1, 2, 3] as const;
const TOTAL_STAGES = SHOT_DRILLS.length * ACADEMY_STAGES.length;
const COURT_ART = '/assets/duet-visual-excellence/matchday/municipal-club-original-study.svg';

export function ShotDrawing({ drill }: { drill: ShotDrill }) {
  const [way, x, y] = PATH[drill];
  return <svg viewBox="0 0 96 44" aria-hidden="true"><path className="ph-court" d="M4 6V39H92V6M48 39V25" /><path className="ph-ball" d={way} /><circle cx={x} cy={y} r="3.4" /></svg>;
}
/** Compact top-down rival half showing the actual lawful target region for Challenge/Master, or side flight for Tutorial. */
function StagePreview({ drill, level }: { drill: ShotDrill; level: ScenarioLevel }) {
  if (level === 1) return <div className="ph-ac-sketch is-side" aria-hidden="true"><ShotDrawing drill={drill} /><span>Timing</span></div>;
  const target = scenarioTarget(drill, level);
  const w = target.left ? (target.leftEdge + 5) * 6.4 : 64;
  const h = (target.depth + 10) * 6.4;
  return <div className="ph-ac-sketch is-zone" data-level={level} aria-hidden="true">
    <svg viewBox="0 0 72 74">
      <rect x="4" y="4" width="64" height="62" rx="3" className="ph-ac-floor" />
      <rect x="4" y="4" width={w} height={h} rx="2" className="ph-ac-zone" />
      <path d="M4 23.5H68 M36 23.5V66" className="ph-ac-lines" />
      <path d="M4 67H68" className="ph-ac-net" />
    </svg>
    <span>{target.kind === 'reply' ? 'Rival zone' : 'Bounce zone'}</span>
  </div>;
}
function coachLine(path: 'auto' | 'manual', earned: number, allMastered: boolean): string {
  if (path === 'auto') return 'Watch Auto read the back glass first. No stars here — switch to Manual to test your own hand.';
  if (allMastered) return 'All twelve stages cleared. Replay any shot to keep your rhythm sharp.';
  if (earned === 0) return 'Optional practice, nothing on the line. Start with a Tutorial or pick any shot.';
  return 'Steady hand. Each shot builds from timing to deep placement, then tight corners.';
}

export type FriendlyPair = Readonly<{ club: number; rival: string; style: string }>;
/** Everything that is played for nothing but the game itself: one sheet, one tap to the court. */
export function PracticeHub({ ref, general, stars, pairs, recommended, onShot, onPair, transfer, learning }: {
  ref?: Ref<HTMLDialogElement>; /** The free rally of half a minute. */ general?: () => void; stars: readonly ShotDrill[]; pairs: readonly FriendlyPair[];
  recommended?: ShotDrill; transfer?:PracticeTransferReview;
  learning?: { control: ControlMode; progress: LearningProgress; onStage: (drill: ShotDrill, level: ScenarioLevel) => void; onDemo: () => void };
  onShot: (drill: ShotDrill) => void; onPair?: (pair: FriendlyPair, opener: HTMLButtonElement, keyboard: boolean) => void;
}) {
  const close = (act: () => void) => (e: { currentTarget: HTMLElement }) => { e.currentTarget.closest('dialog')?.close(); act(); };
  const [path, setPath] = useState<'auto' | 'manual'>(() => learning?.control === 'auto' ? 'auto' : 'manual');
  const next = learning ? nextLesson(stars, learning.progress, recommended) : undefined;
  const allMastered = Boolean(learning && SHOT_DRILLS.every(drill => nextStage(drill, stars, learning.progress) === undefined));
  const earnedTotal = learning ? SHOT_DRILLS.reduce((sum, drill) => sum + completedStages(drill, stars, learning.progress).length, 0) : 0;
  let rows: ReactNode = null;
  if (onPair && pairs.length) rows = <section aria-label="Friendly set"><h3>Friendly set<small>No rewards, nothing to lose</small></h3>
    <div className="ph-pairs">{pairs.map(pair => <button type="button" key={`${pair.club}:${pair.rival}`} data-testid="ph-pair" aria-label={`Friendly set against ${pair.rival}, ${pair.style}`}
      onClick={e => { const opener = e.currentTarget, keyboard = e.detail === 0; opener.closest('dialog')?.close(); onPair(pair, opener, keyboard); }}>
      <span aria-hidden="true">{[false, true].map(b => { const src = pairFace(pair.rival, b); return src ? <img key={String(b)} src={src} alt="" width={40} height={40} decoding="async" /> : null; })}</span>
      <strong>{pair.rival}</strong><small>{pair.style}</small></button>)}</div></section>;
  return <Sheet id="cw-practice-hub" title="Practice" ref={ref}>
    <div className="ph-body">
      {learning && next ? <section className="ph-learning ph-academy" aria-label="Practice learning map" data-testid="practice-learning-map">
        <header className="ph-ac-banner" style={{ '--ac-court': `url("${paintedArt(COURT_ART)}")` } as React.CSSProperties}>
          <div className="ph-ac-top">
            <div className="ph-ac-coach">
              <img src={FACE_ART.Elena} alt="" width={38} height={38} decoding="async" />
              <div>
                <small>Academy · Coach Elena</small>
                <p>{coachLine(path, earnedTotal, allMastered)}</p>
              </div>
            </div>
            <span className="ph-ac-total" aria-label={`${earnedTotal} of ${TOTAL_STAGES} stages complete`}>
              <Star size={14} aria-hidden="true" /><b>{earnedTotal}</b>/{TOTAL_STAGES}
            </span>
          </div>
          <div className="ph-learning-path" role="group" aria-label="Learning path">
            <button type="button" aria-pressed={path==='manual'} onClick={()=>setPath('manual')}>
              <Hand size={15} aria-hidden="true" /><span><b>Manual</b><small>4 shots · 12 stages</small></span>
            </button>
            <button type="button" aria-pressed={path==='auto'} onClick={()=>setPath('auto')}>
              <Eye size={15} aria-hidden="true" /><span><b>Auto</b><small>Watch demo</small></span>
            </button>
          </div>
        </header>

        {path === 'manual' ? <>
          <article className="ph-ac-hero" data-skill={next.drill} data-tier={STAGE_TIER[next.level]}>
            <div className="ph-ac-hero-body">
              <div className="ph-ac-hero-info">
                <div className="ph-ac-badges">
                  <span className="ph-ac-tier" data-tier={STAGE_TIER[next.level]}>Stage {next.level} · {SCENARIO_STAGE_NAME[next.level]}</span>
                  {next.drill === recommended && !allMastered && <span className="ph-ac-rec">For next pair</span>}
                </div>
                <h3>{SHOT_NAME[next.drill]}</h3>
                <p className="ph-ac-sit">{SITUATION[next.drill]}</p>
                <p className="ph-ac-goal">{next.level === 1 ? SHOT_HOW[next.drill] : scenarioGoal(next.level, next.drill)}</p>
              </div>
              <StagePreview drill={next.drill} level={next.level} />
            </div>
            <button type="button" className="ph-learning-next" onClick={close(() => learning.onStage(next.drill, next.level))} data-testid="practice-learning-continue">
              <Play size={16} aria-hidden="true" />
              <strong>{allMastered ? 'Practice again' : 'Continue'}</strong>
              <span>{SHOT_NAME[next.drill]} · {SCENARIO_STAGE_NAME[next.level]}</span>
            </button>
          </article>

          <div className="ph-ac-tier-legend" aria-hidden="true">
            <span data-tier="tutorial">1 Tutorial</span><i>→</i><span data-tier="challenge">2 Challenge</span><i>→</i><span data-tier="master">3 Master</span>
          </div>

          <div className="ph-learning-skills">
            {SHOT_DRILLS.map(drill => {
              const done = completedStages(drill, stars, learning.progress);
              const pending = nextStage(drill, stars, learning.progress);
              const level = pending ?? 1;
              const mastered = pending === undefined;
              const tier = mastered ? 'mastered' : STAGE_TIER[level];
              return <button type="button" className="ph-learning-skill" key={drill} data-skill={drill} data-tier={tier} data-mastered={mastered || undefined}
                onClick={close(() => learning.onStage(drill, level))}
                aria-label={SHOT_NAME[drill] + ', ' + done.length + ' of 3 stages, ' + (mastered ? 'Mastered, replay Tutorial' : SCENARIO_STAGE_NAME[level])}>
                <div className="ph-ac-card-head">
                  <strong>{SHOT_NAME[drill]}</strong>
                  <ShotDrawing drill={drill} />
                </div>
                <span className="ph-ac-card-stage" data-tier={tier}>
                  {mastered && <Check size={12} aria-hidden="true" />}
                  {mastered ? 'Mastered · Replay' : SCENARIO_STAGE_NAME[level]}
                </span>
                <small className="ph-ac-card-cue">{SHOT_CUE[drill]}</small>
                <span className="ph-learning-stars" aria-hidden="true">
                  {ACADEMY_STAGES.map(stage => {
                    const isDone = done.includes(stage);
                    const isCurrent = !mastered && stage === level;
                    return <span key={stage} className="ph-ac-node" data-done={isDone || undefined} data-current={isCurrent || undefined}>
                      <Star size={14} data-done={isDone || undefined} />
                    </span>;
                  })}
                </span>
              </button>;
            })}
          </div>
          <small className="ph-learning-note">Optional practice · no career points at stake. New stage marks stay in this visit.</small>
        </> : <article className="ph-ac-demo">
          <div className="ph-ac-demo-body">
            <div>
              <span className="ph-ac-tier" data-tier="demo">Demonstration only</span>
              <h3>Back-glass return</h3>
              <p className="ph-ac-sit">Watch Alex let a deep ball rebound off the rear glass before returning automatically.</p>
              <p className="ph-ac-goal">Hands off the court · earns no mastery star.</p>
            </div>
            <div className="ph-ac-sketch is-side" aria-hidden="true"><ShotDrawing drill="glass" /><span>Auto read</span></div>
          </div>
          <button type="button" className="ph-learning-next" onClick={close(learning.onDemo)} data-testid="practice-learning-watch">
            <Eye size={16} aria-hidden="true" />
            <strong>Watch Auto</strong>
            <span>Back-glass return</span>
          </button>
          <small className="ph-learning-note">Demonstration only. No mastery star. Switch to Manual for the 12 interactive stages.</small>
        </article>}
      </section> : <section aria-label="Shots"><h3>Shots<small>{stars.length ? `${stars.length} of ${SHOT_DRILLS.length} learned` : 'Show it once for a star'}</small></h3>
        <div className="ph-shots">{SHOT_DRILLS.map(drill => { const has = stars.includes(drill); return <button type="button" key={drill} data-testid={`ph-shot-${drill}`} data-star={has || undefined} data-recommended={drill === recommended || undefined}
          aria-label={`${SHOT_NAME[drill]}${has ? ', learned' : ''}${drill === recommended ? ', suggested for this pair' : ''}`} onClick={close(() => onShot(drill))}>{drill === recommended && <small className="ph-recommended">For this pair</small>}<ShotDrawing drill={drill} /><strong>{SHOT_NAME[drill]}</strong><span className="ph-shot-cue">{SHOT_CUE[drill]}</span><Star size={16} aria-hidden="true" /></button>; })}</div></section>}
      {transfer?.uses.length ? <section className="ph-transfer" aria-label="Verified shots in the last Live set" data-testid="ph-transfer"><h3>On the court<small>vs {transfer.rival}</small></h3>{transfer.uses.map(use=><div key={use.drill} data-testid={`ph-used-${use.drill}`}><strong>{SHOT_NAME[use.drill]} · {use.kph} km/h</strong><small>{use.afterPractice?'Used after practice':'Last Live set'} · {use.flight==='bounce'?'landed':'rival returned'}{use.pointWon?' · point won':''}</small></div>)}</section>:null}
      {general && <button type="button" className="ph-general" data-testid="ph-general" onClick={close(general)}><Timer size={18} aria-hidden="true" /><strong>Free rally</strong><small>30 s</small></button>}
      {rows}
    </div>
  </Sheet>;
}