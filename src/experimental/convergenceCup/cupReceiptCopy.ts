import type { CupEntryBlock } from './legaciesCup';
import type { Team } from '../livePractice/ball';

type Translation = (en: string, ru: string) => string;

/** Interpret a verified previous series and its already-committed destination. */
export function cupReceiptCopy(winner: Team, currentRound: 'glass' | 'overhead', nextReady: boolean, t: Translation) {
  const result = winner === 'far' ? t('Series lost', 'Серия проиграна')
    : currentRound === 'overhead' ? t('Semifinal won', 'Полуфинал выигран')
    : t('Cup won', 'Кубок выигран');
  const next = nextReady
    ? currentRound === 'overhead' ? t('Final ready', 'Финал доступен') : t('New cup ready', 'Новый кубок доступен')
    : undefined;
  return { result, next };
}

/** Explain verified blockers only; retain the generic entry contract when unspecified. */
export function cupEntryUnavailableCopy(t: Translation, reason?: CupEntryBlock) {
  const details: Record<CupEntryBlock, () => string> = {
    'club-road': () => t('Entry requires your fourth club title and no unfinished career set or active tour.',
      'Войти можно после четвёртого клубного титула, если нет незавершённого сета или активного тура.'),
    'career-set': () => t('Resolve your saved career set before entering.', 'Сначала завершите сохранённый сет карьеры.'),
    'career-result': () => t('Recover your saved career result before entering.', 'Сначала восстановите сохранённый результат карьеры.'),
    'arena-tour': () => t('Finish the active Arena tour before entering.', 'Сначала завершите текущий тур Арены.'),
    unverified: () => t('This career’s Cup entry could not be verified.', 'Не удалось подтвердить допуск этой карьеры к кубку.'),
  };
  return {
    title: t('Cup entry unavailable', 'Вход в кубок недоступен'),
    detail: details[reason ?? 'club-road'](),
  };
}
