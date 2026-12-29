import { Check, ChevronDown, Footprints, GraduationCap, Hourglass, Play, Target, TrendingUp, Zap } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import type { PrimaryAxisId } from '../../core/types';
import { permanentRank, type RpgState } from '../../lib/legacies/progression';
import type { WorldBlock } from '../careerWorld/model';
import { COACH_CAP, COACH_MS, EXTENDED_HOME_MS, FOCUSED_HOME_MS, HOME_MS, creditEffort, effortProgress, type EffortCurve } from '../v10c/development';
import type { DeltaState } from '../w19/deltaEngine';
import type { DrillReceipt } from './drillProgress';
import type { DrillContinuation, TrainingMatchTarget } from './TrainingMatchHandoff';
import { clubCoach, courtChange, trainingOptions, type DrillResult, type TrainingKind } from './trainingChoiceModel';
import './trainingChoice.css';

const NAME = { power: 'Power', agility: 'Agility', control: 'Control', endurance: 'Endurance' } as const;
const EXERCISE_ART = { power: 'pushups', agility: 'footwork', control: 'wall', endurance: 'rope' } as const;
const AXIS_ICON = { power: Zap, agility: Footprints, control: Target } as const;
const step = (from: number, to: number) => <>{from} <i aria-hidden="true">→</i><span className="tc-sr"> to </span> {to}</>;

/** One attribute, the real result of each free session, and one button that starts the chosen one.
 * Presentation only: selecting never starts or spends anything. */
export function TrainingChoice({ axis, state, rpg, developed = rpg ? permanentRank(rpg, axis) : 0, curve, world, idle, pausedCoach = false, pending, quiet = false, disabled, start, ids, status }: {
  axis: PrimaryAxisId; state: DeltaState; rpg?: RpgState; /** Ranks from skill points, already part of the attribute tile. */ developed?: number; curve?: EffortCurve; world?: WorldBlock;
  /** No session is running, so one can be chosen. */ idle: boolean;
  /** A parked focus drill still allows a coach session on another skill. */ pausedCoach?: boolean;
  /** Effort the running session of this attribute will credit. */ pending?: number;
  /** A new rank leads to the match first, so training steps back to a secondary button. */ quiet?: boolean;
  disabled: boolean; start: (kind: TrainingKind) => void;
  ids: Readonly<{ pick: Record<TrainingKind, string>; start: Record<TrainingKind, string>; effort: string }>;
  status?: ReactNode;
}) {
  const [picked, pick] = useState<Readonly<{ axis: PrimaryAxisId; kind: TrainingKind }>>();
  const base = state.athlete.axes[axis], rank = base + developed;
  const { effort, goal } = effortProgress(state, axis, curve), open = idle || pausedCoach;
  const { options, best } = trainingOptions(state, axis, curve, developed, world, pausedCoach);
  const usable = (kind?: TrainingKind) => options.find(o => o.kind === kind && !o.off);
  const chosen = usable(picked?.axis === axis ? picked.kind : undefined) ?? usable(best) ?? options.find(o => !o.off);
  const gain = open ? chosen?.effort : pending;
  const after = gain ? creditEffort(state, axis, gain, curve) : undefined;
  const rises = after ? after.athlete.axes[axis] - base : 0, left = after && effortProgress(after, axis, curve);
  const court = courtChange(state, rpg, axis, 0, Math.max(1, rises)), next = rank + Math.max(1, rises);
  const coach = clubCoach(state), visits = state.development?.appointments ?? 0;
  const focusMin = (state.world?.functional ? FOCUSED_HOME_MS : EXTENDED_HOME_MS) / 60000;
  const label = { coach: coach.name, home: 'Home drill', focus: 'Long drill' }, time = { coach: `${COACH_MS / 1000} s`, home: `${HOME_MS / 60000} min`, focus: `${focusMin} min` };
  const AxisIcon = AXIS_ICON[axis];
  const otherOptions = options.filter(o => o.kind !== chosen?.kind);
  return <section className="tc" data-axis={axis} data-testid="training-choice" aria-label={`${NAME[axis]} training`}>
    <div className="tc-hero">
      <span className="tc-exercise-art" data-axis={axis} aria-hidden="true">
        <img data-testid="cn-drill-art" src={`/assets/career-art/home/${EXERCISE_ART[axis]}.webp`} alt="" width={320} height={320} decoding="async" draggable={false} />
      </span>
      <div>
        <h3><span>{NAME[axis]}</span> <b data-testid="training-rank">{step(rank, next)}</b></h3>
        <div className="tc-meter" role="progressbar" aria-label={`Effort toward ${NAME[axis]} ${rank + 1}`} aria-valuemin={0} aria-valuemax={goal || 1} aria-valuenow={Math.min(effort, goal)}>
          <span className="is-next" data-testid="training-projection" style={{ width: `${!gain ? 0 : rises ? 100 : Math.min(100, (effort + gain) / goal * 100)}%` }} />
          <span style={{ width: `${goal ? Math.min(100, effort / goal * 100) : 0}%` }} />
        </div>
        <p className="tc-count"><span data-testid={ids.effort}>{effort}/{goal} effort</span>
          {gain ? <strong data-testid="training-after">{rises ? 'Rank up' : `+${gain}, then ${left!.goal - left!.effort} to go`}</strong> : null}</p>
        {court && <p className="tc-court" data-testid="training-court"><TrendingUp size={14} aria-hidden="true" />{rises ? court : `Next: ${court}`}</p>}
      </div>
    </div>
    {open && <>
      {chosen && <button type="button" className="tc-start" data-quiet={quiet || undefined} data-kind={chosen.kind} data-testid={ids.start[chosen.kind]} disabled={disabled} onClick={() => start(chosen.kind)}>
        <Play size={18} aria-hidden="true" /><span>{chosen.kind === 'coach' ? `Train with ${coach.name} · ${time.coach}` : `${label[chosen.kind]} · ${time[chosen.kind]}`}
          <small>{chosen.kind === 'coach' ? `Free · ${visits}/${COACH_CAP} visits${pausedCoach ? ' · home drill stays paused' : ''}` : chosen.lesson ? `Free · counts for ${chosen.lesson}’s lesson` : 'Free'}</small></span>
      </button>}
      {options.length > 1 && <details className="tc-more-sessions" data-testid="tc-more-sessions">
        <summary>
          <span>Other sessions · {otherOptions.map(o => `${label[o.kind]} ${time[o.kind]}`).join(' · ')}</span>
          <ChevronDown size={15} aria-hidden="true" />
        </summary>
        <div className="tc-options" role="group" aria-label="Choose a session" data-count={options.length}>{options.map(o =>
          <button key={o.kind} type="button" data-kind={o.kind} data-testid={ids.pick[o.kind]} aria-pressed={chosen?.kind === o.kind} disabled={disabled || Boolean(o.off)} onClick={() => pick({ axis, kind: o.kind })}>
            <span className="tc-face">{o.kind === 'coach' ? <img src={coach.src} alt="" width={40} height={40} decoding="async" /> : o.kind === 'home' ? <AxisIcon size={22} aria-hidden="true" /> : <Hourglass size={22} aria-hidden="true" />}</span>
            <span className="tc-name">{label[o.kind]}<small>{o.kind === 'coach' ? `Coach · ${time.coach}` : time[o.kind]}</small></span>
            {o.off ? <em>{o.off}</em> : <strong data-up={o.to > o.from || undefined} data-testid={`training-outcome-${o.kind}`}>{o.to > o.from ? step(o.from, o.to) : `${o.left}/${o.goal}`}</strong>}
            {o.kind === 'coach' && !o.off ? <span className="tc-pips" role="img" aria-label={`${visits} of ${COACH_CAP} free visits`}>{Array.from({ length: COACH_CAP }, (_, i) => <i key={i} data-filled={i < visits || undefined} />)}</span>
              : o.lesson ? <span className="tc-lesson"><GraduationCap size={12} aria-hidden="true" />Lesson</span> : null}
          </button>)}</div>
      </details>}
    </>}
    {status}
  </section>;
}

/** What the finished session changed, and the one next step: the match after a new rank, otherwise the rest of the rank. */
export function TrainingResult({ receipt, result, target, continuation, home = false }: { receipt: DrillReceipt; result: DrillResult; target?: TrainingMatchTarget; continuation?: DrillContinuation; /** On Home the big Play button already leads to the match. */ home?: boolean }) {
  const name = NAME[receipt.axis], up = receipt.gain > 0, { rank, effort, goal } = result;
  const finish = continuation && !up && home || !target ? continuation : undefined;
  return <section className={home ? 'cn-drill-return tc-result' : 'tc-result'} data-axis={receipt.axis} data-up={up || undefined} data-testid="training-match-handoff" aria-label="After training">
    <div role="status" data-testid="wx-training-receipt">
      <strong>{up && <Check size={16} strokeWidth={3} aria-hidden="true" />}{name} {up ? step(rank - receipt.gain, rank) : `+${receipt.effort} effort`}</strong>
      {goal > 0 && <span className="tc-meter" aria-hidden="true"><span style={{ width: `${Math.min(100, effort / goal * 100)}%` }} /></span>}
      <small>{result.court ?? (goal > 0 ? `${effort}/${goal} · ${goal - effort} to ${name} ${rank + 1}` : `${name} ${rank}`)}</small>
    </div>
    {finish ? <button type="button" data-testid="training-review-axis" onClick={e => finish.open(e.detail === 0)}>{up ? 'Train more' : 'Finish rank'}</button>
      : target && <button type="button" data-testid="training-match-setup" data-main={up && !home || undefined} aria-label={`Match setup: ${target.rival}`} onClick={e => target.open(e.detail === 0)}>{target.mode === 'quick' ? 'Quick set' : 'Match setup'}{!home && <small>{target.rival}</small>}</button>}
  </section>;
}
