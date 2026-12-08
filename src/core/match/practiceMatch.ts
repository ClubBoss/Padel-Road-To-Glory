import { EQUIPMENT_CATALOG, PARTNERS_CATALOG } from '../../content/catalogs/gameCatalog';
import { getPartnerGrowth } from '../progression/partnerGrowth';
import { getRacketTuningLevel, racketTuningMatchModifiers } from '../progression/racketTuning';
import { CONTEXT_SKILL } from './matchExperience';
import { evaluateReturnSetup, openingTransition, returnSetupAdvantage } from './returnSetup';
import { selectTechniqueActivation } from '../builds/activationChoice';
import { recoveryResetAdvantage, RECOVERY_RESET } from '../builds/techniqueEffects';
import { Mulberry32Rng } from '../../adapters/rng/prng';
import type { AthleteState, PrimaryAxes } from '../types';
import type { MatchScoreEvent, MatchScoreState, PartnerCoordinationEvent, PerkActivationRecord } from './contracts';

import { resolveCalibratedRally, contextualPair, type CalibrationInput, type ExecutionEffect, type SportingAblation } from './calibratedRally';
import { getRivalProfile } from './rivalProfiles';
import type { RpgMatchInput } from './rpgEffects';
import { resolveNetRally } from './netRally';
import { isCausalAction, resolveCausalRally, type SportingEngine } from './causalRally';
import { buildRallyTrace, chooseRallyContext, tiebreakServer, type MatchPlan } from './rallyTrace';

type Pair = MatchScoreEvent['winningPair'];
type Shot = MatchScoreEvent['shotType'];
type Context = Exclude<Shot, 'unforced_error'>;
const other = (pair: Pair): Pair => pair === 'player_pair' ? 'opponent_pair' : 'player_pair';
const clamp = (n: number, low: number, high: number) => Math.max(low, Math.min(high, n));
const axis: Record<Context, keyof PrimaryAxes> = {
  serve: 'control', lob: 'control', bandeja: 'control', vibora: 'power',
  volley: 'control', chiquita: 'agility', smash: 'power', glass_return: 'agility',
};
const shotWeights: Record<Context, PrimaryAxes> = {
  serve: { power: 0.45, agility: 0.1, control: 0.45 },
  lob: { power: 0.05, agility: 0.4, control: 0.55 },
  bandeja: { power: 0.45, agility: 0.1, control: 0.45 },
  vibora: { power: 0.8, agility: 0.1, control: 0.1 },
  volley: { power: 0.45, agility: 0.2, control: 0.35 },
  chiquita: { power: 0.05, agility: 0.6, control: 0.35 },
  smash: { power: 0.9, agility: 0.05, control: 0.05 },
  glass_return: { power: 0.05, agility: 0.8, control: 0.15 },
};
const weighted = (stats: Readonly<PrimaryAxes>, w: PrimaryAxes) =>
  stats.power * w.power + stats.agility * w.agility + stats.control * w.control;
export interface PracticeMatch {
  readonly seed: string;
  readonly sportingEngine?: SportingEngine;
  readonly rpg?: RpgMatchInput;
  readonly plan?: MatchPlan;
  readonly tacticalShift?: MatchPlan;
  readonly playerName: string;
  readonly partnerName: string;
  readonly playerSide: AthleteState['preferredSide'];
  readonly opponentName: string;
  readonly events: readonly MatchScoreEvent[];
  readonly winner: Pair;
  readonly finalScore: MatchScoreState;
}

export function initialPracticeScore(): MatchScoreState {
  return { setsWonPlayer: 0, setsWonOpponent: 0, gamesPlayer: 0, gamesOpponent: 0,
    pointDisplayPlayer: '0', pointDisplayOpponent: '0', isTieBreak: false, servingPair: 'player_pair' };
}

/** An isolated, non-rewarding short set. Never writes career state or grants XP. */
export function simulatePracticeMatch(state: AthleteState, seed: string, opponent?: { name: string; axes: Readonly<PrimaryAxes> }, plan: MatchPlan = 'balanced', tacticalShift?: MatchPlan, contextualMastery = false, signature?: { perkId: string; baseAxis: number }, careerPair = false, sportingEngine?: SportingEngine, research?: 'indexed' | 'share' | 'effects' | SportingAblation, rpg?:RpgMatchInput): PracticeMatch {
  const rng = new Mulberry32Rng(seed);
  const traceRng = new Mulberry32Rng(seed + ':trace');
  const openingRng = new Mulberry32Rng(seed + ':return-v1');
  const transitionRng = new Mulberry32Rng(seed + ':transition-v1');
  const partner = PARTNERS_CATALOG[state.selectedPartnerId] ?? PARTNERS_CATALOG.partner_mateo!;
  const partnerAxes = getPartnerGrowth(state, partner.id).effectiveAxes;
  const racketId = state.equippedItems.racket;
  const racket = EQUIPMENT_CATALOG[racketId]?.racketSpecs;
  const tuneMods = racketTuningMatchModifiers(racketId, getRacketTuningLevel(state, racketId));
  const chemistry = state.partnerChemistry[partner.id] ?? partner.baseChemistry;
  const natural = state.preferredSide !== partner.preferredSide;
  const ready = (state.readiness.energy + state.readiness.nutrition + state.readiness.morale) / 3;
  const condition = (ready - 65) / 30 - state.readiness.fatigue / 65;
  const equipment: PrimaryAxes = {
    power: (racket?.powerMod ?? 0) / 10 + tuneMods.axes.power,
    agility: (racket?.maneuverabilityMod ?? 0) / 10 + tuneMods.axes.agility,
    control: (racket?.controlMod ?? 0) / 10 + tuneMods.axes.control,
  };
  const rivals = opponent?.axes ?? { power: 6, agility: 6, control: 6 };
  const rivalStyle=sportingEngine&&sportingEngine!=='causal_v1'?getRivalProfile(opponent?.name??'Municipal rivals',rivals).styleKind:undefined;
  const rivalPlan:MatchPlan=rivalStyle==='net_crushers'?'net_pressure':rivalStyle==='glass_retrievers'?'patient_defense':'balanced';
  const events: MatchScoreEvent[] = [];
  const lastPerk = new Map<string, number>();
  let p = 0, o = 0, gp = 0, go = 0;
  let server: Pair = 'player_pair';
  let winner: Pair | undefined;
  const pointLabels = ['0', '15', '30', '40'];
  while (!winner) {
    if (events.length >= 2000) throw new Error('Practice score exceeded safety bound');
    const index = events.length;
    const tie = gp === 4 && go === 4;
    const servingPair = tie ? tiebreakServer(server, p + o) : server;
    const pointPlan = gp + go >= 2 ? tacticalShift ?? plan : plan;
    // Preserve legacy streams exactly; the challenger indexes independent stage draws.
    const pointStream = (stage: string, legacy: Mulberry32Rng) => sportingEngine || research ? new Mulberry32Rng(seed+':point-v1:'+index+':'+stage) : legacy;
    const planned = chooseRallyContext(pointStream('context',rng), pointPlan);
    const fatigue = index / 95 * (1 + ((racket?.fatiguePerMatchMod ?? 0) + tuneMods.fatigueMod) / 20);
    // Errors are an actual outcome branch, not a decorative label after selecting a winner.
    const controlFor=(a:Readonly<PrimaryAxes>)=>research==='legacy'?(a.power+a.agility+a.control)/3:a.control;
    const effectiveControl = (controlFor(state.axes) + controlFor(equipment) + condition) * 0.55 + controlFor(partnerAxes) * 0.45;
    const playerErrorChance = clamp(0.08 + (6 - effectiveControl) * 0.009 + fatigue * 0.012 + tuneMods.errorFloorMod, 0.02, 0.22);
    const rivalErrorChance = clamp(0.075 + (6 - controlFor(rivals)) * 0.009, 0.025, 0.18);
    const errorRoll = pointStream('error',rng).next();
    const forcedWinner: Pair | undefined = errorRoll < playerErrorChance ? 'opponent_pair'
      : errorRoll < playerErrorChance + rivalErrorChance ? 'player_pair' : undefined;
    // Only extended non-error exchanges receive an evaluated opening return.
    const pairAxes: PrimaryAxes = {power: (state.axes.power+equipment.power+partnerAxes.power)/2,
      agility: (state.axes.agility+equipment.agility+partnerAxes.agility)/2,
      control: (state.axes.control+equipment.control+partnerAxes.control)/2};
    const developmentAxes=rpg?.permanent??state.axes;
    const effect=(context:'lob'|'glass_return'|'smash'):ExecutionEffect=>{
      const activation=selectTechniqueActivation(state,context,servingPair,index,lastPerk,rivals,fatigue);
      const focus=context==='glass_return'?clamp((developmentAxes.agility-Math.max(developmentAxes.power,developmentAxes.control)-2)/5,0,1):context==='lob'?clamp((developmentAxes.control-Math.max(developmentAxes.power,developmentAxes.agility)-2)/5,0,1):0;
      const development=contextualMastery&&rivals.power>=8?1.25*focus:0;
      const scale=activation&&signature?.perkId===activation.id?1+.5*clamp((signature.baseAxis-1)/29,0,1):1;
      return {skill:(state.skills[CONTEXT_SKILL[context]].level-1)*.45,development,equipment:context==='smash'?Math.max(0,tuneMods.overheadBonus):0,...(activation?{perk:{id:activation.id,advantage:activation.effect*scale}}:{})};
    };
    const volleyActivation=rpg?selectTechniqueActivation(state,'volley',servingPair,index,lastPerk,rivals,fatigue):undefined;
    const frozen:CalibrationInput|undefined=sportingEngine&&sportingEngine!=='causal_v1'?{hero:{...state.axes},equipment,partner:partnerAxes,rival:{...rivals},side:state.preferredSide,condition,fatigue,chemistry:careerPair?partner.baseChemistry:chemistry,natural,playerPlan:pointPlan,rivalPlan,effects:{lob:effect('lob'),glass_return:effect('glass_return'),smash:effect('smash')},...(volleyActivation?{volleyPerk:{id:volleyActivation.id,advantage:volleyActivation.effect*(1+.5*clamp(((signature?.baseAxis??1)-1)/29,0,1))}}:{})}:undefined;
    const flatten=(a:Readonly<PrimaryAxes>)=>research==='return'?{...a,control:(a.power+a.agility+a.control)/3}:a;
    const opening = !forcedWinner && planned!=='serve' ? evaluateReturnSetup(servingPair,flatten(frozen?contextualPair(frozen,'lob'):pairAxes),flatten(rivals),condition,fatigue,pointStream('return',openingRng).next()) : undefined;
    const transition = opening && planned!=='serve' ? openingTransition(opening,planned,pointStream('transition',transitionRng).next()) : undefined;
    const legacyContext = transition?.contest ?? planned;
    const causal = sportingEngine && opening && isCausalAction(legacyContext) ? frozen?(sportingEngine==='causal_v3'||sportingEngine==='causal_v4'?resolveNetRally:resolveCalibratedRally)({seed,index,server:servingPair,opening,requested:legacyContext,frozen,...(rpg?{rpg}:{}),...(sportingEngine==='causal_p0'?{research:'p0' as const}:research&&['opening','execution','quality','position','conversion'].includes(research)?{research:research as SportingAblation}:{})}):resolveCausalRally({
      seed,index,server:servingPair,opening,requested:legacyContext,player:research==='share'||research==='effects'?Object.fromEntries((['power','agility','control'] as const).map(k=>{const share=legacyContext==='smash'?(state.preferredSide==='left'?.7:.5):(state.preferredSide==='right'?.7:.5);return [k,share*(state.axes[k]+equipment[k])+(1-share)*partnerAxes[k]];})) as unknown as PrimaryAxes:pairAxes,rival:rivals,condition,fatigue,chemistry,natural,signature, ...(research==='effects'?{researchEffects:true}:{}),
    }) : undefined;
    const returnSetup = causal ? opening : opening && transition ? {...opening,transition} : undefined;
    const context = causal?.exchange.action ?? legacyContext;
    const a = axis[context];
    const weights = shotWeights[context];
    const hero = weighted(state.axes, weights) + weighted(equipment, weights)
      + (state.skills[CONTEXT_SKILL[context]].level - 1) * 0.45;
    const heroShare = context === 'smash' || context === 'vibora'
      ? (state.preferredSide === 'left' ? 0.7 : 0.5)
      : context === 'glass_return' || context === 'lob'
        ? (state.preferredSide === 'right' ? 0.7 : 0.5) : 0.6;
    let advantage = heroShare * (hero + condition - fatigue) + (1 - heroShare) * weighted(partnerAxes, weights)
      - weighted(rivals, { power: weights.agility, agility: weights.power, control: weights.control }) + ((careerPair ? partner.baseChemistry : chemistry) - 45) / 65 + (natural ? 0.15 : -0.35);
    if (context === 'serve') advantage += servingPair === 'player_pair' ? 1.2 : -1.2;
    // Qualitative racket class milestone effects (Lv 6 / Lv 10)
    if (tuneMods.overheadBonus > 0 && (context === 'smash' || context === 'vibora')) advantage += tuneMods.overheadBonus;
    if (tuneMods.changeoverBonus > 0 && gp + go >= 2 && tacticalShift) advantage += tuneMods.changeoverBonus;
    // Attack challenges opponent coverage; retrieval challenges opponent power.
    if (pointPlan === 'net_pressure') advantage += a === 'power' ? 0.25 : -0.15;
    if (pointPlan === 'patient_defense') advantage += a === 'agility' ? 0.25 : -0.15;
    if(returnSetup) advantage+=returnSetupAdvantage(returnSetup);
    // V7 experiment: reward specialization in a relevant exchange, never all points.
    // Effective axes already include Delta equipment; canonical rules remain unchanged.
    let developmentEffect: MatchScoreEvent['developmentEffect'];
    if (contextualMastery && !forcedWinner && !causal) {
      const focus = (id: keyof PrimaryAxes, a: keyof PrimaryAxes, b: keyof PrimaryAxes) =>
        clamp((developmentAxes[id] - Math.max(developmentAxes[a],developmentAxes[b]) - 2)/5,0,1);
      const agility = focus('agility','power','control');
      const control = focus('control','power','agility');
      if (agility > 0 && rivals.power >= 8 && (context === 'glass_return' || context === 'chiquita')) {
        developmentEffect = {kind:'agility_recovery',advantage:1.25*agility*(context==='glass_return'?1:0.6)};
      } else if (control > 0 && returnSetup && returnSetupAdvantage(returnSetup)>0 && (context==='lob'||context==='bandeja'||context==='chiquita')) {
        developmentEffect = {kind:'control_setup',advantage:1.25*control};
      }
      if (developmentEffect) advantage += developmentEffect.advantage;
    }
    let coordination: PartnerCoordinationEvent | undefined;
    if (!forcedWinner && !causal && ['lob', 'glass_return', 'volley'].includes(context)) {
      const coverChance = clamp(0.12 + chemistry / 230 + (state.skills.partner_sync.level - 1) * 0.025 + (natural ? 0.08 : -0.08), 0.08, 0.72);
      const roll = pointStream('coverage',rng).next();
      if (roll < coverChance) {
        advantage += 0.65;
        coordination = { eventIndex: index, kind: context === 'lob' ? 'lob_reset' : context === 'volley' ? 'net_poach' : 'switch_cover', chemistryDeltaHint: 0, summary: 'Your pair covers the next ball together; point chance improved.' };
      } else if (!natural && roll > 0.86) {
        advantage -= 0.65;
        coordination = { eventIndex: index, kind: 'side_gap', chemistryDeltaHint: 0, summary: 'An adjusted court split leaves a gap; point chance reduced.' };
      }
    }
    let perkActivation: PerkActivationRecord | undefined;
    if((causal?.exchange.version==='causal_v3'||causal?.exchange.version==='causal_v4')&&causal.exchange.netPerk){
      const perk=causal.exchange.netPerk;lastPerk.set(perk.id,index);perkActivation={eventIndex:index,perkId:perk.id,athleteId:'hero',triggerContext:perk.action,effectNote:'Evaluated positional execution benefit.'};
    }else if((causal?.exchange.version==='causal_v2'||causal?.exchange.version==='causal_p0')&&causal.exchange.actor==='player_pair'){
      const perk=frozen!.effects[causal.exchange.action].perk;
      if(perk&&perk.advantage>0){lastPerk.set(perk.id,index);perkActivation={eventIndex:index,perkId:perk.id,athleteId:'hero',triggerContext:context,effectNote:'Evaluated execution benefit, not a guaranteed point.'};}
    }
    const activation = !forcedWinner && !causal ? selectTechniqueActivation(state,context,servingPair,index,lastPerk,rivals,fatigue) : undefined;
    if (activation) {
      const perkId=activation.id;
      const synergy = recoveryResetAdvantage(state, perkId, coordination?.kind, rivals);
      // Optional Delta experiment. Canonical callers keep the original rules.
      // Only real, evaluated coordination/counter situations receive the extra effect.
      const rank = state.perkMastery[perkId]?.level ?? 1;
      const supported = (perkId === 'perk_net_poach' && coordination?.kind === 'net_poach')
        || (perkId === 'perk_glass_retriever' && coordination?.kind === 'switch_cover')
        || (perkId === 'perk_precision_lob' && coordination?.kind === 'lob_reset');
      const counter = perkId === 'perk_net_poach' ? rivals.agility : perkId === 'perk_glass_retriever' || perkId === 'perk_precision_lob' ? rivals.power : 0;
      const tactical = contextualMastery && rank >= 3 && supported ? 0.75 : 0;
      const adaptive = contextualMastery && rank >= 5 && counter >= 8 ? 0.75 : 0;
      const signatureScale = signature?.perkId === perkId ? 1 + 0.5 * Math.max(0, Math.min(1, (signature.baseAxis - 1) / 29)) : 1;
      advantage += activation.effect * signatureScale + synergy + tactical + adaptive;
      lastPerk.set(perkId,index);
      const effectNote=perkId==='perk_overhead_placement'?'Overhead placement improved point chance; rival coverage and fatigue limit the effect.'
        :perkId==='perk_precision_lob'?'Lob precision improved point chance; rival overhead power limits the effect.'
        :perkId==='perk_low_ball_counter'?'Low-ball counter improved point chance; rival control and fatigue limit the effect.'
        :perkId==='perk_return_placement'?'Return placement improved point chance against the serving pair; rival power limits the effect.'
        :'Improved the chance of winning this point.';
      perkActivation={eventIndex:index,perkId,athleteId:'hero',triggerContext:context,effectNote:effectNote+(tactical>0?' Coordinated mastery improved point chance.':'')+(adaptive>0?' Signature response to strong opposition.':''),...(synergy>0?{synergyId:RECOVERY_RESET.id}:{})};
    }
    if(research==='legacy'&&!causal&&!forcedWinner){const h=controlFor(state.axes)+controlFor(equipment)-state.axes.control-equipment.control;advantage+=weights.control*(heroShare*h+(1-heroShare)*(controlFor(partnerAxes)-partnerAxes.control)-(controlFor(rivals)-rivals.control));}
    const chance = clamp(1 / (1 + Math.exp(-advantage / 4.6)), 0.18, 0.82);
    const legacyWinner: Pair = forcedWinner ?? (pointStream('terminal',rng).next() < chance ? 'player_pair' : 'opponent_pair');
    const winningPair: Pair = causal?.winningPair ?? legacyWinner;
    const error = forcedWinner !== undefined;
    const rally = causal?.rally ?? buildRallyTrace(pointStream('trace',traceRng), servingPair, context, winningPair, error, returnSetup);
    const finalShot = rally.strokes[rally.strokes.length - 1]!.shot;
    const shotType: Shot = error ? 'unforced_error' : finalShot === 'return' ? 'volley' : finalShot;
    const rallyLength = rally.strokes.length;
    if (winningPair === 'player_pair') p++; else o++;
    if (tie) {
      if (Math.max(p, o) >= 7 && Math.abs(p - o) >= 2) {
        winner = winningPair;
        if (winner === 'player_pair') gp++; else go++;
      }
    } else if (p === 4 || o === 4) {
      if (p === 4) gp++; else go++;
      p = 0; o = 0;
      server = other(server);
      if (Math.max(gp, go) >= 4 && Math.abs(gp - go) >= 2) winner = winningPair;
    }
    const scoreAfter: MatchScoreState = {
      setsWonPlayer: winner === 'player_pair' ? 1 : 0,
      setsWonOpponent: winner === 'opponent_pair' ? 1 : 0,
      gamesPlayer: gp, gamesOpponent: go,
      pointDisplayPlayer: tie ? String(p) : pointLabels[p]!,
      pointDisplayOpponent: tie ? String(o) : pointLabels[o]!,
      isTieBreak: !winner && gp === 4 && go === 4,
      servingPair: !winner && gp === 4 && go === 4 ? tiebreakServer(server, p + o) : server,
    };
    const side = winningPair === 'player_pair' ? 'Your pair' : 'Rivals';
    const loser = winningPair === 'player_pair' ? 'Rivals' : 'Your pair';
    events.push({ eventIndex: index, pointNumber: index + 1, rallyLength, rally, winningPair, shotType, scoreAfter,
      commentary: error ? loser + ' make an unforced error.' : side + ' win with a ' + shotType.replace('_', ' ') + '.',
      ...(!error ? { learningContext: context } : {}),
      ...(returnSetup ? { returnSetup } : {}),
      ...(causal ? {causalExchange:causal.exchange} : {}),
      ...(perkActivation ? { perkActivation } : {}),
      ...(coordination ? { coordination } : {}),
      ...(developmentEffect ? { developmentEffect } : {}),
    });
  }
  return { seed, ...(rpg?{rpg}:{}), ...(sportingEngine ? {sportingEngine} : {}), plan, ...(tacticalShift ? { tacticalShift } : {}), playerName: state.athleteName, partnerName: partner.name,
    playerSide: state.preferredSide, opponentName: opponent?.name ?? 'Municipal rivals', events, winner,
    finalScore: events[events.length - 1]!.scoreAfter };
}
