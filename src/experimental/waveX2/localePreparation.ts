import type { MatchPlan } from '../../core/match/rallyTrace';
import type { DeltaState } from '../w19/deltaEngine';
import { ordinaryBuildPreparation, preparationChoice, type PreparationTarget } from './rematchPreparation';
import { matchIntent, type MatchChoice } from './waveX2Model';

type LinkClick = Pick<MouseEvent, 'button' | 'defaultPrevented' | 'altKey' | 'ctrlKey' | 'metaKey' | 'shiftKey'>;

export function unmodifiedLocaleClick(event: LinkClick) {
  return event.button === 0 && !event.defaultPrevented && !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey;
}

/** A language switch opens a new document at the same route and profile. */
export function localePreparationNamespace(namespace: string | undefined, from: string, to: string) {
  if (!namespace) return;
  try {
    const source = new URL(from);
    const destination = new URL(to, source);
    const lang = (url: URL) => {
      const values = url.searchParams.getAll('lang');
      return values.length === 0 ? 'en' : values.length === 1 && ['en','ru'].includes(values[0]) ? values[0] : undefined;
    };
    const a = lang(source), b = lang(destination);
    if (!a || !b || a === b) return;
    for (const url of [source, destination]) { url.searchParams.delete('lang'); url.searchParams.sort(); }
    return source.href === destination.href ? `${namespace}:locale-switch:${b}` : undefined;
  } catch { return; }
}

/** Snapshot an explicit ordinary choice or edits to the live default, never an untouched default or protected route. */
export function captureLocalePreparation(state: DeltaState, choice: MatchChoice | undefined, plan: MatchPlan,
  side?: 'left' | 'right', editedDefault = false) {
  if (state.sportResearch || (choice ? choice.kind !== 'ordinary' : !editedDefault || (plan === 'balanced' && !side))) return;
  return ordinaryBuildPreparation(state, matchIntent(state, choice), plan, side);
}

export function validLocalePreparation(state: DeltaState, target: PreparationTarget | undefined) {
  if (target?.development !== 'live' || target.champion || !target.plan || state.sportResearch) return;
  const choice = preparationChoice(state, target, true);
  if (choice && captureLocalePreparation(state, choice, target.plan, target.side)) return target;
}
