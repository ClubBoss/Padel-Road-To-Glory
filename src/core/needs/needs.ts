/**
 * Temporary athlete readiness calculations (Energy, Fuel/Nutrition, Morale, Fatigue).
 * Permanent abilities and skills are strictly separated and never decay here.
 */

import type { ReadinessState } from '../types';

export function clampReadinessValue(val: number): number {
  if (!Number.isFinite(val)) return 0;
  return Math.max(0, Math.min(100, Math.round(val)));
}

export function createInitialReadiness(): ReadinessState {
  return {
    energy: 86,
    nutrition: 82,
    morale: 76,
    fatigue: 12,
  };
}

export function applyReadinessDelta(
  current: ReadinessState,
  delta: Partial<ReadinessState>,
): ReadinessState {
  return {
    energy: clampReadinessValue(current.energy + (delta.energy ?? 0)),
    nutrition: clampReadinessValue(current.nutrition + (delta.nutrition ?? 0)),
    morale: clampReadinessValue(current.morale + (delta.morale ?? 0)),
    fatigue: clampReadinessValue(current.fatigue + (delta.fatigue ?? 0)),
  };
}

export function getReadinessStatus(readiness: ReadinessState): 'ready' | 'steady' | 'strained' {
  if (readiness.energy < 24 || readiness.nutrition < 22 || readiness.fatigue >= 68) {
    return 'strained';
  }
  if (readiness.energy >= 60 && readiness.nutrition >= 55 && readiness.fatigue <= 35) {
    return 'ready';
  }
  return 'steady';
}

export function getReadinessEfficiencyMultiplier(readiness: ReadinessState): number {
  let mult = 1;
  if (readiness.fatigue >= 65) mult -= 0.15;
  else if (readiness.fatigue <= 25 && readiness.morale >= 70) mult += 0.08;
  if (readiness.nutrition < 25) mult -= 0.1;
  return Math.max(0.75, Math.min(1.15, Number(mult.toFixed(2))));
}
