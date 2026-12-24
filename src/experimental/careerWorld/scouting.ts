import { matchFormat, type FormatSource, type MatchFormat } from '../livePractice/courtLaw';
import type { Pair } from './lessons';

/**
 * What a scout would write down about each club pair, percent: time a player spends within 4.2 m of the net, and the share
 * of lobs and smashes among their shots. Counted in the match itself under court law 1 against a Standard pair of equal
 * attributes (docs/court-law-1.md). It names no plan: reading it is the player's part.
 */
export type Habits = readonly [net: number, lobs: number, smashes: number];
export const HABITS: Readonly<Partial<Record<string, Habits>>> = {
  'Mia & Leo': [40, 25, 20], 'Nora & Sam': [35, 25, 20], 'Inez & Dani': [50, 10, 15],
  'Lina & Hugo': [50, 10, 25], 'Rafa & Bea': [30, 25, 10], 'Camila & Diego': [50, 10, 10],
  'Marcos & Elena': [40, 25, 25], 'Nadia & Victor': [30, 30, 10], 'Valeria & Tomas': [35, 25, 20],
  'Bruno & Alba': [50, 5, 30], 'Santi & Clara': [40, 20, 15], 'Helena & Marco': [40, 20, 30],
};

export const FORMAT_NAME: Readonly<Record<MatchFormat, Pair>> = {
  points3: ['First to 3 points', 'До 3 очков'], games1: ['One game', 'Один гейм'], games2: ['First to 2 games', 'До 2 геймов'],
  games3: ['First to 3 games', 'До 3 геймов'], set: ['Full set', 'Полный сет'],
};
/** The length of the match a career would play next in this club; a prepared one says its own. */
export const nextFormat = (seq: number, frontierIndex: number, champion: boolean, draft?: FormatSource): MatchFormat =>
  matchFormat(draft ?? { courtLawV1: 1, seq, frontierIndex, champion });
/** "Set won" is wrong for a match of one game. */
export const outcomeWord = (won: boolean, format: MatchFormat | undefined, t: (en: string, ru: string) => string): string =>
  !format || format === 'set' ? won ? t('Set won', 'Сет выигран') : t('Set lost', 'Сет проигран')
    : won ? t('Match won', 'Матч выигран') : t('Match lost', 'Матч проигран');
