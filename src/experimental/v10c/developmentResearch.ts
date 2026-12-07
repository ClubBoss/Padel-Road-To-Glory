import { AXES } from './development';
import type { PrimaryAxes, PrimaryAxisId } from '../../core/types';

/** Pure recommendation: no spend, no forced respec, no new stats or game state. */
export function suggestDevelopmentAxis(axes: Readonly<PrimaryAxes>, preferred: PrimaryAxisId,
  mode: 'cap' | 'guided', consecutiveLosses: number): PrimaryAxisId | null {
  const weakest = AXES.reduce((a,b) => axes[a] <= axes[b] ? a : b);
  if (axes[weakest] >= 30) return null;
  if (axes[preferred] >= 30 || (mode === 'guided' && consecutiveLosses >= 3 &&
      axes[preferred] - axes[weakest] >= 6)) return weakest;
  return preferred;
}
