import type { ControlMode } from '../careerWorld/controlMode';
import type { MatchFormat } from './courtLaw';
import { GAMES } from './liveSet';

/** The scoreboard omits `format` for a full set. A missing scoreboard during
 * loading doesn't establish a format yet. Don't borrow rules from another set. */
export function englishSetGuide(set?: { format?: MatchFormat }): string {
  const serve = 'Underhand serve into the diagonal box, two serve attempts.';
  if (!set) return serve;
  const format = set.format ?? 'set';
  const games = GAMES[format];
  const rule = format === 'points3' ? 'First to 3 points wins; no games or extra tie-break.'
    : games === 1 ? 'One game wins; at 40–40, the next point wins.'
    : games ? `First to ${games} games wins; at 40–40, the next point wins the game.`
    : 'First to 4 games by two; at 4–4, a tie-break to 7 points by two. At 40–40, the next point wins the game.';
  return `${rule} ${format === 'points3' ? '' : 'Regular games count 0, 15, 30, 40, game. '}${serve}`;
}

/** Readout for the automatic phase, not a new control choice. Strict Manual
 * has its separate service/gesture readout and doesn't use this helper. */
export const idleCourtControlLabel = (mode: Exclude<ControlMode,'manual'>) => mode === 'assisted' ? 'Assisted · Auto' : 'Auto';

export function canTeachCourtGesture(o: { phase: string; serving: boolean; menu: boolean; result: boolean; changeover: boolean }): boolean {
  return o.phase === 'live' && !o.serving && !o.menu && !o.result && !o.changeover;
}

/** The serve preview is a real held request, not a promise of contact or a legal landing. */
export const activeServeHint = (aimSelected:boolean) => aimSelected ? 'Hold until hit' : 'Hold aim or Auto';
