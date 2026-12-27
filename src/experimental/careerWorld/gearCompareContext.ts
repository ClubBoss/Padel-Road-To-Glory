import { ARCHIVE_GRADES, archiveModel, racketRoleOf, type ModelId } from '../bplus/archive';
import { archiveRarityName } from '../bplus/archiveLabels';
import { MASTERY_ROMAN, masteryCopies, masteryLevel } from '../bplus/equipmentMastery';
import type { DeltaState } from '../w19/deltaEngine';
import { gearStrength } from '../livingHome/demands';
import type { GearComparison } from '../waveX2/gearCompare';

export interface LivingGearRequirement {
  readonly title: string;
  readonly need: number;
}

export interface GearCompareContext {
  /** Honest racket-role explanation when comparing two rackets with distinct roles (Drive vs Precision). */
  readonly roleNote?: string;
  /** Explains when a lower-rarity or earlier-tier item beats/matches nominal rarity via Merge level. */
  readonly mergeValueNote?: string;
  /** Living Home only: exact effect on the next real gear-strength requirement. */
  readonly livingGateNote?: string;
}

const en = (word: string) => word;

/**
 * Pure, read-only contextual comparison notes grounded strictly in archive metadata,
 * `masteryLevel`, `racketRoleOf`, and Living Home `gearStrength` authority.
 * Never mutates equipment, never auto-equips, and never promises wins.
 */
export function gearCompareContext(
  state: DeltaState,
  candidateId: ModelId,
  comparison: GearComparison,
  livingReq?: LivingGearRequirement,
): GearCompareContext | undefined {
  const archive = state.archive;
  if (!archive) return undefined;
  const candidate = archiveModel(candidateId);
  const wornId = archive.equipped[candidate.slot];
  const worn = wornId ? archiveModel(wornId) : undefined;

  let roleNote: string | undefined;
  const candRole = racketRoleOf(candidateId);
  const wornRole = wornId ? racketRoleOf(wornId) : undefined;
  if (candRole && (!wornRole || candRole !== wornRole)) {
    const trait = candRole === 'drive'
      ? 'Drive role · trades Control for stronger overheads & drives'
      : 'Precision role · trades Power for tighter placement & glass control';
    const sameBudget = Boolean(worn && wornRole && worn.tier === candidate.tier && worn.grade === candidate.grade);
    roleNote = sameBudget ? `${trait} (same tier budget)` : trait;
  }

  let mergeValueNote: string | undefined;
  if (worn && (comparison.verdict === 'upgrade' || comparison.verdict === 'equal')) {
    const copies = masteryCopies(archive.cases);
    const candLevel = masteryLevel(copies.get(candidateId) ?? 0);
    const wornLevel = masteryLevel(copies.get(wornId!) ?? 0);
    const candRank = ARCHIVE_GRADES.indexOf(candidate.grade);
    const wornRank = ARCHIVE_GRADES.indexOf(worn.grade);
    const nominallyLower = candidate.tier < worn.tier || (candidate.tier === worn.tier && candRank < wornRank);
    if (nominallyLower && candLevel > wornLevel) {
      const verb = comparison.verdict === 'upgrade' ? 'beats' : 'matches';
      mergeValueNote = `Merge ${MASTERY_ROMAN[candLevel - 1]} ${verb} worn ${archiveRarityName(en, worn.grade)} ${MASTERY_ROMAN[wornLevel - 1]}`;
    }
  }

  let livingGateNote: string | undefined;
  if (state.livingV1 && livingReq) {
    const before = gearStrength(state);
    const after = gearStrength({
      ...state,
      archive: { ...archive, equipped: { ...archive.equipped, [candidate.slot]: candidateId } },
    });
    if (before < livingReq.need && after >= livingReq.need) {
      livingGateNote = `Meets ${livingReq.title} (${livingReq.need})`;
    } else if (before >= livingReq.need && after < livingReq.need) {
      livingGateNote = `Drops below ${livingReq.title} (${livingReq.need})`;
    } else if (after < livingReq.need && after > before) {
      livingGateNote = `${livingReq.need - after} short of ${livingReq.title} (${livingReq.need})`;
    }
  }

  if (!roleNote && !mergeValueNote && !livingGateNote) return undefined;
  return {
    ...(roleNote ? { roleNote } : {}),
    ...(mergeValueNote ? { mergeValueNote } : {}),
    ...(livingGateNote ? { livingGateNote } : {}),
  };
}
