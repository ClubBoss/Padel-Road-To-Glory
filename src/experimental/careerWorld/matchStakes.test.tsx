import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import type { CrownCall } from './crown';
import type { WorldBlock } from './model';
import { CrownLead, MatchStakes } from './CrownCard';
import { GROUND_PLAY } from './GroundStrip';

const call = (over: Partial<CrownCall> = {}) => ({ pair: { id: 'p', name: 'Alba & Irene' }, home: 'Seville', back: false, taken: false, changed: false, wait: 0,
  crown: { met: {}, run: 3, best: 3, n: 3, lost: 0, from: 1 }, ...over }) as unknown as CrownCall;

it('says once why the pair came, where from, the run at stake and how the court plays', () => {
  const html = renderToStaticMarkup(<MatchStakes ground={2} call={call()} />);
  expect(html).toContain('They came for your Crown');
  expect(html).toContain('From Seville · 3 in a row');
  expect(html.split(GROUND_PLAY[2])).toHaveLength(2);
  expect(html).not.toContain('data-taken');
});
it('marks a lost Crown, and without a call shows only the court', () => {
  expect(renderToStaticMarkup(<MatchStakes ground={0} call={call({ taken: true })} />)).toContain('data-taken="true"');
  const plain = renderToStaticMarkup(<MatchStakes ground={0} />);
  expect(plain).toContain('cw-bounce');
  expect(plain).not.toContain('Crown');
});
it('leads Pairs with the pair on its court and the real count to the next cup', () => {
  const world = (won: number) => ({ crown: { met: { p: [won, 0, 1] } } }) as unknown as WorldBlock;
  const html = renderToStaticMarkup(<CrownLead call={call()} world={world(1)} ground={2} />);
  expect(html).toContain('Alba &amp; Irene'); expect(html).toContain('Open Cup opens'); expect(html).toContain('1/3');
  expect(renderToStaticMarkup(<CrownLead call={call()} world={world(3)} ground={2} />)).toContain('Regional Cup opens');
  expect(renderToStaticMarkup(<CrownLead call={call()} world={world(40)} ground={2} />)).not.toContain('cn-crown-road');
  const later = renderToStaticMarkup(<CrownLead call={call({ wait: 2 })} world={world(1)} ground={undefined} />);
  expect(later).toContain('Crown challenger arrives in 2 sets'); expect(later).not.toContain('Alba &amp; Irene');
});
