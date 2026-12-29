import { matchFormat, type FormatSource, type MatchFormat } from '../livePractice/courtLaw';
import type { NpcStyle } from '../longTerm/npcWorld';
import type { Pair } from './lessons';

/**
 * What a scout would write down about each club pair, percent: time a player spends within 4.2 m of the net, and the share
 * of lobs and smashes among their shots. Counted in 40 Auto matches a pair on the whole court, against a career's own pair on Standard
 * at that club, rounded to 5 (docs/whole-court-1.md). It names no plan: reading it is the player's part.
 */
export type Habits = readonly [net: number, lobs: number, smashes: number];
export const HABITS: Readonly<Partial<Record<string, Habits>>> = {
  'Mia & Leo': [45, 10, 15], 'Nora & Sam': [35, 15, 10], 'Inez & Dani': [50, 5, 10],
  'Lina & Hugo': [50, 5, 15], 'Rafa & Bea': [35, 25, 0], 'Camila & Diego': [50, 10, 5],
  'Marcos & Elena': [40, 25, 5], 'Nadia & Victor': [35, 25, 0], 'Valeria & Tomas': [35, 25, 0],
  'Bruno & Alba': [50, 5, 20], 'Santi & Clara': [40, 25, 5], 'Helena & Marco': [40, 25, 10],
  // Third pairs: counted the same way in 60 friendly sets a pair, beside the two others of the club.
  'Gala & Ivo': [50, 5, 20], 'Eva & Pablo': [40, 25, 0], 'Lara & Teo': [50, 5, 15], 'Irene & Omar': [35, 30, 0],
  'Yara & Noa': [35, 25, 5], 'Jules & Ren': [50, 5, 20], 'Aya & Emil': [40, 25, 5],
};

/** The same count for the pairs that come for the Crown, by the game they bring (docs/crown-defence.md). */
export const CALL_HABITS: Readonly<Record<NpcStyle, Habits>> = { power: [50, 5, 20], agility: [35, 25, 5], control: [40, 20, 15] };

export const FORMAT_NAME: Readonly<Record<MatchFormat, Pair>> = {
  points3: ['First to 3 points', 'До 3 очков'], games1: ['One game', 'Один гейм'], games2: ['First to 2 games', 'До 2 геймов'],
  games3: ['First to 3 games', 'До 3 геймов'], set: ['Full set', 'Полный сет'],
};
/** The length of the match a career would play next in this club; a prepared one says its own. */
export const nextFormat = (seq: number, frontierIndex: number, champion: boolean, draft?: FormatSource): MatchFormat =>
  matchFormat(draft ?? { courtLawV1: 1, seq, frontierIndex, champion });
/** "Set won" is wrong for one game or three points, and "Match" is a word no other screen uses, so a short one just says who won. */
export const outcomeWord = (won: boolean, format: MatchFormat | undefined, t: (en: string, ru: string) => string): string =>
  !format || format === 'set' ? won ? t('Set won', 'Сет выигран') : t('Set lost', 'Сет проигран')
    : won ? t('You won', 'Матч выигран') : t('You lost', 'Матч проигран');
