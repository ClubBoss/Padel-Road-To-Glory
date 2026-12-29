import {markedThirdPair} from './threePairRoster';
import type { MatchPlan } from '../../core/match/rallyTrace';
import type { LiveSet } from '../livePractice/liveSet';
import { CONVERGENCE_SCALE, styleForPlan, type ScaleId, type SportingSetup } from '../livePractice/sportingSetup';
import { FRONTIERS } from '../w181/idleBattlerEngine';

export const CHANGEOVER_PLANS = ['balanced','net_pressure','patient_defense'] as const satisfies readonly MatchPlan[];
export interface LiveChangeover { readonly version:1|2; readonly afterAttempt:number; readonly plan:MatchPlan }

export function changeoverPilotEnabled(q: URLSearchParams): boolean {
  return q.getAll('liveChangeover1').length === 1 && q.get('liveChangeover1') === '1' &&
    !['proof','offline','localoffline','savekey','entry','cup','arena'].some(key => q.has(key));
}
/** The fourth club is admitted only for the new ordinary Sporting Choice TEST.
 * No title, revisit, ranked or world event may use this signed decision. */
export function club4ChangeoverEligible(setup: SportingSetup): boolean {
  return setup.frontierIndex===FRONTIERS.length-1 && setup.unifiedAlphaV1===1 &&
    setup.heroMasteryV1===6 && setup.manualServiceCareerV1===6 && setup.racketRolesV1===1 &&
    setup.rarityOverlapV1===1 && setup.premiumJourneyV1===3 && setup.a633CareerV1===2 &&
    setup.staminaCareerV1===1 && setup.champion===false &&
    ['bo3Leg','clubRevisitV1','rankedEventV1','rankedCupEventV1','worldCourtV1','arenaEvent','arenaElite'].every(key=>!Object.hasOwn(setup,key)) &&
    (markedThirdPair(setup)||FRONTIERS[setup.frontierIndex]!.ordinaryRivals.some(pair=>pair.name===setup.rivalName));
}
export function changeoverSetupAllowed(setup: SportingSetup, scale: ScaleId, club4Test=false): boolean {
  return setup.heroMasteryV1 !== 2 && scale === CONVERGENCE_SCALE && setup.champion === false && !setup.bo3Leg &&
    Number.isSafeInteger(setup.frontierIndex) && setup.frontierIndex >= 0 && (setup.frontierIndex < FRONTIERS.length - 1 || club4Test && club4ChangeoverEligible(setup)) &&
    (setup.styles?.near === 'balanced' || setup.styles?.near === 'attacking' || setup.styles?.near === 'defensive') &&
    (setup.styles?.far === 'balanced' || setup.styles?.far === 'attacking' || setup.styles?.far === 'defensive') &&
    (markedThirdPair(setup)||Boolean(FRONTIERS[setup.frontierIndex]?.ordinaryRivals.some(pair => pair.name === setup.rivalName)));
}

export function validChangeover(value: unknown, setup: SportingSetup, scale: ScaleId, length: number): value is LiveChangeover {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const x = value as Partial<LiveChangeover>;
  const v2=x.version===2;
  if (!changeoverSetupAllowed(setup,scale,v2) || v2 && !club4ChangeoverEligible(setup)) return false;
  return Object.keys(x).length === 3 && (x.version === 1 || v2) && Number.isSafeInteger(x.afterAttempt) &&
    x.afterAttempt! > 0 && x.afterAttempt! <= length &&
    CHANGEOVER_PLANS.some(plan => plan === x.plan && styleForPlan(plan) !== setup.styles.near);
}

/** Exactly the first ordinary completed-game boundary; not a first-serve
 * fault, a resumed point, a tiebreak or a completed set. */
export function firstChangeover(set: LiveSet): boolean {
  return !set.winner && set.games.near + set.games.far === 1 &&
    set.pointsInGame === 0 && set.next().attempt === 1;
}

/** Persist first, then only regenerate a serve the player has never played.
 * Pointer/visibility changes during the write must not start a paused court. */
export function changeoverResumeDisposition(tick: number, completed: boolean, paused: boolean): 'retain' | 'ready' | 'paused' | 'reject' {
  if (completed) return 'retain';
  if (tick !== 0) return 'reject';
  return paused ? 'paused' : 'ready';
}
