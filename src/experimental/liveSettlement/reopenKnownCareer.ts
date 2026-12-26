import type { CareerRow } from './authority';
import type { CandidateCareer, CandidateSnapshot } from './candidateCareer';

export type KnownCareer = Readonly<{ row: CareerRow; save: Readonly<{ identity: string }> }>;
type TabMarker = Readonly<{ identity: string; revision: number }>;
type ReopenedCareer = { current: CandidateSnapshot } | { problem: 'stale' | 'unavailable' };
type TabStorage = () => Pick<Storage,'getItem' | 'setItem'>;
const browserTabStorage: TabStorage = () => sessionStorage;
export const tabCareerKey = (db:string) => db + ':observed-career:v1';

/** The tab hint contains no payload. The acknowledged in-memory row remains
 * stronger (exact bytes at equal revision) and is never replaced by the hint. */
export function rememberTabCareer(db:string, known:KnownCareer, storage=browserTabStorage): void {
  try { storage().setItem(tabCareerKey(db), JSON.stringify([known.save.identity,known.row.rev])); }
  catch { /* Storage may be blocked; the current mount still has its in-memory guard. */ }
}

function tabMarker(key:string, storage:TabStorage): TabMarker | 'invalid' | undefined {
  let raw: string | null;
  try { raw=storage().getItem(key); }
  catch { return undefined; }
  if (raw === null) return;
  if (raw.length > 128) return 'invalid';
  try {
    const value: unknown = JSON.parse(raw);
    if (Array.isArray(value) && value.length===2 && typeof value[0]==='string' && value[0].length>0 &&
        Number.isSafeInteger(value[1]) && value[1]>0) return {identity:value[0],revision:value[1]};
  } catch { /* Do not treat an unreadable present marker as a new tab. */ }
  return 'invalid';
}

/** Written when the player restores a career from a file. The other open tabs
 * then follow to that career instead of reporting a mismatch forever. */
const restoredKey = (db:string) => db + ':restored-career:v1';
export function rememberRestored(db:string, known:KnownCareer, tab=browserTabStorage, shared:TabStorage=() => localStorage): void {
  rememberTabCareer(db,known,tab);
  try { shared().setItem(restoredKey(db), JSON.stringify([known.save.identity,known.row.rev])); }
  catch { /* The other tabs keep their mismatch; this one has its marker. */ }
}

async function readBoundCareer(career:Pick<CandidateCareer,'readExisting'>, marker:TabMarker, row?:CareerRow): Promise<ReopenedCareer> {
  try {
    const current = await career.readExisting();
    if (!current) return { problem: 'unavailable' };
    if (current.save.identity !== marker.identity || current.row.rev < marker.revision ||
        (row && (current.row.careerId !== row.careerId || (current.row.rev === row.rev && current.row.payload !== row.payload))))
      return { problem: 'stale' };
    return { current };
  } catch { return { problem: 'unavailable' }; }
}

/** Recovery for an already observed career cannot use the create-if-absent
 * startup path, even if another operation discarded its writable snapshot. */
export function reopenKnownCareer(career:Pick<CandidateCareer,'readExisting'>, known:KnownCareer): Promise<ReopenedCareer> {
  return readBoundCareer(career, {identity:known.save.identity,revision:known.row.rev}, known.row);
}

/** Used only by the Stamina profile. A same-tab reload must not create a
 * replacement for an observed career. This is not backup or cross-tab recovery. */
export async function openTabCareer(career:Pick<CandidateCareer,'open' | 'readExisting'>, db:string,
  known?:KnownCareer, storage=browserTabStorage, shared:TabStorage=() => localStorage): Promise<ReopenedCareer> {
  const marker = known ? undefined : tabMarker(tabCareerKey(db),storage);
  if (marker === 'invalid') return {problem:'unavailable'};
  if (!known && !marker) return {current:await career.open()};
  const opened = known ? await reopenKnownCareer(career,known) : await readBoundCareer(career,marker!);
  if (!('problem' in opened) || opened.problem !== 'stale') return opened;
  const restored = tabMarker(restoredKey(db),shared);
  return restored && restored !== 'invalid' ? readBoundCareer(career,restored) : opened;
}
