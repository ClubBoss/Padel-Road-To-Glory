import type {PracticeMatch} from './practiceMatch';
import {Mulberry32Rng} from '../../adapters/rng/prng';
import {oppositePair,chooseRallyContext} from './rallyTrace';
import {isCausalAction,validCausalExchange} from './causalRally';
import {validRpgMatchInput} from './rpgEffects';
import {validNetExchange} from './netRally';
import {validCalibratedExchange,contextualPair} from './calibratedRally';
import {validShortSet} from './scoreValidation';
import {isLearningContext} from './matchExperience';
import {validReturnSetup,validOpeningTransition,returnSetupAdvantage,evaluateReturnSetup,openingTransition} from './returnSetup';
/** Shared structural validation for persisted league and cup replay logs. */
export function validRecordedMatch(m:PracticeMatch):boolean{
  if(!m||typeof m!=='object')return false;
    if (typeof m.seed !== 'string' || typeof m.playerName !== 'string' || typeof m.partnerName !== 'string'
        || typeof m.opponentName !== 'string' || !['left', 'right'].includes(m.playerSide)
        || !['player_pair', 'opponent_pair'].includes(m.winner)
        || !Array.isArray(m.events) || m.events.length === 0 || m.events.length >= 2000 || !m.finalScore) return false;
    if (!m.events.every((e: PracticeMatch['events'][number], j: number) => e && e.eventIndex === j && e.pointNumber === j + 1 && e.scoreAfter
        && typeof e.commentary === 'string' && typeof e.shotType === 'string'
        && ['player_pair', 'opponent_pair'].includes(e.winningPair))) return false;
    if (m.plan !== undefined && !['balanced', 'net_pressure', 'patient_defense'].includes(m.plan)) return false;
    if (m.tacticalShift !== undefined && !['balanced', 'net_pressure', 'patient_defense'].includes(m.tacticalShift)) return false;
    if(m.sportingEngine!==undefined&&m.sportingEngine!=='causal_v1'&&m.sportingEngine!=='causal_v2'&&m.sportingEngine!=='causal_p0'&&m.sportingEngine!=='causal_v3'&&m.sportingEngine!=='causal_v4')return false;
    if(m.sportingEngine==='causal_v4'?!validRpgMatchInput(m.rpg):m.rpg!==undefined)return false;
    for (const event of m.events) {
      if(event.causalExchange!==undefined&&(m.sportingEngine!==event.causalExchange.version||!(m.sportingEngine==='causal_v3'||m.sportingEngine==='causal_v4'?validNetExchange(event.causalExchange,event.rally,event.winningPair,event.returnSetup,event.learningContext,m.seed,event.eventIndex,m.rpg):(m.sportingEngine==='causal_v2'||m.sportingEngine==='causal_p0'?validCalibratedExchange:validCausalExchange)(event.causalExchange,event.rally,event.winningPair,event.returnSetup,event.learningContext,m.seed,event.eventIndex))))return false;
      if(event.causalExchange&&event.causalExchange.version!=='causal_v1'){
        const x=event.causalExchange,f=x.calibration!.input,previous=m.events[event.eventIndex-1]?.scoreAfter;
        const plan=(previous&&previous.gamesPlayer+previous.gamesOpponent>=2?m.tacticalShift??m.plan:m.plan)??'balanced';
        const stream=(stage:string)=>new Mulberry32Rng(m.seed+':point-v1:'+event.eventIndex+':'+stage);
        const planned=chooseRallyContext(stream('context'),plan);
        const opening=evaluateReturnSetup(oppositePair(event.returnSetup!.receivingPair),contextualPair(f,'lob'),f.rival,f.condition,f.fatigue,stream('return').next());
        if(f.side!==m.playerSide||f.playerPlan!==plan||planned==='serve'||JSON.stringify(event.returnSetup)!==JSON.stringify(opening)
          ||openingTransition(opening,planned,stream('transition').next()).contest!==x.requested)return false;
      }
      if(m.rpg){
        const active=m.rpg.signature==='power'?'perk_net_poach':m.rpg.signature==='agility'?'perk_glass_retriever':m.rpg.signature==='control'?'perk_precision_lob':undefined;
        const f=event.causalExchange?.calibration?.input;
        if(event.perkActivation&&event.perkActivation.perkId!==active)return false;
        if(f&&[f.volleyPerk,...[f.effects.lob,f.effects.glass_return,f.effects.smash].map(e=>e.perk)].some(p=>p&&p.id!==active))return false;
      }
      if(event.causalExchange?.version==='causal_v3'||event.causalExchange?.version==='causal_v4'){
        const p=event.causalExchange.netPerk,a=event.perkActivation;
        if(p?(!a||a.perkId!==p.id||a.triggerContext!==p.action||a.eventIndex!==event.eventIndex||a.athleteId!=='hero'):a!==undefined)return false;
      }
      if(m.sportingEngine&&event.learningContext&&isCausalAction(event.learningContext)&&!event.causalExchange)return false;
      if (event.learningContext !== undefined && (!isLearningContext(event.learningContext) || event.shotType === 'unforced_error')) return false;
      if(event.returnSetup!==undefined && (!event.learningContext || event.learningContext==='serve' || (!validReturnSetup(event.returnSetup,event.rally)||!validOpeningTransition(event.returnSetup,event.rally,event.learningContext)))) return false;
      const development=event.developmentEffect;
      if(development!==undefined && (!development || !Number.isFinite(development.advantage) || development.advantage<=0 || development.advantage>1.25
        || event.shotType==='unforced_error' || !event.rally || (development.kind==='agility_recovery'
          ? !['glass_return','chiquita'].includes(event.learningContext??'')
          : development.kind==='control_setup'
            ? !['lob','bandeja','chiquita'].includes(event.learningContext??'') || !event.returnSetup || returnSetupAdvantage(event.returnSetup)<=0
            : true))) return false;
      if (!event.rally) continue; // Legacy V2 results remain replayable.
      const trace = event.rally;
      if (!Array.isArray(trace.strokes) || trace.strokes.length !== event.rallyLength || trace.strokes.length < 1 || trace.strokes.length > 12 || !['winner', 'error'].includes(trace.finish)) return false;
      for (let j = 0; j < trace.strokes.length; j++) {
        const stroke = trace.strokes[j]!;
        const zones = ['left_back', 'right_back', 'left_net', 'right_net'];
        if (!stroke || !zones.includes(stroke.from) || !zones.includes(stroke.to) || !['player_pair', 'opponent_pair'].includes(stroke.pair) || !['serve', 'return', 'lob', 'bandeja', 'vibora', 'volley', 'chiquita', 'smash', 'glass_return'].includes(stroke.shot)) return false;
        if (j === 0 ? stroke.shot !== 'serve' : (stroke.pair === trace.strokes[j - 1]!.pair || stroke.from !== trace.strokes[j - 1]!.to)) return false;
      }
      const final = trace.strokes[trace.strokes.length - 1]!;
      if (trace.finish === 'error' ? (event.shotType !== 'unforced_error' || final.pair !== oppositePair(event.winningPair)) : (final.pair !== event.winningPair || final.shot !== event.shotType)) return false;
    }
    if (!validShortSet(m.events)) return false;
    const last = m.events[m.events.length - 1]!;
    if (last.winningPair !== m.winner || JSON.stringify(last.scoreAfter) !== JSON.stringify(m.finalScore)) return false;
  return true;
}
