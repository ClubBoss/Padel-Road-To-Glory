import { clubExhibitionGearLoadout, type ClubExhibitionGear } from './clubExhibitionGear';
import { getRivalProfile } from '../../core/match/rivalProfiles';
import type { CourtSide } from '../../core/types';
import type { MatchPlan } from '../../core/match/rallyTrace';
import { mapNativeArchiveToEquipmentLoadout, resolveNativeActorIdentity } from '../integratedMatch/contract';
import type { LoadedSetup } from '../livePractice/careerSetup';
import { CONVERGENCE_SCALE, setupBuilds, sportingSetupFromCareer } from '../livePractice/sportingSetup';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { DELTA_PLANS, type DeltaState } from '../w19/deltaEngine';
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
