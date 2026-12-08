import {minorEffect,validRpgMatchInput,type RpgMatchInput} from './rpgEffects';
import {Mulberry32Rng} from '../../adapters/rng/prng';
import {validCalibrationInput,type CalibrationInputEvent} from './calibratedRally';
import type {CausalAction,CausalExchange,CausalRoll} from './causalRally';
import {oppositePair,type RallyPair,type RallyStroke,type RallyTrace,type RallyZone} from './rallyTrace';
import type {ReturnSetup} from './returnSetup';

export type Possession=RallyPair|'neutral';
export type Ball='deep'|'deep_lob'|'high'|'low';
export type NetAction=CausalAction|'volley'|'bandeja';
export type Quality='failed'|'scramble'|'ordinary'|'excellent';
export interface NetState {net:Possession;ball:Ball}
export interface NetStep {
  actor:RallyPair; before:NetState; after:NetState; intent:NetAction; legal:NetAction[];
  action:NetAction; roll:CausalRoll; quality:Quality; strokeIndex:number|null;
  minor?:{axis:'power'|'agility'|'control';advantage:number;bonus:number}; perk?:{id:string;bonus:number}; terminal?:RallyPair;
}
export interface NetRecord {
  initial:NetState; setup:NetStep; steps:NetStep[];
  closing?:{actor:RallyPair;before:NetState;attackPair:RallyPair;legal:NetAction[];action:NetAction;roll:CausalRoll;winner:RallyPair;strokeIndex:number};
}
const clamp=(n:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,n));
const sigmoid=(n:number)=>1/(1+Math.exp(-n));
const logit=(p:number)=>Math.log(p/(1-p));
const quant=(n:number)=>Math.round(clamp(n,.08,.92)*1e9)/1e9;
const draw=(i:CalibrationInputEvent,stage:string)=>new Mulberry32Rng(i.seed+':net-v1:'+i.index+':'+stage).next();
const test=(i:CalibrationInputEvent,stage:string,p:number):CausalRoll=>{
 const probability=quant(p),roll=draw(i,stage);return {probability,roll,success:roll<probability};
};
const isTarget=(a:NetAction):a is CausalAction=>a==='lob'||a==='glass_return'||a==='smash';
export function legalNetActions(actor:RallyPair,s:NetState):NetAction[]{
 if(s.ball==='high'&&s.net!==oppositePair(actor))return ['smash','bandeja'];
 if(s.ball==='deep_lob')return ['bandeja','glass_return','lob'];
 if(s.ball==='deep')return ['glass_return','lob'];
 return s.net===actor?['volley','bandeja']:['lob','volley'];
}
/** P1: possession + incoming ball are actual input to the next legal-action set.
 * The opening is bounded, followed by up to three evaluated decisions and one
 * terminal contest; no between-point momentum, score dependent bonuses or physics. */
export function resolveNetRally(i:CalibrationInputEvent):{winningPair:RallyPair;rally:RallyTrace;exchange:CausalExchange}{
 const f=i.frozen,server=i.server,receiver=oppositePair(server);
 // Net exchanges repeatedly change roles; a hero on the non-preferred side
 // still contributes substantially. Partner responsibility remains 28-42%.
 const shareFor=(a:NetAction|'neutral')=>{
  const preferred=a==='smash'||a==='bandeja'?f.side==='left':a==='lob'||a==='glass_return'?f.side==='right':undefined;
  return preferred===undefined?.65:preferred?.72:.58;
 };
 const stats=(pair:RallyPair,a:NetAction|'neutral')=>{
  if(pair==='opponent_pair')return f.rival;
  const share=shareFor(a),base=i.rpg?.model==='C'?i.rpg.competence:undefined;
  return {power:share*(base?.power??(f.hero.power+f.equipment.power))+(1-share)*f.partner.power,agility:share*(base?.agility??(f.hero.agility+f.equipment.agility))+(1-share)*f.partner.agility,control:share*(base?.control??(f.hero.control+f.equipment.control))+(1-share)*f.partner.control};
 };
 // C routes gear once through the action-specific contact or coverage channel.
 const gear=(pair:RallyPair,a:NetAction,axis:'power'|'agility'|'control')=>pair==='player_pair'&&i.rpg?.model==='C'?shareFor(a)*(f.hero[axis]-i.rpg.competence[axis]+f.equipment[axis]):0;
 const condition=(pair:RallyPair)=>pair==='player_pair'?f.condition-f.fatigue+clamp((f.chemistry-45)/65+(f.natural?.15:-.35),-.8,1):0;
 const advantage=(pair:RallyPair)=>condition(pair)-condition(oppositePair(pair));
 const strokes:RallyStroke[]=[];
 const add=(pair:RallyPair,shot:RallyStroke['shot'],to:RallyZone)=>{strokes.push({pair,shot,from:strokes.at(-1)?.to??'left_back',to});return strokes.length-1;};
 const zone=(actor:RallyPair,back:boolean):RallyZone=>actor===server?(back?'right_back':'right_net'):(back?'left_back':'left_net');
 add(server,'serve','right_back');add(receiver,'return',i.opening.quality==='deep'?'left_back':'left_net');
 const initial:NetState=i.opening.quality==='deep'?{net:'neutral',ball:'deep'}:{net:server,ball:'low'};
 // Opening action cannot end the point. Placement vs coverage creates a deep
 // ball or a genuine high-ball opportunity. Power does not create a short lob.
 const setupAction:NetAction=initial.ball==='deep'?'lob':'volley';
 const a=stats(server,setupAction),b=stats(receiver,setupAction);
 const setupRoll=test(i,'setup',sigmoid(logit(.63)+(a.control*.75+a.agility*.25-b.agility*.75-b.control*.25+advantage(server)+gear(server,setupAction,'control')-gear(receiver,setupAction,'agility'))/8));
 const setupState:NetState=setupAction==='lob'
  ?setupRoll.success?{net:'neutral',ball:'deep_lob'}:{net:receiver,ball:'high'}
  :setupRoll.success?{net:server,ball:'deep'}:{net:'neutral',ball:'deep'};
 const setup:NetStep={actor:server,before:initial,after:setupState,intent:setupAction,legal:legalNetActions(server,initial),action:setupAction,roll:setupRoll,quality:setupRoll.success?'ordinary':'failed',strokeIndex:add(server,setupAction,zone(receiver,setupState.ball!=='high'))};
 const steps:NetStep[]=[];
 let state=setupState,actor=receiver,winner:RallyPair|undefined;
 let usedPerk=false;
 for(let n=0;n<3&&!winner;n++){
  const before=state,other=oppositePair(actor);
  const legal=legalNetActions(actor,before),plan=actor==='player_pair'?f.playerPlan:f.rivalPlan;
  const u=draw(i,'intent:'+n);
  const preferred:NetAction=before.ball==='high'?(plan==='patient_defense'&&u<.28?'bandeja':'smash')
   :before.ball==='deep_lob'?(plan==='net_pressure'&&u<.55?'bandeja':plan==='patient_defense'||u<.50?'glass_return':'lob')
   :before.ball==='deep'?(plan==='patient_defense'?u<.78?'glass_return':'lob':plan==='net_pressure'?u<.28?'glass_return':'lob':u<.55?'glass_return':'lob')
   :before.net===actor?(plan==='patient_defense'&&u<.25?'bandeja':'volley'):(u<(plan==='net_pressure'?.35:.78)?'lob':'volley');
  const action:NetAction=legal.includes(preferred)?preferred:legal[0]!;
  const own=stats(actor,action),opp=stats(other,action);
  const base=action==='glass_return'?.79:action==='lob'?.64:action==='smash'?.47:action==='volley'?.68:.68;
  const ability=action==='glass_return'?.80*own.agility+.20*own.control:action==='lob'?.75*own.control+.25*own.agility:action==='smash'?.85*own.power+.15*own.control:action==='volley'?.65*own.power+.2*own.control+.15*own.agility:.50*own.power+.35*own.control+.15*own.agility;
  const opposition=action==='glass_return'?.70*opp.power+.30*opp.control:action==='lob'?.55*opp.power+.45*opp.agility:action==='smash'?.85*opp.agility+.15*opp.control:action==='volley'?.80*opp.agility+.20*opp.control:.55*opp.agility+.45*opp.power;
  const e=actor==='player_pair'&&isTarget(action)?f.effects[action]:undefined;
  const candidate=e?.perk??(i.rpg&&actor==='player_pair'&&action==='volley'?f.volleyPerk:undefined);
  const perk=candidate&&!usedPerk?candidate:undefined;
  const minor=minorEffect(i.rpg,action,before,actor);
  const ownAxis=action==='glass_return'?'agility':action==='lob'||action==='bandeja'?'control':'power';
  const oppAxis=action==='glass_return'||action==='lob'?'power':'agility';
  const competence=clamp((ability-8)*.014,-.09,.18);
  const raw=logit(base)+(ability-opposition+advantage(actor)+(e?e.skill+e.development+e.equipment:0)+(minor?.advantage??0)+gear(actor,action,ownAxis)-gear(other,action,oppAxis))/6.6+competence;
  const roll=test(i,'execution:'+n,sigmoid(raw+(perk?.advantage??0)/6.6));
  const bonus=perk?Math.max(0,roll.probability-quant(sigmoid(raw))):0;
  const minorBonus=minor?Math.round(Math.max(0,roll.probability-quant(sigmoid(raw-minor.advantage/6.6+(perk?.advantage??0)/6.6)))*1e9)/1e9:0;
  if(perk&&bonus>0)usedPerk=true;
  // Conditional quality uses the SAME execution draw. No second independent
  // Control multiplier. Recovery movement is Agility; attack finish is Power.
  const excellent=roll.success&&roll.roll<roll.probability*clamp(.42+(own.agility-opp.agility)*.014,.24,.65);
  const scramble=action==='glass_return'&&!roll.success&&roll.roll<Math.min(.97,roll.probability+.12);
  const quality:Quality=!roll.success?scramble?'scramble':'failed':excellent?'excellent':'ordinary';
  let after:NetState=before;
  if(action==='glass_return'){
   if(!roll.success&&!scramble)winner=other;
   after=quality==='excellent'?{net:'neutral',ball:'low'}:quality==='ordinary'?{net:before.net,ball:'low'}:{net:other,ball:'high'};
  }else if(action==='lob'){
   after=roll.success?{net:excellent?actor:'neutral',ball:'deep_lob'}:{net:other,ball:'high'};
  }else if(action==='smash'){
   if(roll.success)winner=actor;
   after={net:actor,ball:'deep'};
  }else if(action==='volley'){
   if(excellent&&before.net===actor)winner=actor;
   after=roll.success?{net:actor,ball:'deep'}:{net:'neutral',ball:'low'};
  }else{
   // A good overhead retention ball can recover the net from a deep lob.
   after=roll.success?{net:actor,ball:'deep'}:{net:other,ball:'high'};
  }
  // A terminal point has no subsequent possession. Do not record a fictitious
  // change of court control after the point has ended.
  const strokeIndex=winner===other?null:add(actor,action,zone(other,after.ball==='deep'||after.ball==='deep_lob'));
  if(winner)after=before;
  steps.push({actor,before,after,intent:preferred,legal,action,roll,quality,strokeIndex,...(minor&&minorBonus>0?{minor:{...minor,bonus:minorBonus}}:{}),...(perk&&bonus>0?{perk:{id:perk.id,bonus}}:{}),...(winner?{terminal:winner}:{})});
  state=after;actor=other;
 }
 let closing:NetRecord['closing'];
 if(!winner){
  // Explicitly consume possession: the net holder is the attacker, the back
  // pair contests conversion by coverage. Neutral points use next actor.
  const attackPair=state.net==='neutral'?actor:state.net,defender=oppositePair(attackPair);
  const own=stats(attackPair,'smash'),opp=stats(defender,'glass_return');
  const p=sigmoid(((.72*own.power+.18*own.agility+.1*own.control)-(.70*opp.agility+.2*opp.power+.1*opp.control) +gear(attackPair,'smash','power')-gear(defender,'glass_return','agility')+advantage(attackPair)+(state.net==='neutral'?0:1.6))/6.6);
  const roll=test(i,'terminal',p);
  winner=roll.success?attackPair:defender;
  const strokeIndex=strokes.length;
  // Terminal contest, not an additional independent execution trial. The
  // next actor's lead shot is legal in the recorded state. A reply is a
  // presentation of the evaluated terminal contest, not another sampled shot.
  const legal=legalNetActions(actor,state);
  const action:NetAction=actor===attackPair&&legal.includes('smash')?'smash':legal.includes('volley')?'volley':legal.includes('lob')?'lob':legal[0]!;
  add(actor,action,zone(oppositePair(actor),action==='lob'||action==='glass_return'));
  if(winner!==actor)add(winner,'volley',zone(actor,true));
  closing={actor,before:state,attackPair,legal,action,roll,winner,strokeIndex};
 }
 const primary=steps.find(x=>x.actor==='player_pair'&&isTarget(x.action))??steps.find(x=>isTarget(x.action))??setup;
 const action=primary.action as CausalAction;
 const perkStep=steps.find(x=>x.perk);
 const signature:CausalExchange['signature']=primary.perk?.id==='perk_precision_lob'?'precision_lob':primary.perk?.id==='perk_glass_retriever'?'glass_retriever':undefined;
 const exchange:CausalExchange={version:i.rpg?'causal_v4':'causal_v3',requested:i.requested,actor:primary.actor,action,execution:primary.roll,signatureBonus:primary.perk?.bonus??0,
  ...(signature?{signature}:{}),strokeIndex:primary.strokeIndex,position:primary.after.net===primary.actor?'attack':primary.after.net==='neutral'?'reset':'exposed',
  finish:primary.terminal===oppositePair(primary.actor)?'retrieval_failed':action==='smash'&&primary.terminal===primary.actor?'smash_converted':winner===primary.actor?'closing_counter':'closing_attack',
  calibration:{input:f,quality:primary.quality,initiative:primary.after.net,opportunity:primary.legal.includes('smash'),selectedIntent:isTarget(primary.intent)?primary.intent:action},
  net:{initial,setup,steps,...(closing?{closing}:{})},...(perkStep?.perk?{netPerk:{id:perkStep.perk.id,action:perkStep.action as CausalAction|'volley'}}:{})};
 return {winningPair:winner,rally:{strokes,finish:'winner'},exchange};
}
export function validNetExchange(x:CausalExchange,trace:RallyTrace|undefined,winner:RallyPair,opening:ReturnSetup|undefined,context:string|undefined,seed:string,index:number,rpg?:RpgMatchInput):boolean{
 if(x.version!==(rpg?'causal_v4':'causal_v3')||(rpg&&!validRpgMatchInput(rpg))||!trace||!opening||opening.transition||x.action!==context||!x.calibration||!validCalibrationInput(x.calibration.input)||!x.net)return false;
 const expected=resolveNetRally({seed,index,server:oppositePair(opening.receivingPair),opening,requested:x.requested,frozen:x.calibration.input,...(rpg?{rpg}:{})});
 return expected.winningPair===winner&&JSON.stringify(expected.exchange)===JSON.stringify(x)&&JSON.stringify(expected.rally)===JSON.stringify(trace);
}
