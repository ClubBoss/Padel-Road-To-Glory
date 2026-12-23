import type { PresentationActorState } from './contract';
import type { CourtVenueSpec } from './venueAtmosphere';
import { resolveX3PairArt } from '../waveX3/waveX3Assets';

type Stage = NonNullable<CourtVenueSpec['rankedStage']>;
export interface TournamentPennant {
  readonly cloth: string;
  readonly trim: string;
  readonly emblem: 'I' | 'II' | 'III' | 'IV' | 'V';
}

const STAGES: Readonly<Record<Stage, TournamentPennant>> = {
  league: {cloth:'#243f73',trim:'#9cc4ef',emblem:'I'},
  open: {cloth:'#215853',trim:'#92ddc7',emblem:'II'},
  regional: {cloth:'#513776',trim:'#f1cc77',emblem:'III'},
  national: {cloth:'#1d5266',trim:'#b7e8ec',emblem:'IV'},
  world: {cloth:'#4b345d',trim:'#ffe5a0',emblem:'V'},
};

export const resolveTournamentPennant = (stage: Stage): TournamentPennant => STAGES[stage];

type Actor = Pick<PresentationActorState, 'team' | 'displayName' | 'generatedCast'>;

/** Real pair identities reuse the exact same approved individual portrait
 * registry as Matchday. This is venue poster art, never an animation-bank or
 * collision change. Unknown/generated/mixed pairs receive no substitute face. */
export function resolveTournamentPortraits(actors: readonly Actor[]): readonly [string,string] | undefined {
  const far = actors.filter(actor => actor.team === 'far');
  if (far.length !== 2 || far.some(actor => actor.generatedCast)) return;
  const a = far[0]!.displayName, b = far[1]!.displayName;
  const direct = resolveX3PairArt(a + ' & ' + b, true, true, true, true);
  if (direct.kind === 'busts') return [direct.thumbA, direct.thumbB];
  const reverse = resolveX3PairArt(b + ' & ' + a, true, true, true, true);
  return reverse.kind === 'busts' ? [reverse.thumbB, reverse.thumbA] : undefined;
}
