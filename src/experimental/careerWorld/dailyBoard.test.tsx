import { renderToStaticMarkup as markup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { DailyList } from './TaskViews';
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
  expect(text(html)).toContain('Win 40 pointsII12/40');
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
