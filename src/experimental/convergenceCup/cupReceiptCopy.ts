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
