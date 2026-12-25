import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { NetBars, NET_SINCE, netShift } from './NetBars';
import { netTimeOf, NetTimer, rememberNetTime } from './netTime';

const t = (en: string) => en;
const players = (ours: number, theirs: number) => [{ id: 'alex', z: ours }, { id: 'mateo', z: ours }, { id: 'mia', z: -theirs }, { id: 'leo', z: -theirs }];

it('counts only finished rallies, apart for game 1 and after the change', () => {
  const timer = new NetTimer();
  timer.tick(players(2, 8)); timer.tick(players(6, 3)); timer.end('first');
  timer.tick(players(1, 1)); timer.end();
  timer.tick(players(8, 1)); timer.end('since');
  expect(timer.read('first')).toEqual({ ours: [2, 4], theirs: [2, 4] });
  expect(timer.read('since')).toEqual({ ours: [0, 2], theirs: [2, 2] });
});

it('shows game 1 first and the change only after enough play', () => {
  const first = { ours: [600, 1000], theirs: [300, 1000] } as const, little = { ours: [1, 10], theirs: [1, 10] } as const;
  const enough = { ours: [NET_SINCE * .3, NET_SINCE], theirs: [NET_SINCE * .5, NET_SINCE] } as const;
  expect(renderToStaticMarkup(<NetBars t={t} />)).toBe('');
  const early = renderToStaticMarkup(<NetBars first={first} since={little} t={t} />);
  expect(early).toContain('game 1'); expect(early).toContain('60%'); expect(early).not.toContain('was 60%');
  const later = renderToStaticMarkup(<NetBars first={first} since={enough} t={t} />);
  expect(later).toContain('since the change'); expect(later).toContain('was 60%'); expect(later).toContain('was 30%');
  expect(netShift(first, little, t)).toBeUndefined();
  expect(netShift(first, enough, t)).toBe('You at the net 30%, was 60%');
});

it('hands the result only the set just verified', () => {
  const rally = { net: { ours: [1, 4], theirs: [3, 4] } } as const;
  rememberNetTime('a', [rally, rally]);
  expect(netTimeOf('a')).toEqual({ ours: [2, 8], theirs: [6, 8] });
  expect(netTimeOf('b')).toBeUndefined();
  rememberNetTime('a', []);
  expect(netTimeOf('a')).toBeUndefined();
});
