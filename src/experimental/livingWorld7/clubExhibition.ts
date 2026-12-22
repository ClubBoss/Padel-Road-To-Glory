import { clubExhibitionGearLoadout, type ClubExhibitionGear } from './clubExhibitionGear';
import { getRivalProfile } from '../../core/match/rivalProfiles';
import type { RpgState } from '../../lib/legacies/progression';
import { unifiedAlphaEnabled } from '../athleteMastery9/techniqueMasteryFlag';
import { preparedLiveSetup } from '../liveSettlement/deltaAdapter';
import { d23RivalPolicyForOrdinaryLive } from '../livePractice/d23RivalAdapter';
import { INTEGRATED_RPG_V5 } from '../livePractice/heroMasteryV1';
import { RACKET_D23_STAMINA_TECHNIQUES } from '../livePractice/simulation';
import type { CourtSide, PrimaryAxes } from '../../core/types';
import type { MatchPlan } from '../../core/match/rallyTrace';
import { mapNativeArchiveToEquipmentLoadout, resolveNativeActorIdentity } from '../integratedMatch/contract';
import type { LoadedSetup } from '../livePractice/careerSetup';
import { CONVERGENCE_SCALE, executionForSetup, setupBuilds, sportingSetupFromCareer, validStaminaCareerSetup } from '../livePractice/sportingSetup';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { DELTA_PLANS, lockDeltaTactic, prepareDeltaMatch, type DeltaState } from '../w19/deltaEngine';
import { recordedSets } from './worldModel';

export function clubExhibitionEnabled(search: string): boolean {
  return new URLSearchParams(search).get('clubExhibition1') === '1';
}

/** Only ordinary, recognised pair identities with a recorded set from a passed club. */
export function canPlayClubExhibition(state: DeltaState, clubIndex: number, rival: string): boolean {
  if (!Number.isSafeInteger(clubIndex) || clubIndex < 0 || clubIndex >= FRONTIERS.length - 1 || clubIndex >= state.cleared ||
      state.draft || state.tour?.active || !state.world?.functional || state.archive?.mode !== 'sport-stable' ||
      state.sportResearch === 'durable-arena') return false;
  const pair = FRONTIERS[clubIndex]?.ordinaryRivals.find(candidate => candidate.name === rival);
  if (!pair) return false;
  const record = recordedSets(state, rival);
  const names = pair.name.split(' & ');
  return Boolean(record && record.played <= state.matchSeq - state.world.importedSets &&
    names.length === 2 && names.every(name => resolveNativeActorIdentity(name, false, 'far').supported));
}

/** Second, explicit prototype gate. Remembered, named Glass Retrievers may
 * vary one legal low-ball response; default exhibitions stay unchanged. */
export function canUseClubRivalChoices(state: DeltaState, clubIndex: number, rival: string, search: string): boolean {
  const flags = new URLSearchParams(search);
  if (flags.get('clubExhibition1') !== '1' || flags.getAll('clubExhibition1').length !== 1 ||
      flags.get('clubRivalChoices1') !== '1' || flags.getAll('clubRivalChoices1').length !== 1 ||
      flags.has('offline') || flags.has('localoffline') ||
      !canPlayClubExhibition(state, clubIndex, rival)) return false;
  const pair = FRONTIERS[clubIndex]?.ordinaryRivals.find(candidate => candidate.name === rival);
  return Boolean(pair && getRivalProfile(rival, pair.axes).styleKind === 'glass_retrievers');
}

/** Uses the normal read-only sporting projection on a private, transient copy.
 * The remembered pair is real; this is a new set with today's athlete and partner. */
export function clubExhibitionSetup(state: DeltaState, clubIndex: number, rival: string, plan: MatchPlan, side?: CourtSide, gear?: { search: string; hostname: string; choice: ClubExhibitionGear }): LoadedSetup | undefined {
  if (!DELTA_PLANS.includes(plan) || (side !== undefined && side !== 'left' && side !== 'right') ||
      !canPlayClubExhibition(state, clubIndex, rival)) return;
  const equipped = gear ? clubExhibitionGearLoadout(state, gear.search, gear.hostname, gear.choice) : undefined;
  if (gear && (!equipped || !state.archive)) return;
  const trial = equipped && state.archive ? { ...state, archive: { ...state.archive, equipped } } : state;
  const snapshot = sportingSetupFromCareer({ ...trial, cleared: clubIndex, localWins: 0 }, plan, { ordinaryName: rival });
  if (!snapshot || snapshot.champion || snapshot.frontierIndex !== clubIndex || snapshot.rivalName !== rival) return;
  // Reuse the convergence formation record with neutral progression. The
  // current sporting option swaps positions, not athletic/technique abilities.
  const setup = side ? { ...snapshot, courtSideV1: side, progression: { endurance: 0, angle: false } } : snapshot;
  return { setup, source: 'career', builds: setupBuilds(setup, CONVERGENCE_SCALE),
    equipment: mapNativeArchiveToEquipmentLoadout(trial.archive?.equipped) };
}


/** Local read-only exhibition option, not an economy/career or sporting kernel flag. */
export function veteranClubEnabled(path:string,host:string,query:URLSearchParams):boolean {
  return query.getAll('veteranClub1').join()==='1'&&unifiedAlphaEnabled(path,host,query)&&
    !['a633Career1','unifiedA6331','assistedManual1','premiumEconomyTest1','premiumEconomyChallenger1',
      'rpgIncremental3','duplicateFocus1','cashCommission1','offline','localoffline','clubRivalChoices1','clubGearTrial1'].some(k=>query.has(k));
}
export function veteranClubCareer(state:DeltaState,path:string,host:string,search:string):boolean {
  return veteranClubEnabled(path,host,new URLSearchParams(search))&&state.cleared===FRONTIERS.length&&
    state.archive?.equipmentMastery===1&&state.archive.outfitStyles===1&&state.archive.outfitPacing===2&&
    !state.archive.economyPilotV1&&!state.trialPartner&&!state.sportResearch&&Boolean(state.development);
}
/** Raise the earlier pair's own proportional axes to today's actual near-pair
 * mean, bounded by the existing athlete base-axis cap. Distinct strengths
 * survive the common multiplier (no flattening, no guaranteed win). */
export function veteranRivalAxes(original:PrimaryAxes,hero:PrimaryAxes,partner:PrimaryAxes):PrimaryAxes {
  const sum=(a:PrimaryAxes)=>a.power+a.agility+a.control;
  const factor=Math.max(1,Math.min(30/Math.max(original.power,original.agility,original.control),(sum(hero)+sum(partner))/(2*sum(original))));
  return {power:Math.round(original.power*factor*100)/100,agility:Math.round(original.agility*factor*100)/100,
    control:Math.round(original.control*factor*100)/100};
}
/** Transient projection only. The earlier club is never committed to the
 * genuine career. The existing ordinary resolver supplies actual worn Merge,
 * equipped techniques, permanent ranks, partner and named opponent tendency. */
export function veteranClubExhibitionSetup(state:DeltaState,rpg:RpgState,clubIndex:number,rival:string,plan:MatchPlan,
  side:CourtSide|undefined,entry:{pathname:string;hostname:string;search:string}):LoadedSetup|undefined {
  if(!veteranClubCareer(state,entry.pathname,entry.hostname,entry.search)||rpg.athleteDevelopmentV1!==3||rpg.sets!==state.matchSeq||
    !canPlayClubExhibition(state,clubIndex,rival)||!DELTA_PLANS.includes(plan)||(side!==undefined&&side!=='left'&&side!=='right'))return;
  const earlier={...state,cleared:clubIndex,localWins:0,preparedAxis:undefined};
  const locked=lockDeltaTactic(prepareDeltaMatch(earlier,false,plan,undefined,false,rival),plan);
  if(!locked.draft)return;
  const policy=d23RivalPolicyForOrdinaryLive(locked.draft,true);
  if(!policy)return;
  const draft={...locked.draft,heroMasteryV1:INTEGRATED_RPG_V5,opponentPolicyV1:policy,staminaCareerV1:1 as const,...(side?{courtSideV1:side}:{})};
  const projected=preparedLiveSetup({...locked,draft},rpg);
  if(!projected||projected.unifiedAlphaV1!==1||projected.a633CareerV1||!validStaminaCareerSetup(projected,CONVERGENCE_SCALE)||
    executionForSetup(projected,CONVERGENCE_SCALE)!==RACKET_D23_STAMINA_TECHNIQUES)return;
  const [hero,partner,rivalA,rivalB]=projected.athletes;
  const axes=veteranRivalAxes(rivalA.effective,hero.effective,partner.effective);
  const setup={...projected,seed:`${state.athlete.createdAtMs}:exhibition:veteran-v1:${state.matchSeq}:${clubIndex}:${rival}`,
    athletes:[hero,partner,{...rivalA,permanent:axes,effective:axes},{...rivalB,permanent:axes,effective:axes}] as const};
  return {setup,builds:setupBuilds(setup,CONVERGENCE_SCALE),source:'career',veteranClubExhibitionV1:1,
    equipment:mapNativeArchiveToEquipmentLoadout(state.archive?.equipped)};
}
