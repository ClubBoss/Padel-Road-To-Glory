/**
 * Explicit, one-time, fail-closed v1 -> v2 ledger & economy migration for isolated disposable saves.
 *
 * Governance rules (Atlas §§47.380–381):
 * - Validates the raw v1 save strictly under exact legacy v1 rules BEFORE migrating.
 * - Never runs automatically on flag-off paths or real player profiles.
 * - Preserves an immutable pre-migration backup snapshot (`backupRaw`).
 * - Never alters historical cash, lifetimeEarnedCents, lifetimeSpentCents, or past receipts.
 * - Captures narrowly scoped `legacyProvenance` for pre-migration clipped receipts ONLY when
 *   pre-migration `lifetimeEarnedCents === LEGACY_LEDGER_CAP_CENTS`.
 * - Initializes durable `incAuthority` from strictly validated pre-migration infrastructure spend only.
 * - Strictly idempotent on already-migrated v2 saves.
 *
 * Explicit Disposable Migration & Backup Procedure:
 * 1. Export/read the serialized JSON of a disposable v1 copy (leaving the original v1 DB untouched).
 * 2. Call `migrateDisposableIncV1ToV2(rawV1Json)` (or `migrateDeltaLedgerToV2` for DeltaState-only).
 *    If it returns `null`, stop: the input failed strict v1 validation or has an unknown/future config.
 * 3. Persist `result.backupRaw` as an immutable pre-migration backup snapshot before writing v2.
 * 4. Write `result.raw` only into the isolated v2 database (`INC2_V2_CAREER_DB = 'padel_antigravity_ledger_eco_v2'`).
 * 5. Rollback: if the v2 save has not crossed $9,999,999.99, `result.backupRaw` restores the exact
 *    pre-migration v1 state; once v2 earnings exceed $9,999,999.99, downgrade to pre-v2 decoders is
 *    one-way and rollback MUST restore from `result.backupRaw` (or the untouched v1 DB).
 */

import {
  LEGACY_LEDGER_CAP_CENTS,
  type LegacyLedgerProvenance,
} from '../../core/economy/ledger';
import { collectArchiveLegacyClips } from '../bplus/archive';
import {
  decodeCandidate,
  encodeCandidate,
  type CandidateSave,
} from '../liveSettlement/candidateSave';
import { collectEquipmentLegacyClips } from '../v10b/rewards';
import type { DeltaState } from '../w19/deltaEngine';
import { deserializeDelta, serializeDelta } from '../w19/deltaStorage';
import { tierCap, TRACKS } from './economy';
import type { IncSave } from './extension';
import {
  configIdFor,
  configOf,
  incompatibleIncHost,
  investedCents,
  CURRENT_PINS,
  INC_VERSION,
  INC_VERSION_V2,
  validInc,
  type IncState,
} from './state';

export interface MigratedDeltaResult {
  delta: DeltaState;
  raw: string;
  backupRaw: string;
  migrated: boolean;
}

export interface MigratedCandidateResult {
  save: CandidateSave;
  raw: string;
  backupRaw: string;
  migrated: boolean;
}

/** Upgrades a fresh DeltaState (no prior v1 history) into an expanded v2 ledger with zero-initialized incAuthority. */
export function enableExpandedLedgerOnFreshDelta(delta: DeltaState): DeltaState {
  if (delta.athlete.economy.ledgerVersion === 2 && delta.athlete.economy.incAuthority) return delta;
  if (delta.matchSeq !== 0 || delta.txSeq !== 0) {
    throw new Error('Use migrateDeltaLedgerToV2 for saves with existing history.');
  }
  return {
    ...delta,
    athlete: {
      ...delta.athlete,
      economy: {
        ...delta.athlete.economy,
        ledgerVersion: 2,
        incAuthority: delta.athlete.economy.incAuthority ?? { spentCents: 0, refundedCents: 0 },
      },
    },
  };
}

function buildLegacyProvenance(delta: DeltaState): LegacyLedgerProvenance {
  const clippedArchiveCases = collectArchiveLegacyClips(delta);
  const clippedEquipmentCases = collectEquipmentLegacyClips(delta);
  return {
    priorLifetimeEarnedCents: delta.athlete.economy.lifetimeEarnedCents,
    migratedAtMatchSeq: delta.matchSeq,
    migratedAtTxSeq: delta.txSeq,
    archiveCasesCount: delta.archive?.cases.length ?? 0,
    equipmentCasesCount: delta.equipment?.cases.length ?? 0,
    ...(clippedArchiveCases ? { clippedArchiveCases } : {}),
    ...(clippedEquipmentCases ? { clippedEquipmentCases } : {}),
  };
}

/**
 * Validates and migrates a raw serialized DeltaState from v1 ($9.99M cap) to v2 ($90T technical envelope).
 * Returns null if the raw input fails exact validation or fails post-migration round-trip verification.
 */
export function migrateDeltaLedgerToV2(rawDeltaJson: string): MigratedDeltaResult | null {
  const validated = deserializeDelta(rawDeltaJson);
  if (!validated) return null;
  if (validated.athlete.economy.ledgerVersion === 2) {
    return { delta: validated, raw: rawDeltaJson, backupRaw: rawDeltaJson, migrated: false };
  }
  const provenance = buildLegacyProvenance(validated);
  const upgraded: DeltaState = {
    ...validated,
    athlete: {
      ...validated.athlete,
      economy: {
        ...validated.athlete.economy,
        ledgerVersion: 2,
        incAuthority: { spentCents: 0, refundedCents: 0 },
        legacyProvenance: provenance,
      },
    },
  };
  const encoded = serializeDelta(upgraded);
  const verified = deserializeDelta(encoded);
  if (!verified || verified.athlete.economy.ledgerVersion !== 2) return null;
  return { delta: verified, raw: encoded, backupRaw: rawDeltaJson, migrated: true };
}

/**
 * Validates and migrates a raw serialized CandidateSave (disposable copy) from ledger v1 to v2.
 * Preserves live match preparation snapshots, receipts, RPG state, and pre-migration backup verbatim.
 */
export function migrateCandidateLedgerToV2(rawCandidateJson: string): MigratedCandidateResult | null {
  // Never upgrade the ledger underneath a v1 inc block or bypass its principal checks.
  return migrateDisposableIncV1ToV2(rawCandidateJson);
}

export interface MigratedIncSaveResult {
  save: IncSave;
  raw: string;
  backupRaw: string;
  migrated: boolean;
}

/** v1 has no durable infrastructure ledger. Require the retained transaction
 * IDs to reconstruct the actual purchases (including full tiers and moves).
 * If necessary IDs were evicted, hold the original copy rather than guess. */
function legacyPrincipal(delta: DeltaState, inc: IncState): number | null {
  const c = configOf(inc);
  const cost = investedCents(c, inc.tier, inc.local);
  if (cost !== inc.spentCents || cost > delta.athlete.economy.lifetimeSpentCents) return null;
  const ids = delta.athlete.economy.processedTxIds;
  const levels = { power: 0, agility: 0, control: 0, endurance: 0, computer: 0 };
  let tier = 0, previous = 0;
  let start = ids.length;
  while (start > 0 && !/^delta:[0-9]+:v02-recover-/.test(ids[start - 1])) start--;
  for (const id of ids.slice(start)) {
    const tx = /^delta:([0-9]+):v02-([a-z]+)-([1-9][0-9]*)$/.exec(id);
    if (!tx) continue;
    const seq = Number(tx[1]), count = Number(tx[3]);
    if (seq <= previous || seq > delta.txSeq || !Number.isSafeInteger(count)) return null;
    previous = seq;
    if (tx[2] === 'move') {
      if (count !== tier + 1 || count > inc.tier || !TRACKS.every(t => levels[t] === tierCap(c, tier))) return null;
      tier++;
      for (const t of TRACKS) levels[t] = 0;
    } else {
      const track = TRACKS.find(t => t === tx[2]);
      if (!track || levels[track] + count > tierCap(c, tier)) return null;
      levels[track] += count;
    }
  }
  return tier === inc.tier && TRACKS.every(t => levels[t] === inc.local[t]) ? cost : null;
}

/**
 * Explicit one-time disposable-copy migration for a v1 CandidateSave (with optional v1 `inc` block)
 * into the isolated v2 ledger + F1_fame_reach audience economy.
 *
 * Preserves every earned balance, infrastructure level, fan count, bank balance, remainder,
 * bonus effort, reputation, and settled receipt verbatim. Fails closed on unknown/future configs.
 */
export function migrateDisposableIncV1ToV2(rawCandidateJson: string): MigratedIncSaveResult | null {
  const validated = decodeCandidate(rawCandidateJson) as IncSave | null;
  if (!validated) return null;
  const rawInc = validated.inc as unknown;
  if (validated.delta.athlete.economy.ledgerVersion === 2) {
    if (incompatibleIncHost(validated, INC_VERSION_V2) ||
        (rawInc !== undefined && !validInc(rawInc, validated.delta, INC_VERSION_V2))) return null;
    return { save: validated, raw: rawCandidateJson, backupRaw: rawCandidateJson, migrated: false };
  }
  if (rawInc !== undefined && !validInc(rawInc, validated.delta, INC_VERSION)) return null;
  const provenance = buildLegacyProvenance(validated.delta);
  let incV2: IncState | undefined;
  let initialIncSpent = 0;
  if (rawInc !== undefined) {
    const oldInc = rawInc as IncState;
    const nextConfigId = configIdFor(oldInc.ladder, INC_VERSION_V2);
    const principal = legacyPrincipal(validated.delta, oldInc);
    if (principal === null) return null;
    initialIncSpent = principal;
    incV2 = {
      ...oldInc,
      version: INC_VERSION_V2,
      configId: nextConfigId,
      configPin: CURRENT_PINS[nextConfigId],
      spentCents: initialIncSpent,
    };
  }
  const deltaV2: DeltaState = {
    ...validated.delta,
    athlete: {
      ...validated.delta.athlete,
      economy: {
        ...validated.delta.athlete.economy,
        ledgerVersion: 2,
        incAuthority: validated.delta.athlete.economy.incAuthority ?? {
          spentCents: initialIncSpent,
          refundedCents: 0,
        },
        ...(provenance ? { legacyProvenance: provenance } : {}),
      },
    },
  };
  if (incV2 && !validInc(incV2, deltaV2, INC_VERSION_V2)) return null;
  const upgraded: IncSave = {
    ...validated,
    delta: deltaV2,
    ...(incV2 ? { inc: incV2 } : {}),
  };
  const encoded = encodeCandidate(upgraded);
  const verified = decodeCandidate(encoded) as IncSave | null;
  if (
    !verified ||
    verified.delta.athlete.economy.ledgerVersion !== 2 ||
    (verified.inc !== undefined && !validInc(verified.inc, verified.delta, INC_VERSION_V2))
  ) {
    return null;
  }
  return { save: verified, raw: encoded, backupRaw: rawCandidateJson, migrated: true };
}

/** True if the save has crossed the legacy v1 ceiling and therefore cannot be loaded by pre-v2 decoders. */
export function exceedsLegacyLedgerCeiling(delta: DeltaState): boolean {
  const eco = delta.athlete.economy;
  return (
    eco.cashCents > LEGACY_LEDGER_CAP_CENTS ||
    eco.lifetimeEarnedCents > LEGACY_LEDGER_CAP_CENTS ||
    eco.lifetimeSpentCents > LEGACY_LEDGER_CAP_CENTS
  );
}
