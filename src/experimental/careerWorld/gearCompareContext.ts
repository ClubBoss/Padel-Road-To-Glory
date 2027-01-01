import { claimedMasteryCopies, manualMergeProgress } from '../bplus/manualMerge';
import { ARCHIVE_GRADES, archiveModel, racketRoleOf, type ModelId } from '../bplus/archive';
import { archiveRarityName } from '../bplus/archiveLabels';
import { masteryLevel } from '../bplus/equipmentMastery';
import type { DeltaState } from '../w19/deltaEngine';
import { kitItems, kitPoints } from '../bplus/kitPoints';
import { rawKitPointsBalance, rawKitPointsV7 } from '../bplus/integerRarityPoolV7';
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
      ? 'Drive role · racket bonus leans toward Power'
      : 'Precision role · racket bonus leans toward Control';
    const sameBudget = Boolean(worn && wornRole && worn.tier === candidate.tier && worn.grade === candidate.grade);
    roleNote = sameBudget ? `${trait} (same tier and rarity budget before upgrades)` : trait;
  }

  let mergeValueNote: string | undefined;
  if (worn && (comparison.verdict === 'upgrade' || comparison.verdict === 'equal')) {
    const copies = claimedMasteryCopies(archive);
    const candLevel = masteryLevel(copies.get(candidateId) ?? 0);
    const wornLevel = masteryLevel(copies.get(wornId!) ?? 0);
    const candRank = ARCHIVE_GRADES.indexOf(candidate.grade);
    const wornRank = ARCHIVE_GRADES.indexOf(worn.grade);
    const nominallyLower = candidate.tier < worn.tier || (candidate.tier === worn.tier && candRank < wornRank);
    if (nominallyLower && candLevel > wornLevel) {
      const verb = comparison.verdict === 'upgrade' ? 'beats' : 'matches';
      mergeValueNote = `Level ${candLevel} ${verb} worn ${archiveRarityName(en, worn.grade)} Level ${wornLevel}`;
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

/** Read-only V7 entry preview. Title gear uses the existing primary-axis kit
 * authority, not the displayed four-stat sum; Endurance helps match stamina.
 * A worn item's preview is the next level, whether or not its copy is ready. */
export function rarityEntryImpact(state: DeltaState, id: ModelId, req: LivingGearRequirement) {
  const archive = state.archive;
  if (!state.livingV1 || archive?.rarityPoolV1 !== 7 || !archive.owned.includes(id)) return;
  const { slot } = archiveModel(id);
  const worn = archive.equipped[slot] === id;
  const progress = manualMergeProgress(archive, id);
  if (worn && progress.level === 5) return;
  const copies = claimedMasteryCopies(archive);
  const current = kitItems(archive);
  const proposed = worn
    ? kitItems(archive, archive.equipped, new Map(copies).set(id, [0,1,3,6,10][progress.level]!))
    : kitItems(archive, { ...archive.equipped, [slot]: id }, copies);
  const before = gearStrength(state);
  const projected = kitPoints(proposed);
  const after = Math.floor(projected.power + projected.agility + projected.control);
  // Don't add entry bookkeeping when admission is satisfied and stays so,
  // except for a real downgrade: losing reserve matters for the next event.
  if (before >= req.need && after >= req.need && after >= before) return;
  const points=archive.equipmentBalanceV1===1?rawKitPointsBalance:rawKitPointsV7;const rawBefore = points(current), rawAfter = points(proposed);
  const enduranceOnly = rawAfter.endurance > rawBefore.endurance &&
    (['power', 'agility', 'control'] as const).every(axis => rawAfter[axis] === rawBefore[axis]);
  return { before, after, need: req.need, nextLevel: worn, enduranceOnly };
}
