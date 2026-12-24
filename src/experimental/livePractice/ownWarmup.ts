import { archiveModelsFor, ARCHIVE_SLOTS } from '../bplus/archive';
import { mapNativeArchiveToEquipmentLoadout } from '../integratedMatch/contract';
import { permanentRank, type RpgState } from '../../lib/legacies/progression';
import { effectiveAxes, deltaFrontier, type DeltaState } from '../w19/deltaEngine';
import { stageSetup, type LoadedSetup } from './careerSetup';
import { physicalBuildV1, physicalBuildsV1 } from './physicalV1';

export function ownWarmupEnabled(search: string): boolean {
  const q = new URLSearchParams(search);
  return q.getAll('ownWarmup1').length === 1 && q.get('ownWarmup1') === '1' &&
    !['offline','localoffline','proof','entry','savekey','mode','setup','seed','pace','build','drill','wave3',
      'capability','rehearsal','specialize','pairplan','softAngleA1'].some(key => q.has(key));
}

/** Canonical save is decoded by the career authority. Project no identity,
 * selected partner, opponent, pending drill boosts or new technique authority. */
export function ownWarmup(state: DeltaState, rpg: RpgState, intendedRival: string): LoadedSetup | undefined {
  if (state.athlete.economy.ledgerVersion !== 2 || state.archive?.mode !== 'sport-stable' ||
      !state.world?.functional || state.world.importedSets !== 0 || state.cleared < 1 || state.cleared > 2 ||
      !state.development || state.training || state.development.home || state.development.coach ||
      state.draft || state.tour?.active || state.sportResearch === 'durable-arena' ||
      rpg.sets <= 0 || rpg.sets !== state.matchSeq || !deltaFrontier(state).ordinaryRivals.some(pair => pair.name === intendedRival)) return;
  const worn = Object.entries(state.archive.equipped);
  if (!worn.length || worn.some(([slot,id]) => !ARCHIVE_SLOTS.some(allowed => allowed === slot) ||
      !state.archive?.owned.some(owned => owned === id) ||
      !archiveModelsFor(state.archive).some(model => model.id === id && model.slot === slot))) return;

  const stable = effectiveAxes({...state,preparedAxis:undefined});
  const earned = {
    power:stable.power + permanentRank(rpg,'power'),
    agility:stable.agility + permanentRank(rpg,'agility'),
    control:stable.control + permanentRank(rpg,'control'),
  };
  if (Object.values(earned).some(value => !Number.isFinite(value) || value < 0)) return;
  const base = stageSetup('intermediate');
  return { ...base, builds:{...physicalBuildsV1(base.setup),alex:physicalBuildV1(earned)},
    equipment:mapNativeArchiveToEquipmentLoadout(state.archive.equipped) };
}
