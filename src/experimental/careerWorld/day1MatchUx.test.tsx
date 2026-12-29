import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { ScoutDuelRows, ScoutReferenceDetails } from './CourtEffect';
import { PracticeEnd } from './PracticeCourt';

it('puts the two genuine reference values against each named court quality without claiming an outcome', () => {
  const a = { shot:25.7, run:5.65, spread:.42, reach:1, saved:0 }, b = { ...a, shot:22.2, run:5.651, spread:.4 };
  const html = renderToStaticMarkup(<ScoutDuelRows you="Alex" rival="Mia & Leo" me={a} them={b}/>);
  expect(html).toContain('Alex');
  expect(html).toContain('Mia &amp; Leo');
  expect(html).toMatch(/data-row="shot" data-lead="you"[^]*25\.7[^]*22\.2/);
  expect(html).toMatch(/data-row="run" data-lead="close"[^]*5\.650[^]*5\.651/);
  expect(html).toMatch(/data-row="spread" data-lead="them"[^]*±42[^]*±40/);
  expect(html).toContain('not a win forecast');
});
it('ends optional practice with explicit, non-starting return and no career reward claim', () => {
  const html = renderToStaticMarkup(<PracticeEnd onAgain={()=>{}} onBack={()=>{}}/>);
  expect(html).toContain('Practice complete');
  expect(html).toContain('No score or rewards');
  expect(html).toContain('Back to Matchday');
  expect(html).toContain('Practice again');
});

it('retains rival habits and the meaning of accuracy without duplicating the visible numeric comparison', () => {
  const html=renderToStaticMarkup(<ScoutReferenceDetails rival="Mia & Leo"/>);
  expect(html).toContain('cw-rival-habits');
  expect(html).toContain('Longer bars mean stronger');
  expect(html).toContain('Smaller accuracy spread');
  expect(html).not.toContain('cw-court-bars');
});
