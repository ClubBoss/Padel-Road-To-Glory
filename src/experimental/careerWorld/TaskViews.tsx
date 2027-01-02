import { PadelBallIcon } from './PadelBallIcon';
import { taskPPAmount,taskPPStatus,type TaskPPReceipt } from './taskPPTest';
import { Check, ChevronDown, ChevronRight, ListChecks, RefreshCw } from 'lucide-react';
import { useRef } from 'react';
import type { DeltaState } from '../w19/deltaEngine';
import { DAILY_MAX, WEEK_MARKS, dailyContext, dailyDay, dailyName, rankOfTask, rollDaily, swapDaily, weekName, weeklyDays, tomorrowPreview, type DailyBlock, type DailyKind, type DailyRow } from './daily';
import { visibleReturnStreak } from './returnStreak';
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

/** Optional route to existing activity; inspecting tasks never settles one. */
export type DailyAction = Readonly<{ kind: DailyKind; label: string; detail: string; nearCompletion?: boolean; open: (keyboard: boolean) => void }>;
export function chooseDailyAction(board: DailyBlock, actionFor: (row: DailyRow) => DailyAction | undefined) {
  const choice = board.open.filter(row => ['drills', 'plan', 'revenge', 'newpair', 'partners', 'courts'].includes(row.k));
  const available=[...choice,...board.open.filter(row=>!choice.includes(row))].flatMap(row=>{
    const action=actionFor(row);return action?[{row,action}]:[];
  });
  const near=available.filter(({row,action})=>action.nearCompletion&&nearDailyCourtTask(row))
    .sort((a,b)=>b.row.have/b.row.n-a.row.have/a.row.n)[0];
  return near?.action??available[0]?.action;
}

/** Accumulated court work only. A best-ever rally/feat does not need just its apparent remaining shots. */
export function nearDailyCourtTask(row: DailyRow) {
  return row.have>0 && row.have<row.n && (row.k==='sets' ? row.n-row.have===1 :
    ['strokes','points','games'].includes(row.k) && row.have/row.n>=.75);
}

/** The room's way to today's tasks, and the sheet it opens. Tasks come from daily.ts; nothing is paid for them yet. */
export function DailyTasks({ state, world, disabled, onSwap, onLook, actionFor }: { actionFor?: (row: DailyRow) => DailyAction | undefined; state: DeltaState; world: WorldBlock; disabled?: boolean; onSwap: (kind: DailyKind) => void; onLook?: () => void }) {
  const sheet = useRef<HTMLDialogElement>(null), ctx = dailyContext(state, world.rivals), day = dailyDay(state.clockMs), board = rollDaily(world.daily, ctx, day);
  const action = !disabled && actionFor ? chooseDailyAction(board, actionFor) : undefined;
  const bonus=taskPPStatus(state,day);
  const waiting = board.open.length, rhythm = world.weeklyActivityV1;
  const streak = world.returnStreakV1 ? { current:visibleReturnStreak(world.returnStreakV1,day),best:world.returnStreakV1.best } : undefined;
  const nextTime = rhythm ? { active: weeklyDays(rhythm, day), best: rhythm.best, ...tomorrowPreview(board, ctx, day) } : undefined;
  return <>
    <button type="button" className="cw-thing cn-room-train-direct cn-room-tasks" data-testid="cw-tasks-open" aria-haspopup="dialog" aria-label={waiting ? `Tasks: ${waiting} waiting` : 'Tasks: all done'}
      onClick={() => { openSheet(sheet.current); onLook?.(); }}><ListChecks size={18} aria-hidden="true" /><span>Tasks {waiting ? <b className="x2-num">{waiting}</b> : <Check size={11} strokeWidth={4} aria-hidden="true" />}</span></button>
    <Sheet ref={sheet} id="cw-tasks-sheet" title="Tasks">
      <DailyList board={board} bonus={bonus} nextTime={nextTime} streak={streak} canSwap={kind => !disabled && swapDaily(world.daily, ctx, day, kind) !== null} onSwap={onSwap} action={action && {...action, open: keyboard => { sheet.current?.close(); action.open(keyboard); }}} />
    </Sheet>
  </>;
}

type NextTime = ReturnType<typeof tomorrowPreview> & { active: number; best: number };
export function DailyList({ board, canSwap, onSwap, nextTime, action, streak, bonus }: { bonus?:NonNullable<ReturnType<typeof taskPPStatus>>; action?: DailyAction; streak?: {current:number;best:number}; board: DailyBlock; nextTime?: NextTime; canSwap: (kind: DailyKind) => boolean; onSwap: (kind: DailyKind) => void }) {
  const weekSection = useRef<HTMLElement>(null), swapPicker = useRef<HTMLDetailsElement>(null);
  const { week } = board, big = week.have >= week.n;
  const rows = board.open.map(row => ({ row, change: canSwap(row.k) }));
  // Keep one recommended action attached to its real task; no repeated card.
  const shownRows = action ? [...rows.filter(({row}) => row.k === action.kind), ...rows.filter(({row}) => row.k !== action.kind)] : rows;
  const changeRows = rows.filter(r => r.change);
  const available = changeRows.length > 0;
  const nextMark = WEEK_MARKS.find(mark => mark > week.done);
  const used = board.swapped !== undefined && board.swapped >= board.day;
  const featured = shownRows[0]?.row.k;
  const changeTask = (row: DailyRow) => {
    if (swapPicker.current) swapPicker.current.open=false;
    onSwap(row.k);
  };
  return <div className="cw-tasks">
    {rows.length > 0 && <div className="cw-task-intro"><strong>Daily <span>{rows.length} open</span></strong>
      <small data-testid="cw-task-change-note">{available ? '1 change available' : used ? 'Change used today' : 'One change a day'}</small></div>}
    {bonus && <p className="cw-task-pp" data-testid="cw-task-pp-daily"><PadelBallIcon size={16}/><span>{bonus.pendingPP?`+${bonus.pendingPP} PP ready after a set`:bonus.daily?'Daily PP earned':'First daily task · +1 PP'}</span>{bonus.daily&&!bonus.pendingPP&&<Check size={16} aria-hidden="true"/>}</p>}
    {(available || rows.length > 3 || action && rows.length === 3) && <div className="cw-task-shortcuts">
    {changeRows.length===1 && <button type="button" className="cw-task-change" data-testid="cw-task-swap" aria-label={`Change “${dailyName(changeRows[0]!.row)}” for another`} onClick={() => changeTask(changeRows[0]!.row)}>
      <RefreshCw size={16} aria-hidden="true"/>Change task
    </button>}
    {changeRows.length>1 && <details className="cw-task-change-picker" ref={swapPicker}>
      <summary className="cw-task-change" data-testid="cw-task-swap-picker"><RefreshCw size={16} aria-hidden="true"/>Change one task<ChevronDown size={16} aria-hidden="true"/></summary>
      <div className="cw-task-change-options">{changeRows.map(({row})=><button type="button" key={row.k} data-testid="cw-task-swap"
        aria-label={`Change “${dailyName(row)}” for another`} onClick={() => changeTask(row)}>{dailyName(row)}<RefreshCw size={16} aria-hidden="true"/></button>)}</div>
    </details>}
    {(rows.length > 3 || action && rows.length === 3) && <button type="button" className="cw-task-week-jump" onClick={() => weekSection.current?.scrollIntoView({block:'start', behavior:'instant'})} data-testid="cw-task-week-jump"><span>Week below · {week.done} done</span><ChevronDown size={16} aria-hidden="true" /></button>}
    </div>}
    {rows.length ? <ul>{shownRows.map(({ row }) => { const times = board.done[row.k] ?? 0, rank = rankOfTask(times), focus = action?.kind === row.k ? action : undefined; return <li key={row.k} data-testid="cw-task" data-kind={row.k} data-featured={featured===row.k || undefined} data-recommended={Boolean(focus) || undefined}>
      <BoardArt name={TASK_ART[row.k]} className="cw-task-art" />
      <span className="cw-task-name">{dailyName(row)}{rank > 0 && <small title={`Done ${times} times`}>Rank {RANK[rank]}</small>}</span>
      <Progress row={row} />
      {focus && <button type="button" className="x2-btn cw-task-action" data-testid="cw-task-action" data-kind={focus.kind} aria-label={`${focus.label}: ${focus.detail}`} onClick={event => focus.open(event.detail === 0)}>
        <span><strong>{focus.label}</strong></span><ChevronRight size={18} aria-hidden="true" />
      </button>}
    </li>; })}</ul> : <p className="cw-tasks-clear"><Check size={18} strokeWidth={3} aria-hidden="true" /> {nextTime ? 'All done for now.' : 'All done. New tasks tomorrow.'}</p>}
    {!rows.length && nextTime && <TomorrowLine nextTime={nextTime} />}
    <section ref={weekSection} className="cw-task-week" aria-label="This week">
      <div className="cw-week-head"><BoardArt name="clubs" className="cw-week-art" /><h3>This week<small>{week.done} done</small></h3><small className="cw-week-calendar">{streak ? <span className="cw-active-days" data-testid="cw-return-streak"><b>{streak.current} day streak</b><span>Best {streak.best}</span></span> : nextTime ? <span className="cw-active-days" data-testid="cw-active-days"><b>{nextTime.active}/7 active days</b><span>Mon–Sun · best {nextTime.best}</span></span> : 'Mon–Sun'}</small></div>
      <ol className="cw-week-marks" data-pp={bonus ? true : undefined} aria-label={`${week.done} tasks done this week`}>{WEEK_MARKS.map((mark, index) => {
        const reached = week.done >= mark, pays = bonus && (!reached || Boolean(bonus.marks & (1 << index)));
        return <li key={mark} data-done={reached || undefined}>
          {bonus ? <><b className="x2-num">{reached && <Check size={14} strokeWidth={3} aria-hidden="true" />}{mark} <small>tasks</small></b>
            <small className="cw-week-mark-reward">{pays ? <><PadelBallIcon size={13} />+1 PP</> : 'Done'}</small></> :
            <><b className="x2-num">{reached && <Check size={14} strokeWidth={3} aria-hidden="true" />}{mark}</b><small>tasks</small></>}
        </li>;
      })}</ol>
      {nextMark !== undefined && <small className="cw-week-next">{nextMark-week.done} to next mark</small>}
      <div className="cw-week-big" data-testid="cw-week-big" data-done={big || undefined}>
        <span className="cw-task-name">{weekName(week)}<small>{bonus&&(!big||bonus.big)?'Week task · +2 PP':'Week task'}</small></span>
        <Bar have={week.have} n={week.n} /><em className="x2-num">{big ? 'Done' : `${week.have}/${week.n}`}</em>
      </div>
    </section>
    {bonus&&streak&&bonus.streaks!==3&&<p className="cw-task-pp" data-testid="cw-task-pp-streak"><PadelBallIcon size={16}/><span>{!(bonus.streaks&1)?'First 3-day best · +2 PP':'First 7-day best · +4 PP'}</span></p>}
    {streak && <p className="cw-tasks-note">One missed day per week is forgiven. {bonus?.direct?'Qualifying ordinary Live sets count.':'Only completed court sets count.'}</p>}
    {rows.length > 0 && nextTime && <TomorrowLine nextTime={nextTime} />}
    <p className="cw-tasks-note">{bonus?bonus.direct?'PP is credited immediately on a qualifying task or home drill completion. Ordinary Live sets with at least one game count; not Quick or tournament sets.':'Earn PP on your next eligible completed career set.':`Lost sets count too. Unfinished tasks stay, up to ${DAILY_MAX}.`}</p>
  </div>;
}

function TomorrowLine({nextTime}: {nextTime: NextTime}) {
  return <p className="cw-next-time" data-testid="cw-next-time"><strong>Next time</strong><span>Tomorrow preview: {nextTime.newWeek && 'new week · '}{nextTime.newTasks > 0 ? `${nextTime.newTasks} new task${nextTime.newTasks === 1 ? '' : 's'}` : nextTime.waiting ? `${nextTime.waiting} task${nextTime.waiting === 1 ? '' : 's'} waiting` : 'no new tasks yet'}</span></p>;
}

/** The one line of the first screen after a set: what it finished, or else the first task it moved. */
export function TaskChip({ world, seq, bonus }: { world: WorldBlock; seq: number; bonus?:TaskPPReceipt }) {
  if(bonus?.seq===seq){const hasTask=Boolean(bonus.daily||bonus.marks||bonus.big||bonus.deferred?.length);return <p className="cw-task-chip cw-pp-receipt" data-testid="cw-task-pp-result" data-done><PadelBallIcon size={16}/><span>{bonus.streaks?(hasTask?'Tasks & streak':'Streak bonus'):bonus.daily||bonus.deferred?.some(d=>d.daily)?'Daily bonus':'Week bonus'}</span></p>;}
  const daily = world.daily, last = daily?.last?.seq === seq ? daily.last : undefined;
  if (!daily || !last) return null;
  const moved = daily.open.find(row => last.moved.includes(row.k)), one = last.done.length === 1 ? last.done[0] : undefined;
  const words = one ? `Task done: ${dailyName(one)}` : last.done.length ? `${last.done.length} tasks done` : last.big ? 'Week task done' : last.mark ? `${last.mark} tasks this week` : moved && `${dailyName(moved)} · ${moved.have}/${moved.n}`;
  if (!words) return null;
  const finished = Boolean(last.done.length || last.big || last.mark);
  return <p className="cw-task-chip" data-testid="cw-task-chip" data-done={finished || undefined}>{finished ? <Check size={14} strokeWidth={4} aria-hidden="true" /> : <ListChecks size={14} aria-hidden="true" />}<span>{words}</span></p>;
}

/** Under a result: what this set did for the tasks. Finished ones first; otherwise the two it moved. */
export function ResultTasks({ world, seq, bonus }: { world: WorldBlock; seq: number; bonus?:TaskPPReceipt }) {
  const paid=bonus?.seq===seq?bonus:undefined;
  const ppRow=paid?<li data-done data-testid="cw-task-pp-details"><PadelBallIcon size={16}/><span>{[(paid.daily||paid.deferred?.some(d=>d.daily))&&'Daily',(paid.marks||paid.big||paid.deferred?.some(d=>d.marks))&&'Weekly',paid.streaks&&'Streak'].filter(Boolean).join(' · ')} bonus</span><em>+{taskPPAmount(paid)} PP</em></li>:null;
  const daily = world.daily, last = daily?.last?.seq === seq ? daily.last : undefined;
  if (!daily || !last) return ppRow?<ul className="cw-result-tasks">{ppRow}</ul>:null;
  const moved = last.done.length ? [] : daily.open.filter(row => last.moved.includes(row.k)).slice(0, 2);
  if (!last.done.length && !moved.length && !last.mark && !last.big && !ppRow) return null;
  return <ul className="cw-result-tasks" data-testid="cw-result-tasks">{ppRow}
    {last.done.map(row => <li key={row.k} data-done><Check size={16} strokeWidth={4} aria-hidden="true" /><span>{dailyName(row)}</span><em>Task done</em></li>)}
    {last.big && <li data-done><Check size={16} strokeWidth={4} aria-hidden="true" /><span>{weekName(daily.week)}</span><em>Week task done</em></li>}
    {last.mark && <li data-done><Check size={16} strokeWidth={4} aria-hidden="true" /><span>{last.mark} tasks this week</span></li>}
    {moved.map(row => <li key={row.k}><ListChecks size={16} aria-hidden="true" /><span>{dailyName(row)}</span><em className="x2-num">{row.have}/{row.n}</em></li>)}
  </ul>;
}
