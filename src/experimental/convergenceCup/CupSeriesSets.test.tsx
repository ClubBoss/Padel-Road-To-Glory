import { CupPreviousSeries } from './CupPreviousSeries';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { CupSeriesSets } from './CupSeriesSets';

const en = (a: string) => a;
const ru = (_: string, a: string) => a;
// Presentation subset only. These do not establish a match result or Cup eligibility.
const completed = [
  { outcome: { winner: 'near' as const, finalScore: { gamesPlayer: 5, gamesOpponent: 4 } } },
  { outcome: { winner: 'far' as const, finalScore: { gamesPlayer: 2, gamesOpponent: 4 } } },
];

it('keeps completed games separate from an interrupted deciding set', () => {
  const html = renderToStaticMarkup(<CupSeriesSets completed={completed} live active t={en}/>);
  expect(html).toContain('Set 1');
  expect(html).toContain('5–4');
  expect(html).toContain('Set 2');
  expect(html).toContain('2–4');
  expect(html).toContain('id="cup-next-set" aria-current="step"');
  expect(html).toContain('Set 3');
  expect(html).toContain('In progress');
  expect(html).not.toMatch(/<button|3–0|0–0/);
});

it('shows the ready opener and no guessed score, and never offers a next set at terminal', () => {
  const ready = renderToStaticMarkup(<CupSeriesSets completed={[]} live active={false} t={ru}/>);
  expect(ready).toContain('Сет 1');
  expect(ready).toContain('Готов к началу');
  expect(ready).not.toContain('0–0');
  const terminal = renderToStaticMarkup(<CupSeriesSets completed={completed} live={false} active={false} t={ru}/>);
  expect(terminal).toContain('Поражение');
  expect(terminal).toContain('2–4');
  expect(terminal).not.toContain('cup-next-set');
  expect(terminal).not.toContain('Трофей');
});

it('discloses only archived previous legs separately from the new series action', () => {
  const html = renderToStaticMarkup(<CupPreviousSeries last={{
    fixture: { rivalName: 'Yara & Noa' }, sets: {near:2, far:0}, winner:'near',
    completed: [
      completed[0]!,
      { outcome: { winner: 'near', finalScore: { gamesPlayer: 4, gamesOpponent: 2 } } },
    ],
  }} season={3} round="overhead" t={ru}/>);
  expect(html).toContain('<details');
  expect(html).toContain('Счёт в предыдущих сетах');
  expect(html).toContain('Розыгрыш 3 · Финал');
  expect(html).toContain('Кубок выигран');
  expect(html).toContain('2:0');
  expect(html).toContain('Yara &amp; Noa');
  expect(html).toContain('5–4');
  expect(html).toContain('4–2');
  expect(html).not.toMatch(/cup-next-set|aria-current|<button|0–0/);
});

it('describes only the next actual semifinal or final stakes from the settled legs', () => {
  const show = (legs: typeof completed, round: 'glass' | 'overhead', active = false, live = true, t: (en: string, ru: string) => string = en) =>
    renderToStaticMarkup(<CupSeriesSets completed={legs} live={live} active={active} t={t} round={round}/>);
  expect(show([], 'glass')).not.toContain('cup-set-stakes');
  expect(show([completed[0]!], 'glass')).toContain('A set win seals the semifinal.');
  expect(show([completed[1]!], 'overhead', true)).toContain('Win this set to stay in the final.');
  expect(show(completed, 'overhead', true, true, ru)).toContain('Этот сет решит исход финала.');
  expect(show(completed, 'overhead', false, false)).not.toContain('cup-set-stakes');
  expect(show([completed[0]!, completed[0]!], 'glass')).not.toContain('cup-set-stakes');
});
