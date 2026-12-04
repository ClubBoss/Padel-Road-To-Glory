import {
  ACTIVITIES_CATALOG,
  BACKGROUNDS_CATALOG,
  CHAPTER_1_GOALS,
  EQUIPMENT_CATALOG,
  PARTNERS_CATALOG,
  PERKS_CATALOG,
} from '../catalogs/gameCatalog';
import type { EquipmentSlotId } from '../../core/types';

export interface CatalogValidationResult {
  valid: boolean;
  errors: string[];
}

export function validateGameCatalog(): CatalogValidationResult {
  const errors: string[] = [];

  // 1. Validate Backgrounds
  for (const bg of Object.values(BACKGROUNDS_CATALOG)) {
    if (!Number.isInteger(bg.startingCashCents) || bg.startingCashCents < 0) {
      errors.push(`Background ${bg.id} has invalid startingCashCents`);
    }
    if (!PERKS_CATALOG[bg.startingPerkId]) {
      errors.push(`Background ${bg.id} references unknown startingPerkId ${bg.startingPerkId}`);
    }
    if (!EQUIPMENT_CATALOG[bg.startingRacketId]) {
      errors.push(`Background ${bg.id} references unknown startingRacketId ${bg.startingRacketId}`);
    }
  }

  // 2. Validate Activities & Guaranteed $0 Safe Loops
  let hasFreeRest = false;
  let hasFreeFood = false;
  let hasFreeWork = false;
  let hasFreeTraining = false;

  for (const act of Object.values(ACTIVITIES_CATALOG)) {
    if (act.durationSec <= 0 || !Number.isInteger(act.discreteUnits) || act.discreteUnits < 1) {
      errors.push(`Activity ${act.id} has invalid durationSec or discreteUnits`);
    }
    if (!Number.isInteger(act.costCents) || act.costCents < 0) {
      errors.push(`Activity ${act.id} has invalid costCents`);
    }
    if (!Number.isInteger(act.basePayCents) || act.basePayCents < 0) {
      errors.push(`Activity ${act.id} has invalid basePayCents`);
    }
    if (act.category === 'rest' && act.costCents === 0 && act.minEnergyRequired === 0) {
      hasFreeRest = true;
    }
    if (act.category === 'food' && act.costCents === 0 && act.minEnergyRequired === 0) {
      hasFreeFood = true;
    }
    if (act.category === 'work' && act.costCents === 0 && act.basePayCents > 0) {
      hasFreeWork = true;
    }
    if (act.category === 'training' && act.costCents === 0) {
      hasFreeTraining = true;
    }
  }

  if (!hasFreeRest) errors.push('Catalog missing $0 safe rest activity');
  if (!hasFreeFood) errors.push('Catalog missing $0 safe food activity');
  if (!hasFreeWork) errors.push('Catalog missing $0 safe work activity');
  if (!hasFreeTraining) errors.push('Catalog missing $0 safe training activity');

  // 3. Validate Equipment & Racket Trade-offs
  const requiredSlots: EquipmentSlotId[] = ['racket', 'bed', 'training_gear', 'desk', 'decor'];
  for (const slot of requiredSlots) {
    const hasStarter = Object.values(EQUIPMENT_CATALOG).some(
      (i) => i.slot === slot && i.tier === 1 && i.priceCents === 0,
    );
    if (!hasStarter) {
      errors.push(`Equipment slot ${slot} missing $0 Tier 1 starter item`);
    }
  }

  const rackets = Object.values(EQUIPMENT_CATALOG).filter((i) => i.slot === 'racket');
  if (rackets.length < 4) {
    errors.push(`Expected at least 4 rackets (Starter + 3 archetypes), found ${rackets.length}`);
  }
  for (const item of Object.values(EQUIPMENT_CATALOG)) {
    if (!Number.isInteger(item.priceCents) || item.priceCents < 0) {
      errors.push(`Equipment ${item.id} has invalid priceCents`);
    }
    if (item.deliveryDurationSec < 0 || item.dispatchWindowSec < 0) {
      errors.push(`Equipment ${item.id} has negative delivery timing`);
    }
    if (item.dispatchWindowSec > item.deliveryDurationSec) {
      errors.push(`Equipment ${item.id} dispatchWindowSec exceeds deliveryDurationSec`);
    }
    if (item.slot === 'racket' && !item.racketSpecs) {
      errors.push(`Racket ${item.id} is missing racketSpecs trade-off profile`);
    }
  }

  // 4. Validate Partners (minimum 3 distinct candidate partners)
  const partners = Object.values(PARTNERS_CATALOG);
  if (partners.length < 3) {
    errors.push(`Expected at least 3 candidate partners, found ${partners.length}`);
  }
  for (const partner of partners) {
    if (partner.axes.power <= 0 || partner.axes.agility <= 0 || partner.axes.control <= 0) {
      errors.push(`Partner ${partner.id} has non-positive primary axes`);
    }
    if (partner.strengths.length === 0 || partner.weaknesses.length === 0) {
      errors.push(`Partner ${partner.id} must define both strengths and weaknesses`);
    }
  }

  // 5. Validate Perks & Goals
  for (const perk of Object.values(PERKS_CATALOG)) {
    if (perk.capacityCost <= 0 || perk.cooldownPoints <= 0) {
      errors.push(`Perk ${perk.id} has invalid capacityCost or cooldownPoints`);
    }
    if (!perk.tradeoffSummary.trim() || !perk.counterplay.trim()) {
      errors.push(`Perk ${perk.id} must include tradeoffSummary and counterplay`);
    }
  }

  if (CHAPTER_1_GOALS.length < 4) {
    errors.push('Chapter 1 goals catalog is unexpectedly short');
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}
