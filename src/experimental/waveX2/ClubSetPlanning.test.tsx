import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { createArchiveCareer } from '../v10g/sportFirst';
import { initializeFunctionalWorld, recordCareerWorld } from '../v10d/career';
import { ClubSetPlanning, clubSetChoices } from './ClubSetPlanning';

const t = (_en: string, ru: string) => ru;
const initial = initializeFunctionalWorld({ ...createArchiveCareer(1000, 'sport-stable'), cleared: 1, localWins: 1 });
const render = (state: typeof initial) => renderToStaticMarkup(<ClubSetPlanning state={state} ru t={t} onChoose={() => {}} />);

it('presents two actual eligible regional practice rivals with separate style and genuinely recorded sets', () => {
  const rated = { ...initial, world: recordCareerWorld(initial, 'Lina & Hugo', false, false), matchSeq: initial.matchSeq + 1 };
  expect(clubSetChoices(rated).map(pair => pair.name)).toEqual(['Lina & Hugo', 'Rafa & Bea']);
  const html = render(rated);
  expect(html).toContain('Lina &amp; Hugo');
  expect(html).toContain('Rafa &amp; Bea');
  expect(html).toContain('Учтённые сеты: 0В–1П');
  expect(html).toContain('только открывает подготовку');
  expect(html).not.toContain('Camila &amp; Diego');
  expect(html).not.toMatch(/<details[^>]+ open/);
});

it('offers no ordinary chooser when the existing title route is ready or the roster is not selectable', () => {
  expect(render({ ...initial, localWins: 2 })).toBe('');
  expect(render({ ...initial, world: undefined })).toBe('');
  expect(render({ ...initial, cleared: 4 })).toBe('');
});
