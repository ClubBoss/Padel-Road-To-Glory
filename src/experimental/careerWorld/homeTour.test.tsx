import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { HomeTour } from './HomeTour';

const html = (tier: number) => renderToStaticMarkup(<HomeTour tier={tier} tiers={8} />);
it('shows every home of the career and marks only the one the player lives in', () => {
  const page = html(1);
  for (const name of ['Borrowed Room', 'Shared Flat', 'Champions Estate']) expect(page).toContain(name);
  expect(page.match(/You live here/g)).toHaveLength(1);
  expect(page).toContain('2 of 8 · You live here');
  expect(page).toContain('3 of 8 · Next home');
  expect(page).toMatch(/aria-label="Shared Flat\. Current home" aria-current="true" data-here="true"/);
  expect(page.match(/cn-homes-owned/g)).toHaveLength(1);
});
it('leads to the requirements, never to a payment, and has nowhere to go from the last home', () => {
  expect(html(1)).toContain('What the next home needs');
  expect(html(1)).not.toMatch(/\$\d|Move in|Buy/);
  expect(html(7)).not.toContain('cn-home-tour-next');
});
