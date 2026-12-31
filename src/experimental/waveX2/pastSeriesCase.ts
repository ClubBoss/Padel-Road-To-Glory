import { masteryChest, masteryChestCash } from '../bplus/equipmentMastery';
import { ARCHIVE_TIERS, archivePrice, archivePurchaseAllowed, archiveTier, buyArchiveCase, type ArchiveTier } from '../bplus/archive';
import type { DeltaState } from '../w19/deltaEngine';

const sport = { kind: 'sport' } as const;
export type PastSeriesQuote = Readonly<{
  career: number;
  frontier: number;
  matchSeq: number;
  revision: number;
  priorCases: number;
  balanceHalf: number;
  tier: ArchiveTier;
  cost: number;
}>;

export function pastSeriesCaseEnabled(path: string, search: string) {
  const query = new URLSearchParams(search);
  const flags = query.getAll('pastSeriesCase');
  return path === '/playtest' && flags.length === 1 && flags[0] === '1' &&
    !['offline','localoffline','proof','entry','savekey'].some(key => query.has(key));
}

export function pastSeriesCaseQuote(state: DeltaState, tier: ArchiveTier): PastSeriesQuote | undefined {
  const archive = state.archive;
  if (!archive || archive.rarityPoolV1 || archive.mode !== 'sport-stable' || state.tour?.active ||
      !Number.isSafeInteger(archive.revision) || archive.revision >= Number.MAX_SAFE_INTEGER ||
      !ARCHIVE_TIERS.includes(tier) || tier >= archiveTier(state.cleared) ||
      !archivePurchaseAllowed(state,tier,sport,archive.revision)) return;
  return {
    career:state.athlete.createdAtMs, frontier:state.cleared, matchSeq:state.matchSeq, revision:archive.revision,
    priorCases:archive.cases.length, balanceHalf:archive.ppHalf, tier, cost:archivePrice(tier,sport),
  };
}

export function isCurrentPastSeriesQuote(state: DeltaState, expected: PastSeriesQuote) {
  const fresh = pastSeriesCaseQuote(state,expected.tier);
  return Boolean(fresh && fresh.career === expected.career && fresh.frontier === expected.frontier &&
    fresh.matchSeq === expected.matchSeq && fresh.revision === expected.revision &&
    fresh.priorCases === expected.priorCases && fresh.balanceHalf === expected.balanceHalf && fresh.cost === expected.cost);
}

/** Apply through the existing compare-and-commit career transaction, never from presentation storage. */
export function applyPastSeriesCase(state: DeltaState, expected: PastSeriesQuote): DeltaState {
  return isCurrentPastSeriesQuote(state,expected) ? buyArchiveCase(state,expected.tier,sport,expected.revision) : state;
}

export function readPastSeriesReceipt(state: DeltaState | undefined, expected: PastSeriesQuote) {
  const archive = state?.archive;
  if (!state || state.athlete.createdAtMs !== expected.career || !archive ||
      archive.revision <= expected.revision) return;
  const receipt = archive.cases[expected.priorCases];
  const pilot=archive.equipmentMastery===1;
  const price=2*expected.cost;
  const validPaid=pilot && receipt?.masteryChest ? receipt.masteryChest.version===1 &&
    receipt.masteryChest.pricePpHalf===price && receipt.cashCents===masteryChestCash(expected.tier) &&
    [0,masteryChest(expected.tier,false,0).bonusPpHalf].includes(receipt.masteryChest.bonusPpHalf) &&
    receipt.ppHalf===receipt.masteryChest.bonusPpHalf-price
    : !pilot && !receipt?.masteryChest && receipt?.ppHalf===-price;
  if (receipt?.kind !== 'sport' || receipt.tier !== expected.tier || receipt.seq !== expected.matchSeq ||
      !validPaid || receipt.draws.length !== 1 ||
      (archive.revision === expected.revision + 1 && archive.ppHalf !== expected.balanceHalf + receipt.ppHalf)) return;
  return receipt;
}

export function latestPastSeriesReceipt(state: DeltaState, tier: ArchiveTier) {
  if (tier >= archiveTier(state.cleared)) return;
  const cases = state.archive?.cases;
  for (let i = (cases?.length ?? 0) - 1; i >= 0; i--) {
    const receipt = cases?.[i];
    if (!receipt || (receipt.kind === 'earned'||receipt.kind==='commission')) continue;
    return receipt.kind === 'sport' && receipt.tier === tier ? receipt : undefined;
  }
}
