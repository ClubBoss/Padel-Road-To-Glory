import {smoothCount,smoothBlockSize,smoothRemainder} from '../economyPilot/comparableEconomy';
import { ARCHIVE_TIERS, archivePrice, archivePurchaseAllowed, archiveTarget, archiveTier, type ArchiveSlot } from '../bplus/archive';
import { archiveSetProgress } from '../bplus/presentation';
import type { DeltaState } from '../w19/deltaEngine';

/**
 * Read-only projection of the sport-stable PP counter (archive.recordSets): every 8 counted
 * sets pay floor(half-units / 2) PP, where each counted set adds its tier in half-units.
 * nextBlockPP assumes the remaining sets of this block are played at the current tier.
 */
export function ppSetProgress(s: DeltaState) {
  const p = s.archive;
  if (p?.mode !== 'sport-stable' || p.eligibleSets === undefined || (p.comparableEconomyV1?.v??0)>=2) return undefined;
  const tier = archiveTier(s.cleared);
  if(p.comparableEconomyV1){
    const counted=smoothCount(p.comparableEconomyV1.receipts),blockSize=smoothBlockSize(counted),remainder=smoothRemainder(counted),toGo=blockSize-remainder;
    const nextBlockPP=Math.floor((p.comparableEconomyV1.carryQuarter+toGo*tier*(blockSize===8?2:1))/4);
    return {counted,remainder,toGo,nextBlockPP,tier,blockSize,sportCost:archivePrice(tier,{kind:'sport'},p)};
  }

  const remainder = p.eligibleSets % 8;
  const nextBlockPP = Math.floor((p.carryHalf + (8 - remainder) * tier) / 2);
  return { counted: p.eligibleSets, remainder, toGo: 8 - remainder, nextBlockPP, tier, sportCost: archivePrice(tier, { kind: 'sport' },p) };
}

export type FocusBlock = 'mode' | 'owned' | 'pp' | 'draft' | undefined;
/** Why Focus cannot be bought right now; mirrors archivePurchaseAllowed without enabling anything. */
export function focusBlock(s: DeltaState, slot: ArchiveSlot): FocusBlock {
  const p = s.archive;
  if (!p) return 'mode';
  if (p.mode !== 'focus') return 'mode';
  const tier = archiveTier(s.cleared);
  if (p.owned.includes(archiveTarget(tier, slot))) return 'owned';
  if (s.draft) return 'draft';
  if (p.ppHalf < 2 * archivePrice(tier, { kind: 'focus', slot })) return 'pp';
  return undefined;
}

export type SetOutcome = { kind: 'counted'; remainder: number; awarded: number; blockSize?:number } | { kind: 'practice' | 'shutout' };
/** How the set just settled moved the PP counter, from the validated eligibility history. */
export function setOutcome(s: DeltaState): SetOutcome | undefined {
  const progress = archiveSetProgress(s);
  if (!progress) return undefined;
  if (progress.advanced) return { kind: 'counted', remainder: progress.remainder, awarded: progress.awarded,...('blockSize' in progress?{blockSize:progress.blockSize}:{}) };
  return { kind: s.last?.archiveReward === 'shutout'||s.archive?.comparableEconomyV1?.receipts.at(-1)?.gamesFor===0&&s.archive.economyPilotHistory?.wins.at(-1)==='0'&&s.archive.comparableEconomyV1.receipts.at(-1)?.format==='set' ? 'shutout' : 'practice' };
}

/** Reopened results lack the transient balance delta. Both persisted credits are independent. */
export function resultPpGain(delta: number | undefined, casePpHalf: number | undefined, outcome: SetOutcome | undefined): number {
  return delta ?? ((casePpHalf ?? 0) / 2 + (outcome?.kind === 'counted' ? outcome.awarded : 0));
}


/** A currently affordable Sport case would consume a funded reserve for the next locked tier. */
export function sportCaseReserve(s: DeltaState) {
  const archive = s.archive;
  const tier = archiveTier(s.cleared);
  const nextTier = ARCHIVE_TIERS.find(candidate => candidate > tier);
  const sport = { kind: 'sport' } as const;
  if (!archive || archive.rarityPoolV1 || nextTier === undefined || !archivePurchaseAllowed(s, tier, sport, archive.revision)) return undefined;
  const nextCost = archivePrice(nextTier, sport);
  const afterHalf = archive.ppHalf - 2 * archivePrice(tier, sport);
  if (archive.ppHalf < 2 * nextCost || afterHalf >= 2 * nextCost) return undefined;
  return { nextTier, nextCost, afterPP: afterHalf / 2 };
}
