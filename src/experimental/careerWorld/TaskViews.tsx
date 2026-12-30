import { Check, ListChecks, RefreshCw } from 'lucide-react';
import { useRef } from 'react';
import type { DeltaState } from '../w19/deltaEngine';
import { DAILY_MAX, WEEK_MARKS, dailyContext, dailyDay, dailyName, rankOfTask, rollDaily, swapDaily, weekName, type DailyBlock, type DailyKind, type DailyRow } from './daily';
import type { WorldBlock } from './model';
import { openSheet, Sheet } from './Sheet';
import './daily.css';

const RANK = ['', 'I', 'II', 'III', 'IV', 'V', 'VI'];
const Bar = ({ have, n }: { have: number; n: number }) => <span className="cw-task-bar" aria-hidden="true"><b style={{ width: `${Math.round(100 * have / n)}%` }} /></span>;
/** A task done in one go shows no bar. */
const Progress = ({ row }: { row: DailyRow }) => row.n > 1 ? <><Bar have={row.have} n={row.n} /><em className="x2-num">{row.have}/{row.n}</em></> : <em>Not yet</em>;

/** The room's way to today's tasks, and the sheet it opens. Tasks come from daily.ts; nothing is paid for them yet. */
export function DailyTasks({ state, world, disabled, onSwap, onLook }: { state: DeltaState; world: WorldBlock; disabled?: boolean; onSwap: (kind: DailyKind) => void; onLook?: () => void }) {
  const sheet = useRef<HTMLDialogElement>(null), ctx = dailyContext(state, world.rivals), day = dailyDay(state.clockMs), board = rollDaily(world.daily, ctx, day);
  const waiting = board.open.length;
  return <>
    <button type="button" className="cw-thing cn-room-train-direct cn-room-tasks" data-testid="cw-tasks-open" aria-haspopup="dialog" aria-label={waiting ? `Tasks: ${waiting} waiting` : 'Tasks: all done'}
      onClick={() => { openSheet(sheet.current); onLook?.(); }}><ListChecks size={18} aria-hidden="true" /><span>Tasks {waiting ? <b className="x2-num">{waiting}</b> : <Check size={11} strokeWidth={4} aria-hidden="true" />}</span></button>
    <Sheet ref={sheet} id="cw-tasks-sheet" title="Tasks">
      <DailyList board={board} canSwap={kind => !disabled && swapDaily(world.daily, ctx, day, kind) !== null} onSwap={onSwap} />
    </Sheet>
  </>;
}

export function DailyList({ board, canSwap, onSwap }: { board: DailyBlock; canSwap: (kind: DailyKind) => boolean; onSwap: (kind: DailyKind) => void }) {
  const { week } = board, big = week.have >= week.n;
  return <div className="cw-tasks">
    {board.open.length ? <ul>{board.open.map(row => { const times = board.done[row.k] ?? 0, rank = rankOfTask(times); return <li key={row.k} data-testid="cw-task" data-kind={row.k}>
      <span className="cw-task-name">{dailyName(row)}{rank > 0 && <small title={`Done ${times} times`}>{RANK[rank]}</small>}</span>
      <Progress row={row} />
      {canSwap(row.k) && <button type="button" data-testid="cw-task-swap" aria-label={`Change “${dailyName(row)}” for another`} onClick={() => onSwap(row.k)}><RefreshCw size={16} aria-hidden="true" /></button>}
    </li>; })}</ul> : <p className="cw-tasks-clear"><Check size={18} strokeWidth={3} aria-hidden="true" /> All done. New tasks tomorrow.</p>}
    <p className="cw-tasks-note">Lost sets count too. Unfinished tasks stay, up to {DAILY_MAX}. One change a day.</p>
    <section aria-label="This week">
      <h3>This week<small>{week.done} done</small></h3>
      <ol className="cw-week-marks" aria-label={`${week.done} tasks done this week`}>{WEEK_MARKS.map(mark => <li key={mark} data-done={week.done >= mark || undefined}>{week.done >= mark ? <Check size={18} strokeWidth={4} aria-hidden="true" /> : <b className="x2-num">{mark}</b>}<small>{mark} tasks</small></li>)}</ol>
      <div className="cw-week-big" data-testid="cw-week-big" data-done={big || undefined}>
        <span className="cw-task-name">{weekName(week)}<small>Week task</small></span>
        <Bar have={week.have} n={week.n} /><em className="x2-num">{big ? 'Done' : `${week.have}/${week.n}`}</em>
      </div>
      <p className="cw-tasks-note">A new week starts on Monday.</p>
    </section>
  </div>;
}

/** The one line of the first screen after a set: what it finished, or else the first task it moved. */
export function TaskChip({ world, seq }: { world: WorldBlock; seq: number }) {
  const daily = world.daily, last = daily?.last?.seq === seq ? daily.last : undefined;
  if (!daily || !last) return null;
  const moved = daily.open.find(row => last.moved.includes(row.k)), one = last.done.length === 1 ? last.done[0] : undefined;
  const words = one ? `Task done: ${dailyName(one)}` : last.done.length ? `${last.done.length} tasks done` : last.big ? 'Week task done' : last.mark ? `${last.mark} tasks this week` : moved && `${dailyName(moved)} · ${moved.have}/${moved.n}`;
  if (!words) return null;
  const finished = Boolean(last.done.length || last.big || last.mark);
  return <p className="cw-task-chip" data-testid="cw-task-chip" data-done={finished || undefined}>{finished ? <Check size={14} strokeWidth={4} aria-hidden="true" /> : <ListChecks size={14} aria-hidden="true" />}<span>{words}</span></p>;
}

/** Under a result: what this set did for the tasks. Finished ones first; otherwise the two it moved. */
export function ResultTasks({ world, seq }: { world: WorldBlock; seq: number }) {
  const daily = world.daily, last = daily?.last?.seq === seq ? daily.last : undefined;
  if (!daily || !last) return null;
  const moved = last.done.length ? [] : daily.open.filter(row => last.moved.includes(row.k)).slice(0, 2);
  if (!last.done.length && !moved.length && !last.mark && !last.big) return null;
  return <ul className="cw-result-tasks" data-testid="cw-result-tasks">
    {last.done.map(row => <li key={row.k} data-done><Check size={16} strokeWidth={4} aria-hidden="true" /><span>{dailyName(row)}</span><em>Task done</em></li>)}
    {last.big && <li data-done><Check size={16} strokeWidth={4} aria-hidden="true" /><span>{weekName(daily.week)}</span><em>Week task done</em></li>}
    {last.mark && <li data-done><Check size={16} strokeWidth={4} aria-hidden="true" /><span>{last.mark} tasks this week</span></li>}
    {moved.map(row => <li key={row.k}><ListChecks size={16} aria-hidden="true" /><span>{dailyName(row)}</span><em className="x2-num">{row.have}/{row.n}</em></li>)}
  </ul>;
}
