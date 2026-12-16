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

/** Qualification combines sporting progress and current activity; it does not identify a single blocker. */
export function cupEntryUnavailableCopy(t: Translation) {
  return {
    title: t('Cup entry unavailable', 'Вход в кубок недоступен'),
    detail: t(
      'Entry requires your fourth club title and no unfinished career set or active tour.',
      'Войти можно после четвёртого клубного титула, если нет незавершённого сета или активного тура.',
    ),
  };
}
