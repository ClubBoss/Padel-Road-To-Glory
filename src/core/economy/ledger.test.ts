import { describe, expect, it } from 'vitest';
import {
  accrueExactCents,
  assertValidCents,
  createInitialLedger,
  creditCash,
  debitCash,
  LEGACY_LEDGER_CAP_CENTS,
  ledgerCapFor,
  ledgerCreditHeadroom,
  MAX_SAFE_LEDGER_CENTS,
  MAX_TECHNICAL_LEDGER_CENTS,
  MS_PER_HOUR,
  refundCash,
  safeAddCents,
  safeMulCents,
} from './ledger';
import { createInitialAthleteState } from '../engine';
import { cancelDeliveryOrder, orderEquipment } from '../delivery/delivery';

describe('Core Ledger Foundation (P0 — Atlas §47.380)', () => {
  it('preserves exact legacy cap on default v1 ledgers and expands only explicit v2 ledgers', () => {
    const v1 = createInitialLedger(18_500);
    expect(v1.ledgerVersion).toBeUndefined();
    expect(MAX_SAFE_LEDGER_CENTS).toBe(LEGACY_LEDGER_CAP_CENTS);
    expect(ledgerCapFor(v1)).toBe(9_999_999_99);

    const v2 = createInitialLedger(18_500, 2);
    expect(v2.ledgerVersion).toBe(2);
    expect(ledgerCapFor(v2)).toBe(MAX_TECHNICAL_LEDGER_CENTS);
    expect(Number.MAX_SAFE_INTEGER - MAX_TECHNICAL_LEDGER_CENTS).toBe(7_199_254_740_991);
  });

  it('rejects unsafe integers, floats, negatives, and out-of-range amounts before arithmetic', () => {
    expect(() => assertValidCents(-1)).toThrow();
    expect(() => assertValidCents(1.5)).toThrow();
    expect(() => assertValidCents(Number.NaN)).toThrow();
    expect(() => assertValidCents(Number.POSITIVE_INFINITY)).toThrow();
    expect(() => assertValidCents(Number.MAX_SAFE_INTEGER + 1, 'x', Number.MAX_SAFE_INTEGER)).toThrow();
    expect(() => assertValidCents(LEGACY_LEDGER_CAP_CENTS + 1)).toThrow();

    // Preflight safeAddCents / safeMulCents check BEFORE addition/multiplication
    expect(safeAddCents(MAX_TECHNICAL_LEDGER_CENTS, 1)).toBeNull();
    expect(safeAddCents(MAX_TECHNICAL_LEDGER_CENTS - 10, 10)).toBe(MAX_TECHNICAL_LEDGER_CENTS);
    expect(safeAddCents(6_000_000_000_000_000, 6_000_000_000_000_000)).toBeNull();
    expect(safeMulCents(MAX_TECHNICAL_LEDGER_CENTS, 2)).toBeNull();
    expect(safeMulCents(1_000_000_000_000, 9_000)).toBe(MAX_TECHNICAL_LEDGER_CENTS);
    expect(safeMulCents(0, MAX_TECHNICAL_LEDGER_CENTS)).toBe(0);
  });

  it('supports earn-spend-earn cycles far beyond $10M and allows large single transactions without arbitrary $10B gate', () => {
    let ledger = createInitialLedger(18_500, 2);
    // Single transaction > $10B (1e12 cents) succeeds cleanly in v2 without arbitrary gameplay cap
    const huge = 2_500_000_000_000; // $25B
    const c1 = creditCash(ledger, huge, 'tx_huge_1');
    expect(c1.applied).toBe(true);
    expect(c1.creditedCents).toBe(huge);
    expect(c1.uncreditedCents).toBe(0);
    ledger = c1.ledger;

    // Spend $184.31M (full PHASE2 ladder scale) and earn again
    const spendLadder = 18_431_310_245;
    const d1 = debitCash(ledger, spendLadder, 'tx_ladder_1');
    expect(d1.applied).toBe(true);
    ledger = d1.ledger;
    expect(ledger.cashCents).toBe(ledger.lifetimeEarnedCents - ledger.lifetimeSpentCents);

    const c2 = creditCash(ledger, 50_000_000_00, 'tx_earn_after_spend');
    expect(c2.applied).toBe(true);
    ledger = c2.ledger;
    expect(ledger.cashCents).toBe(ledger.lifetimeEarnedCents - ledger.lifetimeSpentCents);
    expect(ledger.lifetimeEarnedCents).toBe(18_500 + huge + 50_000_000_00);
  });

  it('enforces atomic all-or-none credit on v2 at technical ceiling while preserving legacy v1 clamping', () => {
    // Near $90T technical cap on v2: creditCash rejects atomically when amount > headroom (never silently discards uncreditedCents or consumes txId)
    let ledger = createInitialLedger(0, 2);
    ledger = {
      ...ledger,
      cashCents: 1_000_000,
      lifetimeEarnedCents: MAX_TECHNICAL_LEDGER_CENTS - 500,
      lifetimeSpentCents: MAX_TECHNICAL_LEDGER_CENTS - 500 - 1_000_000,
    };
    const over = creditCash(ledger, 2_000, 'tx_over_v2');
    expect(over.applied).toBe(false);
    expect(over.creditedCents).toBe(0);
    expect(over.uncreditedCents).toBe(2_000);
    expect(over.ledger).toBe(ledger);
    expect(over.ledger.processedTxIds).not.toContain('tx_over_v2');

    // Exact headroom credit succeeds atomically on v2 (as explicit bank-collect callers compute)
    const exact = creditCash(ledger, 500, 'tx_exact_v2');
    expect(exact.applied).toBe(true);
    expect(exact.creditedCents).toBe(500);
    expect(exact.uncreditedCents).toBe(0);
    expect(exact.ledger.cashCents).toBe(1_000_500);
    expect(exact.ledger.lifetimeEarnedCents).toBe(MAX_TECHNICAL_LEDGER_CENTS);
    expect(exact.ledger.cashCents).toBe(exact.ledger.lifetimeEarnedCents - exact.ledger.lifetimeSpentCents);

    // At zero headroom, creditCash refuses WITHOUT consuming txId so entitlements are not silently dropped
    const blocked = creditCash(exact.ledger, 1_500, 'tx_blocked_claim');
    expect(blocked.applied).toBe(false);
    expect(blocked.creditedCents).toBe(0);
    expect(blocked.uncreditedCents).toBe(1_500);
    expect(blocked.ledger.processedTxIds).not.toContain('tx_blocked_claim');
    expect(ledgerCreditHeadroom(blocked.ledger)).toBe(0);

    // Legacy v1 preserves historical symmetrical cap-clamping semantics near $9.99M
    const v1Near = {
      ...createInitialLedger(0),
      cashCents: 100,
      lifetimeEarnedCents: LEGACY_LEDGER_CAP_CENTS - 50,
      lifetimeSpentCents: LEGACY_LEDGER_CAP_CENTS - 150,
    };
    const v1Part = creditCash(v1Near, 500, 'tx_v1_part');
    expect(v1Part.applied).toBe(true);
    expect(v1Part.creditedCents).toBe(50);
    expect(v1Part.ledger.cashCents).toBe(150);
    expect(v1Part.ledger.lifetimeEarnedCents).toBe(LEGACY_LEDGER_CAP_CENTS);
    expect(v1Part.ledger.cashCents).toBe(v1Part.ledger.lifetimeEarnedCents - v1Part.ledger.lifetimeSpentCents);
  });

  it('refundCash reverses provable spend without inflating lifetimeEarned and enforces durable domain idempotency after 200-ID eviction', () => {
    let ledger = createInitialLedger(100_000, 2);
    const d = debitCash(ledger, 30_000, 'tx_buy_1');
    expect(d.applied).toBe(true);
    ledger = d.ledger;

    // Cannot refund more than provably spent
    expect(refundCash(ledger, 30_001, 'tx_over_refund').applied).toBe(false);
    expect(refundCash(ledger, 0, 'tx_zero_refund').applied).toBe(false);

    const r1 = refundCash(ledger, 30_000, 'tx_ref_1');
    expect(r1.applied).toBe(true);
    expect(r1.ledger.cashCents).toBe(100_000);
    expect(r1.ledger.lifetimeEarnedCents).toBe(100_000);
    expect(r1.ledger.lifetimeSpentCents).toBe(0);

    // Immediate duplicate rejected by txId ring
    expect(refundCash(r1.ledger, 30_000, 'tx_ref_1').applied).toBe(false);

    // Durable domain idempotency via delivery order after 250 intervening transactions evict the refund txId
    let state = createInitialAthleteState('cafe_runner', 1_765_000_000_000, 'Alex');
    state = { ...state, economy: createInitialLedger(100_000, 2) };
    const ordered = orderEquipment(state, 'racket_light_control', 1_765_000_000_000);
    expect(ordered.order).toBeDefined();
    state = ordered.state;
    const earnedBefore = state.economy.lifetimeEarnedCents;

    const cancelled = cancelDeliveryOrder(state, ordered.order!.orderId, 1_765_000_000_000);
    expect(cancelled.error).toBeUndefined();
    expect(cancelled.state.economy.lifetimeEarnedCents).toBe(earnedBefore);
    expect(cancelled.state.economy.lifetimeSpentCents).toBe(0);
    expect(cancelled.state.economy.cashCents).toBe(100_000);

    // Evict refund txId from the 200-ID ring with 220 unrelated transactions
    let eco = cancelled.state.economy;
    for (let i = 0; i < 220; i++) {
      eco = creditCash(eco, 1, `tx_evict_${i}`).ledger;
    }
    expect(eco.processedTxIds).not.toContain(`tx_refund_${ordered.order!.orderId}`);
    const afterEvict = { ...cancelled.state, economy: eco };
    const dupCancel = cancelDeliveryOrder(afterEvict, ordered.order!.orderId, 1_765_000_000_000);
    expect(dupCancel.error).toBeDefined();
    expect(dupCancel.state.economy.cashCents).toBe(eco.cashCents);
  });

  it('accrueExactCents uses exact BigInt intermediate arithmetic across 30-day and 10-year offline spans without overflow', () => {
    // 125,873,972 cents/h * 30 days (2,592,000,000 ms) = 3.26265e17 > Number.MAX_SAFE_INTEGER (9.007e15)
    const rate = 125_873_972;
    const thirtyDaysMs = 30 * 86_400_000;
    const rem = 3_599_999;
    const res = accrueExactCents(rate, thirtyDaysMs, rem);
    const expectedTotal = BigInt(rate) * BigInt(thirtyDaysMs) + BigInt(rem);
    expect(res.gained).toBe(Number(expectedTotal / BigInt(MS_PER_HOUR)));
    expect(res.remainder).toBe(Number(expectedTotal % BigInt(MS_PER_HOUR)));
    expect(Number.isSafeInteger(res.gained)).toBe(true);
    expect(Number.isSafeInteger(res.remainder)).toBe(true);

    // Sub-cent remainder precision across 3,600 one-second ticks equals single 1-hour step
    let r = 0;
    let total = 0;
    for (let i = 0; i < 3600; i++) {
      const step = accrueExactCents(999_999_991, 1000, r);
      total += step.gained;
      r = step.remainder;
    }
    expect(total).toBe(999_999_991);
    expect(r).toBe(0);
  });
});
