import {Mulberry32Rng} from '../../adapters/rng/prng';
import type {PrimaryAxes, CourtSide} from '../types';
import type {CausalAction,CausalExchange,CausalRoll} from './causalRally';
import {oppositePair,type RallyPair,type RallyStroke,type RallyZone,type RallyTrace,type MatchPlan} from './rallyTrace';
import type {ReturnSetup} from './returnSetup';

export interface ExecutionEffect { skill:number; development:number; equipment:number; perk?:{id:string;advantage:number} }
export interface CalibrationInput {
  volleyPerk?: {id:string;advantage:number};
  hero:PrimaryAxes; equipment:PrimaryAxes; partner:PrimaryAxes; rival:PrimaryAxes; side:CourtSide;
  condition:number; fatigue:number; chemistry:number; natural:boolean;
  playerPlan:MatchPlan; rivalPlan:MatchPlan;
  effects:Record<CausalAction,ExecutionEffect>;
}
export interface CalibrationRecord {
  input:CalibrationInput;
  quality:'failed'|'scramble'|'ordinary'|'excellent';
  recovery?:CausalRoll;
  initiative:RallyPair|'neutral';
  opportunity:boolean;
  selectedIntent:CausalAction;
}
export type SportingAblation = "opening" | "execution" | "quality" | "position" | "conversion" | "legacy" | "return" | "p0";
export interface CalibrationInputEvent {seed:string;index:number;server:RallyPair;opening:ReturnSetup;requested:CausalAction;frozen:CalibrationInput;research?:SportingAblation;rpg?:import('./rpgEffects').RpgMatchInput}
const clamp=(n:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,n));
const sigmoid=(n:number)=>1/(1+Math.exp(-n));
const logit=(p:number)=>Math.log(p/(1-p));
// Stable serialized probabilities across browser/Node libm implementations.
// Quantization is far below the balance resolution; all stages use it before RNG comparison.
const probabilityAt=(p:number)=>Math.round(clamp(p,.08,.92)*1e9)/1e9;
const roll=(i:CalibrationInputEvent,stage:string,p:number):CausalRoll=>{
  const probability=probabilityAt(p),value=new Mulberry32Rng(i.seed+':causal-v1:'+i.index+':'+stage).next();
  return {probability,roll:value,success:value<probability};
};
const keys=['power','agility','control'] as const;
const contexts=['lob','glass_return','smash'] as const;
const plans=['balanced','net_pressure','patient_defense'] as const;
/** Contextual hero share, inherited from the original point model. The opponent
 * has an existing pair-level profile; no separate opponent progression. */
export function contextualPair(f:CalibrationInput,action:CausalAction|'neutral'):PrimaryAxes {
  const share=action==='neutral'?.6:action==='smash'?(f.side==='left'?.7:.5):(f.side==='right'?.7:.5);
  return {power:share*(f.hero.power+f.equipment.power)+(1-share)*f.partner.power,
    agility:share*(f.hero.agility+f.equipment.agility)+(1-share)*f.partner.agility,
    control:share*(f.hero.control+f.equipment.control)+(1-share)*f.partner.control};
}
const blend=(a:PrimaryAxes,p:number,g:number,c:number)=>a.power*p+a.agility*g+a.control*c;
function intention(i:CalibrationInputEvent,actor:RallyPair):CausalAction {
  if(actor==='player_pair')return i.requested;
  // The opponent's own scouting style, never the player's selected shot intent.
  const x=new Mulberry32Rng(i.seed+':causal-v2:'+i.index+':rival-intent').next();
  const p=i.frozen.rivalPlan;
  return x<(p==='net_pressure'?.62:p==='patient_defense'?.12:.28)?'smash'
    :x<(p==='net_pressure'?.78:p==='patient_defense'?.68:.60)?'glass_return':'lob';
}
export function resolveCalibratedRally(i:CalibrationInputEvent):{winningPair:RallyPair;rally:RallyTrace;exchange:CausalExchange}{
  const f=i.frozen,server=i.server,actor=oppositePair(server);
  const stats=(pair:RallyPair,a:CausalAction|'neutral')=>pair==='player_pair'?contextualPair(f,a):f.rival;
  const stageStats=(pair:RallyPair,a:CausalAction|'neutral',stage:SportingAblation)=>{
    const v=stats(pair,a);return i.research===stage?{...v,control:(v.power+v.agility+v.control)/3}:v;
  };
  const condition=(pair:RallyPair)=>pair==='player_pair'?f.condition-f.fatigue:0;
  const coordination=(pair:RallyPair)=>pair==='player_pair'?clamp((f.chemistry-45)/65+(f.natural?.15:-.35),-.8,1):0;
  const strokes:RallyStroke[]=[];
  const add=(pair:RallyPair,shot:RallyStroke['shot'],to:RallyZone)=>strokes.push({pair,shot,from:strokes.at(-1)?.to??'left_back',to});
  add(server,'serve','right_back');add(actor,'return',i.opening.quality==='deep'?'left_back':'left_net');
  // Depth is a contest of placement versus return pressure, not receiver power.
  const openingLob=i.opening.quality==='deep'?roll(i,'opening-lob',sigmoid(logit(.58)+(blend(stageStats(server,'lob','opening'),0,.25,.75)-blend(stageStats(actor,'lob','opening'),0,.25,.75)+condition(server)-condition(actor))/5.5)):undefined;
  const opportunity=Boolean(openingLob&&!openingLob.success);
  add(server,openingLob?'lob':'volley',opportunity?'right_net':'right_back');
  const selectedIntent=intention(i,actor);
  const action:CausalAction=opportunity&&selectedIntent==='smash'?'smash':!opportunity&&selectedIntent==='glass_return'?'glass_return':'lob';
  const own=stageStats(actor,action,'execution'),opposing=stageStats(server,action,'execution');
  const e=actor==='player_pair'?f.effects[action]:{skill:0,development:0,equipment:0};
  const ownQuality=action==='lob'?blend(own,0,.3,.7):action==='glass_return'?blend(own,0,.75,.25):blend(own,.75,0,.25);
  const pressure=action==='lob'?blend(opposing,.35,.15,.5):action==='glass_return'?blend(opposing,.65,0,.35):blend(opposing,0,.75,.25);
  const base=action==='glass_return'?.78:action==='lob'?.60:.40;
  const diff=ownQuality-pressure+condition(actor)-condition(server)+coordination(actor)-coordination(server)*.35;
  const competence=clamp((ownQuality-8)*.015,-.10,.20);
  const unassisted=logit(base)+diff/4.6+competence+(e.skill+e.development+e.equipment)/4.6;
  const execution=roll(i,'execution',sigmoid(unassisted+(e.perk?.advantage??0)/4.6));
  const signature:CausalExchange['signature']=e.perk?.id==='perk_precision_lob'?'precision_lob':e.perk?.id==='perk_glass_retriever'?'glass_retriever':undefined;
  const signatureBonus=signature?Math.max(0,execution.probability-probabilityAt(sigmoid(unassisted))):0;
  // On a successful retrieval or lob, quality determines the next contest.
  const qualityOwn=stageStats(actor,action,'quality'),qualityOpp=stageStats(server,action,'quality');
  const recovery=execution.success&&action!=='smash'?roll(i,'recovery-quality',
    sigmoid(logit(.43)+(i.research==='p0'?blend(qualityOwn,0,.8,.2)-blend(qualityOpp,.45,.4,.15)+condition(actor)-condition(server):blend(qualityOwn,0,.45,.55)-blend(qualityOpp,.25,.25,.5)+condition(actor)-condition(server))/5.5+competence)):undefined;
  const scramble=action==='glass_return'&&!execution.success&&execution.roll<Math.min(.96,execution.probability+.12);
  const quality:CalibrationRecord['quality']=!execution.success?(scramble?'scramble':'failed'):action==='smash'||recovery?.success?'excellent':'ordinary';
  const position:CausalExchange['position']=!execution.success?'exposed':action==='lob'?'retreat':action==='glass_return'?'reset':'attack';
  const initiative:CalibrationRecord['initiative']=!execution.success?server:action==='glass_return'&&quality==='ordinary'?'neutral':actor;
  const calibration:CalibrationRecord={input:f,quality,...(recovery?{recovery}:{}),initiative,opportunity,selectedIntent};
  const common={version:i.research==='p0'?'causal_p0' as const:'causal_v2' as const,requested:i.requested,actor,action,...(openingLob?{openingLob}:{}),execution,
    ...(signature&&signatureBonus>0?{signature}:{}),signatureBonus,position,calibration};
  if(action==='glass_return'&&!execution.success&&!scramble)return {winningPair:server,rally:{strokes,finish:'winner'},exchange:{...common,strokeIndex:null,finish:'retrieval_failed'}};
  add(actor,action,action==='lob'&&execution.success?'left_back':'left_net');
  if(action==='smash'&&execution.success)return {winningPair:actor,rally:{strokes,finish:'winner'},exchange:{...common,strokeIndex:3,finish:'smash_converted'}};
  // Closing challenge is conditional on actual position and quality. Neither a
  // successful defensive return nor a deep lob guarantees the point.
  const shot=action==='lob'?(execution.success?'bandeja':'smash'):'volley';
  const attacking=stageStats(server,shot==='smash'?'smash':shot==='bandeja'?'lob':'neutral','conversion');
  const defending=stageStats(actor,action==='smash'?'lob':action,'conversion');
  const attack=i.research==='p0'?blend(attacking,.65,.2,.15):shot==='smash'?blend(attacking,.75,0,.25):shot==='bandeja'?blend(attacking,.35,.10,.55):blend(attacking,.40,.15,.45);
  const defense=i.research==='p0'?blend(defending,.15,.7,.15):action==='smash'?blend(defending,0,.65,.35):action==='glass_return'?blend(defending,0,.60,.40):blend(defending,0,.40,.60);
  const positional=i.research==='position'?0:action==='lob'?(execution.success?(quality==='excellent'?-3.0:-2.0):1.4)
    :action==='glass_return'?(quality==='excellent'?-3.0:quality==='ordinary'?-.8:1.1):.45;
  const closing=roll(i,'closing',sigmoid((attack-defense+positional+condition(server)-condition(actor)+coordination(server)-coordination(actor))/4.6));
  add(server,shot,'right_net');if(!closing.success)add(actor,'volley','left_back');
  return {winningPair:closing.success?server:actor,rally:{strokes,finish:'winner'},
    exchange:{...common,strokeIndex:3,closing,finish:closing.success?'closing_attack':'closing_counter'}};
}
export function validCalibrationInput(f:CalibrationInput):boolean{
  if(!f||!['left','right'].includes(f.side)||!plans.includes(f.playerPlan)||!plans.includes(f.rivalPlan)||typeof f.natural!=='boolean')return false;
  if(![f.hero,f.equipment,f.partner,f.rival].every((a,i)=>a&&keys.every(k=>Number.isFinite(a[k])&&a[k]>=(i===1?-20:0)&&a[k]<=60)))return false;
  if(!Number.isFinite(f.condition)||Math.abs(f.condition)>5||!Number.isFinite(f.fatigue)||f.fatigue<0||f.fatigue>100||!Number.isFinite(f.chemistry)||f.chemistry<0||f.chemistry>100)return false;
  if(f.volleyPerk&&(f.volleyPerk.id!=='perk_net_poach'||!Number.isFinite(f.volleyPerk.advantage)||f.volleyPerk.advantage<0||f.volleyPerk.advantage>5))return false;
  return contexts.every(k=>{const e=f.effects?.[k];return e&&[e.skill,e.development,e.equipment].every(x=>Number.isFinite(x)&&x>=0&&x<=60)&&(!e.perk||typeof e.perk.id==='string'&&Number.isFinite(e.perk.advantage)&&e.perk.advantage>=0&&e.perk.advantage<=5);});
}
export function validCalibratedExchange(x:CausalExchange,trace:RallyTrace|undefined,winner:RallyPair,opening:ReturnSetup|undefined,context:string|undefined,seed:string,index:number):boolean{
  if((x.version!=='causal_v2'&&x.version!=='causal_p0')||!trace||!opening||opening.transition||!contexts.includes(x.requested)||!contexts.includes(x.action)
    ||x.action!==context||x.actor!==opening.receivingPair||!x.calibration||!validCalibrationInput(x.calibration.input))return false;
  const expected=resolveCalibratedRally({seed,index,server:oppositePair(x.actor),opening,requested:x.requested,frozen:x.calibration.input,...(x.version==='causal_p0'?{research:'p0' as const}:{})});
  return expected.winningPair===winner&&JSON.stringify(expected.exchange)===JSON.stringify(x)&&JSON.stringify(expected.rally)===JSON.stringify(trace);
}
