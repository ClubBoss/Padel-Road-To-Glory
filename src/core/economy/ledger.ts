/**
 * Integer-cents financial ledger for Padel: Road to Glory.
 * Guarantees nonnegative cash, safe integer bounds, invariant-preserving arithmetic,
 * provable refunds, and idempotent transaction IDs.
 *
 * Versioning policy (Atlas §47.380):
 * - Legacy saves (`ledgerVersion` absent or 1) keep exact `LEGACY_LEDGER_CAP_CENTS` ($9,999,999.99)
 *   so flag-off routes and existing saves remain untouched.
 * - Expanded v2 saves (`ledgerVersion === 2`) use `MAX_TECHNICAL_LEDGER_CENTS` (9e15 cents = $90T),
 *   leaving exact 7,199,254,740,991 cents below Number.MAX_SAFE_INTEGER.
 * - Preflight overflow checks always execute BEFORE addition or multiplication.
 * - No arbitrary gameplay transaction cap is imposed.
 */

import type { EconomyLedger, IncRefundAuthority, LegacyLedgerProvenance } from '../types';

/** Immutable historical v1 ceiling (~$9.99M in integer cents). Preserved for flag-off and legacy validation. */
export const LEGACY_LEDGER_CAP_CENTS = 9_999_999_99;
/** Backwards-compatible alias for the legacy v1 ceiling. */
export const MAX_SAFE_LEDGER_CENTS = LEGACY_LEDGER_CAP_CENTS;
/** Technical safe integer-cents envelope for v2 ledgers ($90T; 7,199,254,740,991 cents below MAX_SAFE_INTEGER). */
export const MAX_TECHNICAL_LEDGER_CENTS = 9_000_000_000_000_000;

export const MS_PER_HOUR = 3_600_000;

export function isExpandedLedger(ledger: Pick<EconomyLedger, 'ledgerVersion'>): boolean {
  return ledger.ledgerVersion === 2;
}

export function ledgerCapFor(ledger: Pick<EconomyLedger, 'ledgerVersion'>): number {
  return isExpandedLedger(ledger) ? MAX_TECHNICAL_LEDGER_CENTS : LEGACY_LEDGER_CAP_CENTS;
}

export function isSafeNonNegativeInt(value: unknown, max = MAX_TECHNICAL_LEDGER_CENTS): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 && value <= max;
}

/** Preflight-safe addition: checks headroom BEFORE adding so `a + b` can never exceed safe integers. */
export function safeAddCents(a: number, b: number, maxCents = MAX_TECHNICAL_LEDGER_CENTS): number | null {
  if (!isSafeNonNegativeInt(a, maxCents) || !isSafeNonNegativeInt(b, maxCents)) return null;
  if (b > maxCents - a) return null;
  return a + b;
}

/** Preflight-safe multiplication: checks quotient BEFORE multiplying so `a * b` can never overflow. */
export function safeMulCents(a: number, b: number, maxCents = MAX_TECHNICAL_LEDGER_CENTS): number | null {
  if (!isSafeNonNegativeInt(a, maxCents) || !isSafeNonNegativeInt(b, maxCents)) return null;
  if (a === 0 || b === 0) return 0;
  if (a > Math.floor(maxCents / b)) return null;
  return a * b;
}

/**
 * Exact integer accrual of `rateCentsH` over `elapsedMs` carrying sub-cent `remainder` (cent-ms).
 * Uses exact BigInt intermediate arithmetic and validates conversion back to safe JS integers.
 */
export function accrueExactCents(
  rateCentsH: number,
  elapsedMs: number,
  remainder: number,
  maxGained = MAX_TECHNICAL_LEDGER_CENTS,
): { gained: number; remainder: number } {
  if (
    !Number.isSafeInteger(rateCentsH) ||
    !Number.isSafeInteger(elapsedMs) ||
    !Number.isSafeInteger(remainder) ||
    !Number.isSafeInteger(maxGained) ||
    rateCentsH < 0 ||
    elapsedMs < 0 ||
    remainder < 0 ||
    remainder >= MS_PER_HOUR ||
    maxGained < 0
  ) {
    throw new Error(`Invalid accrual inputs: rate=${rateCentsH}, ms=${elapsedMs}, rem=${remainder}, max=${maxGained}`);
  }
  if (rateCentsH === 0 || elapsedMs === 0) {
    return { gained: 0, remainder };
  }
  const total = BigInt(rateCentsH) * BigInt(elapsedMs) + BigInt(remainder);
  const gainedBig = total / BigInt(MS_PER_HOUR);
  const remBig = total % BigInt(MS_PER_HOUR);
  const maxBig = BigInt(maxGained);
  if (gainedBig >= maxBig) {
    return { gained: maxGained, remainder: gainedBig > maxBig ? 0 : Number(remBig) };
  }
  const gained = Number(gainedBig);
  const nextRem = Number(remBig);
  if (!Number.isSafeInteger(gained) || !Number.isSafeInteger(nextRem)) {
    throw new Error('Accrual conversion exceeded safe integer bounds');
  }
  return { gained, remainder: nextRem };
}

/** Exact remaining credit headroom that preserves both `cashCents <= cap` and `lifetimeEarnedCents <= cap`. */
export function ledgerCreditHeadroom(
  ledger: Pick<EconomyLedger, 'cashCents' | 'lifetimeEarnedCents' | 'ledgerVersion'>,
): number {
  const cap = ledgerCapFor(ledger);
  const earnedRoom = Math.max(0, cap - ledger.lifetimeEarnedCents);
  const cashRoom = Math.max(0, cap - ledger.cashCents);
  return Math.min(earnedRoom, cashRoom);
}

/** Exact remaining spendable headroom that preserves both `cashCents >= 0` and `lifetimeSpentCents <= cap`. */
export function ledgerSpendHeadroom(
  ledger: Pick<EconomyLedger, 'cashCents' | 'lifetimeSpentCents' | 'ledgerVersion'>,
): number {
  const cap = ledgerCapFor(ledger);
  return Math.max(0, Math.min(ledger.cashCents, cap - ledger.lifetimeSpentCents));
}

export function createInitialLedger(startingCashCents: number, ledgerVersion?: 1 | 2): EconomyLedger {
  const cap = ledgerVersion === 2 ? MAX_TECHNICAL_LEDGER_CENTS : LEGACY_LEDGER_CAP_CENTS;
  const safeStart = assertValidCents(startingCashCents, 'startingCashCents', cap);
  return {
    cashCents: safeStart,
    committedCents: 0,
    protectedLivingCents: 0,
    lifetimeEarnedCents: safeStart,
    lifetimeSpentCents: 0,
    processedTxIds: [],
    ...(ledgerVersion === 2 ? { ledgerVersion: 2 } : {}),
  };
}

export function assertValidCents(
  amount: number,
  label = 'amount',
  maxCents = LEGACY_LEDGER_CAP_CENTS,
): number {
  if (!Number.isSafeInteger(amount) || amount < 0) {
    throw new Error(`Invalid integer cents for ${label}: ${amount}`);
  }
  if (amount > maxCents) {
    throw new Error(`Amount exceeds ledger cap for ${label}: ${amount}`);
  }
  return amount;
}

export function formatCashCents(cents: number): string {
  const sign = cents < 0 ? '-' : '';
  const abs = Math.abs(Math.round(cents));
  const dollars = Math.floor(abs / 100);
  const rem = abs % 100;
  return rem === 0
    ? `${sign}$${dollars.toLocaleString('en-US')}`
    : `${sign}$${dollars.toLocaleString('en-US')}.${rem.toString().padStart(2, '0')}`;
}

const COMPACT_THRESHOLD_CENTS = 100_000_00; // $100,000.00
const COMPACT_UNITS = [
  { divisor: 1_000_000_000_000, en: 'T', ru: ' трлн' },
  { divisor: 1_000_000_000, en: 'B', ru: ' млрд' },
  { divisor: 1_000_000, en: 'M', ru: ' млн' },
  { divisor: 1_000, en: 'K', ru: ' тыс.' },
] as const;

/**
 * Compact localized currency display for tight UI pills at >= $100,000.
 * Below $100,000 returns exact `formatCashCents(cents)`.
 * Callers MUST keep authoritative exact `formatCashCents(cents)` accessible via aria-label/title and in receipts.
 */
export function formatCompactCashCents(cents: number, locale: 'en' | 'ru' = 'en'): string {
  const abs = Math.abs(Math.round(cents));
  if (abs < COMPACT_THRESHOLD_CENTS) return formatCashCents(cents);
  const sign = cents < 0 ? '-' : '';
  const dollars = abs / 100;
  for (const unit of COMPACT_UNITS) {
    if (dollars >= unit.divisor) {
      const scaled = dollars / unit.divisor;
      const decimals = scaled >= 100 ? 1 : 2;
      const fixed = scaled.toFixed(decimals).replace(/\.?0+$/, '');
      const localized = locale === 'ru' ? fixed.replace('.', ',') : fixed;
      return `${sign}$${localized}${locale === 'ru' ? unit.ru : unit.en}`;
    }
  }
  return formatCashCents(cents);
}

export function getDiscretionaryCashCents(ledger: EconomyLedger): number {
  return ledger.cashCents;
}

export function canAffordOrdinaryPurchase(
  ledger: EconomyLedger,
  costCents: number,
): { allowed: boolean; reason?: string } {
  const cap = ledgerCapFor(ledger);
  const safeCost = assertValidCents(costCents, 'costCents', cap);
  if (safeCost === 0) return { allowed: true };
  if (ledger.cashCents < safeCost) {
    return {
      allowed: false,
      reason: `Need ${formatCashCents(safeCost)} (have ${formatCashCents(ledger.cashCents)}).`,
    };
  }
  if (safeCost > cap - ledger.lifetimeSpentCents) {
    return {
      allowed: false,
      reason: 'Purchase exceeds technical lifetime spend accounting bound.',
    };
  }
  return { allowed: true };
}

export function hasProcessedTx(ledger: EconomyLedger, txId: string): boolean {
  return ledger.processedTxIds.includes(txId);
}

function appendTx(processedTxIds: string[], txId: string): string[] {
  const next = [...processedTxIds, txId];
  return next.length > 200 ? next.slice(next.length - 200) : next;
}

export interface CreditCashResult {
  ledger: EconomyLedger;
  applied: boolean;
  creditedCents: number;
  uncreditedCents: number;
}

/**
 * Credits integer cents while preserving `cashCents === lifetimeEarnedCents - lifetimeSpentCents`.
 * Preflight headroom checks execute BEFORE addition.
 *
 * Partial-credit & entitlement contract (Atlas §47.381):
 * - Expanded v2 ledgers (`ledgerVersion === 2`): strictly atomic (all-or-none). If `safeAmount > headroom`,
 *   returns `{ ledger, applied: false, creditedCents: 0, uncreditedCents: safeAmount }` WITHOUT mutating state
 *   or appending `txId` to `processedTxIds`, so legitimate rewards/entitlements are never silently consumed.
 *   Callers that explicitly preserve unpaid bank balances (e.g. `collect` / `collectDelta`) compute
 *   `payable = Math.min(bankCents, ledgerCreditHeadroom(ledger))` before calling `creditCash`.
 * - Legacy v1 ledgers (`ledgerVersion` absent or 1): preserves historical v1 cap-clamping semantics
 *   symmetrically across `cashCents` and `lifetimeEarnedCents` while refusing zero-headroom credits without consuming `txId`.
 */
export function creditCash(
  ledger: EconomyLedger,
  amountCents: number,
  txId: string,
): CreditCashResult {
  const cap = ledgerCapFor(ledger);
  const safeAmount = assertValidCents(amountCents, 'creditCash', cap);
  if (hasProcessedTx(ledger, txId)) {
    return { ledger, applied: false, creditedCents: 0, uncreditedCents: 0 };
  }
  if (safeAmount === 0) {
    return {
      ledger: { ...ledger, processedTxIds: appendTx(ledger.processedTxIds, txId) },
      applied: true,
      creditedCents: 0,
      uncreditedCents: 0,
    };
  }
  const headroom = ledgerCreditHeadroom(ledger);
  if (isExpandedLedger(ledger) && safeAmount > headroom) {
    return { ledger, applied: false, creditedCents: 0, uncreditedCents: safeAmount };
  }
  if (headroom === 0) {
    return { ledger, applied: false, creditedCents: 0, uncreditedCents: safeAmount };
  }
  const credited = Math.min(safeAmount, headroom);
  const nextCash = safeAddCents(ledger.cashCents, credited, cap);
  const nextEarned = safeAddCents(ledger.lifetimeEarnedCents, credited, cap);
  if (nextCash === null || nextEarned === null) {
    return { ledger, applied: false, creditedCents: 0, uncreditedCents: safeAmount };
  }
  return {
    ledger: {
      ...ledger,
      cashCents: nextCash,
      lifetimeEarnedCents: nextEarned,
      processedTxIds: appendTx(ledger.processedTxIds, txId),
    },
    applied: true,
    creditedCents: credited,
    uncreditedCents: safeAmount - credited,
  };
}

export function debitCash(
  ledger: EconomyLedger,
  amountCents: number,
  txId: string,
): { ledger: EconomyLedger; applied: boolean; error?: string } {
  const cap = ledgerCapFor(ledger);
  const safeAmount = assertValidCents(amountCents, 'debitCash', cap);
  if (hasProcessedTx(ledger, txId)) {
    return { ledger, applied: false };
  }
  const check = canAffordOrdinaryPurchase(ledger, safeAmount);
  if (!check.allowed) {
    return { ledger, applied: false, error: check.reason };
  }
  const nextSpent = safeAddCents(ledger.lifetimeSpentCents, safeAmount, cap);
  if (nextSpent === null) {
    return { ledger, applied: false, error: 'Debit exceeds technical lifetime spend accounting bound.' };
  }
  return {
    ledger: {
      ...ledger,
      cashCents: ledger.cashCents - safeAmount,
      lifetimeSpentCents: nextSpent,
      processedTxIds: appendTx(ledger.processedTxIds, txId),
    },
    applied: true,
  };
}

/**
 * Reverses a provable prior expenditure without inflating `lifetimeEarnedCents`.
 * Callers MUST also enforce a durable domain idempotency guard (e.g., pending flag,
 * order.refunded, or quarantine digest) so refunds remain idempotent after the 200-ID ring evicts `txId`.
 */
export function refundCash(
  ledger: EconomyLedger,
  amountCents: number,
  txId: string,
): { ledger: EconomyLedger; applied: boolean; error?: string } {
  const cap = ledgerCapFor(ledger);
  const safeAmount = assertValidCents(amountCents, 'refundCash', cap);
  if (hasProcessedTx(ledger, txId)) {
    return { ledger, applied: false };
  }
  if (safeAmount === 0) {
    return { ledger, applied: false, error: 'Refund amount must be positive.' };
  }
  if (safeAmount > ledger.lifetimeSpentCents) {
    return { ledger, applied: false, error: 'Refund exceeds provable lifetime spending.' };
  }
  const nextCash = safeAddCents(ledger.cashCents, safeAmount, cap);
  if (nextCash === null) {
    return { ledger, applied: false, error: 'Refund exceeds ledger balance ceiling.' };
  }
  return {
    ledger: {
      ...ledger,
      cashCents: nextCash,
      lifetimeSpentCents: ledger.lifetimeSpentCents - safeAmount,
      processedTxIds: appendTx(ledger.processedTxIds, txId),
    },
    applied: true,
  };
}

/** Structural validation of optional `legacyProvenance` on an EconomyLedger. */
export function validLegacyProvenance(
  economy: EconomyLedger,
  context: { matchSeq: number; txSeq: number; archiveCasesCount: number; equipmentCasesCount: number },
): boolean {
  const prov = economy.legacyProvenance;
  if (prov === undefined) return true;
  if (economy.ledgerVersion !== 2) return false;
  if (!prov || typeof prov !== 'object' || Array.isArray(prov)) return false;
  if (
    !isSafeNonNegativeInt(prov.priorLifetimeEarnedCents, LEGACY_LEDGER_CAP_CENTS) ||
    prov.priorLifetimeEarnedCents > economy.lifetimeEarnedCents ||
    !isSafeNonNegativeInt(prov.migratedAtMatchSeq, context.matchSeq) ||
    !isSafeNonNegativeInt(prov.migratedAtTxSeq, context.txSeq) ||
    !isSafeNonNegativeInt(prov.archiveCasesCount, context.archiveCasesCount) ||
    !isSafeNonNegativeInt(prov.equipmentCasesCount, context.equipmentCasesCount)
  ) {
    return false;
  }
  const hasArchClips = prov.clippedArchiveCases !== undefined;
  const hasEqClips = prov.clippedEquipmentCases !== undefined;
  if ((hasArchClips || hasEqClips) && prov.priorLifetimeEarnedCents !== LEGACY_LEDGER_CAP_CENTS) {
    return false;
  }
  if (hasArchClips) {
    const rec = prov.clippedArchiveCases as Record<string, unknown>;
    if (!rec || typeof rec !== 'object' || Array.isArray(rec)) return false;
    const entries = Object.entries(rec);
    if (entries.length === 0) return false;
    for (const [k, v] of entries) {
      if (!/^(0|[1-9][0-9]*)$/.test(k)) return false;
      const idx = Number(k);
      if (!Number.isSafeInteger(idx) || idx >= prov.archiveCasesCount) return false;
      if (!isSafeNonNegativeInt(v, LEGACY_LEDGER_CAP_CENTS)) return false;
    }
  }
  if (hasEqClips) {
    const rec = prov.clippedEquipmentCases as Record<string, unknown>;
    if (!rec || typeof rec !== 'object' || Array.isArray(rec)) return false;
    const entries = Object.entries(rec);
    if (entries.length === 0) return false;
    for (const [k, v] of entries) {
      if (typeof k !== 'string' || k.length === 0 || k.length > 200) return false;
      if (!isSafeNonNegativeInt(v, LEGACY_LEDGER_CAP_CENTS)) return false;
    }
  }
  return true;
}

/**
 * Returns exact provably unrefunded V0.2 infrastructure principal, or `null` when durable
 * `incAuthority` evidence is absent (callers must fail closed rather than fabricate Cash).
 */
export function provableIncRefundableCents(
  ledger: Pick<EconomyLedger, 'ledgerVersion' | 'incAuthority' | 'lifetimeSpentCents'>,
): number | null {
  if (!isExpandedLedger(ledger) || ledger.incAuthority === undefined) return null;
  const auth = ledger.incAuthority;
  if (
    !isSafeNonNegativeInt(auth.spentCents, MAX_TECHNICAL_LEDGER_CENTS) ||
    !isSafeNonNegativeInt(auth.refundedCents, auth.spentCents)
  ) {
    return null;
  }
  const unrefunded = auth.spentCents - auth.refundedCents;
  return Math.min(unrefunded, Math.max(0, ledger.lifetimeSpentCents));
}

/** Validates durable `incAuthority` structural & accounting invariants. */
export function validIncRefundAuthority(economy: EconomyLedger): boolean {
  const auth = economy.incAuthority;
  if (auth === undefined) return true;
  if (economy.ledgerVersion !== 2) return false;
  if (!auth || typeof auth !== 'object' || Array.isArray(auth)) return false;
  if (
    !isSafeNonNegativeInt(auth.spentCents, MAX_TECHNICAL_LEDGER_CENTS) ||
    !isSafeNonNegativeInt(auth.refundedCents, auth.spentCents)
  ) {
    return false;
  }
  return auth.spentCents - auth.refundedCents <= economy.lifetimeSpentCents;
}

/** Records an authoritative V0.2 buy/move debit into durable `incAuthority` (v2 only). */
export function recordIncSpend(ledger: EconomyLedger, amountCents: number): EconomyLedger | null {
  if (!isExpandedLedger(ledger)) return ledger;
  const base = ledger.incAuthority ?? { spentCents: 0, refundedCents: 0 };
  const nextSpent = safeAddCents(base.spentCents, amountCents, MAX_TECHNICAL_LEDGER_CENTS);
  if (nextSpent === null || nextSpent - base.refundedCents > ledger.lifetimeSpentCents) return null;
  return { ...ledger, incAuthority: { spentCents: nextSpent, refundedCents: base.refundedCents } };
}

/**
 * Refunds provable, previously unrefunded V0.2 infrastructure spending and atomically marks it
 * consumed in durable `incAuthority.refundedCents` (independent of rolling quarantine or 200-ID ring).
 */
export function refundIncCash(
  ledger: EconomyLedger,
  amountCents: number,
  txId: string,
): { ledger: EconomyLedger; applied: boolean; error?: string } {
  const provable = provableIncRefundableCents(ledger);
  if (provable === null) {
    return { ledger, applied: false, error: 'Missing durable infrastructure spend authority.' };
  }
  if (!Number.isSafeInteger(amountCents) || amountCents < 1 || amountCents > provable) {
    return { ledger, applied: false, error: 'Refund exceeds provable unrefunded infrastructure spending.' };
  }
  const auth = ledger.incAuthority!;
  const nextRefunded = safeAddCents(auth.refundedCents, amountCents, auth.spentCents);
  if (nextRefunded === null) {
    return { ledger, applied: false, error: 'Refund exceeds authoritative infrastructure spend.' };
  }
  const res = refundCash(ledger, amountCents, txId);
  if (!res.applied) return res;
  return {
    ledger: {
      ...res.ledger,
      incAuthority: { spentCents: auth.spentCents, refundedCents: nextRefunded },
    },
    applied: true,
  };
}

export type { IncRefundAuthority, LegacyLedgerProvenance };
