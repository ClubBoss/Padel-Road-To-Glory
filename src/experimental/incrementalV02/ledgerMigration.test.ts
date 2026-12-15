import { describe, expect, it } from 'vitest';
import {
  creditCash,
  debitCash,
  LEGACY_LEDGER_CAP_CENTS,
  MAX_TECHNICAL_LEDGER_CENTS,
} from '../../core/economy/ledger';
import { buyArchiveCase, validArchive } from '../bplus/archive';
import {
  applyCandidateLive,
  decodeCandidate,
  encodeCandidate,
  wrapCandidate,
} from '../liveSettlement/candidateSave';
import { preparedLiveSetup } from '../liveSettlement/deltaAdapter';
import { playLiveSet } from '../liveSettlement/driver';
import { CONVERGENCE_SCALE } from '../livePractice/sportingSetup';
import { createArchiveCareer } from '../v10g/sportFirst';
import { canPlayChampion, lockDeltaTactic, prepareDeltaMatch, settleDeltaMatch, type DeltaState } from '../w19/deltaEngine';
import { deserializeDelta, serializeDelta } from '../w19/deltaStorage';
import { freshRpg } from '../../lib/legacies/progression';
import {
  exceedsLegacyLedgerCeiling,
  migrateCandidateLedgerToV2,
  migrateDeltaLedgerToV2,
} from './ledgerMigration';
import type { IncSave } from './extension';
import { act, INC_VERSION_V2, reconcile } from './state';

const T0 = 1_800_000_000_000;

function playCanonicalSet(s: DeltaState): DeltaState {
  const champ = canPlayChampion(s) && s.cleared < 4;
  const prep = lockDeltaTactic(prepareDeltaMatch(s, champ, 'balanced'), 'balanced');
  return settleDeltaMatch(prep, 'balanced');
}

function makeArchiveSaveWithDuplicateAtCap(atLegacyCap: boolean): DeltaState {
  let s = createArchiveCareer(T0, 'sport-stable');
  // Play enough canonical sets to accumulate >= 100 PP (clearing 6-slot protection + earning duplicates)
  for (let i = 0; i < 80 && (s.archive?.ppHalf ?? 0) < 220; i++) s = playCanonicalSet(s);
  if (atLegacyCap) {
    // Advance economy lawfully to exact LEGACY_LEDGER_CAP_CENTS before opening duplicate cases
    const need = LEGACY_LEDGER_CAP_CENTS - s.athlete.economy.lifetimeEarnedCents;
    const credited = creditCash(s.athlete.economy, need, `delta:${s.txSeq + 1}:cap-fixture`);
    s = { ...s, txSeq: s.txSeq + 1, athlete: { ...s.athlete, economy: credited.ledger } };
  }
  // Buy sport archive cases until at least one duplicate draw occurs
  let foundDup = false;
  for (let i = 0; i < 16; i++) {
    const next = buyArchiveCase(s, 1, { kind: 'sport' }, s.archive!.revision);
    if (next === s) break;
    s = next;
    const last = s.archive!.cases.at(-1)!;
    if (last.draws.some(d => d.duplicate)) {
      foundDup = true;
      break;
    }
  }
  expect(foundDup).toBe(true);
  expect(validArchive(s)).toBe(true);
  return s;
}

describe('Ledger v1 -> v2 Migration, Clipped-Receipt Provenance & Tamper Rejection (§47.380)', () => {
  it('migrates an unclipped legacy save idempotently, preserves backup, and rejects tampering ABOVE legacy cap', () => {
    const v1 = makeArchiveSaveWithDuplicateAtCap(false);
    expect(v1.athlete.economy.lifetimeEarnedCents).toBeLessThan(LEGACY_LEDGER_CAP_CENTS);
    const rawV1 = serializeDelta(v1);

    const mig = migrateDeltaLedgerToV2(rawV1)!;
    expect(mig).not.toBeNull();
    expect(mig.migrated).toBe(true);
    expect(mig.backupRaw).toBe(rawV1);
    expect(mig.delta.athlete.economy.ledgerVersion).toBe(2);
    expect(mig.delta.athlete.economy.legacyProvenance?.clippedArchiveCases).toBeUndefined();

    // Tampering BELOW legacy cap on v1 save fails closed
    const v1DupIdx = v1.archive!.cases.findIndex(c => c.cashCents > 0);
    expect(v1DupIdx).toBeGreaterThanOrEqual(0);
    const v1Tampered: DeltaState = {
      ...v1,
      archive: { ...v1.archive!, cases: v1.archive!.cases.map((c, idx) => (idx === v1DupIdx ? { ...c, cashCents: 0 } : c)) },
    };
    expect(validArchive(v1Tampered)).toBe(false);
    expect(migrateDeltaLedgerToV2(serializeDelta(v1Tampered))).toBeNull();

    // Idempotent second call
    const mig2 = migrateDeltaLedgerToV2(mig.raw)!;
    expect(mig2.migrated).toBe(false);
    expect(mig2.raw).toBe(mig.raw);

    // Earn $50M (crossing far past the legacy $9.99M cap)
    const bigCredit = creditCash(mig.delta.athlete.economy, 5_000_000_000, `delta:${mig.delta.txSeq + 1}:big`);
    expect(bigCredit.applied).toBe(true);
    const rich: DeltaState = {
      ...mig.delta,
      txSeq: mig.delta.txSeq + 1,
      athlete: { ...mig.delta.athlete, economy: bigCredit.ledger },
    };
    expect(exceedsLegacyLedgerCeiling(rich)).toBe(true);
    expect(deserializeDelta(serializeDelta(rich))).not.toBeNull();

    // CRITICAL (§47.380 #1): Even though current lifetimeEarnedCents > legacy cap,
    // tampering an unclipped historical archive receipt MUST FAIL CLOSED!
    const dupIdx = rich.archive!.cases.findIndex(c => c.cashCents > 0);
    expect(dupIdx).toBeGreaterThanOrEqual(0);
    const tamperedCases = rich.archive!.cases.map((c, idx) => (idx === dupIdx ? { ...c, cashCents: 0 } : c));
    const tampered: DeltaState = { ...rich, archive: { ...rich.archive!, cases: tamperedCases } };
    expect(validArchive(tampered)).toBe(false);
    expect(deserializeDelta(serializeDelta(tampered))).toBeNull();
  });

  it('migrates a historically clipped v1 save, validates clipped pre-migration receipt after earning >$10M, and rejects tampering on BOTH old and new receipts', () => {
    const v1Clipped = makeArchiveSaveWithDuplicateAtCap(true);
    expect(v1Clipped.athlete.economy.lifetimeEarnedCents).toBe(LEGACY_LEDGER_CAP_CENTS);
    const clippedIdx = v1Clipped.archive!.cases.findIndex(c => c.draws.some(d => d.duplicate) && c.cashCents === 0);
    expect(clippedIdx).toBeGreaterThanOrEqual(0);

    const rawV1 = serializeDelta(v1Clipped);
    const mig = migrateDeltaLedgerToV2(rawV1)!;
    expect(mig).not.toBeNull();
    expect(mig.migrated).toBe(true);
    expect(mig.delta.athlete.economy.legacyProvenance?.clippedArchiveCases?.[clippedIdx]).toBe(0);

    // Earn +$25M after migration so lifetimeEarnedCents is far above legacy cap
    const boost = creditCash(mig.delta.athlete.economy, 2_500_000_000, `delta:${mig.delta.txSeq + 1}:post-mig`);
    let v2: DeltaState = {
      ...mig.delta,
      txSeq: mig.delta.txSeq + 1,
      athlete: { ...mig.delta.athlete, economy: boost.ledger },
    };
    expect(deserializeDelta(serializeDelta(v2))).not.toBeNull();

    // Open a NEW post-migration duplicate archive case -> must pay FULL unclipped cash!
    let postDupIdx = -1;
    for (let i = 0; i < 12; i++) {
      // Top up PP via canonical sets if needed
      let next = buyArchiveCase(v2, 1, { kind: 'sport' }, v2.archive!.revision);
      if (next === v2) {
        for (let k = 0; k < 8; k++) v2 = playCanonicalSet(v2);
        next = buyArchiveCase(v2, 1, { kind: 'sport' }, v2.archive!.revision);
      }
      if (next === v2) break;
      v2 = next;
      const lastIdx = v2.archive!.cases.length - 1;
      if (v2.archive!.cases[lastIdx]!.draws.some(d => d.duplicate) && v2.archive!.cases[lastIdx]!.cashCents > 0) {
        postDupIdx = lastIdx;
        break;
      }
    }
    expect(postDupIdx).toBeGreaterThan(clippedIdx);
    expect(deserializeDelta(serializeDelta(v2))).not.toBeNull();

    // Tamper 1: alter the pre-migration clipped receipt to a different clipped number -> REJECTED!
    const tamperOld = {
      ...v2,
      archive: {
        ...v2.archive!,
        cases: v2.archive!.cases.map((c, idx) => (idx === clippedIdx ? { ...c, cashCents: 1 } : c)),
      },
    };
    expect(validArchive(tamperOld)).toBe(false);

    // Tamper 2: clip the NEW post-migration duplicate receipt to 0 -> REJECTED!
    const tamperNew = {
      ...v2,
      archive: {
        ...v2.archive!,
        cases: v2.archive!.cases.map((c, idx) => (idx === postDupIdx ? { ...c, cashCents: 0 } : c)),
      },
    };
    expect(validArchive(tamperNew)).toBe(false);

    // Tamper 3: forge a legacyProvenance entry for the post-migration case -> REJECTED!
    const forgedProv: DeltaState = {
      ...tamperNew,
      athlete: {
        ...tamperNew.athlete,
        economy: {
          ...tamperNew.athlete.economy,
          legacyProvenance: {
            ...tamperNew.athlete.economy.legacyProvenance!,
            clippedArchiveCases: {
              ...tamperNew.athlete.economy.legacyProvenance!.clippedArchiveCases!,
              [postDupIdx]: 0,
            },
          },
        },
      },
    };
    expect(deserializeDelta(serializeDelta(forgedProv))).toBeNull();
  });

  it('preserves a legacy live match receipt clipped at $9.99M across v1 -> v2 migration and rejects mixed-version forgery', () => {
    let base = createArchiveCareer(T0, 'sport-stable');
    const need = LEGACY_LEDGER_CAP_CENTS - base.athlete.economy.lifetimeEarnedCents - 500;
    const topup = creditCash(base.athlete.economy, need, `delta:${base.txSeq + 1}:near-cap`);
    base = { ...base, txSeq: base.txSeq + 1, athlete: { ...base.athlete, economy: topup.ledger } };
    base = lockDeltaTactic(prepareDeltaMatch(base, false, 'balanced'), 'balanced');

    const saveV1 = { ...wrapCandidate(base, 1), rpg: freshRpg() };
    const setup = preparedLiveSetup(saveV1.delta, saveV1.rpg)!;
    const record = playLiveSet(setup, CONVERGENCE_SCALE, 'idle');
    const settled = applyCandidateLive(saveV1, record, record.outcome)!;
    expect(settled).not.toBeNull();
    // Live receipt was clipped to 500 cents headroom at legacy v1 cap
    expect(settled.result?.source === 'live' && settled.result.receipt.cashCents).toBe(500);
    expect(settled.delta.athlete.economy.lifetimeEarnedCents).toBe(LEGACY_LEDGER_CAP_CENTS);

    const rawV1 = encodeCandidate(settled);
    expect(decodeCandidate(rawV1)).not.toBeNull();

    // Migrate to v2: legacy live receipt remains valid under original v1 preparation context!
    const mig = migrateCandidateLedgerToV2(rawV1)!;
    expect(mig).not.toBeNull();
    expect(mig.migrated).toBe(true);
    expect(decodeCandidate(mig.raw)).not.toBeNull();

    // Reject mixed-version forgery: a v2 career without legacyProvenance referencing a v1 preparation fails closed!
    const strippedProv = {
      ...mig.save,
      delta: {
        ...mig.save.delta,
        athlete: {
          ...mig.save.delta.athlete,
          economy: { ...mig.save.delta.athlete.economy, legacyProvenance: undefined },
        },
      },
    };
    expect(decodeCandidate(encodeCandidate(strippedProv))).toBeNull();

    // Reject v1 decoder abuse: flag-off v1 save claiming > LEGACY_LEDGER_CAP_CENTS fails closed
    const badV1 = {
      ...settled.delta,
      athlete: {
        ...settled.delta.athlete,
        economy: {
          ...settled.delta.athlete.economy,
          cashCents: settled.delta.athlete.economy.cashCents + 100,
          lifetimeEarnedCents: LEGACY_LEDGER_CAP_CENTS + 100,
        },
      },
    };
    expect(deserializeDelta(serializeDelta(badV1))).toBeNull();
  });

  it('salvage refunds in v2 use durable incAuthority without needing earned headroom and never refund twice after 200-ID eviction', () => {
    const rawV1 = serializeDelta(createArchiveCareer(T0, 'sport-stable'));
    const mig = migrateDeltaLedgerToV2(rawV1)!;
    // Push v2 save right to MAX_TECHNICAL_LEDGER_CENTS, spend on v2 trainers, then damage inc block
    let eco = mig.delta.athlete.economy;
    const fill = MAX_TECHNICAL_LEDGER_CENTS - eco.lifetimeEarnedCents;
    eco = creditCash(eco, fill, `delta:${mig.delta.txSeq + 1}:fill`).ledger;
    const d0: DeltaState = { ...mig.delta, txSeq: mig.delta.txSeq + 1, athlete: { ...mig.delta.athlete, economy: eco } };
    let host: IncSave = reconcile({ ...wrapCandidate(d0), rpg: freshRpg() }, 'phase2-200', INC_VERSION_V2);
    host = act(host, { op: 'buy', track: 'power', count: 5 }, INC_VERSION_V2)!;
    const spentOnTrainers = host.inc!.spentCents;
    expect(spentOnTrainers).toBeGreaterThan(0);
    expect(host.delta.athlete.economy.incAuthority).toEqual({ spentCents: spentOnTrainers, refundedCents: 0 });

    // Corrupt local/tier while preserving spentCents: v2 salvage MUST refund via refundIncCash even at 0 earned headroom!
    const brokenBlock = { ...host.inc!, tier: 999 };
    const damaged: IncSave = { ...host, inc: brokenBlock as unknown as IncSave['inc'] };
    const recovered = reconcile(damaged, 'phase2-200', INC_VERSION_V2);
    expect(recovered.inc!.last).toEqual({ kind: 'recovered', refundCents: spentOnTrainers, levelsKept: false });
    expect(recovered.delta.athlete.economy.cashCents).toBe(d0.athlete.economy.cashCents);
    expect(recovered.delta.athlete.economy.lifetimeSpentCents).toBe(0);
    expect(recovered.delta.athlete.economy.lifetimeEarnedCents).toBe(MAX_TECHNICAL_LEDGER_CENTS);
    expect(recovered.delta.athlete.economy.incAuthority).toEqual({
      spentCents: spentOnTrainers,
      refundedCents: spentOnTrainers,
    });

    // Spend unrelated cash and push 220 transactions to evict v02-recover-1 from processedTxIds
    let afterEco = recovered.delta.athlete.economy;
    afterEco = debitCash(afterEco, spentOnTrainers, 'tx_respend').ledger;
    for (let i = 0; i < 220; i++) {
      afterEco = debitCash(afterEco, 1, `tx_evict_d_${i}`).ledger;
    }
    // Re-inject the EXACT same corrupt block -> durable incAuthority prevents double refund!
    const replayDamaged: IncSave = {
      ...recovered,
      delta: { ...recovered.delta, athlete: { ...recovered.delta.athlete, economy: afterEco } },
      inc: brokenBlock as unknown as IncSave['inc'],
    };
    const replayRec = reconcile(replayDamaged, 'phase2-200', INC_VERSION_V2);
    expect(replayRec.inc!.last).toEqual({ kind: 'recovered', refundCents: 0, levelsKept: false });
    expect(replayRec.delta.athlete.economy.cashCents).toBe(afterEco.cashCents);
  });

  it('bounds passive income elapsed independently of content and training timers across 30-day offline intervals', () => {
    const rawV1 = serializeDelta(createArchiveCareer(T0, 'sport-stable'));
    const mig = migrateDeltaLedgerToV2(rawV1)!;
    // The migrated v2 ledger cannot be paired with the default legacy extension.
    const base = { ...wrapCandidate(mig.delta), rpg: freshRpg() };
    expect(reconcile(base)).toBe(base);
    let host: IncSave = reconcile(base, 'phase2-200', INC_VERSION_V2);
    host = {
      ...host,
      inc: { ...host.inc!, fans: 100_000, fansFrom: { matches: 100_000, content: 0 } },
    };
    host = act(host, { op: 'content' }, INC_VERSION_V2)!;
    expect(host.inc!.content?.remainingMs).toBe(60_000);

    // Advance clock 30 days offline: content finishes cleanly, bank fills to exact 8h cap with zero overflow
    const thirtyDaysLater = host.delta.clockMs + 30 * 86_400_000;
    const after = reconcile({ ...host, delta: { ...host.delta, clockMs: thirtyDaysLater } }, 'phase2-200', INC_VERSION_V2);
    expect(after.inc!.content).toBeNull();
    expect(after.inc!.contentDone).toBe(1);
    expect(Number.isSafeInteger(after.inc!.bankCents)).toBe(true);
    expect(after.inc!.bankCents).toBeGreaterThan(0);
    expect(after.inc!.remainder).toBe(0);
  });
});
