/**
 * One suggested next objective after the Crown, chosen from goals the career already has.
 * It adds no goal, reward, timer or obligation: every candidate is an existing optional goal with an
 * existing, currently lawful action. Ordinary Live stays the separate Play control.
 */
export type ObjectiveKind = 'mastery' | 'rival' | 'athlete' | 'collection' | 'cup' | 'tour';
export type ObjectiveCandidate = Readonly<{
  id: string;
  kind: ObjectiveKind;
  title: string;
  detail: string;
  label: string;
  act?: (keyboard: boolean) => void;
}>;

/** Played goals first (Crown Mastery, then a trailing rival on court), then athlete growth, then collection and events. */
export const OBJECTIVE_ORDER: readonly ObjectiveKind[] = ['mastery', 'rival', 'athlete', 'collection', 'cup', 'tour'];

export function nextObjective(candidates: readonly (ObjectiveCandidate | undefined)[]): ObjectiveCandidate | undefined {
  const actionable = candidates.filter((c): c is ObjectiveCandidate => Boolean(c?.act));
  return OBJECTIVE_ORDER.map(kind => actionable.find(c => c.kind === kind)).find(Boolean);
}
