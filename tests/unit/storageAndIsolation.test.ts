import { describe, expect, it } from 'vitest';
import {
  BACKUP_SAVE_KEY,
  FutureSchemaError,
  IDB_NAME,
  InMemoryStorageAdapter,
  PRIMARY_SAVE_KEY,
  SaveConflictError,
  SharedInMemoryBacking,
  WRITER_LEASE_KEY,
  parseAndVerifyEnvelope,
} from '../../src/adapters/storage/saveStorage';
import { DIAG_STORAGE_KEY } from '../../src/adapters/diagnostics/localDiagnostics';
import { createInitialAthleteState } from '../../src/core/engine';
import { PRODUCT_ID, SAVE_SCHEMA_VERSION } from '../../src/core/types';

const T0 = 1_765_000_000_000;

describe('Storage Isolation, Backup Recovery & Multi-Tab Safety', () => {
  it('uses completely isolated Padel storage identifiers (zero Poker Life overlap)', () => {
    for (const key of [PRIMARY_SAVE_KEY, BACKUP_SAVE_KEY, WRITER_LEASE_KEY, IDB_NAME, DIAG_STORAGE_KEY]) {
      expect(key).toContain('padel_road_to_glory');
      expect(key.toLowerCase()).not.toContain('poker');
    }
  });

  it('strictly rejects foreign/Poker Life envelopes without migrating or altering them', () => {
    const foreignPayload = JSON.stringify({
      schemaVersion: 1,
      saveRevision: 4,
      savedAtMs: T0,
      checksum: 'deadbeef',
      state: { heroName: 'Alex', bankroll: 12000 },
    });
    const parsed = parseAndVerifyEnvelope(foreignPayload);
    expect(parsed.state).toBeNull();
    expect(parsed.error).toMatch(/different product/i);
  });

  it('recovers cleanly from backup when primary save is corrupted or tampered', async () => {
    const backing = new SharedInMemoryBacking();
    const adapter = new InMemoryStorageAdapter(backing, 'tab_a');
    const s1 = createInitialAthleteState('cafe_runner', T0, 'Elena');
    await adapter.save(s1, T0);
    const s2 = { ...s1, careerLevel: 2, reputation: 3 };
    await adapter.save(s2, T0 + 1000);

    // Corrupt primary save checksum
    backing.primary = '{"productId":"padel-road-to-glory","schemaVersion":1,"checksum":"bad","state":{}}';
    const loaded = await adapter.load();
    expect(loaded.state).not.toBeNull();
    expect(loaded.recoveredFromBackup).toBe(true);
    expect(loaded.state?.athleteName).toBe('Elena');
  });

  it('enforces read-only FutureSchemaError on newer schema versions', async () => {
    const backing = new SharedInMemoryBacking();
    const adapter = new InMemoryStorageAdapter(backing, 'tab_a');
    const state = createInitialAthleteState('club_intern', T0, 'Alex');

    backing.primary = JSON.stringify({
      productId: PRODUCT_ID,
      schemaVersion: SAVE_SCHEMA_VERSION + 2,
      saveRevision: 9,
      savedAtMs: T0,
      checksum: '0000',
      state: { ...state, schemaVersion: SAVE_SCHEMA_VERSION + 2 },
    });

    const loaded = await adapter.load();
    expect(loaded.state).toBeNull();
    expect(loaded.futureSchemaVersion).toBe(SAVE_SCHEMA_VERSION + 2);

    await expect(
      adapter.save({ ...state, schemaVersion: SAVE_SCHEMA_VERSION + 2 }, T0 + 1000),
    ).rejects.toBeInstanceOf(FutureSchemaError);
  });

  it('blocks concurrent second-tab writes via single-writer lease protection', async () => {
    const backing = new SharedInMemoryBacking();
    const tabA = new InMemoryStorageAdapter(backing, 'tab_a');
    const tabB = new InMemoryStorageAdapter(backing, 'tab_b');
    const state = createInitialAthleteState('weekend_recreational', T0, 'Alex');

    await tabA.save(state, T0);
    await expect(tabB.save(state, T0 + 1000)).rejects.toBeInstanceOf(SaveConflictError);
  });
});
