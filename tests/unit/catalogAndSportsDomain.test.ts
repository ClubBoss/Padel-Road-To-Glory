import { describe, expect, it } from 'vitest';
import {
  EQUIPMENT_CATALOG,
  PARTNERS_CATALOG,
} from '../../src/content/catalogs/gameCatalog';
import { validateGameCatalog } from '../../src/content/validation/validateCatalog';
import { createInitialAthleteState, selectPartner, setPreferredSide } from '../../src/core/engine';
import {
  MATCH_CONTRACT_VERSION,
  createCourtPracticePreviewSnapshot,
} from '../../src/core/match/contracts';

const T0 = 1_765_000_000_000;

describe('Padel Sports Domain, Catalog Integrity & Match Contracts', () => {
  it('validates starter catalog referential integrity and $0 safe loops', () => {
    const result = validateGameCatalog();
    expect(result.errors).toEqual([]);
    expect(result.valid).toBe(true);
  });

  it('enforces genuine racket trade-offs across Light Control, Balanced Hybrid, and Heavy Power (no universal Power Score)', () => {
    const light = EQUIPMENT_CATALOG['racket_light_control']!.racketSpecs!;
    const hybrid = EQUIPMENT_CATALOG['racket_balanced_hybrid']!.racketSpecs!;
    const heavy = EQUIPMENT_CATALOG['racket_heavy_power']!.racketSpecs!;

    // Light Control leads control & maneuverability, trades off power
    expect(light.controlMod).toBeGreaterThan(hybrid.controlMod);
    expect(light.powerMod).toBeLessThan(0);

    // Heavy Power leads power, trades off control, maneuverability & fatigue load
    expect(heavy.powerMod).toBeGreaterThan(hybrid.powerMod);
    expect(heavy.controlMod).toBeLessThan(0);
    expect(heavy.maneuverabilityMod).toBeLessThan(0);
    expect(heavy.fatiguePerMatchMod).toBeGreaterThan(0);

    // Balanced Hybrid sits genuinely between specialist extremes
    expect(hybrid.powerMod).toBeGreaterThan(light.powerMod);
    expect(hybrid.powerMod).toBeLessThan(heavy.powerMod);
    expect(hybrid.controlMod).toBeGreaterThan(heavy.controlMod);
    expect(hybrid.controlMod).toBeLessThan(light.controlMod);
  });

  it('provides at least 3 distinct fictional candidate partners with side synergy calculation', () => {
    const partners = Object.values(PARTNERS_CATALOG);
    expect(partners.length).toBeGreaterThanOrEqual(3);
    const archetypes = new Set(partners.map((p) => p.archetype));
    expect(archetypes.size).toBe(3);

    let state = createInitialAthleteState('cafe_runner', T0, 'Alex');
    // Mateo prefers Left; setting player to Right yields natural split
    state = setPreferredSide(state, 'right');
    state = selectPartner(state, 'partner_mateo').state;
    const natPreview = createCourtPracticePreviewSnapshot(state);
    expect(natPreview.sideFit).toBe('natural');
    expect(natPreview.partnerSide).toBe('left');

    // Setting player to Left forces adjusted split with Mateo
    const adjState = setPreferredSide(state, 'left');
    const adjPreview = createCourtPracticePreviewSnapshot(adjState);
    expect(adjPreview.sideFit).toBe('adjusted');
    expect(adjPreview.partnerSide).toBe('right');
  });

  it('enforces P00 Court Preview grants $0 / 0 XP / 0 Rating and reserves P05.TACTICAL-MOMENTS cleanly', () => {
    const state = createInitialAthleteState('club_intern', T0, 'Alex');
    const preview = createCourtPracticePreviewSnapshot(state);

    expect(preview.contractVersion).toBe(MATCH_CONTRACT_VERSION);
    expect(preview.isPlaceholderPreview).toBe(true);
    expect(preview.grantsCashCents).toBe(0);
    expect(preview.grantsCareerXp).toBe(0);
    expect(preview.grantsRatingDelta).toBe(0);
    expect(preview.recordsCareerResult).toBe(false);
    expect(preview.tacticalReservation.backlogId).toBe('P05.TACTICAL-MOMENTS');
    expect(preview.tacticalReservation.supportedModes).toEqual(['auto', 'tactical', 'training']);
    expect(preview.tacticalReservation.mutatesPastEvents).toBe(false);
  });
});
