import type { DeltaState } from '../w19/deltaEngine';
import { lastMeeting, recordedSets } from '../livingWorld7/worldModel';
import { deltaFrontier } from '../w19/deltaEngine';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { matchIntent } from '../waveX2/waveX2Model';

export type TicketTone = 'first' | 'lead' | 'trail' | 'level';

/**
 * One short line for the next-match ticket: the saved head-to-head with this pair and, when the
 * very last set was against them, how it ended. Read-only; recorded sets are the only source.
 */
export function ticketRecord(state: DeltaState, rival: string | undefined, ru: boolean): { tone: TicketTone; text: string } | undefined {
  if (!rival) return undefined;
  const t = (en: string, r: string) => ru ? r : en;
  const rec = recordedSets(state, rival);
  // Legacy careers can predate rivalry tracking. No row is not proof the pair never met.
  if (!rec) return { tone: 'first', text: state.matchSeq === 0 ? t('First meeting', 'Первая встреча') : t('No recorded sets yet', 'Пока нет учтённых сетов') };
  const last = lastMeeting(state, rival);
  const tail = last ? ' · ' + (last.won ? t(`last set won ${last.score}`, `прошлый сет: победа ${last.score}`)
    : t(`last set lost ${last.score}`, `прошлый сет: поражение ${last.score}`)) : '';
  if (rec.won > rec.lost) return { tone: 'lead', text: t(`You lead ${rec.won}–${rec.lost}`, `Вы ведёте ${rec.won}–${rec.lost}`) + tail };
  if (rec.won < rec.lost) return { tone: 'trail', text: (rec.won === 0
    ? t(`They lead ${rec.lost}–0 · first win still ahead`, `Они ведут ${rec.lost}–0 · первая победа впереди`)
    : t(`They lead ${rec.lost}–${rec.won}`, `Они ведут ${rec.lost}–${rec.won}`)) + tail };
  return { tone: 'level', text: t(`Level ${rec.won}–${rec.lost}`, `Равный счёт ${rec.won}–${rec.lost}`) + tail };
}

/**
 * A title wall: the club's champions have beaten this athlete at least twice without a reply.
 * Offer the club's own ordinary pair with the best recorded record as an optional build-up set.
 * Choice only: it opens the same lawful ordinary Matchday choice; rules and rewards stay as they are.
 */
export function buildUpPair(state: DeltaState, next: { champion?: boolean; rivalName?: string; live?: boolean } | null | undefined, ru: boolean) {
  if (!next?.champion || !next.live || !next.rivalName || state.draft || state.tour?.active || !state.world?.functional) return undefined;
  if (state.cleared >= FRONTIERS.length) return undefined;
  const wall = recordedSets(state, next.rivalName);
  if (!wall || wall.won > 0 || wall.lost < 2) return undefined;
  const t = (en: string, r: string) => ru ? r : en;
  const pick = deltaFrontier(state).ordinaryRivals.map(r => ({ name: r.name, rec: recordedSets(state, r.name) }))
    .sort((a, b) => (b.rec ? b.rec.won - b.rec.lost : 0) - (a.rec ? a.rec.won - a.rec.lost : 0) || a.name.localeCompare(b.name))[0];
  if (!pick || !matchIntent(state, { kind: 'ordinary', name: pick.name })) return undefined;
  const record = pick.rec ? (pick.rec.won === pick.rec.lost ? t(`level ${pick.rec.won}–${pick.rec.lost}`, `равный счёт ${pick.rec.won}–${pick.rec.lost}`)
    : pick.rec.won > pick.rec.lost ? t(`you lead ${pick.rec.won}–${pick.rec.lost}`, `вы ведёте ${pick.rec.won}–${pick.rec.lost}`)
    : t(`they lead ${pick.rec.lost}–${pick.rec.won}`, `они ведут ${pick.rec.lost}–${pick.rec.won}`)) : t('no recorded sets yet', 'пока нет учтённых сетов');
  return { name: pick.name, text: t(`Or a club set · ${pick.name} · ${record}`, `Или клубный сет · ${pick.name} · ${record}`) };
}
