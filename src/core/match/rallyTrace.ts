import type { MatchScoreEvent } from './contracts';
import type { Mulberry32Rng } from '../../adapters/rng/prng';
import type { ReturnSetup } from './returnSetup';

export type RallyPair = MatchScoreEvent['winningPair'];
export type RallyShot = Exclude<MatchScoreEvent['shotType'], 'unforced_error'> | 'return';
export type RallyZone = 'left_back' | 'right_back' | 'left_net' | 'right_net';
export interface RallyStroke {
  readonly pair: RallyPair;
  readonly from: RallyZone;
  readonly to: RallyZone;
  readonly shot: RallyShot;
}
export interface RallyTrace {
  readonly strokes: readonly RallyStroke[];
  readonly finish: 'winner' | 'error';
}
export type RallyContext = Exclude<RallyShot, 'return'>;
export type MatchPlan = 'balanced' | 'net_pressure' | 'patient_defense';
export const oppositePair = (p: RallyPair): RallyPair => p === 'player_pair' ? 'opponent_pair' : 'player_pair';
const oppositeZone = (z: RallyZone): RallyZone => z.startsWith('left') ? 'right_back' : 'left_back';
const zones: readonly RallyZone[] = ['left_back', 'right_back', 'left_net', 'right_net'];
const contexts: readonly RallyContext[] = ['serve', 'lob', 'bandeja', 'vibora', 'volley', 'chiquita', 'smash', 'glass_return'];
export function chooseRallyContext(rng: Mulberry32Rng, plan: MatchPlan): RallyContext {
  const weights = plan === 'net_pressure' ? [1, 1, 1, 4, 3, 1, 4, 1]
    : plan === 'patient_defense' ? [1, 3, 1, 1, 1, 4, 1, 5] : [2, 3, 3, 1, 3, 2, 1, 2];
  let roll = rng.next() * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < weights.length; i++) {
    roll -= weights[i]!;
    if (roll < 0) return contexts[i]!;
  }
  return 'glass_return';
}
export function buildRallyTrace(rng: Mulberry32Rng, server: RallyPair, context: RallyContext,
  winner: RallyPair, error: boolean, returnSetup?: ReturnSetup): RallyTrace {
  const finisher = error ? oppositePair(winner) : winner;
  const serveFrom: RallyZone = rng.next() < 0.5 ? 'left_back' : 'right_back';
  const strokes: RallyStroke[] = [{ pair: server, from: serveFrom, to: oppositeZone(serveFrom), shot: 'serve' }];
  if (context === 'serve' && finisher === server && !error) return { strokes, finish: 'winner' };
  const terminal: RallyContext = context === 'serve' ? 'volley' : context;
  // Alternating strokes; the final actor is always the winning pair or the pair that errs.
  let count = 3 + rng.nextInt(0, 5);
  if(returnSetup?.transition)count=Math.max(5,count);
  if ((count % 2 === 1 ? server : oppositePair(server)) !== finisher) count++;
  let pair = oppositePair(server);
  for (let i = 1; i < count; i++) {
    const last = i === count - 1;
    const beforeLast = i === count - 2;
    const shot: RallyShot = last ? terminal : i === 1 ? 'return'
      : i===2&&returnSetup?.transition ? returnSetup.transition.response
      : beforeLast && ['bandeja', 'vibora', 'smash'].includes(terminal) ? 'lob'
      : beforeLast && terminal === 'glass_return' ? 'volley'
      : i % 3 === 0 ? 'lob' : 'volley';
    const from: RallyZone = strokes[i - 1]!.to;
    let to: RallyZone = zones[rng.nextInt(0, zones.length)]!;
    if (shot === 'lob') to = to.startsWith('left') ? 'left_back' : 'right_back';
    if (beforeLast && ['bandeja', 'vibora', 'smash', 'glass_return', 'lob'].includes(terminal)) {
      to = to.startsWith('left') ? 'left_back' : 'right_back';
    }
    if (beforeLast && terminal === 'volley') to = to.startsWith('left') ? 'left_net' : 'right_net';
    if(i===1&&returnSetup) to=(to.startsWith('left')?'left_':'right_')+(returnSetup.quality==='deep'?'back':'net') as RallyZone;
    strokes.push({ pair, from, to, shot });
    pair = oppositePair(pair);
  }
  return { strokes, finish: error ? 'error' : 'winner' };
}
export function tiebreakServer(first: RallyPair, played: number): RallyPair {
  return Math.floor((played + 1) / 2) % 2 === 1 ? oppositePair(first) : first;
}
