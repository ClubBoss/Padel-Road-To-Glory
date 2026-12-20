import type { CareerRow } from './authority';
import type { CandidateCareer, CandidateSnapshot } from './candidateCareer';
import type { KnownCareer } from './reopenKnownCareer';

export type CourtReturnOwner = Readonly<{ row: CareerRow; identity: string; reservation: number }>;

type CourtReturn = { current: CandidateSnapshot; reward: boolean } | { problem: 'stale' | 'unavailable' };

/** Leaving an already opened court must not adopt another career or pick a
 * replacement set. A newer verified snapshot of this same set is allowed. */
export async function readCourtReturn(career: Pick<CandidateCareer, 'readExisting'>,
  owner: CourtReturnOwner, acknowledged?: KnownCareer): Promise<CourtReturn> {
  try {
    const current = await career.readExisting();
    if (!current) return { problem: 'unavailable' };
    const anchor = acknowledged?.save.identity === owner.identity && acknowledged.row.careerId === owner.row.careerId
      && acknowledged.row.rev >= owner.row.rev ? acknowledged.row : owner.row;
    const { save, row } = current;
    if (save.identity !== owner.identity || row.careerId !== owner.row.careerId || row.rev < anchor.rev
      || (row.rev === anchor.rev && row.payload !== anchor.payload)) return { problem: 'stale' };
    if (save.delta.draft && save.reservation === owner.reservation) return { current, reward: false };
    const receipt = save.result?.source === 'live' ? save.result.receipt : undefined;
    if (!save.delta.draft && receipt?.identity === owner.identity && receipt.reservation === owner.reservation)
      return { current, reward: true };
    return { problem: 'stale' };
  } catch { return { problem: 'unavailable' }; }
}
