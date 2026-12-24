import { careerWorldPage } from './flag';

/**
 * Screens shared with the older test profiles call a match on court "Live", a simulated one "Quick", and carry TEST marks.
 * A Career World player only knows the court. Order matters: whole phrases first, single words last.
 */
type Rule = readonly [RegExp, string | ((match: string, ...groups: string[]) => string)];
const RU: readonly Rule[] = [
  [/\s*·\s*(?:Live |World )?TEST(?: мира)?(?![\p{L}])/gu, ''], [/\s+TEST(?![\p{L}])/gu, ''],
  [/Сравнение карьеры Classic/g, 'Сравнение'],
  [/(обычны(?:х|й|е|м|ми)|новых|обычного|обычном)\s+Live-сет(\p{L}*)( карьеры)?/gu, 'сет$2 на корте'], [/Live-сет(\p{L}*)( карьеры)?/gu, 'сет$1 на корте'],
  [/матчу Live/g, 'матчу'], [/(Матчи|матчи|сета|сеты|сет|матча|матч) Live/g, '$1 на корте'],
  [/подготовки к Live или быстрому сету/g, 'подготовку к сету'], [/подготовку к Live или быстрому сету/g, 'подготовку к сету'],
  [/к Live/g, 'к матчу'], [/отдельно от оснащения Live/g, 'отдельно от приёмов матча'],
  [/Приёмы обычного Live/g, 'Приёмы на корте'], [/в обычном Live/g, 'на корте'], [/(^|[.!?] )В обычном Live/g, '$1На корте'],
  [/В Live/g, 'На корте'], [/в Live/g, 'на корте'], [/ · Live(?![\p{L}])/gu, ' · на корте'], [/Live-снаряж\./g, 'На корте'],
  [/(^|[^\p{L}])Merge (?=[IVX]+(?![\p{L}]))/gu, '$1Слияние '], [/учтены Merge/g, 'учтены слияние'],
 [/Симуляция NPC/g, 'Другие пары'], [/Live(?![\p{L}])/gu, 'на корте'],
];
const EN: readonly Rule[] = [
  [/\s*·\s*(?:Live |World )?TEST\b/g, ''], [/\s+TEST\b/g, ''],
  [/Classic career comparison/g, 'Comparison'], [/Live positioning/g, 'Positioning'],
  [/(?:an |one |1 )?ordinary Live set(s?)( first)?/g, (all, s, first = '') => `${/^an /.test(all) ? 'a ' : /^(?:one|1) /.test(all) ? all.split(' ')[0] + ' ' : ''}set${s} on court${first}`],
  [/Ordinary Live techniques/g, 'Court techniques'], [/In ordinary Live/g, 'On court'], [/(?:in|for) ordinary Live/g, 'on court'], [/ordinary Live/g, 'court'],
  [/Live kit includes/g, 'It includes'], [/Live kit/g, 'On court'], [/a new Live setup/g, 'a new match'], [/new Live career sets/g, 'new sets on court'],
  [/Live match setup|Live setup/g, 'match setup'], [/Live Matchday/g, 'Matchday'], [/Live career/g, 'The career'], [/a separate Live input/g, 'counted separately'],
  [/In Live/g, 'On court'], [/in Live/g, 'on court'], [/ · Live\b/g, ' · on court'], [/Live SP/g, 'SP'], [/Live (sets?|wins|matches)/g, 'court $1'],
  [/\bLive\b/g, 'court'], [/\blive (?=SP|point|points|attribute)/g, ''],
];
const marks = /Live|TEST|Merge|NPC|Classic|\blive /;

export function plainWords(text: string, ru: boolean): string {
  if (!marks.test(text)) return text;
  const out = (ru ? RU : EN).reduce((now, [from, to]) => typeof to === 'string' ? now.replace(from, to) : now.replace(from, to), text);
  return out.replace(/^\p{Ll}/u, first => /^\p{Lu}/u.test(text) ? first.toUpperCase() : first);
}
/** Wraps a screen's own two-language helper. Other profiles keep their exact words. */
export const playerWords = (t: (en: string, ru: string) => string, ru: boolean): typeof t =>
  careerWorldPage() ? (en, local) => plainWords(t(en, local), ru) : t;
