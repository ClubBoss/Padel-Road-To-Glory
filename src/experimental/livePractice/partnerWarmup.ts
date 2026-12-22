import type { MatchPlan } from '../../core/match/rallyTrace';
import { styleForPlan } from './sportingSetup';
import { PARTNERS_CATALOG } from '../../content/catalogs/gameCatalog';
import type { CourtSide } from '../../core/types';
import { getPartnerGrowth } from '../../core/progression/partnerGrowth';
import type { RpgState } from '../../lib/legacies/progression';
import type { DeltaState } from '../w19/deltaEngine';
import { ownWarmup, ownWarmupEnabled } from './ownWarmup';
import { physicalBuildV1 } from './physicalV1';
import type { PracticeEvent, ServeSpec } from './simulation';

export type PartnerWarmupRole = 'return' | 'cover';
export function partnerWarmupEnabled(search: string) {
  const q = new URLSearchParams(search);
  if (q.getAll('partnerWarmup1').length !== 1 || q.get('partnerWarmup1') !== '1') return false;
  q.delete('ownWarmup1');
  q.set('ownWarmup1','1');
  return ownWarmupEnabled(q.toString());
}

export function partnerWarmupName(id: string | undefined, ru: boolean) {
  if (id==='partner_sofia') return ru ? 'София' : 'Sofia';
  if (id==='partner_lucas') return ru ? 'Лукас' : 'Lucas';
  return ru ? 'Матео' : 'Mateo';
}

/** Existing gate, selected regular partner only. Non-default partners must
 * already have played with the athlete; preview does not invite or sign one.
 * The stock practice cast keeps the generic near-partner slot, but its build
 * comes from the actual selected member of the pair. */
export function partnerWarmup(state: DeltaState, rpg: RpgState, rival: string, side?: CourtSide, plan?: MatchPlan) {
  const id=state.athlete.selectedPartnerId;
  if (state.trialPartner || !Object.hasOwn(PARTNERS_CATALOG,id) ||
      (id!=='partner_mateo' && !state.athlete.story.pairHistory?.[id]?.played)) return;
  const loaded = ownWarmup(state,rpg,rival);
  if (!loaded) return;
  const partner=PARTNERS_CATALOG[id]!;
  const growth = getPartnerGrowth(state.athlete,id);
  const [alex,partnerSlot,rivalA,rivalB]=loaded.setup.athletes;
  return {...loaded,setup:{...loaded.setup,partnerId:id,chemistry:growth.chemistry,
    ...(side ? {courtSideV1:side} : {}),
    ...(plan ? {styles:{...loaded.setup.styles,near:styleForPlan(plan)}} : {}),
    athletes:[alex,{...partnerSlot,name:partner.name,permanent:growth.effectiveAxes,effective:growth.effectiveAxes},rivalA,rivalB] as const},
    builds:{...loaded.builds, ...(side ? {alex:{...loaded.builds.alex!,courtSideV1:side}} : {}),
      mateo:physicalBuildV1(growth.effectiveAxes,growth.chemistry)}};
}

export type PartnerServeContext = Readonly<Pick<ServeSpec,'attempt'> & {server:'mia'|'leo'}>;

export function partnerWarmupServe(role: PartnerWarmupRole, side?: CourtSide, context?:PartnerServeContext): ServeSpec {
  // Fixed practice server; existing diagonal service boxes put the other
  // near-side athlete in the complementary cover position, not the same drill.
  return {server:context?.server??'mia',attempt:context?.attempt??1,deuce:(role === 'return') !== (side === 'right')};
}

export function partnerWarmupReturn(events: readonly PracticeEvent[]) {
  const index=events.findIndex(event=>event.kind==='stroke' && (event.actor==='alex' || event.actor==='mateo'));
  if (index<0) return;
  const stroke=events[index];
  if (stroke?.kind !== 'stroke' || (stroke.actor !== 'alex' && stroke.actor !== 'mateo')) return;
  const continued = events.slice(index+1).some(event=>
    (event.kind==='surface' && event.surface==='floor' && event.team==='far') ||
    (event.kind==='stroke' && (event.actor==='mia' || event.actor==='leo')));
  if (continued) return stroke.actor;
}
