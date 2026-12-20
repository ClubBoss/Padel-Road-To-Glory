import { ARCHIVE_SLOTS, archiveModel, type ArchiveLoadout } from '../bplus/archive';
import type { DeltaState } from '../w19/deltaEngine';
import { createKitFitting, ordinaryCollectionFittingAvailable } from './kitFitting';

export type PresetSlot = 'A' | 'B';
type Kits = Partial<Record<PresetSlot, ArchiveLoadout>>;
type Read = Pick<Storage, 'getItem'>;
type Write = Pick<Storage, 'getItem' | 'setItem'>;
const key = (namespace: string, career: number) => `${namespace}:owned-kit-presets:${career}`;
const object = (value: unknown): value is Record<string, unknown> =>
  Boolean(value && typeof value === 'object' && !Array.isArray(value));
const same = (a: ArchiveLoadout, b: ArchiveLoadout) => ARCHIVE_SLOTS.every(slot => a[slot] === b[slot]);

function catalogKit(value: unknown): value is ArchiveLoadout {
  return object(value) && Object.keys(value).length > 0 && Object.entries(value).every(([slot, id]) =>
    typeof id === 'string' && archiveModel(id as Parameters<typeof archiveModel>[0])?.slot === slot);
}

function decode(raw: string | null, career: number): Kits | undefined {
  if (raw === null) return {};
  const data: unknown = JSON.parse(raw);
  if (!object(data) || data.version !== 1 || data.career !== career || !object(data.kits) ||
      Object.entries(data.kits).some(([name, kit]) => (name !== 'A' && name !== 'B') || !catalogKit(kit))) return;
  return data.kits;
}

export function reviewKitPreset(state: DeltaState, supplied: ArchiveLoadout) {
  const archive = state.archive;
  if (archive?.mode !== 'sport-stable' || state.draft || state.tour?.active ||
      !Number.isSafeInteger(archive.revision) || !catalogKit(supplied)) return;
  const changes: ArchiveLoadout = {};
  for (const slot of ARCHIVE_SLOTS) {
    const desired = supplied[slot], worn = archive.equipped[slot];
    // The established equip action cannot unequip to a blank starter slot.
    if ((Boolean(desired) !== Boolean(worn)) || (desired && !archive.owned.includes(desired)) ||
        (worn && (archiveModel(worn)?.slot !== slot || !archive.owned.includes(worn)))) return;
    if (desired && desired !== worn) changes[slot] = desired;
  }
  if (!Object.keys(changes).length) return { kind: 'current' } as const;
  const fitting = createKitFitting(state, changes);
  return fitting ? { kind: 'review', fitting } as const : undefined;
}

export function readStoredKitPresets(namespace: string, state: DeltaState, storage?: Read): Kits {
  const career = state.athlete.createdAtMs;
  if (!namespace || !Number.isSafeInteger(career)) return {};
  try {
    return decode((storage ?? window.localStorage).getItem(key(namespace, career)), career) ?? {};
  } catch { return {}; }
}

export function readKitPresets(namespace: string, state: DeltaState, storage?: Read): Kits {
  const current = readStoredKitPresets(namespace, state, storage);
  const owned: Kits = {};
  for (const slot of ['A', 'B'] as const) {
    const kit = current[slot];
    if (kit && reviewKitPreset(state, kit)) owned[slot] = kit;
  }
  return owned;
}

/** An explicit fitting proposal, never exact recall or a replacement saved preset. */
export function reviewOlderKitWithNewGear(state: DeltaState, supplied: ArchiveLoadout) {
  const archive = state.archive;
  if (!archive || !ordinaryCollectionFittingAvailable(state) || !catalogKit(supplied)) return;
  const retained: ArchiveLoadout = {};
  const changes: ArchiveLoadout = {};
  for (const slot of ARCHIVE_SLOTS) {
    const wanted = supplied[slot], worn = archive.equipped[slot];
    if (wanted && (!worn || !archive.owned.includes(wanted))) return;
    if (!wanted && worn) retained[slot] = worn;
    if (wanted && wanted !== worn) changes[slot] = wanted;
  }
  if (!Object.keys(retained).length) return;
  const fitting = createKitFitting(state, changes, 'ordinary-collection');
  return fitting ? { fitting, retained } : undefined;
}

/** Optional local UI preference. No career, archive or inventory transaction is performed. */
export function saveKitPreset(namespace: string, state: DeltaState, slot: PresetSlot, kit: ArchiveLoadout, storage?: Write): boolean {
  const career = state.athlete.createdAtMs;
  if (!namespace || !Number.isSafeInteger(career) || !reviewKitPreset(state, kit)) return false;
  try {
    const target = storage ?? window.localStorage, id = key(namespace, career);
    const current = decode(target.getItem(id), career);
    if (!current) return false; // Preserve corrupt or future data intact.
    const other = current[slot === 'A' ? 'B' : 'A'];
    if (other && same(kit, other)) return false;
    const raw = JSON.stringify({version:1,career,kits:{...current,[slot]:kit}});
    target.setItem(id, raw);
    return target.getItem(id) === raw;
  } catch { return false; }
}
