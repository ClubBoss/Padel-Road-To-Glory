import type { CareerRow } from './authority';
import type { CandidateCareer, CandidateSnapshot } from './candidateCareer';

export type KnownCareer = Readonly<{ row: CareerRow; save: Readonly<{ identity: string }> }>;
type ReopenedCareer = { current: CandidateSnapshot } | { problem: 'stale' | 'unavailable' };

/** Recovery for an already observed career cannot use the create-if-absent
 * startup path, even if another operation discarded its writable snapshot. */
export async function reopenKnownCareer(career: Pick<CandidateCareer, 'readExisting'>, known: KnownCareer): Promise<ReopenedCareer> {
  try {
    const current = await career.readExisting();
    if (!current) return { problem: 'unavailable' };
    if (current.save.identity !== known.save.identity || current.row.careerId !== known.row.careerId ||
        current.row.rev < known.row.rev || (current.row.rev === known.row.rev && current.row.payload !== known.row.payload))
      return { problem: 'stale' };
    return { current };
  } catch { return { problem: 'unavailable' }; }
}
