import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { simulatePracticeMatch } from '../../core/match/practiceMatch';
import { PracticeMatchView } from '../../ui/components/PracticeMatchView';
import { validArchive } from '../bplus/archive';
import { artKit } from '../bplus/ArtSlice';
import { spectacleMode } from '../bplus/spectacle';
import { createArchiveCareer } from '../v10g/sportFirst';
import { careerVariant } from '../v8c/variant';
import { lockDeltaTactic, prepareDeltaMatch, settleDeltaMatch } from '../w19/deltaEngine';
import { deserializeDelta, serializeDelta } from '../w19/deltaStorage';

describe('Integrated Native Match Challenger — Parity, Save Isolation & UI', () => {
  it('inherits PR76/PR77 gameplay semantics with isolated save key and EN/RU query preservation', () => {
    const {
      key: pr77Key,
      languageHref: pr77Href,
      integratedMatch: pr77Flag,
      ...pr77Base
    } = careerVariant('?sportfirst=bplus-sport-hybrid-art');
    const {
      key: chKey,
      languageHref: chHref,
      integratedMatch: chFlag,
      ...chBase
    } = careerVariant('?sportfirst=bplus-sport-integrated-match&framing=B&matchDebug=1');

    expect(chBase).toEqual(pr77Base);
    expect(pr77Flag).toBe(false);
    expect(chFlag).toBe(true);
    expect(chKey).toBe('padel_road_to_glory_experiment_bplus_integrated_match_v1');
    expect(chKey).not.toBe(pr77Key);
    expect(pr77Href(true)).toContain('bplus-sport-hybrid-art');
    expect(chHref(false)).toContain('bplus-sport-integrated-match');
    expect(chHref(false)).toContain('framing=B');
    expect(chHref(false)).toContain('matchDebug=1');
    expect(chHref(false)).toContain('lang=ru');
    expect(spectacleMode('?sportfirst=bplus-sport-integrated-match')).toBe('H');
  });

  it('preserves exact native outcome, reward, save, reload, and replay parity', () => {
    const seedNow = 1_735_000_000_000;
    const base = createArchiveCareer(seedNow, 'sport-stable');
    const challenger = createArchiveCareer(seedNow, 'sport-stable');

    // Open draft -> serialize/reload -> lock changeover tactic -> serialize/reload -> settle
    const draftA = prepareDeltaMatch(base, false, 'balanced');
    const draftB = deserializeDelta(serializeDelta(prepareDeltaMatch(challenger, false, 'balanced')))!;
    expect(draftB).toEqual(draftA);
    expect(validArchive(draftB)).toBe(true);

    const shiftedA = lockDeltaTactic(draftA, 'net_pressure');
    const shiftedB = deserializeDelta(serializeDelta(lockDeltaTactic(draftB, 'net_pressure')))!;
    expect(shiftedB).toEqual(shiftedA);
    expect(validArchive(shiftedB)).toBe(true);

    const settledA = settleDeltaMatch(shiftedA, 'net_pressure');
    const settledB = deserializeDelta(serializeDelta(settleDeltaMatch(shiftedB, 'net_pressure')))!;
    expect(settledB).toEqual(settledA);
    expect(validArchive(settledB)).toBe(true);
    expect(settledB.last?.match.finalScore).toEqual(settledA.last?.match.finalScore);
    expect(settledB.last?.cashCents).toBe(settledA.last?.cashCents);
    expect(settledB.last?.xp).toBe(settledA.last?.xp);
    expect(settledB.archive?.ppHalf).toBe(settledA.archive?.ppHalf);
    expect(settledB.archive?.cases).toEqual(settledA.archive?.cases);

    // Exactly-once settlement guarantee: re-invoking settleDeltaMatch after reload/replay MUST NOT duplicate rewards!
    const settledTwice = settleDeltaMatch(settledB, 'net_pressure');
    expect(settledTwice).toEqual(settledB);
    expect(settledTwice.bankCents).toBe(settledB.bankCents);
    expect(settledTwice.xp).toBe(settledB.xp);
    expect(settledTwice.matchSeq).toBe(settledB.matchSeq);
    expect(settledTwice.archive?.ppHalf).toBe(settledB.archive?.ppHalf);
  });

  it('renders consolidated single-athlete match HUD in EN and RU, hides dev diagnostics by default, and supports reduced motion', () => {
    const career = createArchiveCareer(1_735_000_000_000, 'sport-stable');
    const match = simulatePracticeMatch(
      career.athlete,
      'integrated-ui-seed',
      { name: 'Mia & Leo', axes: { power: 4, agility: 4, control: 4 } },
      'balanced',
      undefined,
      false,
      undefined,
      true,
      'causal_v4',
    );
    const heroEquip = artKit({
      racket: '1:racket:common',
      jersey: '1:jersey:common',
      overgrip: '1:overgrip:common',
      wristband: '1:wristband:common',
    });

    const enHtml = renderToStaticMarkup(
      <PracticeMatchView
        match={match}
        locale="en"
        kitStage={1}
        reducedMotion={false}
        onClose={() => undefined}
        presentationTier="local"
        artDirection="raster"
        finalUx
        consolidatedPresentation
        refinedPresentation
        visual
        integratedMatch
        heroEquipment={heroEquip}
        athleteAxes={career.athlete.axes}
        rivalAxes={{ power: 4, agility: 4, control: 4 }}
      />,
    );

    expect(enHtml).toContain('data-integrated-match="true"');
    expect(enHtml).toContain('data-testid="integrated-score-header"');
    expect(enHtml).toContain('data-testid="integrated-match-stage"');
    expect(enHtml).toContain('data-testid="integrated-hero-strip"');
    expect(enHtml).toContain('Alex');
    expect(enHtml).toContain('Backyard Rally');
    // Truthful identity: MUST NOT display side-inferred personal hit counts as recorded athlete stats
    expect(enHtml).not.toContain(' hits');
    // Dev-only diagnostics MUST NOT appear by default
    expect(enHtml).not.toContain('data-testid="integrated-match-debug"');

    const ruHtml = renderToStaticMarkup(
      <PracticeMatchView
        match={match}
        locale="ru"
        kitStage={1}
        reducedMotion
        onClose={() => undefined}
        presentationTier="local"
        artDirection="raster"
        finalUx
        consolidatedPresentation
        refinedPresentation
        visual
        integratedMatch
        heroEquipment={heroEquip}
        athleteAxes={career.athlete.axes}
      />,
    );

    expect(ruHtml).toContain('data-integrated-match="true"');
    expect(ruHtml).toContain('Бэкъярд Ралли');
    expect(ruHtml).toContain('Играть'); // Reduced motion starts paused cleanly
    expect(ruHtml).toContain('Итог');
    expect(ruHtml).not.toContain(' уд.');
    expect(ruHtml).not.toContain('data-testid="integrated-match-debug"');
  });
});
