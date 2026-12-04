import type { AthleteState, PrimaryAxes } from '../types';
import { OVERHEAD_PERK_ID, LOB_PERK_ID, COUNTER_PERK_ID, RETURN_PERK_ID } from './techniquePractice';

const clamp = (n:number, min:number, max:number) => Math.max(min, Math.min(max,n));

/** Still a contextual point model, not a physical stroke simulation. */
export function techniqueAdvantage(perkId: string, mastery: number, rivals: Readonly<PrimaryAxes>, fatigue: number): number {
  const rank = clamp(mastery,1,5);
  const base = 0.65 + rank * 0.1;
  if (perkId === OVERHEAD_PERK_ID) {
    return base * clamp(1.15 - rivals.agility * 0.035 - fatigue * 0.12, 0.35, 1.1);
  }
  if (perkId === LOB_PERK_ID) {
    return base * clamp(1.18 - rivals.power * 0.035, 0.4, 1.1);
  }
  if (perkId === COUNTER_PERK_ID) return base * clamp(1.18-rivals.control*0.035-fatigue*0.10,0.35,1.1);
  if (perkId === RETURN_PERK_ID) return base * clamp(1.20-rivals.power*0.04,0.4,1.1);
  return base;
}

export const RECOVERY_RESET = {
  id: 'recovery_reset',
  name: 'Recovery & Reset',
  perks: ['perk_glass_retriever', LOB_PERK_ID],
  description: 'When Precision Lob activates with coordinated lob coverage, Double-Glass Rescue adds a small extra point advantage.',
} as const;

export function recoveryResetEquipped(state: AthleteState): boolean {
  return RECOVERY_RESET.perks.every(id => state.loadout.equippedPerkIds.includes(id)
    && (state.perkMastery[id]?.level ?? 0) >= 1);
}

/** A contextual pairing, not a claim that two specific strokes occurred in the rendered rally. */
export function recoveryResetAdvantage(state: AthleteState, activatedPerkId: string, coordination: string | undefined,
  rivals: Readonly<PrimaryAxes>): number {
  if (activatedPerkId !== LOB_PERK_ID || coordination !== 'lob_reset' || !recoveryResetEquipped(state)) return 0;
  return 0.3 * clamp(1.15 - rivals.power * 0.04, 0.4, 1);
}
