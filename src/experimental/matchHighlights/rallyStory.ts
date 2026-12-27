import type { PracticeEvent } from '../livePractice/simulation';
import type { Finish, Team } from '../livePractice/ball';

export type MomentTag = 'glass' | 'winner' | 'error' | 'exchange';

export interface RallyStory {
  readonly tag: MomentTag;
  readonly headline: string;
  readonly detail: string;
  readonly glassRecoveries: number;
  readonly peakKmh: number;
  readonly stretchedFinal: boolean;
  readonly lastAction?: string;
}

const ACTION_LABEL: Readonly<Record<string, string>> = {
  smash: 'Smash',
  bandeja: 'Bandeja',
  volley_fh: 'Forehand volley',
  volley_bh: 'Backhand volley',
  lob: 'Lob',
  forehand: 'Forehand',
  backhand: 'Backhand',
  glass_recover_fh: 'Glass recovery',
  glass_recover_bh: 'Glass recovery',
  serve: 'Serve',
};

const ACTOR_NAME = (actor: string, names?: Readonly<Record<string, string>>): string => {
  if (names && Object.hasOwn(names, actor) && names[actor]) return names[actor]!;
  return actor.charAt(0).toUpperCase() + actor.slice(1);
};

/**
 * Pure read-only explanation of an actual recorded point from its verified PracticeEvent log.
 * Never fabricates causes or predicts unplayed outcomes.
 */
export function analyzePointMoment(
  events: readonly PracticeEvent[],
  winner: Team,
  reason: Finish,
  names?: Readonly<Record<string, string>>,
): RallyStory {
  const strokes = events.filter((e): e is Extract<PracticeEvent, { kind: 'stroke' }> => e.kind === 'stroke');
  // Only offGlass on an actual stroke attests a returned ball after legal glass contact.
  const glassRecoveries = strokes.filter(e => e.offGlass).length;
  const peakSpeed = Math.max(0, ...strokes.map(e => e.speed));

  const last = strokes.at(-1);
  const peakKmh = Math.round(peakSpeed * 3.6);
  const lastKmh = last ? Math.round(last.speed * 3.6) : 0;
  const actor = last ? ACTOR_NAME(last.actor, names) : undefined;
  const action = last ? last.incoming === 0 ? 'Serve' : ACTION_LABEL[last.action] ?? 'Shot' : undefined;
  const stretchedFinal = Boolean(last && last.stretch >= 0.7);
  const wonBy = winner === 'near' ? 'Your pair' : 'Opponents';
  const lastHitByNear = last ? last.actor === 'alex' || last.actor === 'mateo' : false;

  // The actual scoring side is authoritative: a ball that bounced legally can win via net/out.
  const isCleanWinner = reason !== 'service_fault' && Boolean(last && lastHitByNear === (winner === 'near'));

  if (isCleanWinner && last && actor && action) {
    const isGlassFinish = last.offGlass && last.incoming > 0;
    const speedPart = lastKmh >= 65 ? ` · ${lastKmh} km/h` : '';
    if (isGlassFinish) {
      return {
        tag: 'glass',
        headline: `${actor} · Glass recovery winner${speedPart}`,
        detail: `${wonBy} took the point after ${glassRecoveries} glass recover${glassRecoveries === 1 ? 'y' : 'ies'} (${strokes.length} shots).`,
        glassRecoveries,
        peakKmh,
        stretchedFinal,
        lastAction: action,
      };
    }
    return {
      tag: 'winner',
      headline: `${actor} · ${action} winner${speedPart}`,
      detail: reason === 'second_bounce'
        ? `${wonBy} forced a double bounce after ${strokes.length} shots.`
        : `${wonBy} closed the point cleanly (${strokes.length} shots).`,
      glassRecoveries,
      peakKmh,
      stretchedFinal,
      lastAction: action,
    };
  }

  // Point lost to an error (net, out, fault)
  if (last && lastHitByNear !== (winner === 'near')) {
    const words: Record<Finish, string> = { second_bounce: 'Point lost', own_floor: 'Own-side bounce', direct_wall: 'Direct wall', own_mesh: 'Own fence', net: 'Into the net', out: 'Out', service_fault: 'Service fault' };
    const errWord = words[reason];
    const stretchNote = stretchedFinal ? ' on a stretched reach' : '';
    const glassNote = last.offGlass ? ' off the glass' : '';
    const who = actor && action ? `${actor} (${action.toLowerCase()}${stretchNote}${glassNote})` : `${errWord}`;
    return {
      tag: 'error',
      headline: `${errWord} · ${actor ?? wonBy}`,
      detail: `${who} — ${wonBy.toLowerCase()} took the point (${strokes.length} shots).`,
      glassRecoveries,
      peakKmh,
      stretchedFinal,
      ...(action ? { lastAction: action } : {}),
    };
  }

  if (glassRecoveries > 0) {
    return {
      tag: 'glass',
      headline: `${glassRecoveries} glass recover${glassRecoveries === 1 ? 'y' : 'ies'} · ${strokes.length} shots`,
      detail: `${wonBy} won the rally${peakKmh >= 65 ? ` (peak ${peakKmh} km/h)` : ''}.`,
      glassRecoveries,
      peakKmh,
      stretchedFinal,
      ...(action ? { lastAction: action } : {}),
    };
  }

  return {
    tag: 'exchange',
    headline: `${strokes.length}-shot rally · ${wonBy}`,
    detail: peakKmh >= 65 ? `${wonBy} won the exchange (peak ${peakKmh} km/h).` : `${wonBy} won the exchange.`,
    glassRecoveries,
    peakKmh,
    stretchedFinal,
    ...(action ? { lastAction: action } : {}),
  };
}
