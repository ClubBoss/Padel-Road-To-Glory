import { validTacticalFixture } from '../../core/match/localLeague';
import { validRacketTuning } from '../../core/progression/racketTuning';
import { validSponsorship } from '../../core/progression/sponsorship';
import { validDevelopment } from '../../core/progression/developmentPrograms';
/**
 * Isolated local-first versioned persistence for Padel: Road to Glory.
 *
 * Isolation guarantee (Checkpoint A):
 * - Uses strictly independent storage keys (`padel_road_to_glory_*`) and IndexedDB (`padel_road_to_glory_db`).
 * - Verifies `productId === 'padel-road-to-glory'` before accepting any envelope.
 * - NEVER reads, migrates, overwrites, or deletes Poker Life saves.
 * - Preserves checksum verification, automatic backup recovery, future-schema read-only safety,
 *   monotonic saveRevision, and single-writer cross-tab lease protection.
 */

import { coastalAcademyOpen, championsArenaOpen } from '../../core/world/worldJourney';
import { validHomeId } from '../../core/progression/housing';
import { validPersonalProject } from '../../core/progression/personalProjects';
import { validPairHistory } from '../../core/world/pairHistory';
import { validCup } from '../../core/match/regionalCup';
import { validContractProgress } from '../../core/progression/seasonContracts';
import { validLifeChoices } from '../../core/story/lifeEvents';
import { createLeagueProgress, isLeagueProgress, migrateV2League } from '../../core/match/localLeague';
import { syncDiscoveryState } from '../../core/discovery/discovery';
import {
  LEGACY_LEDGER_CAP_CENTS,
  MAX_TECHNICAL_LEDGER_CENTS,
  validIncRefundAuthority,
} from '../../core/economy/ledger';
import {
  PRODUCT_ID,
  SAVE_SCHEMA_VERSION,
  type AthleteState,
  type SaveEnvelope,
} from '../../core/types';

export const PRIMARY_SAVE_KEY = 'padel_road_to_glory_save_v1';
export const BACKUP_SAVE_KEY = 'padel_road_to_glory_backup_v1';
export const WRITER_LEASE_KEY = 'padel_road_to_glory_writer_lease_v1';
export const IDB_NAME = 'padel_road_to_glory_db';
export const IDB_STORE = 'saves';
export const IDB_PRIMARY_KEY = 'primary';
export const IDB_BACKUP_KEY = 'backup';

const WRITER_LEASE_TTL_MS = 12_000;

export class FutureSchemaError extends Error {
  readonly foundVersion: number;
  readonly supportedVersion: number;

  constructor(foundVersion: number, supportedVersion: number) {
    super(
      `Save file uses newer schema v${foundVersion} (app supports up to v${supportedVersion}). Loaded in read-only safety mode.`,
    );
    this.name = 'FutureSchemaError';
    this.foundVersion = foundVersion;
    this.supportedVersion = supportedVersion;
  }
}

export class SaveConflictError extends Error {
  readonly code: 'stale_revision' | 'writer_lease_held';
  readonly expectedRevision?: number;
  readonly actualRevision?: number;

  constructor(
    code: 'stale_revision' | 'writer_lease_held',
    message: string,
    expectedRevision?: number,
    actualRevision?: number,
  ) {
    super(message);
    this.name = 'SaveConflictError';
    this.code = code;
    this.expectedRevision = expectedRevision;
    this.actualRevision = actualRevision;
  }
}

export interface LoadSaveResult {
  state: AthleteState | null;
  recoveredFromBackup: boolean;
  futureSchemaVersion?: number;
  error?: string;
}

export interface SaveWriteResult {
  saved: boolean;
  revision: number;
}

export interface StorageAdapter {
  load(): Promise<LoadSaveResult>;
  save(state: AthleteState, nowMs: number): Promise<SaveWriteResult>;
  clear(): Promise<void>;
  exportJson(state: AthleteState, nowMs: number): string;
  importJson(rawJson: string): LoadSaveResult;
  acquireWriterLease?(nowMs: number): Promise<boolean>;
  releaseWriterLease?(): Promise<void>;
}

export function computeChecksum(payload: string): string {
  let hash = 5381;
  for (let i = 0; i < payload.length; i += 1) {
    hash = ((hash << 5) + hash + payload.charCodeAt(i)) >>> 0;
  }
  return hash.toString(16);
}

export function validateAthleteState(raw: unknown): raw is AthleteState {
  if (!raw || typeof raw !== 'object') return false;
  const s = raw as Record<string, unknown>;
  if (s.productId !== PRODUCT_ID) return false;
  if (typeof s.schemaVersion !== 'number' || !Number.isInteger(s.schemaVersion) || s.schemaVersion < 1) return false;
  if (typeof s.athleteName !== 'string' || typeof s.backgroundId !== 'string') return false;
  if (!s.axes || typeof s.axes !== 'object') return false;
  const axes = s.axes as Record<string, unknown>;
  if (
    !['power', 'agility', 'control'].every(k => typeof axes[k] === 'number' && Number.isSafeInteger(axes[k]) && (axes[k] as number) >= 0)
  ) {
    return false;
  }
  const offlineDevelopment = (s.offlineSummary as Partial<AthleteState['offlineSummary']>)?.developmentCompleted;
  if (!validDevelopment(s.developmentRun, true) || !validDevelopment(s.lastDevelopment, false)
    || !validDevelopment(offlineDevelopment, false)) return false;
  if (!s.economy || typeof s.economy !== 'object') return false;
  const eco = s.economy as Record<string, unknown>;
  if (eco.ledgerVersion !== undefined && eco.ledgerVersion !== 1 && eco.ledgerVersion !== 2) {
    return false;
  }
  if (eco.ledgerVersion !== 2 && (eco.legacyProvenance !== undefined || eco.incAuthority !== undefined)) {
    return false;
  }
  if (eco.incAuthority !== undefined && !validIncRefundAuthority(eco as unknown as AthleteState['economy'])) {
    return false;
  }
  const ecoCap = eco.ledgerVersion === 2 ? MAX_TECHNICAL_LEDGER_CENTS : LEGACY_LEDGER_CAP_CENTS;
  if (
    typeof eco.cashCents !== 'number' ||
    !Number.isSafeInteger(eco.cashCents) ||
    eco.cashCents < 0 ||
    eco.cashCents > ecoCap
  ) {
    return false;
  }
  if (
    eco.lifetimeEarnedCents !== undefined &&
    (typeof eco.lifetimeEarnedCents !== 'number' ||
      !Number.isSafeInteger(eco.lifetimeEarnedCents) ||
      eco.lifetimeEarnedCents < 0 ||
      eco.lifetimeEarnedCents > ecoCap)
  ) {
    return false;
  }
  if (
    eco.lifetimeSpentCents !== undefined &&
    (typeof eco.lifetimeSpentCents !== 'number' ||
      !Number.isSafeInteger(eco.lifetimeSpentCents) ||
      eco.lifetimeSpentCents < 0 ||
      eco.lifetimeSpentCents > ecoCap)
  ) {
    return false;
  }
  if (!s.readiness || typeof s.readiness !== 'object') return false;
  const needs = s.readiness as Record<string, unknown>;
  if (!['energy', 'nutrition', 'morale', 'fatigue'].every(k => typeof needs[k] === 'number' && Number.isFinite(needs[k]) && (needs[k] as number) >= 0 && (needs[k] as number) <= 100)) return false;
  if (!s.skills || typeof s.skills !== 'object' || !s.story || typeof s.story !== 'object') return false;
  const housing = (s.story as Record<string, unknown>).home;
  if (housing !== undefined && !validHomeId(housing)) return false;
  const choices = (s.story as Record<string, unknown>).lifeChoices;
  if (choices !== undefined && !validLifeChoices(choices)) return false;
  if (s.schemaVersion >= 3 && (!Number.isSafeInteger(s.rngCounter) || (s.rngCounter as number) < 0 || !Number.isSafeInteger(s.unspentAxisPoints) || (s.unspentAxisPoints as number) < 0)) return false;
  if (!Array.isArray(s.ownedItemIds) || !s.equippedItems || typeof s.equippedItems !== 'object') {
    return false;
  }
  if (s.schemaVersion === 2 && !migrateV2League(s.league, (s.story as AthleteState['story'] | undefined)?.completedTrainingSessions ?? 0)) return false;
  if (s.schemaVersion >= 3 && !isLeagueProgress(s.league)) return false;
  if (s.tacticalFixture !== undefined && (s.schemaVersion < 3 || !validTacticalFixture(s.tacticalFixture, s as unknown as AthleteState))) return false;
  if (s.sponsorship !== undefined && (s.schemaVersion < 3 || !validSponsorship(s.sponsorship, s as unknown as AthleteState))) return false;
  if (s.racketTuning !== undefined && (s.schemaVersion < 3 || !validRacketTuning(s.racketTuning, s as unknown as AthleteState))) return false;
  const visited=(s.story as Record<string,unknown>).coastalAcademyVisited;
  if(visited!==undefined&&(visited!==true||s.schemaVersion<3||!coastalAcademyOpen(s as unknown as AthleteState)))return false;
  const arenaVisited=(s.story as Record<string,unknown>).championsArenaVisited;
  if(arenaVisited!==undefined&&(arenaVisited!==true||s.schemaVersion<3||!championsArenaOpen(s as unknown as AthleteState)))return false;
  const contracts=(s.story as Record<string,unknown>).contracts;
  if(contracts!==undefined&&(s.schemaVersion<3||!validContractProgress(contracts,s as unknown as AthleteState)))return false;
  const cup=(s.story as Record<string,unknown>).cup;
  if(cup!==undefined&&(s.schemaVersion<3||!validCup(cup,s as unknown as AthleteState)))return false;
  const pairs=(s.story as Record<string,unknown>).pairHistory;
  if(pairs!==undefined&&(s.schemaVersion<3||!validPairHistory(pairs,s as unknown as AthleteState)))return false;
  const project=(s.story as Record<string,unknown>).personalProject;
  if(project!==undefined&&project!==null&&!validPersonalProject(project))return false;
  return true;
}

export function migrateAthleteState(raw: unknown): AthleteState | null {
  if (!validateAthleteState(raw)) return null;
  const state = raw as AthleteState;
  const normalized: AthleteState = {
    ...state,
    productId: PRODUCT_ID,
    schemaVersion: SAVE_SCHEMA_VERSION,
    league: state.schemaVersion < 2 ? createLeagueProgress() : state.schemaVersion === 2 ? migrateV2League(state.league, state.story.completedTrainingSessions)! : state.league,
    saveRevision:
      typeof state.saveRevision === 'number' && state.saveRevision >= 1 ? state.saveRevision : 1,
    activityQueue: Array.isArray(state.activityQueue) ? state.activityQueue : [],
    stoppedQueueNotice: state.stoppedQueueNotice ?? null,
    lastActivityReceipt: state.lastActivityReceipt ?? null,
    offlineSummary: state.offlineSummary ?? null,
    discovery: state.discovery
      ? state.discovery
      : {
          unlockedIds: ['room_home', 'work_and_needs', 'training_drills'],
          seenIds: ['room_home', 'work_and_needs', 'training_drills'],
          guidanceSkipped: false,
        },
  };
  return {
    ...normalized,
    discovery: syncDiscoveryState(normalized),
  };
}

export function serializeEnvelope(state: AthleteState, nowMs: number): string {
  const serializedState = JSON.stringify(state);
  const envelope: SaveEnvelope = {
    productId: PRODUCT_ID,
    schemaVersion: state.schemaVersion,
    saveRevision: state.saveRevision,
    savedAtMs: nowMs,
    checksum: computeChecksum(serializedState),
    state,
  };
  return JSON.stringify(envelope);
}

export function parseAndVerifyEnvelope(rawJson: string): {
  state: AthleteState | null;
  futureSchemaVersion?: number;
  error?: string;
} {
  try {
    const parsed = JSON.parse(rawJson) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') {
      return { state: null, error: 'Malformed save JSON.' };
    }
    // Reject non-Padel envelopes strictly
    if (parsed.productId !== PRODUCT_ID) {
      return {
        state: null,
        error: 'Incompatible save file (belongs to a different product).',
      };
    }
    const ver = typeof parsed.schemaVersion === 'number' ? parsed.schemaVersion : 0;
    if (ver > SAVE_SCHEMA_VERSION) {
      return {
        state: null,
        futureSchemaVersion: ver,
        error: `Save uses newer schema v${ver} (supported: v${SAVE_SCHEMA_VERSION}).`,
      };
    }
    const stateObj = parsed.state;
    if (!stateObj || typeof stateObj !== 'object' || (stateObj as Record<string, unknown>).schemaVersion !== ver) return { state: null, error: 'Envelope and state schema mismatch.' };
    const expectedChecksum = typeof parsed.checksum === 'string' ? parsed.checksum : '';
    const actualChecksum = computeChecksum(JSON.stringify(stateObj));
    if (!expectedChecksum || expectedChecksum !== actualChecksum) {
      return { state: null, error: 'Save checksum verification failed.' };
    }
    const migrated = migrateAthleteState(stateObj);
    if (!migrated) {
      return { state: null, error: 'Save structure failed validation.' };
    }
    return { state: migrated };
  } catch (err) {
    return {
      state: null,
      error: err instanceof Error ? err.message : 'Failed to parse save JSON.',
    };
  }
}

// ---------------------------------------------------------------------------
// IndexedDB Helpers (Isolated DB `padel_road_to_glory_db`)
// ---------------------------------------------------------------------------

function openIdb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idbGet(key: string): Promise<string | null> {
  const db = await openIdb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(key);
      req.onsuccess = () => resolve(typeof req.result === 'string' ? req.result : null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function idbSet(key: string, val: string): Promise<void> {
  const db = await openIdb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(val, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

async function idbDelete(key: string): Promise<void> {
  const db = await openIdb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

// ---------------------------------------------------------------------------
// Browser Persistent Adapter
// ---------------------------------------------------------------------------

interface WriterLease {
  tabId: string;
  expiresAtMs: number;
}

export class BrowserSaveStorageAdapter implements StorageAdapter {
  private readonly tabId: string;
  private lastKnownRevision = 0;
  private writeQueue: Promise<void> = Promise.resolve();

  constructor(tabId = `tab_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`) {
    this.tabId = tabId;
  }

  private readLease(): WriterLease | null {
    try {
      const raw = window.localStorage.getItem(WRITER_LEASE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as WriterLease;
      if (typeof parsed.tabId === 'string' && typeof parsed.expiresAtMs === 'number') {
        return parsed;
      }
      return null;
    } catch {
      return null;
    }
  }

  async acquireWriterLease(nowMs: number): Promise<boolean> {
    if (typeof window === 'undefined' || !window.localStorage) return true;
    const current = this.readLease();
    if (current && current.tabId !== this.tabId && current.expiresAtMs > nowMs) {
      return false;
    }
    const next: WriterLease = { tabId: this.tabId, expiresAtMs: nowMs + WRITER_LEASE_TTL_MS };
    try {
      window.localStorage.setItem(WRITER_LEASE_KEY, JSON.stringify(next));
      return true;
    } catch {
      return true;
    }
  }

  async releaseWriterLease(): Promise<void> {
    if (typeof window === 'undefined' || !window.localStorage) return;
    const current = this.readLease();
    if (current && current.tabId === this.tabId) {
      window.localStorage.removeItem(WRITER_LEASE_KEY);
    }
  }

  async load(): Promise<LoadSaveResult> {
    const idbPrimary = await idbGet(IDB_PRIMARY_KEY);
    const lsPrimary =
      typeof window !== 'undefined' && window.localStorage
        ? window.localStorage.getItem(PRIMARY_SAVE_KEY)
        : null;

    const primaryCandidates = [idbPrimary, lsPrimary].filter(Boolean) as string[];
    let futureSchemaFound: number | undefined;

    // Pick highest valid revision among primary mirrors
    let bestPrimary: AthleteState | null = null;
    for (const raw of primaryCandidates) {
      const parsed = parseAndVerifyEnvelope(raw);
      if (parsed.futureSchemaVersion) {
        futureSchemaFound = Math.max(futureSchemaFound ?? 0, parsed.futureSchemaVersion);
      }
      if (parsed.state) {
        if (!bestPrimary || parsed.state.saveRevision > bestPrimary.saveRevision) {
          bestPrimary = parsed.state;
        }
      }
    }

    if (futureSchemaFound) {
      return {
        state: null,
        recoveredFromBackup: false,
        futureSchemaVersion: futureSchemaFound,
        error: new FutureSchemaError(futureSchemaFound, SAVE_SCHEMA_VERSION).message,
      };
    }

    if (bestPrimary) {
      this.lastKnownRevision = bestPrimary.saveRevision;
      return { state: bestPrimary, recoveredFromBackup: false };
    }

    // Fallback to backup if primary was missing or corrupted
    const idbBackup = await idbGet(IDB_BACKUP_KEY);
    const lsBackup =
      typeof window !== 'undefined' && window.localStorage
        ? window.localStorage.getItem(BACKUP_SAVE_KEY)
        : null;

    const backupCandidates = [idbBackup, lsBackup].filter(Boolean) as string[];
    for (const raw of backupCandidates) {
      const parsed = parseAndVerifyEnvelope(raw);
      if (parsed.state) {
        this.lastKnownRevision = parsed.state.saveRevision;
        return { state: parsed.state, recoveredFromBackup: true };
      }
    }

    return { state: null, recoveredFromBackup: false };
  }

  async save(state: AthleteState, nowMs: number): Promise<SaveWriteResult> {
    let result!: SaveWriteResult;
    const run = async (): Promise<void> => {
      if (state.schemaVersion > SAVE_SCHEMA_VERSION) {
        throw new FutureSchemaError(state.schemaVersion, SAVE_SCHEMA_VERSION);
      }

      const leased = await this.acquireWriterLease(nowMs);
      if (!leased) {
        throw new SaveConflictError(
          'writer_lease_held',
          'Another active browser tab currently holds the Padel: Road to Glory save lock.',
        );
      }

      // Check existing persisted primary revision to prevent stale overwrites from another tab
      const existingRaw =
        typeof window !== 'undefined' && window.localStorage
          ? window.localStorage.getItem(PRIMARY_SAVE_KEY)
          : null;
      if (existingRaw) {
        const parsed = parseAndVerifyEnvelope(existingRaw);
        if (parsed.futureSchemaVersion) {
          throw new FutureSchemaError(parsed.futureSchemaVersion, SAVE_SCHEMA_VERSION);
        }
        if (parsed.state && parsed.state.saveRevision > this.lastKnownRevision) {
          throw new SaveConflictError(
            'stale_revision',
            'A newer save revision was written by another tab.',
            this.lastKnownRevision,
            parsed.state.saveRevision,
          );
        }
      }

      const nextRevision = Math.max(this.lastKnownRevision, state.saveRevision) + 1;
      const nextState: AthleteState = {
        ...state,
        productId: PRODUCT_ID,
        saveRevision: nextRevision,
      };
      const serialized = serializeEnvelope(nextState, nowMs);

      if (typeof window !== 'undefined' && window.localStorage) {
        if (existingRaw) {
          window.localStorage.setItem(BACKUP_SAVE_KEY, existingRaw);
        }
        window.localStorage.setItem(PRIMARY_SAVE_KEY, serialized);
      }
      // Advance revision atomically with localStorage write before async IDB mirror
      this.lastKnownRevision = nextRevision;

      const existingIdb = await idbGet(IDB_PRIMARY_KEY);
      if (existingIdb) {
        await idbSet(IDB_BACKUP_KEY, existingIdb);
      }
      await idbSet(IDB_PRIMARY_KEY, serialized);

      result = { saved: true, revision: nextRevision };
    };

    const nextOp = this.writeQueue.then(run, run);
    this.writeQueue = nextOp.then(
      () => undefined,
      () => undefined,
    );
    await nextOp;
    return result;
  }

  async clear(): Promise<void> {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(PRIMARY_SAVE_KEY);
      window.localStorage.removeItem(BACKUP_SAVE_KEY);
      await this.releaseWriterLease();
    }
    await idbDelete(IDB_PRIMARY_KEY);
    await idbDelete(IDB_BACKUP_KEY);
    this.lastKnownRevision = 0;
  }

  exportJson(state: AthleteState, nowMs: number): string {
    return serializeEnvelope(state, nowMs);
  }

  importJson(rawJson: string): LoadSaveResult {
    const parsed = parseAndVerifyEnvelope(rawJson);
    if (parsed.futureSchemaVersion) {
      return {
        state: null,
        recoveredFromBackup: false,
        futureSchemaVersion: parsed.futureSchemaVersion,
        error: parsed.error,
      };
    }
    return {
      state: parsed.state,
      recoveredFromBackup: false,
      error: parsed.error,
    };
  }
}

// ---------------------------------------------------------------------------
// Deterministic In-Memory Storage Adapter (Multi-Tab & Isolation Unit Tests)
// ---------------------------------------------------------------------------

export class SharedInMemoryBacking {
  primary: string | null = null;
  backup: string | null = null;
  lease: WriterLease | null = null;
  foreignKeys: Record<string, string> = {};
}

export class InMemoryStorageAdapter implements StorageAdapter {
  readonly backing: SharedInMemoryBacking;
  private readonly tabId: string;
  private lastKnownRevision = 0;

  constructor(backing = new SharedInMemoryBacking(), tabId = 'test_tab_1') {
    this.backing = backing;
    this.tabId = tabId;
  }

  async acquireWriterLease(nowMs: number): Promise<boolean> {
    const cur = this.backing.lease;
    if (cur && cur.tabId !== this.tabId && cur.expiresAtMs > nowMs) {
      return false;
    }
    this.backing.lease = { tabId: this.tabId, expiresAtMs: nowMs + WRITER_LEASE_TTL_MS };
    return true;
  }

  async releaseWriterLease(): Promise<void> {
    if (this.backing.lease?.tabId === this.tabId) {
      this.backing.lease = null;
    }
  }

  async load(): Promise<LoadSaveResult> {
    if (this.backing.primary) {
      const parsed = parseAndVerifyEnvelope(this.backing.primary);
      if (parsed.futureSchemaVersion) {
        return {
          state: null,
          recoveredFromBackup: false,
          futureSchemaVersion: parsed.futureSchemaVersion,
          error: parsed.error,
        };
      }
      if (parsed.state) {
        this.lastKnownRevision = parsed.state.saveRevision;
        return { state: parsed.state, recoveredFromBackup: false };
      }
    }
    if (this.backing.backup) {
      const parsed = parseAndVerifyEnvelope(this.backing.backup);
      if (parsed.state) {
        this.lastKnownRevision = parsed.state.saveRevision;
        return { state: parsed.state, recoveredFromBackup: true };
      }
    }
    return { state: null, recoveredFromBackup: false };
  }

  async save(state: AthleteState, nowMs: number): Promise<SaveWriteResult> {
    if (state.schemaVersion > SAVE_SCHEMA_VERSION) {
      throw new FutureSchemaError(state.schemaVersion, SAVE_SCHEMA_VERSION);
    }
    const leased = await this.acquireWriterLease(nowMs);
    if (!leased) {
      throw new SaveConflictError(
        'writer_lease_held',
        'Writer lease held by another tab.',
      );
    }
    if (this.backing.primary) {
      const existing = parseAndVerifyEnvelope(this.backing.primary);
      if (existing.futureSchemaVersion) {
        throw new FutureSchemaError(existing.futureSchemaVersion, SAVE_SCHEMA_VERSION);
      }
      if (existing.state && existing.state.saveRevision > this.lastKnownRevision) {
        throw new SaveConflictError(
          'stale_revision',
          'Newer revision exists in backing store.',
          this.lastKnownRevision,
          existing.state.saveRevision,
        );
      }
    }
    const nextRev = Math.max(this.lastKnownRevision, state.saveRevision) + 1;
    const nextState: AthleteState = { ...state, productId: PRODUCT_ID, saveRevision: nextRev };
    if (this.backing.primary) {
      this.backing.backup = this.backing.primary;
    }
    this.backing.primary = serializeEnvelope(nextState, nowMs);
    this.lastKnownRevision = nextRev;
    return { saved: true, revision: nextRev };
  }

  async clear(): Promise<void> {
    this.backing.primary = null;
    this.backing.backup = null;
    await this.releaseWriterLease();
    this.lastKnownRevision = 0;
  }

  exportJson(state: AthleteState, nowMs: number): string {
    return serializeEnvelope(state, nowMs);
  }

  importJson(rawJson: string): LoadSaveResult {
    const parsed = parseAndVerifyEnvelope(rawJson);
    return {
      state: parsed.state,
      recoveredFromBackup: false,
      futureSchemaVersion: parsed.futureSchemaVersion,
      error: parsed.error,
    };
  }
}
