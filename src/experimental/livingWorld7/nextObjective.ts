import { arenaCopy } from '../careerWorld/alphaArenaLabels';
import type { DeltaState } from '../w19/deltaEngine';
import type { T } from '../waveX2/waveX2Model';
import { earnedCrownSeriesContinuation, type CrownSeries } from './postCrownSeries';

/**
 * One suggested next objective after the Crown, chosen from goals the career already has.
 * It adds no goal, reward, timer or obligation: every candidate is an existing optional goal with an
 * existing, currently lawful action. Ordinary Live stays the separate Play control.
 */
export type ObjectiveKind = 'prepared' | 'series' | 'mastery' | 'rival' | 'athlete' | 'title-gear' | 'collection' | 'cup' | 'tour';
export type ObjectiveCandidate = Readonly<{
  id: string;
  kind: ObjectiveKind;
  title: string;
  detail: string;
  label: string;
  act?: (keyboard: boolean) => void;
}>;

/** The player's own prepared set first, then played goals (started Quick series, Crown Mastery, a trailing rival on court), athlete growth,
 * compare an owned title item, collection and events. */
export const OBJECTIVE_ORDER: readonly ObjectiveKind[] = ['prepared', 'series', 'mastery', 'rival', 'athlete', 'title-gear', 'collection', 'cup', 'tour'];

export function nextObjective(candidates: readonly (ObjectiveCandidate | undefined)[]): ObjectiveCandidate | undefined {
  const actionable = candidates.filter((c): c is ObjectiveCandidate => Boolean(c?.act));
  return OBJECTIVE_ORDER.map(kind => actionable.find(c => c.kind === kind)).find(Boolean);
}

/** Route only to the verified round already earned by completing a series set. This is navigation only. */
export function crownSeriesCareerObjective(state: DeltaState, book: CrownSeries | undefined, t: T,
  review: (keyboard: boolean) => void): ObjectiveCandidate | undefined {
  const round = earnedCrownSeriesContinuation(state, book);
  return round && {
    id: 'crown-series', kind: 'series', title: t(arenaCopy('Crown Club Series'), 'Клубная серия после Короны'),
    detail: t(`Round ${round.round} vs ${round.rival} · Quick Result`, `Раунд ${round.round} против ${round.rival} · быстрый результат`),
    label: t('Review round setup', 'Открыть подготовку к раунду'), act: review,
  };
}
