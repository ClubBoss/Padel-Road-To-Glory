/**
 * Exact, truthful equipment modifier aggregation and before/after upgrade preview math.
 * Covers both racket trade-off profiles (NO universal power score) and home room upgrades.
 */

import { EQUIPMENT_CATALOG } from '../../content/catalogs/gameCatalog';
import { canOrderEquipment, hasActiveDeliveryForItem } from '../delivery/delivery';
import { getDiscretionaryCashCents } from '../economy/ledger';
import type { AthleteState, EquipmentItemDef, EquipmentSlotId } from '../types';

export interface AggregateEquipmentEffects {
  restRecoveryBonusPct: number;
  trainingXpBonusPct: number;
  workPayBonusPct: number;
  fatigueReliefBonus: number;
  moraleRecoveryBonus: number;
}

export interface EquipmentPreviewLine {
  label: string;
  currentDisplay: string;
  nextDisplay: string;
  deltaDisplay: string;
  isTradeoffNegative?: boolean;
}

export interface NextImprovementPreview {
  item: EquipmentItemDef;
  installedCurrentItem: EquipmentItemDef | null;
  priceCents: number;
  spendableCashCents: number;
  shortfallCents: number;
  progressPct: number;
  canOrderNow: boolean;
  blockedReason?: string;
  effectLines: EquipmentPreviewLine[];
  tradeoffNote?: string;
  sharedVisualNote?: string;
}

export function getEquipmentAggregateEffects(
  equippedItems: Record<EquipmentSlotId, string>,
): AggregateEquipmentEffects {
  const out: AggregateEquipmentEffects = {
    restRecoveryBonusPct: 0,
    trainingXpBonusPct: 0,
    workPayBonusPct: 0,
    fatigueReliefBonus: 0,
    moraleRecoveryBonus: 0,
  };

  for (const itemId of Object.values(equippedItems)) {
    const item = EQUIPMENT_CATALOG[itemId];
    if (!item) continue;
    out.restRecoveryBonusPct += item.modifiers.restRecoveryBonusPct ?? 0;
    out.trainingXpBonusPct += item.modifiers.trainingXpBonusPct ?? 0;
    out.workPayBonusPct += item.modifiers.workPayBonusPct ?? 0;
    out.fatigueReliefBonus += item.modifiers.fatigueReliefBonus ?? 0;
    out.moraleRecoveryBonus += item.modifiers.moraleRecoveryBonus ?? 0;
  }

  return out;
}

function fmtSigned(val: number, suffix = ''): string {
  if (val > 0) return `+${val}${suffix}`;
  return `${val}${suffix}`;
}

/**
 * Computes exact engine-driven before/after diff lines if `candidateItemId` were equipped.
 */
export function previewEquipmentInstall(
  state: AthleteState,
  candidateItemId: string,
): EquipmentPreviewLine[] {
  const candidate = EQUIPMENT_CATALOG[candidateItemId];
  if (!candidate) return [];

  const lines: EquipmentPreviewLine[] = [];

  // 1. Racket trade-off specs comparison (Power, Control, Maneuverability, Comfort, Fatigue)
  if (candidate.slot === 'racket' && candidate.racketSpecs) {
    const currentRacket = EQUIPMENT_CATALOG[state.equippedItems.racket];
    const cur = currentRacket?.racketSpecs;
    const nxt = candidate.racketSpecs;
    if (cur) {
      const pairs: {
        label: string;
        c: number;
        n: number;
        invertPositive?: boolean;
      }[] = [
        { label: 'Power feel', c: cur.powerMod, n: nxt.powerMod },
        { label: 'Control feel', c: cur.controlMod, n: nxt.controlMod },
        { label: 'Maneuverability', c: cur.maneuverabilityMod, n: nxt.maneuverabilityMod },
        { label: 'Arm comfort', c: cur.comfortMod, n: nxt.comfortMod },
        {
          label: 'Match arm load',
          c: cur.fatiguePerMatchMod,
          n: nxt.fatiguePerMatchMod,
          invertPositive: true,
        },
      ];
      for (const p of pairs) {
        const diff = p.n - p.c;
        if (diff === 0) continue;
        const isNegative = p.invertPositive ? diff > 0 : diff < 0;
        lines.push({
          label: p.label,
          currentDisplay: fmtSigned(p.c),
          nextDisplay: fmtSigned(p.n),
          deltaDisplay: fmtSigned(diff),
          isTradeoffNegative: isNegative,
        });
      }
    }
  }

  const currentReviewXp = EQUIPMENT_CATALOG[state.equippedItems[candidate.slot]]?.modifiers.coachingReviewXp ?? 0;
  const candidateReviewXp = candidate.modifiers.coachingReviewXp ?? 0;
  if (currentReviewXp !== candidateReviewXp) {
    const delta = candidateReviewXp - currentReviewXp;
    lines.push({ label: 'XP per coaching review', currentDisplay: fmtSigned(currentReviewXp),
      nextDisplay: fmtSigned(candidateReviewXp), deltaDisplay: fmtSigned(delta), isTradeoffNegative: delta < 0 });
  }

  // 2. Room & Career modifier deltas
  const before = getEquipmentAggregateEffects(state.equippedItems);
  const after = getEquipmentAggregateEffects({
    ...state.equippedItems,
    [candidate.slot]: candidate.id,
  });

  if (after.trainingXpBonusPct !== before.trainingXpBonusPct) {
    const d = after.trainingXpBonusPct - before.trainingXpBonusPct;
    lines.push({
      label: 'Training XP bonus',
      currentDisplay: `+${before.trainingXpBonusPct}%`,
      nextDisplay: `+${after.trainingXpBonusPct}%`,
      deltaDisplay: fmtSigned(d, '%'),
      isTradeoffNegative: d < 0,
    });
  }
  if (after.restRecoveryBonusPct !== before.restRecoveryBonusPct) {
    const d = after.restRecoveryBonusPct - before.restRecoveryBonusPct;
    lines.push({
      label: 'Rest Energy recovery',
      currentDisplay: `+${before.restRecoveryBonusPct}%`,
      nextDisplay: `+${after.restRecoveryBonusPct}%`,
      deltaDisplay: fmtSigned(d, '%'),
      isTradeoffNegative: d < 0,
    });
  }
  if (after.fatigueReliefBonus !== before.fatigueReliefBonus) {
    const d = after.fatigueReliefBonus - before.fatigueReliefBonus;
    lines.push({
      label: 'Extra Fatigue relief',
      currentDisplay: `-${before.fatigueReliefBonus}`,
      nextDisplay: `-${after.fatigueReliefBonus}`,
      deltaDisplay: d > 0 ? `-${d} fatigue` : `+${Math.abs(d)} fatigue`,
      isTradeoffNegative: d < 0,
    });
  }
  if (after.workPayBonusPct !== before.workPayBonusPct) {
    const d = after.workPayBonusPct - before.workPayBonusPct;
    lines.push({
      label: 'Shift Wage bonus',
      currentDisplay: `+${before.workPayBonusPct}%`,
      nextDisplay: `+${after.workPayBonusPct}%`,
      deltaDisplay: fmtSigned(d, '%'),
      isTradeoffNegative: d < 0,
    });
  }
  if (after.moraleRecoveryBonus !== before.moraleRecoveryBonus) {
    const d = after.moraleRecoveryBonus - before.moraleRecoveryBonus;
    lines.push({
      label: 'Morale recovery',
      currentDisplay: `+${before.moraleRecoveryBonus}`,
      nextDisplay: `+${after.moraleRecoveryBonus}`,
      deltaDisplay: fmtSigned(d),
      isTradeoffNegative: d < 0,
    });
  }

  return lines;
}

/**
 * Recommends the next affordable or closest meaningful upgrade (preferring an affordable
 * home/racket upgrade, never suggesting already owned or in-transit items).
 */
export function getNextImprovementPreview(state: AthleteState): NextImprovementPreview | null {
  const candidates = Object.values(EQUIPMENT_CATALOG)
    .filter(
      (item) =>
        item.tier >= 2 &&
        !state.ownedItemIds.includes(item.id) &&
        !hasActiveDeliveryForItem(state, item.id),
    )
    .sort((a, b) => a.priceCents - b.priceCents);

  if (candidates.length === 0) return null;

  // Prefer the athlete's first specialized racket once they have a basic home kit, or cheapest first
  const spendable = getDiscretionaryCashCents(state.economy);
  const chosen =
    candidates.find((c) => canOrderEquipment(state, c.id).allowed) ?? candidates[0]!;

  const check = canOrderEquipment(state, chosen.id);
  const installedCurrentItem = EQUIPMENT_CATALOG[state.equippedItems[chosen.slot]] ?? null;
  const shortfallCents = Math.max(0, chosen.priceCents - spendable);
  const progressPct =
    chosen.priceCents <= 0 ? 100 : Math.min(100, Math.round((spendable / chosen.priceCents) * 100));

  return {
    item: chosen,
    installedCurrentItem,
    priceCents: chosen.priceCents,
    spendableCashCents: spendable,
    shortfallCents,
    progressPct,
    canOrderNow: check.allowed,
    blockedReason: check.reason,
    effectLines: previewEquipmentInstall(state, chosen.id),
    tradeoffNote: chosen.racketSpecs?.tradeoffSummary,
    sharedVisualNote: chosen.sharedVisualNote,
  };
}
