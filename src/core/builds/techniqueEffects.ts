import type { PrimaryAxes } from '../types';
import { OVERHEAD_PERK_ID, LOB_PERK_ID } from './techniquePractice';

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
  return base;
}
