/**
 * Collection Mastery TEST (from Road to 8.0 RPG TEST): named late-career milestones on Prime levels, so the long soft ceiling still has
 * landmarks. Recognition only: no stat, reward or rate changes.
 */
export const PRIME_TITLES: readonly (readonly [number, string, string])[] = [
  [1, 'Prime', 'Прайм'], [10, 'Seasoned', 'Опытный'], [20, 'Veteran', 'Ветеран'], [30, 'Master', 'Мастер'],
  [45, 'Grandmaster', 'Гроссмейстер'], [60, 'Legend', 'Легенда'], [80, 'Immortal', 'Бессмертный'],
];
export function primeTitle(level: number) {
  let i = -1;
  PRIME_TITLES.forEach(([at], k) => { if (level >= at) i = k; });
  const now = i >= 0 ? PRIME_TITLES[i] : undefined, next = PRIME_TITLES[i + 1];
  return { now, next, toNext: next ? next[0] - level : 0 };
}
