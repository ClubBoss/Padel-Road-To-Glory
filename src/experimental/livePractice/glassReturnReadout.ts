import type { LoadedSetup } from './careerSetup';
import type { ActorId, PracticeEvent } from './simulation';

type T = (en: string, ru: string) => string;

/** The new label belongs to the real contact, not the wall event or a predicted return. */
export function glassReturnActor(event: PracticeEvent, ordinaryCourt: boolean, pointEnded: boolean): ActorId | undefined {
  if (ordinaryCourt && !pointEnded && event.kind === 'stroke' && event.offGlass && event.incoming > 0) return event.actor;
}

/** This actor is local to the current recovery cue and is never carried into a new/pause/terminal phase. */
export function mergeGlassReturnActor(previous: ActorId | undefined, change: {
  cue?: string; glassActor?: ActorId; phase?: string;
}): ActorId | undefined {
  if (change.phase !== undefined && change.phase !== 'live') return;
  return 'cue' in change ? change.cue === 'recovery' ? change.glassActor : undefined : previous;
}

/** Existing actor slots, read from this match's frozen career setup only. */
export function glassReturnName(loaded: LoadedSetup | null | undefined, actor: ActorId, t: T): string {
  if (actor === 'alex') return t('You', 'Вы');
  const setup = loaded?.source === 'career' ? loaded.setup : undefined;
  if (actor === 'mateo') {
    const partner = setup?.athletes[1];
    return (partner?.id === 'partner' && partner.name.trim()) || t('Partner', 'Напарник');
  }
  const pair = setup?.rivalName.split(' & ').map(name=>name.trim());
  return (pair?.length === 2 && pair.every(Boolean) && pair[actor === 'mia' ? 0 : 1]) || t('Opponents', 'Соперники');
}
