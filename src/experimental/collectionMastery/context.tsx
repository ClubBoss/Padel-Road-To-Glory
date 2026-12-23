import { createContext, useContext, type ReactNode } from 'react';
import { rankedCupResult, type RankedCupV1 } from '../longTerm/rankedCup';

/**
 * Collection Mastery TEST: the genuinely earned record of the career, read from SigmaDot's signed ranked league and
 * knockout Cups. Only events the player actually won on court count: a Cup title is a championship in which the player
 * won both of their own legs; a final is a Cup where the player won their own semi-final.
 */
export type CupTier = 'open' | 'regional' | 'national' | 'world';
export const CUP_TIERS: readonly CupTier[] = ['open', 'regional', 'national', 'world'];
export type EarnedRecord = Readonly<{ cups: Record<CupTier, number>; finals: number; played: number; bestCup?: CupTier }>;
export function earnedRecord(identity: string, cup: RankedCupV1 | undefined): EarnedRecord {
  const cups: Record<CupTier, number> = { open: 0, regional: 0, national: 0, world: 0 };
  let finals = 0;
  if (cup?.identity === identity) cup.completed.forEach((event, cycle) => {
    const r = rankedCupResult(identity, event, cycle);
    if (r.placement !== 'semifinal') finals++;
    if (r.placement === 'champion') cups[(event.tier ?? 'open') as CupTier]++;
  });
  const bestCup = [...CUP_TIERS].reverse().find(tier => cups[tier] > 0);
  return { cups, finals, played: cup?.identity === identity ? cup.completed.length : 0, ...(bestCup ? { bestCup } : {}) };
}

export type CollectionMasteryView = Readonly<{ variant: 1 | 2; identity?: string; record: EarnedRecord }>;
const Ctx = createContext<CollectionMasteryView | undefined>(undefined);
export const CollectionMasteryProvider = ({ value, children }: { value: CollectionMasteryView | undefined; children: ReactNode }) => <Ctx.Provider value={value}>{children}</Ctx.Provider>;
export const useCollectionMastery = () => useContext(Ctx);
