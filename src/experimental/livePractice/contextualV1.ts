import { minorEffect, talentBit, validRpgMatchInput, type RpgMatchInput, type TalentAxis } from '../../core/match/rpgEffects';
import type { NetAction } from '../../core/match/netRally';
import { evaluateDoublesSynergy } from '../../core/match/contracts';
import { techniqueAdvantage } from '../../core/builds/techniqueEffects';
import { PERKS_CATALOG, PARTNERS_CATALOG } from '../../content/catalogs/gameCatalog';
import type { SportingSetup } from './sportingSetup';
import type { Team } from './ball';

export const CONTEXTUAL_SCALE = 'pair-contextual-v1' as const;
export const CONTEXTUAL_KERNEL = 'live-kernel-contextual-v1' as const;
const axes = ['power', 'agility', 'control'] as const;
const signatureIds = { power: 'perk_net_poach', agility: 'perk_glass_retriever', control: 'perk_precision_lob' } as const;
const signatureActions = { power: 'volley', agility: 'glass_return', control: 'lob' } as const;
export interface ContextualBuild {
  readonly version: 1;
  readonly side: 'left' | 'right';
  readonly natural: boolean;
  readonly rpg: RpgMatchInput;
  readonly pointIndex: number;
  readonly signatureReady: boolean;
  readonly rival: SportingSetup['athletes'][2]['effective'];
}
export interface ContextualContact {
  readonly action: NetAction | null;
  readonly minor?: { axis: TalentAxis; advantage: number };
  readonly signature?: { id: string; advantage: number };
  readonly sideFit: 'natural' | 'adjusted';
  readonly sideAdvantage: number;
  readonly controlDelta: number;
}
/** Frozen preparation metadata, not gear-derived eligibility. Cooldown is reconstructed from actual prior contacts. */
export function contextualBuild(setup: SportingSetup, pointIndex: number, lastSignature: number): ContextualBuild {
  const permanent = { ...setup.athletes[0].permanent };
  const signature = axes.find(a => setup.frontierIndex > 0 && a === setup.talents.signature && permanent[a] >= (a === 'control' ? 6 : 5));
  const active = axes.filter(a => setup.frontierIndex > 0 && setup.talents.active.includes(a) && permanent[a] >= 5);
  const rpg: RpgMatchInput = { version: 1, model: 'A', allocation: 'T1', permanent, competence: permanent,
    activeMask: active.reduce((mask, a) => mask | talentBit(a), 0), ...(signature ? { signature } : {}) };
  if (!validRpgMatchInput(rpg)) throw new Error('invalid contextual talent contract');
  const partner = PARTNERS_CATALOG[setup.partnerId];
  if (!partner) throw new Error('unknown contextual partner');
  const signatureReady = Boolean(signature && pointIndex - lastSignature >= PERKS_CATALOG[signatureIds[signature]]!.cooldownPoints);
  const fit = evaluateDoublesSynergy(setup.playerSide, partner.preferredSide, permanent, setup.athletes[1].permanent, setup.chemistry);
  return { version: 1, side: setup.playerSide, natural: fit.sideFit === 'natural',
    rpg, pointIndex, signatureReady, rival: setup.athletes[2].effective };
}
/** Translate canonical advantage into local contact execution precision (kernel-axis units).
 * Same local slope as pair-relative near neutral, 7.5 / 10. No global stat or winner adjustment.
 * Net possession is the live initiative state; a physical glass contact takes priority over loft.
 */
export function contextualContact(context: ContextualBuild, action: NetAction | null, initiative: Team | undefined, usedSignature: boolean): ContextualContact {
  const minor = action ? minorEffect(context.rpg, action, { net: initiative === 'near' ? 'player_pair' : initiative === 'far' ? 'opponent_pair' : 'neutral', ball: 'low' }, 'player_pair') : undefined;
  const axis = context.rpg.signature;
  const signature = axis && context.signatureReady && !usedSignature && action === signatureActions[axis]
    ? { id: signatureIds[axis], advantage: techniqueAdvantage(signatureIds[axis], 1, context.rival, context.pointIndex / 95) *
      (1 + .5 * (context.rpg.permanent[axis] - 1) / 29) } : undefined;
  const sideAdvantage = context.natural ? .15 : -.35;
  return { action, ...(minor ? { minor } : {}), ...(signature ? { signature } : {}),
    sideFit: context.natural ? 'natural' : 'adjusted', sideAdvantage,
    controlDelta: .75 * (sideAdvantage + (minor?.advantage ?? 0) + (signature?.advantage ?? 0)) };
}
