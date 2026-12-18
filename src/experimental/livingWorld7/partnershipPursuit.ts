import { PARTNERS_CATALOG } from '../../content/catalogs/gameCatalog';
import { pairRecord } from '../../core/world/pairHistory';
import { careerPartnerEligible } from '../v10d/career';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import type { DeltaState } from '../w19/deltaEngine';
import { activePartner, matchIntent, type NextMatch } from '../waveX2/waveX2Model';

import { objectivePreference } from './objectivePreference';

export type PartnershipPursuit = Readonly<{namespace:string; career:number; partner:string; needed:number; enrolledSeq:number}>;

export const partnershipPreference = objectivePreference('follow-partnership-goal-v1',(raw, namespace): PartnershipPursuit | undefined => {
  if (!raw || typeof raw !== 'object') return;
  const goal = raw as PartnershipPursuit;
  if (goal.namespace !== namespace || !Number.isSafeInteger(goal.career) || goal.career < 0 ||
      !Number.isSafeInteger(goal.enrolledSeq) || goal.enrolledSeq < 0 || typeof goal.partner !== 'string' ||
      !Object.hasOwn(PARTNERS_CATALOG,goal.partner) || !Number.isSafeInteger(goal.needed) || goal.needed < 1) return;
  return {namespace,career:goal.career,partner:goal.partner,needed:goal.needed,enrolledSeq:goal.enrolledSeq};
});

export function availablePartnershipTargets(state: DeltaState) {
  if (!state.world?.functional || state.archive?.mode !== 'sport-stable') return [];
  const regular = state.athlete.selectedPartnerId;
  return Object.values(PARTNERS_CATALOG).filter(partner => partner.id === regular ||
    (state.cleared > 0 && careerPartnerEligible(state, partner.id)))
    .sort((a, b) => Number(b.id === regular) - Number(a.id === regular));
}

export function startPartnershipPursuit(state: DeltaState, namespace: string, partner: string): PartnershipPursuit | undefined {
  if (state.draft || state.tour?.active || state.cleared >= FRONTIERS.length ||
      !availablePartnershipTargets(state).some(p => p.id === partner)) return;
  const { wins } = pairRecord(state.athlete, partner);
  return {namespace, career:state.athlete.createdAtMs, partner, enrolledSeq:state.matchSeq, needed:wins === 0 ? 1 : wins < 3 ? 3 : wins + 3};
}

type PartnershipAction = {kind:'roster'} | {kind:'setup'; rival:string};
export function partnershipPursuit(state: DeltaState, namespace: string, goal: PartnershipPursuit | undefined,
    intent?: NextMatch | null) {
  if (!goal || goal.namespace !== namespace || goal.career !== state.athlete.createdAtMs || goal.enrolledSeq > state.matchSeq) return;
  const partner = availablePartnershipTargets(state).find(p => p.id === goal.partner);
  if (!partner) return;
  const progress = pairRecord(state.athlete, partner.id).wins;
  const complete = progress >= goal.needed;
  let action: PartnershipAction | undefined;
  if (!complete && !state.draft && !state.tour?.active && state.cleared < FRONTIERS.length &&
      intent?.live && !intent.champion && !intent.arenaEvent && !intent.elite && intent.rivalName === intent.ordinaryName) {
    const exact = matchIntent(state,{kind:'ordinary',name:intent.rivalName});
    if (exact?.live && !exact.champion && exact.rivalName === intent.rivalName) {
      if (activePartner(state, false).id === partner.id) action = {kind:'setup',rival:exact.rivalName};
      else if (state.cleared > 0) action = {kind:'roster'};
    }
  }
  return {partner, progress, needed:goal.needed, complete, action};
}
