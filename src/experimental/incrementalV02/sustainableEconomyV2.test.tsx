import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  creditCash,
  formatCashCents,
  formatCompactCashCents,
} from '../../core/economy/ledger';
import { freshRpg } from '../../lib/legacies/progression';
import { MemoryAuthority } from '../liveSettlement/authority';
import { CandidateCareer } from '../liveSettlement/candidateCareer';
import { CANDIDATE_SLOT, decodeCandidate, encodeCandidate, wrapCandidate } from '../liveSettlement/candidateSave';
import { createArchiveCareer } from '../v10g/sportFirst';
import { deserializeDelta, serializeDelta } from '../w19/deltaStorage';
import {
  audienceRate,
  contentFans,
  CONTROL_160,
  CONTROL_160_V2,
  globalOrdinal,
  PHASE2,
  PHASE2_V2,
  tierCap,
  TRACKS,
  validIncConfig,
  yieldAt,
} from './economy';
import { incExtension, type IncSave } from './extension';
import {
  inc2CareerDb,
  inc2Carry,
  inc2CupDb,
  inc2EcoV2Enabled,
  INC2_CAREER_DB,
  INC2_CUP_DB,
  INC2_V2_CAREER_DB,
  INC2_V2_CUP_DB,
} from './flag';
import { IncHomePanel } from './IncHomePanel';
import {
  enableExpandedLedgerOnFreshDelta,
  exceedsLegacyLedgerCeiling,
  migrateDisposableIncV1ToV2,
} from './ledgerMigration';
import {
  act,
  CURRENT_PINS,
  INC_VERSION,
  INC_VERSION_V2,
  incompatibleInc,
  investedCents,
  moveQuote,
  reconcile,
  trackYield,
  V1_PINS,
  validInc,
} from './state';

const T0 = 1_800_000_000_000;
const CHAIN = 'finish=1&beta=1&living=1&integrity=1&legacies=1&convergence=1&closure=1&experience=1&quickwins=1&premium2=1&complete=1&grand=1&floors=1&wave1=1&continuous=1&next=1&follow=1&journeys=1&outcomes=1';

describe('Sustainable Audience Economy v2 (F1_fame_reach, §47.380)', () => {
  it('preserves immutable v1 pins verbatim and validates v2 F1_fame_reach parameters', () => {
    expect(CURRENT_PINS['phase2-200']).toBe(V1_PINS['phase2-200']);
    expect(CURRENT_PINS['control-160']).toBe(V1_PINS['control-160']);
    expect(CURRENT_PINS['phase2-200-v2']).not.toBe(CURRENT_PINS['phase2-200']);
    expect(PHASE2.fanCurve).toBeUndefined();
    expect(CONTROL_160.fanCurve).toBeUndefined();
    expect(PHASE2_V2).toMatchObject({
      fanCurve: 'f1-fame-reach',
      contentFans: 20,
      computerFanExp: 0.60,
      reachBase: 350,
      reachFameExp: 1.35,
      reachPcExp: 0.45,
      audienceExp: 0.85,
      r: 1.06,
      capHours: 8,
    });
    expect(validIncConfig(PHASE2)).toBe(true);
    expect(validIncConfig(PHASE2_V2)).toBe(true);
    expect(validIncConfig(CONTROL_160_V2)).toBe(true);
    expect(validIncConfig({ ...PHASE2_V2, reachBase: 0 })).toBe(false);
    expect(validIncConfig({ ...PHASE2_V2, computerFanExp: 0 })).toBe(false);
    expect(validIncConfig({ ...PHASE2_V2, capHours: 0 })).toBe(false);
  });

  it('F1_fame_reach is nondecreasing in computer yield and sporting fame, nonincreasing in fans, floor 1, no hard cap', () => {
    const sampleFans = [0, 100, 1_000, 10_000, 100_000, 1_000_000, 50_000_000, 1_000_000_000];
    // Nondecreasing in Computer global level 0..199 across all fan counts and milestones
    for (const ms of [0, 1, 4, 7]) {
      for (const f of sampleFans) {
        let prev = 0;
        for (let g = 0; g < 200; g++) {
          const y = yieldAt(PHASE2_V2, g);
          const gain = contentFans(PHASE2_V2, y, ms, f);
          expect(Number.isSafeInteger(gain)).toBe(true);
          expect(gain).toBeGreaterThanOrEqual(1);
          expect(gain).toBeGreaterThanOrEqual(prev);
          prev = gain;
        }
      }
    }
    // Nondecreasing in sporting milestones 0..10
    for (const g of [0, 24, 99, 149, 199]) {
      const y = yieldAt(PHASE2_V2, g);
      for (const f of sampleFans) {
        let prev = 0;
        for (let ms = 0; ms <= 10; ms++) {
          const gain = contentFans(PHASE2_V2, y, ms, f);
          expect(gain).toBeGreaterThanOrEqual(prev);
          prev = gain;
        }
      }
    }
    // Nonincreasing in existing fan count, never decays, hits floor 1 at very high fans
    const y150 = yieldAt(PHASE2_V2, 149);
    let prevFanGain = Number.MAX_SAFE_INTEGER;
    for (const f of sampleFans) {
      const gain = contentFans(PHASE2_V2, y150, 7, f);
      expect(gain).toBeLessThanOrEqual(prevFanGain);
      expect(gain).toBeGreaterThanOrEqual(1);
      prevFanGain = gain;
    }
    expect(contentFans(PHASE2_V2, yieldAt(PHASE2_V2, 0), 0, 1_000_000_000)).toBe(1);
    // Sporting milestone leverage: 7 milestones yields dramatically more fans than 0 milestones at 50k fans
    const gain0 = contentFans(PHASE2_V2, y150, 0, 50_000);
    const gain7 = contentFans(PHASE2_V2, y150, 7, 50_000);
    expect(gain7).toBeGreaterThan(gain0 * 20);
  });

  it('preview matches actual credited fans at defined clip completion event and preserves earned fans with zero decay', () => {
    const deltaV2 = enableExpandedLedgerOnFreshDelta(createArchiveCareer(T0, 'sport-stable'));
    let host: IncSave = reconcile({ ...wrapCandidate(deltaV2), rpg: freshRpg() }, 'phase2-200', INC_VERSION_V2);
    // Give realistic mid-career fan count & sporting milestones (4 cleared + 2 medals = 6)
    host = {
      ...host,
      delta: { ...host.delta, cleared: 4, arenaMedals: ['glass', 'overhead'] },
      inc: { ...host.inc!, fans: 25_000, fansFrom: { matches: 10_000, content: 15_000 } },
    };
    const previewGain = contentFans(PHASE2_V2, trackYield(host.inc!, 'computer'), 6, host.inc!.fans);
    const started = act(host, { op: 'content' }, INC_VERSION_V2)!;
    const finished = reconcile(
      { ...started, delta: { ...started.delta, clockMs: started.delta.clockMs + 60_000 } },
      'phase2-200',
      INC_VERSION_V2,
    );
    expect(finished.inc!.fans - host.inc!.fans).toBe(previewGain);
    expect(finished.inc!.fansFrom.content - host.inc!.fansFrom.content).toBe(previewGain);
    expect(finished.inc!.last).toEqual({ kind: 'content', fans: previewGain });

    // 30 days of inactivity never decays earned fans
    const later = reconcile(
      { ...finished, delta: { ...finished.delta, clockMs: finished.delta.clockMs + 30 * 86_400_000 } },
      'phase2-200',
      INC_VERSION_V2,
    );
    expect(later.inc!.fans).toBe(finished.inc!.fans);
    expect(later.inc!.bankCents).toBe(audienceRate(PHASE2_V2, finished.inc!.fans) * 8);
  });

  it('isolates v2 opt-in flag & DB namespaces and holds unknown/unmigrated configs fail-closed', async () => {
    expect(inc2EcoV2Enabled('', '/playtest')).toBe(false);
    expect(inc2EcoV2Enabled('?' + CHAIN + '&inc2=1', '/playtest')).toBe(false);
    expect(inc2EcoV2Enabled('?' + CHAIN + '&inc2=1&inc2eco=v2', '/career/live')).toBe(false);
    expect(inc2EcoV2Enabled('?' + CHAIN + '&inc2=1&inc2eco=v2', '/playtest')).toBe(true);
    expect(inc2CareerDb('?' + CHAIN + '&inc2=1')).toBe(INC2_CAREER_DB);
    expect(inc2CareerDb('?' + CHAIN + '&inc2=1&inc2eco=v2')).toBe(INC2_V2_CAREER_DB);
    expect(inc2CupDb('?' + CHAIN + '&inc2=1')).toBe(INC2_CUP_DB);
    expect(inc2CupDb('?' + CHAIN + '&inc2=1&inc2eco=v2')).toBe(INC2_V2_CUP_DB);
    expect(inc2Carry('?' + CHAIN + '&inc2=1&inc2eco=v2')).toBe('&inc2=1&inc2eco=v2');

    // v2 extension opens a fresh career in v2 ledger + v2 inc automatically
    const au = new MemoryAuthority();
    const careerV2 = new CandidateCareer(au, true, true, incExtension('phase2-200', INC_VERSION_V2));
    const opened = await careerV2.open(T0);
    const save = opened.save as IncSave;
    expect(save.delta.athlete.economy.ledgerVersion).toBe(2);
    expect(save.inc?.version).toBe(2);
    expect(save.inc?.configId).toBe('phase2-200-v2');

    // Unknown/future v3 config and unknown configId fail closed
    expect(incompatibleInc({ version: 3, ladder: 'phase2-200' }, INC_VERSION_V2)).toBe(true);
    expect(incompatibleInc({ version: 2, ladder: 'phase2-200', configId: 'unknown-cfg', configPin: 'abc' }, INC_VERSION_V2)).toBe(true);
    // Unmigrated v1 inc block fails closed under v2 extension (no silent auto-migration!)
    expect(incompatibleInc({ version: 1, ladder: 'phase2-200', configPin: V1_PINS['phase2-200'] }, INC_VERSION_V2)).toBe(true);
    // And v1 extension holds v2 block read-only/incompatible
    expect(incompatibleInc(save.inc, INC_VERSION)).toBe(true);

    // Committing a v3 future block is held untouched by v2 career authority
    const futureSave = { ...save, inc: { version: 3, future: true } as unknown as IncSave['inc'] };
    await au.commit(CANDIDATE_SLOT, opened.row.rev, encodeCandidate(futureSave));
    await expect(careerV2.open()).rejects.toThrow();
  });

  it('migrates a disposable v1 IncSave copy to v2 preserving earned state verbatim and rejects unknown configs', () => {
    let v1: IncSave = reconcile({ ...wrapCandidate(createArchiveCareer(T0, 'sport-stable')), rpg: freshRpg() });
    v1 = act(v1, { op: 'buy', track: 'power', count: 3 })!;
    v1 = {
      ...v1,
      inc: {
        ...v1.inc!,
        fans: 12_345,
        fansFrom: { matches: 4_000, content: 8_345 },
        bankCents: 4_200,
        remainder: 1_234_567,
      },
    };
    const rawV1 = encodeCandidate(v1);
    const mig = migrateDisposableIncV1ToV2(rawV1)!;
    expect(mig).not.toBeNull();
    expect(mig.migrated).toBe(true);
    expect(mig.backupRaw).toBe(rawV1);
    expect(mig.save.delta.athlete.economy.ledgerVersion).toBe(2);
    expect(mig.save.inc?.version).toBe(2);
    expect(mig.save.inc?.configId).toBe('phase2-200-v2');
    expect(mig.save.inc?.fans).toBe(12_345);
    expect(mig.save.inc?.local.power).toBe(3);
    expect(mig.save.inc?.bankCents).toBe(4_200);
    expect(mig.save.inc?.remainder).toBe(1_234_567);
    expect(mig.save.inc?.spentCents).toBe(v1.inc!.spentCents);
    expect(validInc(mig.save.inc, mig.save.delta, INC_VERSION_V2)).toBe(true);

    // Idempotent second migration
    const mig2 = migrateDisposableIncV1ToV2(mig.raw)!;
    expect(mig2.migrated).toBe(false);
    expect(mig2.raw).toBe(mig.raw);

    // Unknown v1 configPin fails closed
    const badSave: IncSave = { ...v1, inc: { ...v1.inc!, configPin: 'forged-pin' } };
    const badPin = encodeCandidate(badSave);
    expect(migrateDisposableIncV1ToV2(badPin)).toBeNull();

    // Backup/restore rollback proof: pre-migration backupRaw remains 100% valid under legacy v1 rules
    const restoredV1 = decodeCandidate(mig.backupRaw) as IncSave | null;
    expect(restoredV1).not.toBeNull();
    expect(restoredV1!.delta.athlete.economy.ledgerVersion).toBeUndefined();
    expect(validInc(restoredV1!.inc, restoredV1!.delta, INC_VERSION)).toBe(true);
    expect(restoredV1!.inc!.fans).toBe(12_345);
  });

  it('FIXTURE: completes the full 5-track 8-home 200-level ladder ($184,313,102.45) with exact tier continuity and round-trip serialization', () => {
    // Explicitly labeled test fixture: grants exact full-ladder cost to verify accounting, tier continuity & serialization.
    const exactFullCost = investedCents(PHASE2_V2, 7, { power: 25, agility: 25, control: 25, endurance: 25, computer: 25 });
    expect(exactFullCost).toBe(18_431_310_245); // $184,313,102.45

    let delta = enableExpandedLedgerOnFreshDelta(createArchiveCareer(T0, 'sport-stable'));
    const grant = creditCash(delta.athlete.economy, exactFullCost, 'delta:1:labeled-fixture-full-ladder');
    expect(grant.applied).toBe(true);
    delta = { ...delta, txSeq: 1, athlete: { ...delta.athlete, economy: grant.ledger } };
    let host: IncSave = reconcile({ ...wrapCandidate(delta), rpg: freshRpg() }, 'phase2-200', INC_VERSION_V2);

    for (let t = 0; t < PHASE2_V2.maxTiers; t++) {
      for (const track of TRACKS) {
        const bought = act(host, { op: 'buy', track, count: 'max' }, INC_VERSION_V2)!;
        expect(bought).not.toBeNull();
        expect(bought.inc!.local[track]).toBe(tierCap(PHASE2_V2, t));
        host = bought;
      }
      if (t + 1 < PHASE2_V2.maxTiers) {
        const prevMaxYield = trackYield(host.inc!, 'power');
        expect(moveQuote(host.inc!)).not.toBeNull();
        const moved = act(host, { op: 'move' }, INC_VERSION_V2)!;
        expect(moved).not.toBeNull();
        expect(moved.inc!.tier).toBe(t + 1);
        // Old tier max output === new tier min output (tier continuity)
        expect(trackYield(moved.inc!, 'power')).toBe(prevMaxYield);
        host = moved;
      }
    }
    expect(host.inc!.tier).toBe(7);
    expect(globalOrdinal(PHASE2_V2, host.inc!.tier, host.inc!.local.computer) + 1).toBe(200);
    expect(host.inc!.spentCents).toBe(exactFullCost);
    expect(host.delta.athlete.economy.cashCents).toBe(18_500); // exact starter $185 left
    expect(host.delta.athlete.economy.cashCents).toBe(
      host.delta.athlete.economy.lifetimeEarnedCents - host.delta.athlete.economy.lifetimeSpentCents,
    );
    expect(exceedsLegacyLedgerCeiling(host.delta)).toBe(true);

    // Full v2 serialization round-trip passes; legacy v1 decoder (ledgerVersion absent) rejects > $9.99M
    const rawDelta = serializeDelta(host.delta);
    const decodedDelta = deserializeDelta(rawDelta);
    expect(decodedDelta).not.toBeNull();
    expect(decodedDelta!.athlete.economy.lifetimeSpentCents).toBe(exactFullCost);
    const simulatedLegacyV1Decode = deserializeDelta(serializeDelta({
      ...host.delta,
      athlete: {
        ...host.delta.athlete,
        economy: { ...host.delta.athlete.economy, ledgerVersion: undefined, legacyProvenance: undefined },
      },
    }));
    expect(simulatedLegacyV1Decode).toBeNull();
    const encodedSave = encodeCandidate(host);
    expect(decodeCandidate(encodedSave)).not.toBeNull();
  });

  it('formats compact EN/RU currency cleanly >= $100k while keeping exact authoritative amounts accessible in IncHomePanel', () => {
    // Below $100,000: exact dollars & cents
    expect(formatCompactCashCents(18_500, 'en')).toBe('$185');
    expect(formatCompactCashCents(9_999_999, 'en')).toBe('$99,999.99');
    expect(formatCompactCashCents(9_999_999, 'ru')).toBe('$99,999.99');
    // At and above $100,000: compact localized display
    expect(formatCompactCashCents(10_000_000, 'en')).toBe('$100K');
    expect(formatCompactCashCents(10_000_000, 'ru')).toBe('$100 тыс.');
    expect(formatCompactCashCents(125_400_00, 'en')).toBe('$125.4K');
    expect(formatCompactCashCents(125_400_00, 'ru')).toBe('$125,4 тыс.');
    expect(formatCompactCashCents(125_000_000, 'en')).toBe('$1.25M');
    expect(formatCompactCashCents(125_000_000, 'ru')).toBe('$1,25 млн');
    expect(formatCompactCashCents(18_431_310_245, 'en')).toBe('$184.3M');
    expect(formatCompactCashCents(18_431_310_245, 'ru')).toBe('$184,3 млн');
    expect(formatCompactCashCents(672_000_000_000, 'en')).toBe('$6.72B');
    expect(formatCompactCashCents(672_000_000_000, 'ru')).toBe('$6,72 млрд');
    expect(formatCompactCashCents(9_000_000_000_000_000, 'en')).toBe('$90T');
    expect(formatCompactCashCents(9_000_000_000_000_000, 'ru')).toBe('$90 трлн');

    // IncHomePanel renders compact button text AND exact authoritative aria-label/title + exact receipt
    let delta = enableExpandedLedgerOnFreshDelta(createArchiveCareer(T0, 'sport-stable'));
    delta = {
      ...delta,
      txSeq: 1,
      athlete: {
        ...delta.athlete,
        economy: creditCash(delta.athlete.economy, 50_000_000_00, 'delta:1:ui-fixture').ledger,
      },
    };
    let host: IncSave = reconcile({ ...wrapCandidate(delta), rpg: freshRpg() }, 'phase2-200', INC_VERSION_V2);
    host = {
      ...host,
      inc: {
        ...host.inc!,
        tier: 5, // Home 6: prices > $100k
        local: { power: 24, agility: 24, control: 24, endurance: 24, computer: 24 },
        fans: 500_000,
        fansFrom: { matches: 100_000, content: 400_000 },
        bankCents: 15_000_000, // $150,000 exact
        last: { kind: 'collect', cents: 15_000_000 },
      },
    };
    const exactBank = formatCashCents(15_000_000); // $150,000
    const expectedPreview = contentFans(PHASE2_V2, trackYield(host.inc!, 'computer'), 0, 500_000);
    const htmlEn = renderToStaticMarkup(
      <IncHomePanel
        prop={{ inc: host.inc!, cashCents: host.delta.athlete.economy.cashCents, act: () => undefined }}
        state={host.delta}
        ru={false}
        t={en => en}
        disabled={false}
      />,
    );
    expect(htmlEn).toContain('+$150K');
    expect(htmlEn).toContain(`Collect ${exactBank} of passive income`);
    expect(htmlEn).toContain(`Collected ${exactBank}`);
    expect(htmlEn).toContain(`+${expectedPreview} fans`);

    const htmlRu = renderToStaticMarkup(
      <IncHomePanel
        prop={{ inc: host.inc!, cashCents: host.delta.athlete.economy.cashCents, act: () => undefined }}
        state={host.delta}
        ru={true}
        t={(_en, ru) => ru}
        disabled={false}
      />,
    );
    expect(htmlRu).toContain('+$150 тыс.');
    expect(htmlRu).toContain(`Собрать ${exactBank} пассивного дохода`);
    expect(htmlRu).toContain(`Собрано ${exactBank}`);
  });
});
