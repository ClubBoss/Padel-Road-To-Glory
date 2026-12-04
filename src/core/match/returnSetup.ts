import type { PrimaryAxes } from '../types';
import type { RallyContext, RallyPair, RallyTrace } from './rallyTrace';

export interface ReturnSetup {
  readonly version: 'return_v1';
  readonly receivingPair: RallyPair;
  readonly quality: 'deep' | 'short';
  readonly transition?: OpeningTransition;
}
const clamp=(n:number,min:number,max:number)=>Math.max(min,Math.min(max,n));

/** A bounded opening exchange, evaluated before the decisive point contest. */
export function evaluateReturnSetup(servingPair:RallyPair, player:Readonly<PrimaryAxes>,
  rival:Readonly<PrimaryAxes>, condition:number, fatigue:number, roll:number):ReturnSetup {
  const playerReceives=servingPair==='opponent_pair';
  const receiver=playerReceives?player:rival;
  const server=playerReceives?rival:player;
  const readiness=playerReceives?condition-fatigue:-condition+fatigue;
  const chance=clamp(0.5+((receiver.control*0.7+receiver.agility*0.3)
    -(server.power*0.6+server.control*0.4))*0.045+readiness*0.035,0.2,0.8);
  return {version:'return_v1',receivingPair:playerReceives?'player_pair':'opponent_pair',quality:roll<chance?'deep':'short'};
}

/** Deep returns favor receivers; short returns favor servers. No guarantee of the point. */
export function returnSetupAdvantage(setup:ReturnSetup):number {
  return (setup.receivingPair==='player_pair'?1:-1)*(setup.quality==='deep'?0.35:-0.35);
}

/** Validate the new opening event against the actual recorded second stroke. */
export function validReturnSetup(raw:unknown, trace:RallyTrace|undefined):boolean {
  if(!raw||typeof raw!=='object'||!trace||trace.finish!=='winner')return false;
  const setup=raw as ReturnSetup;
  if(setup.version!=='return_v1'||!['deep','short'].includes(setup.quality)
    ||!['player_pair','opponent_pair'].includes(setup.receivingPair))return false;
  const serve=trace.strokes?.[0],ret=trace.strokes?.[1];
  return Boolean(serve?.shot==='serve'&&ret?.shot==='return'&&ret.pair===setup.receivingPair
    &&serve.pair!==ret.pair&&typeof ret.to==='string'&&ret.to.endsWith(setup.quality==='deep'?'back':'net'));
}

export interface OpeningTransition {
  readonly response: 'lob' | 'volley';
  readonly contest: Exclude<RallyContext,'serve'>;
}

/** The opening reply changes the distribution of the next evaluated contest.
 * Retain the planned context in 75% of exchanges; this is not full stroke physics.
 */
export function openingTransition(setup:ReturnSetup, planned:Exclude<RallyContext,'serve'>, roll:number):OpeningTransition {
  const response=setup.quality==='deep'?'lob':'volley';
  const playerHasOpening=(setup.receivingPair==='player_pair')===(response==='lob');
  const choices:readonly Exclude<RallyContext,'serve'>[]=playerHasOpening
    ? ['volley','bandeja','smash'] : ['lob','glass_return','chiquita'];
  return {response,contest:roll<0.25?choices[Math.min(2,Math.floor(roll*12))]!:planned};
}

export function validOpeningTransition(setup:ReturnSetup,trace:RallyTrace|undefined,context:RallyContext|undefined):boolean {
  if(setup.transition===undefined)return true; // return_v1 replays
  const t=setup.transition,third=trace?.strokes?.[2];
  return Boolean(t&&typeof t==='object'&&context&&context!=='serve'
    &&t.contest===context&&t.response===(setup.quality==='deep'?'lob':'volley')
    &&third?.shot===t.response&&third.pair!==setup.receivingPair
    &&typeof third.from==='string'&&third.from.endsWith(setup.quality==='deep'?'back':'net')
    &&(t.response!=='lob'||(typeof third.to==='string'&&third.to.endsWith('back')))
    &&(trace?.strokes?.length??0)>=5);
}
