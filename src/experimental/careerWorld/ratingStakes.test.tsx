import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { RatingProvider, RatingStakes, type RatingView } from './ratingView';

const show = (stakes?: RatingView['stakes']) => renderToStaticMarkup(
  <RatingProvider value={{ ledger: {} as RatingView['ledger'], stakes, disabled: false, askForfeit: () => {} }}><RatingStakes/></RatingProvider>);

it('says before the set what this pair is worth, and nothing where the pair does not matter', () => {
  expect(show({ win: 5, loss: -2 }).replace(/<[^>]+>/g, '')).toBe('Rating: win +5 · loss −2');
  expect(show({ win: 8, loss: 0 }).replace(/<[^>]+>/g, '')).toBe('Rating: win +8 · loss ±0');
  expect(show()).toBe(''); expect(renderToStaticMarkup(<RatingStakes/>)).toBe('');
});
