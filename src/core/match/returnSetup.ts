import type { PrimaryAxes } from '../types';
import type { RallyPair, RallyTrace } from './rallyTrace';

export interface ReturnSetup {
  readonly version: 'return_v1';
  readonly receivingPair: RallyPair;
  readonly quality: 'deep' | 'short';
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
