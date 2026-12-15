import { describe, expect, it } from 'vitest';
import { creditCash } from '../../core/economy/ledger';
import { freshRpg } from '../../lib/legacies/progression';
import { MemoryAuthority } from '../liveSettlement/authority';
import { CandidateCareer } from '../liveSettlement/candidateCareer';
import { CANDIDATE_SLOT, encodeCandidate, wrapCandidate } from '../liveSettlement/candidateSave';
import { createArchiveCareer } from '../v10g/sportFirst';
import { buyHomeTrainingEquipment } from '../w19/deltaEngine';
import { TRACKS } from './economy';
import { incExtension, type IncSave } from './extension';
import { migrateCandidateLedgerToV2, migrateDisposableIncV1ToV2 as migrate } from './ledgerMigration';
import { act, reconcile, validInc } from './state';

const now = 1_800_000_000_000;
const legacy = (): IncSave => reconcile({
  ...wrapCandidate(buyHomeTrainingEquipment(createArchiveCareer(now, 'sport-stable'), 'power')),
  rpg: freshRpg(),
});
const upgraded = () => migrate(encodeCandidate(act(legacy(), { op: 'buy', track: 'power', count: 2 })!))!.save;
const ext = incExtension('phase2-200', 2);

describe('INT-03.C: refundable infrastructure principal', () => {
  it('does not turn unrelated gear debits into refundable principal, even for a same-price invented level', () => {
    const s = legacy();
    expect(s.delta.athlete.economy.lifetimeSpentCents).toBe(2000);
    for (const power of [0, 1]) {
      const raw = encodeCandidate({ ...s, inc: { ...s.inc!, spentCents: 2000, local: { ...s.inc!.local, power } } } as IncSave);
      expect(migrate(raw)).toBeNull();
      expect(migrateCandidateLedgerToV2(raw)).toBeNull();
    }
    expect(migrate(encodeCandidate(s))!.save.delta.athlete.economy.incAuthority?.spentCents).toBe(0);
  });

  it('holds a swapped track or evicted purchase provenance without modifying the original', () => {
    const s = act(legacy(), { op: 'buy', track: 'power', count: 1 })!;
    const swapped = { ...s, inc: { ...s.inc!, local: { ...s.inc!.local, power: 0, agility: 1 } } };
    expect(migrate(encodeCandidate(swapped))).toBeNull();
    const d = s.delta;
    let economy = d.athlete.economy;
    for (let i = 1; i <= 200; i++) economy = creditCash(economy, 1, 'delta:' + (d.txSeq + i) + ':fixture').ledger;
    const evicted = { ...s, delta: { ...d, txSeq: d.txSeq + 200, athlete: { ...d.athlete, economy } } };
    const raw = encodeCandidate(evicted);
    expect(migrate(raw)).toBeNull();
    expect(encodeCandidate(evicted)).toBe(raw);
  });

  it('fixture: preserves every paid track and move, income and backup across migration and repeat', () => {
    let s = legacy();
    const d = s.delta;
    const economy = creditCash(d.athlete.economy, 5_000_000, 'delta:2:fixture').ledger;
    s = { ...s, delta: { ...d, txSeq: 2, athlete: { ...d.athlete, economy } } };
    for (const track of TRACKS) s = act(s, { op: 'buy', track, count: 'max' })!;
    s = act(s, { op: 'move' })!;
    s = act(s, { op: 'buy', track: 'control', count: 1 })!;
    s = { ...s, inc: { ...s.inc!, bankCents: 888, remainder: 321 } };
    const raw = encodeCandidate(s);
    const result = migrate(raw)!;
    expect(result.backupRaw).toBe(raw);
    expect(result.save.inc).toMatchObject({ tier: 1, local: s.inc!.local, bankCents: 888, remainder: 321 });
    expect(result.save.delta.athlete.economy.incAuthority?.spentCents).toBe(s.delta.athlete.economy.lifetimeSpentCents - 2000);
    expect(migrate(result.raw)?.migrated).toBe(false);
  });

  it('holds plausible levels with conflicting principal before career writes, including missing block', async () => {
    const s = upgraded();
    for (const power of [1, 3]) {
      const inc = { ...s.inc!, local: { ...s.inc!.local, power }, spentCents: power === 1 ? 2000 : 4120 };
      const corrupt = { ...s, inc };
      expect(validInc(inc, s.delta, 2)).toBe(false);
      expect(reconcile(corrupt, 'phase2-200', 2)).toBe(corrupt);
      expect(act(corrupt, { op: 'collect' }, 2)).toBeNull();
      expect(migrate(encodeCandidate(corrupt))).toBeNull();
      const au = new MemoryAuthority();
      const career = new CandidateCareer(au, true, true, ext);
      const { row } = await career.open(now);
      await au.commit(CANDIDATE_SLOT, row.rev, encodeCandidate(corrupt));
      await expect(career.open(now)).rejects.toThrow();
    }
    const missing = { ...s, inc: undefined };
    expect(ext.incompatible!(missing)).toBe(true);
    expect(migrate(encodeCandidate(missing))).toBeNull();
  });

  it('holds conflicting spend before advancing; earned balances and pending income remain untouched', () => {
    const s = upgraded();
    const inc = { ...s.inc!, spentCents: 0, bankCents: 4200, remainder: 17 };
    expect(validInc(inc, s.delta, 2)).toBe(false);
    const corrupt = { ...s, inc };
    const raw = encodeCandidate(corrupt);
    expect(ext.incompatible!(corrupt)).toBe(true);
    expect(reconcile(corrupt, 'phase2-200', 2)).toBe(corrupt);
    expect(encodeCandidate(corrupt)).toBe(raw);
  });

  it('rejects mismatched route, ledger, block version and config rather than silently migrating', () => {
    const old = legacy(), v2 = upgraded();
    for (const s of [{ ...v2, delta: old.delta }, { ...old, delta: v2.delta },
      { ...v2, inc: { ...v2.inc!, configId: 'control-160-v2' as const } }]) {
      expect(ext.incompatible!(s)).toBe(true);
      expect(migrate(encodeCandidate(s))).toBeNull();
      expect(reconcile(s, 'phase2-200', 2)).toBe(s);
    }
    expect(incExtension('phase2-200').incompatible!(old)).toBe(false);
    expect(incExtension('phase2-200').incompatible!(v2)).toBe(true);
    expect(ext.incompatible!(old)).toBe(true);
    expect(ext.incompatible!(v2)).toBe(false);
  });
});
