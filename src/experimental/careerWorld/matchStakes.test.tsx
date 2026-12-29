import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import type { CrownCall } from './crown';
import { MatchStakes } from './CrownCard';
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
