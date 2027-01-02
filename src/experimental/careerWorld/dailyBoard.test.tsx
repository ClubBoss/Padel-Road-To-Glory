import { renderToStaticMarkup as markup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { DailyList, chooseDailyAction, type DailyAction } from './TaskViews';
import { weekOf, type DailyBlock, type DailyRow } from './daily';

const day = 20_000;
const task = (k: DailyRow['k'], n: number, have = 0): DailyRow => ({ k, n, have, day });
const board = (open: DailyRow[], patch: Partial<DailyBlock> = {}): DailyBlock => ({
  v: 1, day, open, done: { points: 6 }, week: { no: weekOf(day), done: 5, k: 'strokes', n: 400, have: 120 }, bigs: 0, ...patch,
});
const text = (html: string) => html.replace(/<[^>]+>/g, '');
const show = (b: DailyBlock, canSwap: (k: DailyRow['k']) => boolean) => markup(<DailyList board={b} canSwap={canSwap} onSwap={() => {}} />);

it('uses existing sporting artwork and truthful progress, rank, and weekly marks in one compact board', () => {
  const b = board([task('points', 40, 12), task('comeback', 1), task('partners', 2)]);
  const copy = JSON.stringify(b), html = show(b, k => k === 'points');
  expect(html).toContain('/assets/career-art/awards/rivals.webp');
  expect(html).toContain('/assets/career-art/awards/team.webp');
  expect(html).toContain('/assets/career-art/awards/partners.webp');
  expect(html).toContain('/assets/career-art/awards/clubs.webp');
  expect(html).toContain('data-testid="cw-task-change-note"');
  expect(text(html)).toContain('1 change available');
  expect(text(html)).toContain('Win 40 pointsRank II12/40');
  expect(html).toContain('title="Done 6 times">Rank II</small>');
  expect(html).not.toMatch(/Take a game[^<]*<small/);
  expect(text(html)).toContain('Take a game from 0:2 downNot yet');
  expect(text(html)).toContain('Hit 400 shotsWeek task120/400');
  expect(html).toContain('5 tasks done this week');
  expect(html.match(/data-testid="cw-task-swap"/g)).toHaveLength(1);
  expect(html.match(/data-done="true"/g)).toHaveLength(1);
  expect(JSON.stringify(b)).toBe(copy);
});

it('distinguishes a used change from an unavailable command without offering a second action', () => {
  const open = [task('sets', 3), task('rally', 20), task('drills', 2)];
  const changed = show(board(open, { swapped: day }), () => false);
  expect(text(changed)).toContain('Change used today');
  expect(changed).not.toContain('data-testid="cw-task-swap"');
  const unavailable = show(board(open), () => false);
  expect(text(unavailable)).toContain('One change a day');
  expect(text(unavailable)).not.toContain('1 change available');
  expect(unavailable).not.toContain('data-testid="cw-task-swap"');
});

it('keeps six unfinished tasks and points to the weekly section below without a new gate or reward', () => {
  const b = board([task('sets', 3), task('points', 20), task('rally', 20), task('streak', 3), task('partners', 2), task('drills', 2)]);
  const html = show(b, () => true);
  expect(html.match(/data-testid="cw-task"/g)).toHaveLength(6);
  expect(text(html)).toContain('Week below');
  expect(html).toContain('data-testid="cw-week-big"');
  expect(text(html)).toContain('Hit 400 shotsWeek task120/400');
  expect(html).not.toMatch(/claim|buy|reward|prize/i);
  expect(text(show(board([]), () => false))).toContain('All done. New tasks tomorrow.');
});

it('offers one actual choice task before generic match work and never claims progress', () => {
  const b = board([task('points', 40, 12), task('drills', 2), task('partners', 2)]);
  const action = { kind: 'drills' as const, label: 'Train at home', detail: 'Do 2 drills at home', open: () => {} };
  const html = markup(<DailyList board={b} canSwap={() => false} onSwap={() => {}} action={action} />);
  expect(html.match(/data-testid="cw-task-action"/g)).toHaveLength(1);
  expect(text(html)).toContain('Train at home');
  expect(html).toMatch(/data-kind="drills"[^>]*data-recommended="true"[\s\S]*?data-testid="cw-task-action"/);
  expect(html).toContain('data-testid="cw-task-week-jump"');
  expect(text(html)).toContain('0/2');
  expect(html).not.toContain('data-done="true" data-kind="drills"');
});

it('keeps the next actual weekly threshold visible and does not promise more tasks on a full board', () => {
  const b = board([task('sets', 3)]);
  const html = markup(<DailyList board={b} canSwap={() => false} onSwap={() => {}} nextTime={{active:2,best:3,newWeek:false,newTasks:0,waiting:6}} />);
  expect(text(html)).toContain('3 to next mark');
  expect(text(html)).toContain('6 tasks waiting');
  expect(text(html)).not.toContain('new tasks tomorrow');
});


it('suggests a nearly complete cumulative court task over a stale partner choice; never promises a new event', () => {
  const b=board([task('partners',2,1),task('strokes',90,85),task('rally',20,19),task('drills',2,0)]);
  const actionFor=(row:DailyRow):DailyAction=>({kind:row.k,label:row.k==='strokes'?'Match setup':'Existing route',detail:'Real task',nearCompletion:true,open:()=>{}});
  const before=JSON.stringify(b);
  expect(chooseDailyAction(b,actionFor)?.kind).toBe('strokes');
  expect(chooseDailyAction(b,row=>row.k==='strokes'?undefined:actionFor(row))?.kind).toBe('partners');
  expect(JSON.stringify(b)).toBe(before);
});

it('retains drill path when there is no near-complete cumulative task; partial single-set feats are not cumulative',()=>{
  const b=board([task('points',40,5),task('rally',20,19),task('drills',2,0)]);
  const actionFor=(row:DailyRow):DailyAction=>({kind:row.k,label:'Existing route',detail:'Real task',nearCompletion:true,open:()=>{}});
  expect(chooseDailyAction(b,actionFor)?.kind).toBe('drills');
});

it('puts V7 weekly task targets and actual PP availability in separate readable labels', () => {
  const b = board([]);
  const html = markup(<DailyList board={b} canSwap={() => false} onSwap={() => {}} bonus={{
    daily:true, marks:0, big:false, streaks:1, pendingDaily:false, pendingPP:0,
  }}/>);
  expect(html).toContain('data-pp="true"');
  expect(text(html)).toContain('4 tasksDone');
  expect(text(html)).toContain('8 tasks+1 PP');
  expect(text(html)).toContain('12 tasks+1 PP');
  expect(html).not.toContain('tasks · +1 PP');
  const paid = markup(<DailyList board={b} canSwap={() => false} onSwap={() => {}} bonus={{
    daily:true, marks:1, big:false, streaks:1, pendingDaily:false, pendingPP:0,
  }}/>);
  expect(text(paid)).toContain('4 tasks+1 PP');
});

it('features one real task and keeps all legal alternatives behind one optional replacement picker', () => {
  const b=board([task('sets',3),task('points',20,19),task('rally',20),task('drills',2)]);
  const action:DailyAction={kind:'points',label:'Match setup',detail:'Win a point',open:()=>{}};
  const snapshot=JSON.stringify(b);
  const html=markup(<DailyList board={b} canSwap={k=>k!=='rally'} onSwap={()=>{}} action={action}/>);
  expect(html.match(/data-featured="true"/g)).toHaveLength(1);
  expect(html).toMatch(/data-kind="points" data-featured="true" data-recommended="true"/);
  expect(html.match(/data-testid="cw-task-action"/g)).toHaveLength(1);
  expect(html.match(/data-testid="cw-task-swap-picker"/g)).toHaveLength(1);
  expect(html.match(/data-testid="cw-task-swap"/g)).toHaveLength(3);
  expect(html).toContain('<details class="cw-task-change-picker">');
  expect(html).not.toMatch(/<details class="cw-task-change-picker"[^>]*open/);
  expect(JSON.stringify(b)).toBe(snapshot);
});
