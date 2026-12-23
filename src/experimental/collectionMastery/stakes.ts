import type { DeltaState } from '../w19/deltaEngine';
import { lastMeeting, recordedSets } from '../livingWorld7/worldModel';

export type TicketTone = 'first' | 'lead' | 'trail' | 'level';

/**
 * One short line for the next-match ticket: the saved head-to-head with this pair and, when the
 * very last set was against them, how it ended. Read-only; recorded sets are the only source.
 */
export function ticketRecord(state: DeltaState, rival: string | undefined, ru: boolean): { tone: TicketTone; text: string } | undefined {
  if (!rival) return undefined;
  const t = (en: string, r: string) => ru ? r : en;
  const rec = recordedSets(state, rival);
  if (!rec) return { tone: 'first', text: t('First meeting', 'Первая встреча') };
  const last = lastMeeting(state, rival);
  const tail = last ? ' · ' + (last.won ? t(`last set won ${last.score}`, `прошлый сет: победа ${last.score}`)
    : t(`last set lost ${last.score}`, `прошлый сет: поражение ${last.score}`)) : '';
  if (rec.won > rec.lost) return { tone: 'lead', text: t(`You lead ${rec.won}–${rec.lost}`, `Вы ведёте ${rec.won}–${rec.lost}`) + tail };
  if (rec.won < rec.lost) return { tone: 'trail', text: (rec.won === 0
    ? t(`They lead ${rec.lost}–0 · first win still ahead`, `Они ведут ${rec.lost}–0 · первая победа впереди`)
    : t(`They lead ${rec.lost}–${rec.won}`, `Они ведут ${rec.lost}–${rec.won}`)) + tail };
  return { tone: 'level', text: t(`Level ${rec.won}–${rec.lost}`, `Равный счёт ${rec.won}–${rec.lost}`) + tail };
}
