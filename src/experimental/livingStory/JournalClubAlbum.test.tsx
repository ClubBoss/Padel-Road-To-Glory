import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { createArchiveCareer } from '../v10g/sportFirst';
import { initializeFunctionalWorld, recordCareerWorld } from '../v10d/career';
import { JournalClubAlbum } from './JournalClubAlbum';

const fresh = createArchiveCareer(1000, 'sport-stable');
it('only shows the earned club stamp, without inventing partners or opponents', () => {
  const render = (cleared: number, ru = false) =>
    renderToStaticMarkup(<JournalClubAlbum state={{...fresh, cleared}} ru={ru} />);
  expect(render(0)).toBe('');
  expect(render(1)).toContain('Municipal Club');
  expect(render(1)).not.toContain('rival-pair-portrait');
  expect(render(1)).not.toContain('Mateo Vega');
  expect(render(1, true)).toContain('Титул взят');
});

it('distinguishes actual career-wide pair history from the venue stamp', () => {
  const state = {...fresh, cleared: 1, athlete: {...fresh.athlete, selectedPartnerId: 'partner_sofia',
    story: {...fresh.athlete.story, pairHistory: {partner_sofia: {played: 2, wins: 1, sessions: 0}}}}};
  const html = renderToStaticMarkup(<JournalClubAlbum state={state} ru={false} />);
  expect(html).toContain('Sofia Navarro');
  expect(html).toContain('Current regular partner');
  expect(html).toContain('Sets together across your career: 2');
  expect(html).not.toContain('Mateo Vega');
});

it('uses the actual recorded club rivalry and its existing portrait', () => {
  const state = initializeFunctionalWorld({...fresh, cleared: 1, matchSeq: 5, wins: 3});
  const html = renderToStaticMarkup(<JournalClubAlbum
    state={{...state, world: recordCareerWorld(state, 'Mia & Leo', false, true)}} ru={false} />);
  expect(html).toContain('Mia &amp; Leo');
  expect(html).toContain('rival-pair-portrait');
  expect(html).toContain('Recorded sets: 1');
});
