import { afterEach, expect, it, vi } from 'vitest';
import { careerWorldUrl } from '../../../scripts/career-world-profile.mjs';
import { careerWorldPage } from './flag';
import { plainWords, playerWords } from './plainWords';

afterEach(() => vi.unstubAllGlobals());
const page = (search: string) => vi.stubGlobal('window', { location: { search } });

it.each([
  ['МИРОВАЯ ТАБЛИЦА · TEST', 'МИРОВАЯ ТАБЛИЦА'],
  ['Мировой кубок на выбывание TEST', 'Мировой кубок на выбывание'],
  ['Действует на надетые вещи в Live.', 'Действует на надетые вещи на корте.'],
  ['Завершите 1 обычный Live-сет', 'Завершите 1 сет на корте'],
  ['Сила +1 в обычных Live-сетах.', 'Сила +1 в сетах на корте.'],
  ['Побед Live: 2/2', 'Побед на корте: 2/2'],
  ['Матчи Live и выставочный кубок', 'Матчи на корте и выставочный кубок'],
  ['Merge II', 'Слияние II'],
  ['Игроки Ливерпуля', 'Игроки Ливерпуля'],
])('says "%s" in player words', (from, to) => expect(plainWords(from, true)).toBe(to));
it.each([
  ['WORLD STANDINGS · TEST', 'WORLD STANDINGS'],
  ['Finish 1 ordinary Live set', 'Finish 1 set on court'],
  ['Finish an ordinary Live set and invest', 'Finish a set on court and invest'],
  ['Works on worn items in Live.', 'Works on worn items on court.'],
  ['Living Career', 'Living Career'],
])('says "%s" in player words', (from, to) => expect(plainWords(from, false)).toBe(to));

it('changes only Career World', () => {
  const t = (en: string, ru: string) => ru || en;
  page('?lang=ru');
  expect(playerWords(t, true)('', 'в Live')).toBe('в Live');
  page(careerWorldUrl({ lang: 'ru' }).search);
  expect(playerWords(t, true)('', 'в Live')).toBe('на корте');
});
it('follows the address when it changes', () => {
  page(careerWorldUrl().search);
  expect(careerWorldPage()).toBe(true);
  page('?finish=1');
  expect(careerWorldPage()).toBe(false);
});
