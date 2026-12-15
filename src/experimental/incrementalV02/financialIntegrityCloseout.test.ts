import { describe, expect, it } from 'vitest';
import {
  createInitialLedger,
  creditCash,
  debitCash,
  LEGACY_LEDGER_CAP_CENTS,
  MAX_TECHNICAL_LEDGER_CENTS,
  provableIncRefundableCents,
  validIncRefundAuthority,
} from '../../core/economy/ledger';
import { createInitialAthleteState } from '../../core/engine';
import { settleSeasonContract } from '../../core/progression/seasonContracts';
import { settleSponsorship } from '../../core/progression/sponsorship';
import { freshRpg } from '../../lib/legacies/progression';
import { buyArchiveCase } from '../bplus/archive';
import { MemoryAuthority } from '../liveSettlement/authority';
import { CandidateCareer } from '../liveSettlement/candidateCareer';
import { CANDIDATE_SLOT, decodeCandidate, encodeCandidate, wrapCandidate } from '../liveSettlement/candidateSave';
import { buyBasicFrame, openEquipmentCase } from '../v10b/rewards';
import { createArchiveCareer } from '../v10g/sportFirst';
import {
  buyHomeTrainingEquipment,
  canPlayChampion,
  collectDelta,
  lockDeltaTactic,
  prepareDeltaMatch,
  settleDeltaMatch,
  type DeltaState,
} from '../w19/deltaEngine';
import { deserializeDelta, serializeDelta } from '../w19/deltaStorage';
import { incExtension, type IncSave } from './extension';
import { enableExpandedLedgerOnFreshDelta, migrateDisposableIncV1ToV2 } from './ledgerMigration';
import { act, INC_VERSION, INC_VERSION_V2, reconcile } from './state';

const T0 = 1_800_000_000_000;

function makeFreshV2Host(extraCash = 500_000): IncSave {
  let d = enableExpandedLedgerOnFreshDelta(createArchiveCareer(T0, 'sport-stable'));
  if (extraCash > 0) {
    const c = creditCash(d.athlete.economy, extraCash, 'delta:1:setup-cash');
    expect(c.applied).toBe(true);
    d = { ...d, txSeq: 1, athlete: { ...d.athlete, economy: c.ledger } };
  }
  return reconcile({ ...wrapCandidate(d), rpg: freshRpg() }, 'phase2-200', INC_VERSION_V2);
}

describe('Financial Integrity Closeout — Durable Recovery Authority & Partial-Credit Atomicity (Atlas §47.381)', () => {
  it('blocks duplicate refund after >3 quarantine evictions, 250-tx ring eviction, reload, unrelated spending, and mutated corrupt blocks', () => {
    let host = makeFreshV2Host(500_000);
    // 1. Spend unrelated cash (home training gear: $20 = 2000c) AND authoritative V0.2 trainers
    const withHomeGear = buyHomeTrainingEquipment(host.delta, 'power');
    expect(withHomeGear.athlete.economy.lifetimeSpentCents).toBe(2_000);
    expect(withHomeGear.athlete.economy.incAuthority).toEqual({ spentCents: 0, refundedCents: 0 });
    host = { ...host, delta: withHomeGear };

    host = act(host, { op: 'buy', track: 'power', count: 5 }, INC_VERSION_V2)!;
    const exactTrainerSpend = host.inc!.spentCents;
    expect(exactTrainerSpend).toBeGreaterThan(0);
    expect(host.delta.athlete.economy.incAuthority).toEqual({
      spentCents: exactTrainerSpend,
      refundedCents: 0,
    });
    expect(host.delta.athlete.economy.lifetimeSpentCents).toBe(2_000 + exactTrainerSpend);

    // 2. Inject a corrupt inc block with inflated spentCents (claiming both trainer + unrelated + fabricated spend!)
    const origCorrupt = {
      ...host.inc!,
      tier: 999,
      spentCents: exactTrainerSpend + 2_000 + 99_999,
    };
    const rec1 = reconcile(
      { ...host, inc: origCorrupt as unknown as IncSave['inc'] },
      'phase2-200',
      INC_VERSION_V2,
    );
    // Refunds ONLY exact provable V0.2 principal — NEVER the unrelated $20 home gear or fabricated excess!
    expect(rec1.inc!.last).toEqual({ kind: 'recovered', refundCents: exactTrainerSpend, levelsKept: false });
    expect(rec1.delta.athlete.economy.lifetimeSpentCents).toBe(2_000);
    expect(rec1.delta.athlete.economy.incAuthority).toEqual({
      spentCents: exactTrainerSpend,
      refundedCents: exactTrainerSpend,
    });
    expect(provableIncRefundableCents(rec1.delta.athlete.economy)).toBe(0);

    // 3. Evict ALL 3 diagnostic quarantine slots with 4 distinct subsequent zero-refund corrupt recoveries
    let cur = rec1;
    for (let k = 1; k <= 4; k++) {
      const nextCorrupt = { ...cur.inc!, tier: 900 + k, spentCents: exactTrainerSpend };
      cur = reconcile({ ...cur, inc: nextCorrupt as unknown as IncSave['inc'] }, 'phase2-200', INC_VERSION_V2);
      expect(cur.inc!.last).toEqual({ kind: 'recovered', refundCents: 0, levelsKept: false });
    }
    // Original positive-refund quarantine entry is completely evicted from rolling 3-item quarantine
    expect(cur.incQuarantine!.length).toBe(3);
    expect(cur.incQuarantine!.every(q => (q.refundedCents ?? 0) === 0)).toBe(true);

    // 4. Spend more unrelated cash ($20 agility gear) + evict 200-ID processedTxIds ring + full JSON reload
    let deltaAfter = buyHomeTrainingEquipment(cur.delta, 'agility');
    expect(deltaAfter.athlete.economy.lifetimeSpentCents).toBe(4_000);
    let eco = deltaAfter.athlete.economy;
    for (let i = 0; i < 230; i++) {
      eco = creditCash(eco, 1, `delta:evict:${i}`).ledger;
    }
    deltaAfter = { ...deltaAfter, athlete: { ...deltaAfter.athlete, economy: eco } };
    const persisted = encodeCandidate({ ...cur, delta: deltaAfter });
    const reloaded = decodeCandidate(persisted) as IncSave;
    expect(reloaded).not.toBeNull();
    const cashBeforeReplays = reloaded.delta.athlete.economy.cashCents;

    // 5a. Replay the ORIGINAL corrupt block after quarantine eviction + ring eviction + reload -> 0 refund!
    const replayOriginal = reconcile(
      { ...reloaded, inc: origCorrupt as unknown as IncSave['inc'] },
      'phase2-200',
      INC_VERSION_V2,
    );
    expect(replayOriginal.inc!.last).toEqual({ kind: 'recovered', refundCents: 0, levelsKept: false });
    expect(replayOriginal.delta.athlete.economy.cashCents).toBe(cashBeforeReplays);

    // 5b. Replay a MODIFIED corrupt block (new digest, claiming unrelated $40 spend) -> 0 refund!
    const mutatedCorrupt = { ...origCorrupt, tier: 777, spentCents: 4_000, fans: -5 };
    const replayMutated = reconcile(
      { ...replayOriginal, inc: mutatedCorrupt as unknown as IncSave['inc'] },
      'phase2-200',
      INC_VERSION_V2,
    );
    expect(replayMutated.inc!.last).toEqual({ kind: 'recovered', refundCents: 0, levelsKept: false });
    expect(replayMutated.delta.athlete.economy.cashCents).toBe(cashBeforeReplays);
    expect(replayMutated.delta.athlete.economy.lifetimeSpentCents).toBe(4_000);

    // 6. Legitimate NEW V0.2 purchase later: refunds ONLY the new unrefunded principal on a genuine second corruption
    const boughtAgain = act(replayMutated, { op: 'buy', track: 'agility', count: 2 }, INC_VERSION_V2)!;
    const secondSpend = boughtAgain.inc!.spentCents;
    expect(secondSpend).toBe(4_120);
    expect(provableIncRefundableCents(boughtAgain.delta.athlete.economy)).toBe(secondSpend);
    const rec2 = reconcile(
      { ...boughtAgain, inc: { ...boughtAgain.inc!, tier: 888 } as unknown as IncSave['inc'] },
      'phase2-200',
      INC_VERSION_V2,
    );
    expect(rec2.inc!.last).toEqual({ kind: 'recovered', refundCents: secondSpend, levelsKept: false });
    expect(provableIncRefundableCents(rec2.delta.athlete.economy)).toBe(0);
    expect(rec2.delta.athlete.economy.cashCents).toBe(cashBeforeReplays);
  });

  it('fails closed preserving damaged state when durable incAuthority evidence is absent (never fabricates Cash)', () => {
    const host = makeFreshV2Host(50_000);
    // Simulate unrelated spend on a v2 ledger whose incAuthority was stripped/missing
    const withUnrelated = debitCash(host.delta.athlete.economy, 10_000, 'delta:9:unrelated').ledger;
    const noAuthDelta: DeltaState = {
      ...host.delta,
      txSeq: 9,
      athlete: { ...host.delta.athlete, economy: { ...withUnrelated, incAuthority: undefined } },
    };
    const corruptInc = { ...host.inc!, tier: 999, spentCents: 10_000 };
    const damaged: IncSave = { ...host, delta: noAuthDelta, inc: corruptInc as unknown as IncSave['inc'] };

    // Must preserve damaged state untouched and fabricate $0
    const out = reconcile(damaged, 'phase2-200', INC_VERSION_V2);
    expect(out).toBe(damaged);
    expect(out.delta.athlete.economy.cashCents).toBe(withUnrelated.cashCents);
    expect(out.inc).toBe(damaged.inc);
  });

  it('rejects tampered incAuthority in deltaStorage and saveStorage validators and exercises real v2 CandidateCareer', async () => {
    // 1. Storage validator invariants on incAuthority
    const host = makeFreshV2Host(50_000);
    const badOverRefund: DeltaState = {
      ...host.delta,
      athlete: {
        ...host.delta.athlete,
        economy: { ...host.delta.athlete.economy, incAuthority: { spentCents: 1_000, refundedCents: 2_000 } },
      },
    };
    expect(validIncRefundAuthority(badOverRefund.athlete.economy)).toBe(false);
    expect(deserializeDelta(serializeDelta(badOverRefund))).toBeNull();

    const badExceedsGlobal: DeltaState = {
      ...host.delta,
      athlete: {
        ...host.delta.athlete,
        economy: { ...host.delta.athlete.economy, incAuthority: { spentCents: 5_000, refundedCents: 0 } },
      },
    };
    expect(validIncRefundAuthority(badExceedsGlobal.athlete.economy)).toBe(false);
    expect(deserializeDelta(serializeDelta(badExceedsGlobal))).toBeNull();

    const badOnV1: DeltaState = {
      ...createArchiveCareer(T0, 'sport-stable'),
      athlete: {
        ...createArchiveCareer(T0, 'sport-stable').athlete,
        economy: {
          ...createArchiveCareer(T0, 'sport-stable').athlete.economy,
          incAuthority: { spentCents: 0, refundedCents: 0 },
        },
      },
    };
    expect(deserializeDelta(serializeDelta(badOnV1))).toBeNull();

    // 2. End-to-end CandidateCareer with INC_VERSION_V2 extension: buy -> reload -> corrupt -> recover -> reload -> replay
    const au = new MemoryAuthority();
    const careerV2 = new CandidateCareer(au, true, true, incExtension('phase2-200', INC_VERSION_V2));
    const s0 = await careerV2.open(T0);
    expect(s0.save.delta.athlete.economy.ledgerVersion).toBe(2);
    expect(s0.save.delta.athlete.economy.incAuthority).toEqual({ spentCents: 0, refundedCents: 0 });
    const bought = await careerV2.writeSnapshot(s0, { type: 'ext', op: { op: 'buy', track: 'power', count: 2 } }, T0 + 1_000);
    expect(bought.status).toBe('applied');
    const afterBuy = (await careerV2.open()).save as IncSave;
    expect(afterBuy.delta.athlete.economy.incAuthority).toEqual({ spentCents: 4_120, refundedCents: 0 });

    // Inject damaged block into persisted row and advance via v2 career authority -> recovers exact 4120 once
    const row = (await au.read(CANDIDATE_SLOT))!;
    const brokenSave: IncSave = { ...afterBuy, inc: { ...afterBuy.inc!, tier: 999 } as unknown as IncSave['inc'] };
    await au.commit(CANDIDATE_SLOT, row.rev, encodeCandidate(brokenSave));
    const reopened = await careerV2.open();
    const tick = await careerV2.writeSnapshot(reopened, { type: 'advance', now: T0 + 5_000 });
    expect(tick.status).toBe('applied');
    const afterRec = (await careerV2.open()).save as IncSave;
    expect(afterRec.inc!.last).toEqual({ kind: 'recovered', refundCents: 4_120, levelsKept: false });
    expect(afterRec.delta.athlete.economy.incAuthority).toEqual({ spentCents: 4_120, refundedCents: 4_120 });
  });

  it('enforces atomic rejection or explicitly preserved pending entitlement across real settlement callers at $90T ceiling', () => {
    // Prepare a v2 career with exact 500 cents headroom below MAX_TECHNICAL_LEDGER_CENTS ($90T)
    let base = enableExpandedLedgerOnFreshDelta(createArchiveCareer(T0, 'sport-stable'));
    // Play sets until we have enough PP for archive case purchases & a duplicate draw
    for (let i = 0; i < 80 && (base.archive?.ppHalf ?? 0) < 220; i++) {
      const champ = canPlayChampion(base) && base.cleared < 4;
      base = settleDeltaMatch(lockDeltaTactic(prepareDeltaMatch(base, champ, 'balanced'), 'balanced'), 'balanced');
    }
    const toNearCap = MAX_TECHNICAL_LEDGER_CENTS - base.athlete.economy.lifetimeEarnedCents - 100;
    const topup = creditCash(base.athlete.economy, toNearCap, `delta:${base.txSeq + 1}:near-90t`);
    expect(topup.applied).toBe(true);
    const nearCapDelta: DeltaState = {
      ...base,
      txSeq: base.txSeq + 1,
      athlete: { ...base.athlete, economy: topup.ledger },
    };

    // 1. settleDeltaMatch (v2): purse (>= 200c even on shutout) > 100c headroom -> atomic rejection! Draft preserved!
    const prepped = lockDeltaTactic(prepareDeltaMatch(nearCapDelta, false, 'balanced'), 'balanced');
    expect(prepped.draft).not.toBeNull();
    const settled = settleDeltaMatch(prepped, 'balanced');
    expect(settled).toBe(prepped);
    expect(settled.matchSeq).toBe(prepped.matchSeq);
    expect(settled.draft).not.toBeNull();

    // 2. buyArchiveCase (v2): when a duplicate draw pays > 100c headroom, buyArchiveCase rejects atomically (PP preserved!)
    let arch = nearCapDelta;
    let rejectedByCap = false;
    for (let i = 0; i < 16; i++) {
      const prevRev = arch.archive!.revision;
      const prevPp = arch.archive!.ppHalf;
      const next = buyArchiveCase(arch, 1, { kind: 'sport' }, prevRev);
      if (next === arch) {
        // Atomic rejection: PP and revision preserved untouched!
        expect(arch.archive!.ppHalf).toBe(prevPp);
        expect(arch.archive!.revision).toBe(prevRev);
        rejectedByCap = true;
        break;
      }
      arch = next;
    }
    expect(rejectedByCap).toBe(true);

    // 3. collectDelta (v2): explicitly pays exact 100c headroom and preserves unpaid remainder in delta.bankCents
    const withBank: DeltaState = { ...nearCapDelta, bankCents: 1_200 };
    const colDelta = collectDelta(withBank);
    expect(colDelta.athlete.economy.cashCents - withBank.athlete.economy.cashCents).toBe(100);
    expect(colDelta.bankCents).toBe(1_100);
    expect(collectDelta(colDelta)).toBe(colDelta); // 0 headroom -> bank untouched

    // 4. V0.2 act('collect'): explicitly pays exact 100c headroom and preserves unpaid remainder in inc.bankCents
    const hostNear: IncSave = {
      ...reconcile({ ...wrapCandidate(nearCapDelta), rpg: freshRpg() }, 'phase2-200', INC_VERSION_V2),
    };
    const withIncBank: IncSave = { ...hostNear, inc: { ...hostNear.inc!, bankCents: 2_500 } };
    const colInc = act(withIncBank, { op: 'collect' }, INC_VERSION_V2)!;
    expect(colInc.delta.athlete.economy.cashCents - withIncBank.delta.athlete.economy.cashCents).toBe(100);
    expect(colInc.inc!.bankCents).toBe(2_400);
    expect(act(colInc, { op: 'collect' }, INC_VERSION_V2)).toBeNull();

    // 5. Core sponsorship & seasonContracts (v2): unpaid installments/contracts stay pending at $90T ceiling
    let athlete = createInitialAthleteState('cafe_runner', T0, 'Alex');
    const v2NearEco = {
      ...createInitialLedger(0, 2),
      cashCents: 500,
      lifetimeEarnedCents: MAX_TECHNICAL_LEDGER_CENTS - 500,
      lifetimeSpentCents: MAX_TECHNICAL_LEDGER_CENTS - 1_000,
    };
    athlete = {
      ...athlete,
      economy: v2NearEco,
      sponsorship: {
        tier: 'local',
        earnedAtWins: 1,
        signedAtMs: T0,
        paidInstallments: 0,
        payoutVersion: 2,
      },
    };
    const sponRes = settleSponsorship(athlete, T0 + 10 * 86_400_000);
    expect(sponRes.paidCents).toBe(0);
    expect(sponRes.state.sponsorship!.paidInstallments).toBe(0); // unpaid installments stay pending!

    const withContract = {
      ...athlete,
      league: { ...athlete.league, totalPlayed: 3 },
      story: {
        ...athlete.story,
        contracts: { active: { id: 'club_ambassador' as const, season: 1, signedAtMs: T0, trainingAtSigning: 0, payoutVersion: 2 } },
      },
    };
    const contractRes = settleSeasonContract(withContract);
    expect(contractRes.reward).toBeUndefined();
    expect(contractRes.state.story.contracts?.active).toBeDefined(); // contract stays pending!

    // 6. Verify legacy v1 settlement semantics are 100% preserved (v1 match clips at $9.99M as before)
    let v1 = createArchiveCareer(T0, 'sport-stable');
    const fillV1 = LEGACY_LEDGER_CAP_CENTS - v1.athlete.economy.lifetimeEarnedCents - 500;
    v1 = { ...v1, txSeq: v1.txSeq + 1, athlete: { ...v1.athlete, economy: creditCash(v1.athlete.economy, fillV1, 'delta:1:v1-near').ledger } };
    const v1Prep = lockDeltaTactic(prepareDeltaMatch(v1, false, 'balanced'), 'balanced');
    const v1Settled = settleDeltaMatch(v1Prep, 'balanced');
    expect(v1Settled.matchSeq).toBe(1);
    expect(v1Settled.last!.cashCents).toBe(500);
    expect(v1Settled.athlete.economy.lifetimeEarnedCents).toBe(LEGACY_LEDGER_CAP_CENTS);
  });

  it('initializes durable incAuthority cleanly from validated v1 disposable migration and ignores unrelated v1 spend', () => {
    // Build a v1 save with $20 unrelated home-gear spend + $41.20 V0.2 power trainer spend
    let v1Delta = buyHomeTrainingEquipment(createArchiveCareer(T0, 'sport-stable'), 'power');
    // Note: buyBasicFrame is disabled on archive saves; home training equipment is valid unrelated spend ($20)
    expect(buyBasicFrame(v1Delta)).toBe(v1Delta);
    let v1: IncSave = reconcile({ ...wrapCandidate(v1Delta), rpg: freshRpg() }, 'phase2-200', INC_VERSION);
    v1 = act(v1, { op: 'buy', track: 'power', count: 2 }, INC_VERSION)!;
    expect(v1.inc!.spentCents).toBe(4_120);
    expect(v1.delta.athlete.economy.lifetimeSpentCents).toBe(6_120);

    const mig = migrateDisposableIncV1ToV2(encodeCandidate(v1))!;
    expect(mig).not.toBeNull();
    expect(mig.save.delta.athlete.economy.incAuthority).toEqual({
      spentCents: 4_120,
      refundedCents: 0,
    });

    // If migrated v2 inc block is corrupted, ONLY the $41.20 V0.2 principal is refunded (not the $20 unrelated gear!)
    const rec = reconcile(
      { ...mig.save, inc: { ...mig.save.inc!, tier: 999, spentCents: 6_120 } as unknown as IncSave['inc'] },
      'phase2-200',
      INC_VERSION_V2,
    );
    expect(rec.inc!.last).toEqual({ kind: 'recovered', refundCents: 4_120, levelsKept: false });
    expect(rec.delta.athlete.economy.lifetimeSpentCents).toBe(2_000);
    expect(provableIncRefundableCents(rec.delta.athlete.economy)).toBe(0);

    // openEquipmentCase helper smoke check imported cleanly
    expect(openEquipmentCase(rec.delta, 'nonexistent')).toBe(rec.delta);
  });
});
