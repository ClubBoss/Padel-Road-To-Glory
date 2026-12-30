import { Check, ChevronDown, ListChecks, RefreshCw } from 'lucide-react';
import { useRef } from 'react';
import type { DeltaState } from '../w19/deltaEngine';
import { DAILY_MAX, WEEK_MARKS, dailyContext, dailyDay, dailyName, rankOfTask, rollDaily, swapDaily, weekName, type DailyBlock, type DailyKind, type DailyRow } from './daily';
import type { WorldBlock } from './model';
import { openSheet, Sheet } from './Sheet';
import './daily.css';

const RANK = ['', 'I', 'II', 'III', 'IV', 'V', 'VI'];
// Existing career illustrations; these are task cues, not rewards or new items.
const TASK_ART: Readonly<Record<DailyKind, string>> = {
  sets: 'rivals', strokes: 'rivals', points: 'rivals', games: 'rivals', smash: 'team', glass: 'defence', lob: 'team',
  streak: 'team', rally: 'team', winners: 'team', clean: 'defence', comeback: 'team',
  plan: 'tactics', partners: 'partners', courts: 'arena', revenge: 'rivals', newpair: 'rivals', drills: 'lessons',
};
const BoardArt = ({ name, className }: { name: string; className: string }) => <img className={className} src={`/assets/career-art/awards/${name}.webp`} width={34} height={34} alt="" aria-hidden="true" decoding="async" />;
const Bar = ({ have, n }: { have: number; n: number }) => <span className="cw-task-bar" aria-hidden="true"><b style={{ width: `${Math.round(100 * have / n)}%` }} /></span>;
/** A task done in one go shows no bar. */
const Progress = ({ row }: { row: DailyRow }) => row.n > 1 ? <><Bar have={row.have} n={row.n} /><em className="x2-num">{row.have}/{row.n}</em></> : <em className="cw-task-status">Not yet</em>;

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
  const rows = board.open.map(row => ({ row, change: canSwap(row.k) }));
  const available = rows.some(r => r.change);
  const used = board.swapped !== undefined && board.swapped >= board.day;
  return <div className="cw-tasks">
    {rows.length > 0 && <div className="cw-task-intro"><strong>Daily <span>{rows.length} open</span></strong>
      <small data-testid="cw-task-change-note"><RefreshCw size={13} aria-hidden="true" />{available ? '1 change available' : used ? 'Change used today' : 'One change a day'}</small></div>}
    {rows.length > 3 && <p className="cw-task-scroll-note"><ChevronDown size={14} aria-hidden="true" /> Week below</p>}
    {rows.length ? <ul>{rows.map(({ row, change }) => { const times = board.done[row.k] ?? 0, rank = rankOfTask(times); return <li key={row.k} data-testid="cw-task" data-kind={row.k} data-can-swap={change || undefined}>
      <BoardArt name={TASK_ART[row.k]} className="cw-task-art" />
      <span className="cw-task-name">{dailyName(row)}{rank > 0 && <small title={`Done ${times} times`}>{RANK[rank]}</small>}</span>
      <Progress row={row} />
      {change && <button type="button" data-testid="cw-task-swap" aria-label={`Change “${dailyName(row)}” for another`} onClick={() => onSwap(row.k)}><RefreshCw size={17} aria-hidden="true" /></button>}
    </li>; })}</ul> : <p className="cw-tasks-clear"><Check size={18} strokeWidth={3} aria-hidden="true" /> All done. New tasks tomorrow.</p>}
    <section className="cw-task-week" aria-label="This week">
      <div className="cw-week-head"><BoardArt name="clubs" className="cw-week-art" /><h3>This week<small>{week.done} done</small></h3><small className="cw-week-calendar">Mon–Sun</small></div>
      <ol className="cw-week-marks" aria-label={`${week.done} tasks done this week`}>{WEEK_MARKS.map(mark => <li key={mark} data-done={week.done >= mark || undefined}><b className="x2-num">{week.done >= mark && <Check size={14} strokeWidth={3} aria-hidden="true" />}{mark}</b><small>tasks</small></li>)}</ol>
      <div className="cw-week-big" data-testid="cw-week-big" data-done={big || undefined}>
        <span className="cw-task-name">{weekName(week)}<small>Week task</small></span>
        <Bar have={week.have} n={week.n} /><em className="x2-num">{big ? 'Done' : `${week.have}/${week.n}`}</em>
      </div>
    </section>
    <p className="cw-tasks-note">Lost sets count too. Unfinished tasks stay, up to {DAILY_MAX}.</p>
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
