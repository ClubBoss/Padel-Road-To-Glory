/**
 * Integer-cents financial ledger for Padel: Road to Glory.
 * Guarantees no negative cash, safe integer bounds, idempotent transaction IDs,
 * and protected living expense reserves ($50.00).
 */

import { PROTECTED_LIVING_EXPENSES_CENTS } from '../../content/catalogs/gameCatalog';
import type { EconomyLedger } from '../types';

export const MAX_SAFE_LEDGER_CENTS = 9_999_999_99; // ~$9.99M in integer cents

export function createInitialLedger(startingCashCents: number): EconomyLedger {
  const safeStart = assertValidCents(startingCashCents, 'startingCashCents');
  return {
    cashCents: safeStart,
    committedCents: 0,
    protectedLivingCents: PROTECTED_LIVING_EXPENSES_CENTS,
    lifetimeEarnedCents: safeStart,
    lifetimeSpentCents: 0,
    processedTxIds: [],
  };
}

export function assertValidCents(amount: number, label = 'amount'): number {
  if (!Number.isInteger(amount) || !Number.isFinite(amount) || amount < 0) {
    throw new Error(`Invalid integer cents for ${label}: ${amount}`);
  }
  if (amount > MAX_SAFE_LEDGER_CENTS) {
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

export function getDiscretionaryCashCents(ledger: EconomyLedger): number {
  return Math.max(0, ledger.cashCents - ledger.protectedLivingCents);
}

export function canAffordOrdinaryPurchase(
  ledger: EconomyLedger,
  costCents: number,
  respectReserve = true,
): { allowed: boolean; reason?: string } {
  const safeCost = assertValidCents(costCents, 'costCents');
  if (safeCost === 0) return { allowed: true };
  if (ledger.cashCents < safeCost) {
    return {
      allowed: false,
      reason: `Need ${formatCashCents(safeCost)} (have ${formatCashCents(ledger.cashCents)}).`,
    };
  }
  if (respectReserve && ledger.cashCents - safeCost < ledger.protectedLivingCents) {
    const spare = getDiscretionaryCashCents(ledger);
    return {
      allowed: false,
      reason: `Keeps your ${formatCashCents(ledger.protectedLivingCents)} living reserve safe (spare: ${formatCashCents(spare)}).`,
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

export function creditCash(
  ledger: EconomyLedger,
  amountCents: number,
  txId: string,
): { ledger: EconomyLedger; applied: boolean } {
  const safeAmount = assertValidCents(amountCents, 'creditCash');
  if (hasProcessedTx(ledger, txId)) {
    return { ledger, applied: false };
  }
  if (safeAmount === 0) {
    return {
      ledger: { ...ledger, processedTxIds: appendTx(ledger.processedTxIds, txId) },
      applied: true,
    };
  }
  const nextCash = Math.min(MAX_SAFE_LEDGER_CENTS, ledger.cashCents + safeAmount);
  return {
    ledger: {
      ...ledger,
      cashCents: nextCash,
      lifetimeEarnedCents: Math.min(MAX_SAFE_LEDGER_CENTS, ledger.lifetimeEarnedCents + safeAmount),
      processedTxIds: appendTx(ledger.processedTxIds, txId),
    },
    applied: true,
  };
}

export function debitCash(
  ledger: EconomyLedger,
  amountCents: number,
  txId: string,
  respectReserve = true,
): { ledger: EconomyLedger; applied: boolean; error?: string } {
  const safeAmount = assertValidCents(amountCents, 'debitCash');
  if (hasProcessedTx(ledger, txId)) {
    return { ledger, applied: false };
  }
  const check = canAffordOrdinaryPurchase(ledger, safeAmount, respectReserve);
  if (!check.allowed) {
    return { ledger, applied: false, error: check.reason };
  }
  return {
    ledger: {
      ...ledger,
      cashCents: ledger.cashCents - safeAmount,
      lifetimeSpentCents: Math.min(MAX_SAFE_LEDGER_CENTS, ledger.lifetimeSpentCents + safeAmount),
      processedTxIds: appendTx(ledger.processedTxIds, txId),
    },
    applied: true,
  };
}
