import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { inspectArchivedReceive, inspectArchivedScenarios, parseScenarioManifest } from './archived-live-receive';

const ordinary = { champion: false, staminaCareerV1: 1, rivalName: 'Mia & Leo' };
const pin = { matchId: '0e4aa3bb7292b0', rivalName: 'Mia & Leo' };
const header = { kernelVersion: 'live-kernel-d23-rpg-stamina-1', matchId: pin.matchId, setup: ordinary };

describe('archived ordinary Live receiving verification', () => {
  it('only takes a detached, explicitly identified Live record, not a career envelope', () => {
    expect(() => inspectArchivedReceive({ row: { payload: 'not a record' } }, pin)).toThrow(/detached/i);
    expect(() => inspectArchivedReceive(header, { ...pin, matchId: 'other' })).toThrow(/identity/i);
    expect(() => inspectArchivedReceive(header, { ...pin, rivalName: 'other' })).toThrow(/identity/i);
  });

  it('refuses protected matches, series, A633 and legacy kernels before playback', () => {
    for (const setup of [
      { ...ordinary, champion: true },
      { ...ordinary, bo3Leg: {} },
      { ...ordinary, a633CareerV1: 1 },
    ]) expect(() => inspectArchivedReceive({ ...header, setup }, pin)).toThrow(/ordinary Stamina/i);
    expect(() => inspectArchivedReceive({ ...header, kernelVersion: 'live-kernel-convergence-v1' }, pin)).toThrow(/ordinary Stamina/i);
  });

  it('requires a verified completed record, not a hand-written header or a partial checkpoint', () => {
    expect(() => inspectArchivedReceive(header, pin)).toThrow(/invalid record/i);
    expect(() => inspectArchivedReceive({ ...header, attempts: [] }, pin)).toThrow(/invalid record/i);
  });

  // Use only an existing authorized detached QA record supplied out of tree.
  // No test generates a new match, fabricates results or embeds a private archive.
  it.skipIf(!process.env.PADEL_H68_MIA_RECORD)('reuses the same Mia & Leo serve and floor bounce, changing only the receiver', () => {
    const source = JSON.parse(readFileSync(process.env.PADEL_H68_MIA_RECORD!, 'utf8'));
    const before = structuredClone(source);
    const result = inspectArchivedReceive(source, pin);
    expect(result).toMatchObject({
      matchId: pin.matchId, rivalName: pin.rivalName, point: 8,
      serve: { server: 'mia', attempt: 1, deuce: true },
      baseline: { side: 'left', contact: { actor: 'alex', action: 'lob', tick: 174 } },
      alternative: { side: 'right', contact: { actor: 'mateo', action: 'lob', tick: 174 } },
    });
    expect(result.firstBounce).toMatchObject({ surface: 'floor', team: 'near' });
    expect(inspectArchivedReceive(source, pin)).toEqual(result);
    expect(source).toEqual(before);
  });
});

describe('bounded archive scenario manifest', () => {
  const entry = { file: 'local-archive.json', sha256: 'a'.repeat(64), ...pin, scenarios: ['post-glass', 'deuce-receive'] };
  it('accepts named selectors as data and refuses unknown variants, repeated IDs or excessive manifests', () => {
    expect(parseScenarioManifest({ archives: [entry] })).toEqual([entry]);
    expect(() => parseScenarioManifest({ archives: [{ ...entry, scenarios: ['change-power'] }] })).toThrow(/selector/i);
    expect(() => parseScenarioManifest({ archives: [{ ...entry, scenarios: ['post-glass', 'post-glass'] }] })).toThrow(/selector/i);
    expect(() => parseScenarioManifest({ archives: [entry, entry] })).toThrow(/duplicate/i);
    expect(() => parseScenarioManifest({ archives: Array(9).fill(entry) })).toThrow(/1–8/i);
    expect(() => parseScenarioManifest({ archives: [{ ...entry, sha256: 'not-a-pin' }] })).toThrow(/sha256/i);
  });

  it.skipIf(!process.env.PADEL_H68_MIA_RECORD)('reuses the same verified archive for both selectors without inventing a glass alternative', () => {
    const source = JSON.parse(readFileSync(process.env.PADEL_H68_MIA_RECORD!, 'utf8'));
    const report = inspectArchivedScenarios(source, pin, ['deuce-receive', 'post-glass']);
    expect(report).toEqual([
      expect.objectContaining({ scenario: 'deuce-receive', status: 'verified', point: 8 }),
      expect.objectContaining({ scenario: 'post-glass', status: 'verified', point: 1,
        glass: expect.objectContaining({ surface: 'glass', wall: 'side_right' }),
        contact: expect.objectContaining({ actor: 'alex', offGlass: true, action: 'glass_recover_bh' }),
      }),
    ]);
    expect(report[1]).not.toHaveProperty('alternative');
    expect(inspectArchivedScenarios(source, pin, ['post-glass'])).toEqual([report[1]]);
  });
});
