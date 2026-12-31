import { integerPoolEndurancePoints } from '../bplus/integerRarityPoolV5';
import { kitItems } from '../bplus/kitPoints';
import { ARCHIVE_SLOTS, archiveBonus, archiveModel, equipArchiveModel, type ArchiveLoadout } from '../bplus/archive';
import { DELTA_AXES, type DeltaState } from '../w19/deltaEngine';
import { gearValue, ordinaryKitBonus } from './gearCompare';

type Id = Parameters<typeof archiveModel>[0];
type Slot = typeof ARCHIVE_SLOTS[number];

export type KitFitting = Readonly<{
  career: number;
  matchSeq: number;
  frontier: number;
  revision: number;
  worn: Readonly<ArchiveLoadout>;
  changes: Readonly<ArchiveLoadout>;
  scope?: 'ordinary-collection';
}>;

function fittingAvailable(state: DeltaState) {
  const archive = state.archive;
  return archive?.mode === 'sport-stable' && !state.draft && !state.tour?.active &&
    Number.isSafeInteger(archive.revision) && ARCHIVE_SLOTS.every(slot => {
      const id = archive.equipped[slot];
      return !id || (archiveModel(id)?.slot === slot && archive.owned.includes(id));
    }) ? archive : undefined;
}

export function kitFittingSlots(state: DeltaState): { slot: Slot; models: Id[] }[] {
  const archive = fittingAvailable(state);
  if (!archive) return [];
  return ARCHIVE_SLOTS.flatMap(slot => {
    const models = archive.owned.filter(id => archiveModel(id)?.slot === slot && id !== archive.equipped[slot]);
    return models.length ? [{ slot, models }] : [];
  });
}

const sameKit = (a: Readonly<ArchiveLoadout>, b: Readonly<ArchiveLoadout>) => ARCHIVE_SLOTS.every(slot => a[slot] === b[slot]);
const matchFitting = (state: DeltaState, fitting: KitFitting) =>
  state.athlete.createdAtMs === fitting.career && state.matchSeq === fitting.matchSeq && state.cleared === fitting.frontier;

export function ordinaryCollectionFittingAvailable(state: DeltaState) {
  return !state.draft && !state.trialPartner && !state.tour?.active && !state.sportResearch;
}

function verifiedChanges(state: DeltaState, fitting: KitFitting) {
  const archive = fittingAvailable(state);
  if (!archive || !matchFitting(state, fitting) || archive.revision !== fitting.revision || !sameKit(archive.equipped, fitting.worn) ||
      (fitting.scope === 'ordinary-collection' && !ordinaryCollectionFittingAvailable(state))) return;
  const entries = Object.entries(fitting.changes) as [Slot, Id][];
  if (!entries.length || archive.revision > Number.MAX_SAFE_INTEGER - entries.length ||
      entries.some(([slot, id]) => !ARCHIVE_SLOTS.includes(slot) || archiveModel(id)?.slot !== slot ||
        !archive.owned.includes(id) || id === archive.equipped[slot])) return;
  return entries;
}

export function createKitFitting(state: DeltaState, choices: Readonly<ArchiveLoadout>, scope?: KitFitting['scope']): KitFitting | undefined {
  const archive = fittingAvailable(state);
  if (!archive) return;
  const candidate: KitFitting = {
    career: state.athlete.createdAtMs, matchSeq: state.matchSeq, frontier: state.cleared, revision: archive.revision,
    worn: { ...archive.equipped }, changes: { ...choices }, ...(scope ? {scope} : {}),
  };
  return verifiedChanges(state, candidate) ? candidate : undefined;
}

export function kitFittingPreview(state: DeltaState, fitting: KitFitting) {
  if (!verifiedChanges(state, fitting)) return;
  const after = { ...fitting.worn, ...fitting.changes };
  const round = (kit: ArchiveLoadout) => {
    const axes = archiveBonus(kit);
    for (const axis of DELTA_AXES) axes[axis] = gearValue(axes[axis]);
    return axes;
  };
  return { after, before: round(fitting.worn), projected: round(after),
    ...(state.archive?.equipmentMastery === 1 ? {ordinary:{before:ordinaryKitBonus(state.archive,fitting.worn),projected:ordinaryKitBonus(state.archive,after),...((state.archive.rarityPoolV1===5||(state.archive.rarityPoolV1===6||state.archive.rarityPoolV1===7))?{enduranceBefore:integerPoolEndurancePoints(kitItems(state.archive,fitting.worn)),enduranceAfter:integerPoolEndurancePoints(kitItems(state.archive,after))}:{})}} : {}) };
}

/** Volatile comparison. Only enabled when the existing equip action can reverse every changed slot. */
export function createKitComparison(state: DeltaState, fitting: KitFitting) {
  const entries = verifiedChanges(state, fitting);
  const preview = kitFittingPreview(state, fitting);
  if (!entries || !preview || entries.some(([slot]) => !fitting.worn[slot])) return;
  return { origin: fitting, alternate: preview.after };
}

export type KitComparison = NonNullable<ReturnType<typeof createKitComparison>>;

export function nextComparedKit(state: DeltaState, pair: KitComparison) {
  const archive = fittingAvailable(state);
  if (!archive || !matchFitting(state, pair.origin)) return;
  const original = pair.origin.worn;
  const destination: 'original' | 'alternate' | undefined = sameKit(archive.equipped, original) ? 'alternate'
    : sameKit(archive.equipped, pair.alternate) ? 'original' : undefined;
  if (!destination) return;
  // The inactive kit may have become ineligible independently of the active one.
  const desired = destination === 'original' ? original : pair.alternate;
  const changes: ArchiveLoadout = {};
  for (const slot of ARCHIVE_SLOTS) {
    if (desired[slot] === archive.equipped[slot]) continue;
    const replacement = desired[slot];
    if (!replacement) return;
    changes[slot] = replacement;
  }
  const fitting = createKitFitting(state, changes, pair.origin.scope);
  return fitting ? { fitting, destination } : undefined;
}

/** Use once inside the existing atomic onDevelop save. No intermediate kit escapes. */
export function applyKitFitting(state: DeltaState, fitting: KitFitting): DeltaState {
  const entries = verifiedChanges(state, fitting);
  if (!entries) return state;
  let result = state;
  for (const [, id] of entries) {
    const next = equipArchiveModel(result, id, result.archive!.revision);
    if (next === result) return state;
    result = next;
  }
  return result;
}

export function kitFittingCommitted(state: DeltaState | undefined, fitting: KitFitting): boolean {
  return Boolean(state?.archive && matchFitting(state, fitting) &&
    state.archive.revision === fitting.revision + Object.keys(fitting.changes).length &&
    sameKit(state.archive.equipped, { ...fitting.worn, ...fitting.changes }));
}

export function kitFittingEnabled(path: string, search: string): boolean {
  const values = new URLSearchParams(search).getAll('gearFitting');
  return (path === '/playtest' || path === '/playtest/') && values.length === 1 && values[0] === '1';
}
