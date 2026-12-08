import { Mulberry32Rng } from '../../adapters/rng/prng';
import type { PrimaryAxes } from '../types';
import { oppositePair, type RallyContext, type RallyPair, type RallyStroke, type RallyTrace, type RallyZone } from './rallyTrace';
import type { ReturnSetup } from './returnSetup';
import type { NetRecord } from './netRally';
import type { CalibrationRecord } from './calibratedRally';

export type CausalAction = 'lob' | 'glass_return' | 'smash';
export interface CausalRoll {
  readonly probability: number;
  readonly roll: number;
  readonly success: boolean;
}
export type SportingEngine = 'causal_v1' | 'causal_v2' | 'causal_p0' | 'causal_v3' | 'causal_v4';
export interface CausalExchange {
  readonly version: SportingEngine;
  readonly net?: NetRecord;
  readonly netPerk?: {id:string;action:CausalAction|'volley'};
  readonly calibration?: CalibrationRecord;
  readonly requested: CausalAction;
  readonly actor: RallyPair;
  readonly action: CausalAction;
  readonly openingLob?: CausalRoll;
  readonly execution: CausalRoll;
  readonly signature?: 'precision_lob' | 'glass_retriever';
  readonly signatureBonus: number;
  readonly strokeIndex: number | null;
  readonly position: 'reset' | 'retreat' | 'attack' | 'exposed';
  readonly finish: 'retrieval_failed' | 'smash_converted' | 'closing_attack' | 'closing_counter';
  readonly closing?: CausalRoll;
}
interface Input {
  researchEffects?: boolean;
  seed: string;
  index: number;
  server: RallyPair;
  opening: ReturnSetup;
  requested: CausalAction;
  player: Readonly<PrimaryAxes>;
  rival: Readonly<PrimaryAxes>;
  condition: number;
  fatigue: number;
  chemistry: number;
  natural: boolean;
  signature?: { perkId: string; baseAxis: number };
}
const clamp = (n: number, low: number, high: number) => Math.max(low, Math.min(high, n));
const average = (a: Readonly<PrimaryAxes>) => (a.power + a.agility + a.control) / 3;
const targetActions: readonly RallyContext[] = ['lob', 'glass_return', 'smash'];
export const isCausalAction = (context: RallyContext): context is CausalAction => targetActions.includes(context);
function rollAt(seed: string, index: number, stage: string, probability: number): CausalRoll {
  const roll = new Mulberry32Rng(seed + ':causal-v1:' + index + ':' + stage).next();
  return { probability, roll, success: roll < probability };
}
/** Bounded pair-level exchange. A terminal branch is evaluated before its stroke is
 * recorded. Zones are coarse presentation coordinates, not physical trajectories.
 * Non-targeted points retain the original model; this is not a full physics engine. */
export function resolveCausalRally(input: Input): { winningPair: RallyPair; rally: RallyTrace; exchange: CausalExchange } {
  const { seed, index, server, opening, requested, player, rival } = input;
  const actor = oppositePair(server);
  const own = actor === 'player_pair' ? player : rival;
  const opposing = actor === 'player_pair' ? rival : player;
  const readiness = (actor === 'player_pair' ? 1 : -1) * (input.condition - input.fatigue);
  const coverage = actor === 'player_pair' ? (input.chemistry - 45) / 100 + (input.natural ? 0.08 : -0.08) : 0;
  const strokes: RallyStroke[] = [];
  const add = (pair: RallyPair, shot: RallyStroke['shot'], to: RallyZone) => {
    strokes.push({ pair, shot, from: strokes[strokes.length - 1]?.to ?? 'left_back', to });
  };
  add(server, 'serve', 'right_back');
  add(actor, 'return', opening.quality === 'deep' ? 'left_back' : 'left_net');
  const openingLob = opening.quality === 'deep'
    ? rollAt(seed, index, 'opening-lob', clamp(0.58 + (opposing.control - own.power) * 0.035 - readiness * 0.025, 0.2, 0.85))
    : undefined;
  add(server, openingLob ? 'lob' : 'volley', openingLob && !openingLob.success ? 'right_net' : 'right_back');
  const smashOpportunity = Boolean(openingLob && !openingLob.success);
  const action: CausalAction = requested === 'smash' && smashOpportunity ? 'smash'
    : requested === 'glass_return' && !smashOpportunity ? 'glass_return' : 'lob';
  const signature: CausalExchange['signature'] = actor === 'player_pair' && action === 'lob' && input.signature?.perkId === 'perk_precision_lob' ? 'precision_lob'
    : actor === 'player_pair' && action === 'glass_return' && input.signature?.perkId === 'perk_glass_retriever' ? 'glass_retriever' : undefined;
  const signatureBonus = signature ? clamp(0.02 + input.signature!.baseAxis / 500, 0.02, 0.08) : 0;
  const difference = action === 'lob' ? own.control * 0.7 + own.agility * 0.3 - (opposing.power * 0.5 + opposing.control * 0.5)
    : action === 'glass_return' ? own.agility * 0.75 + own.control * 0.25 - opposing.power
    : own.power * 0.75 + own.control * 0.25 - (opposing.agility * 0.75 + opposing.control * 0.25);
  const execution = rollAt(seed, index, 'execution', clamp((action === 'smash' ? 0.48 : action === 'lob' ? 0.57 : 0.65)
    + difference * 0.045 + readiness * 0.025 + coverage * 0.04 + signatureBonus + (input.researchEffects ? (actor==='player_pair'?1:-1)*((input.chemistry-45)/65+(input.natural?.15:-.35))*0.045 : 0), 0.18, 0.88));
  const position: CausalExchange['position'] = action === 'lob' ? execution.success ? 'retreat' : 'exposed'
    : action === 'glass_return' ? execution.success ? 'reset' : 'exposed' : execution.success ? 'attack' : 'exposed';
  const base = {version:'causal_v1' as const, requested, actor, action, ...(openingLob ? {openingLob} : {}),
    execution, ...(signature ? {signature} : {}), signatureBonus, position} as const;
  if (action === 'glass_return' && !execution.success) {
    return { winningPair: server, rally: {strokes, finish:'winner'},
      exchange:{...base, strokeIndex:null, finish:'retrieval_failed'} };
  }
  add(actor, action, action === 'lob' && execution.success ? 'left_back' : 'left_net');
  if (action === 'smash' && execution.success) {
    return { winningPair: actor, rally:{strokes,finish:'winner'}, exchange:{...base,strokeIndex:3,finish:'smash_converted'} };
  }
  // The closing contest is a two-branch sporting outcome: attack conversion or
  // successful counter. It is not a sampled winner followed by random strokes.
  // A deep lob lowers the other pair's finishing chance; retrieval merely resets.
  const positional = position === 'retreat' ? -0.65 : position === 'exposed' ? 0.65 : 0;
  const closing = rollAt(seed,index,'closing',clamp(0.5 + (average(opposing)-average(own)+positional-readiness) * 0.055,0.18,0.82));
  // A smash is eligible only following the evaluated short lob.
  const closingShot = action === 'lob' ? execution.success ? 'bandeja' : 'smash' : 'volley';
  add(server, closingShot, 'right_net');
  if (!closing.success) add(actor, 'volley', 'left_back');
  return { winningPair: closing.success ? server : actor, rally:{strokes,finish:'winner'},
    exchange:{...base,strokeIndex:3,closing,finish:closing.success?'closing_attack':'closing_counter'} };
}
function validRoll(x: CausalRoll | undefined): boolean {
  return Boolean(x && Number.isFinite(x.probability) && x.probability>=0 && x.probability<=1
    && Number.isFinite(x.roll) && x.roll>=0 && x.roll<1 && x.success===(x.roll<x.probability));
}
export function validCausalExchange(x: CausalExchange, trace: RallyTrace | undefined, winner: RallyPair, setup: ReturnSetup | undefined, context: RallyContext | undefined, seed: string, index: number): boolean {
  if (!x || x.version!=='causal_v1' || !trace || !setup || trace.finish!=='winner' || setup.transition
    || !isCausalAction(x.requested) || !isCausalAction(x.action) || x.action!==context || x.actor!==setup.receivingPair
    || !validRoll(x.execution) || (setup.quality==='deep' ? !validRoll(x.openingLob) : x.openingLob!==undefined)
    || !Number.isFinite(x.signatureBonus) || x.signatureBonus<0 || x.signatureBonus>0.08
    || (x.signature ? x.actor!=='player_pair' || x.signatureBonus<=0 || (x.signature==='precision_lob'?x.action!=='lob':x.signature==='glass_retriever'?x.action!=='glass_return':true) : x.signatureBonus!==0)) return false;
  if (x.execution.roll!==rollAt(seed,index,'execution',x.execution.probability).roll
    || (x.openingLob&&x.openingLob.roll!==rollAt(seed,index,'opening-lob',x.openingLob.probability).roll)
    || (x.closing&&x.closing.roll!==rollAt(seed,index,'closing',x.closing.probability).roll)) return false;
  const strokes=trace.strokes;
  const smashOpportunity=Boolean(x.openingLob&&!x.openingLob.success);
  const expected=x.requested==='smash'&&smashOpportunity?'smash':x.requested==='glass_return'&&!smashOpportunity?'glass_return':'lob';
  const position=x.action==='lob'?(x.execution.success?'retreat':'exposed'):x.action==='glass_return'?(x.execution.success?'reset':'exposed'):x.execution.success?'attack':'exposed';
  if(x.action!==expected||x.position!==position||strokes[2]?.shot!==(x.openingLob?'lob':'volley')
    ||strokes[2]?.to.endsWith(smashOpportunity?'net':'back')!==true) return false;
  if(x.action==='glass_return'&&!x.execution.success) return x.strokeIndex===null&&x.finish==='retrieval_failed'&&x.closing===undefined&&strokes.length===3&&winner===oppositePair(x.actor);
  if(x.strokeIndex!==3||strokes[3]?.pair!==x.actor||strokes[3]?.shot!==x.action
    ||strokes[3]?.to.endsWith(x.action==='lob'&&x.execution.success?'back':'net')!==true) return false;
  if(x.action==='smash'&&x.execution.success) return x.finish==='smash_converted'&&x.closing===undefined&&strokes.length===4&&winner===x.actor;
  const closingShot=x.action==='lob'?(x.execution.success?'bandeja':'smash'):'volley';
  return Boolean(validRoll(x.closing)&&strokes[4]?.shot===closingShot
    && (x.closing!.success ? x.finish==='closing_attack'&&strokes.length===5&&winner===oppositePair(x.actor)
      : x.finish==='closing_counter'&&strokes.length===6&&strokes[5]?.shot==='volley'&&winner===x.actor));
}
