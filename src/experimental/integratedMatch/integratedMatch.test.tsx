import { PassThrough } from 'node:stream';
import type { ReactNode } from 'react';
import { renderToPipeableStream, renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { simulatePracticeMatch } from '../../core/match/practiceMatch';
import { PracticeMatchView } from '../../ui/components/PracticeMatchView';
import { validArchive } from '../bplus/archive';
import { artKit } from '../bplus/ArtSlice';
import { spectacleMode } from '../bplus/spectacle';
import { createArchiveCareer } from '../v10g/sportFirst';
import { careerVariant, isIntegratedMatchRoute } from '../v8c/variant';
import { lockDeltaTactic, prepareDeltaMatch, settleDeltaMatch } from '../w19/deltaEngine';
import { deserializeDelta, serializeDelta } from '../w19/deltaStorage';

function renderAfterSuspense(view: ReactNode): Promise<string> {
  return new Promise((resolve, reject) => {
    const output = new PassThrough();
    output.setEncoding('utf8');
    let html = '';
    output.on('data', (part: string) => { html += part; });
    output.on('end', () => resolve(html));
    output.on('error', reject);
    const stream = renderToPipeableStream(view, {
      onAllReady: () => stream.pipe(output),
      onError: reject,
    });
  });
}

describe('Integrated Native Match Challenger — Parity, Save Isolation & UI', () => {
  it('integrates into the authoritative working-main route/save namespace while keeping experimental saves isolated and recoverable', () => {
    const {
      key: mainKey,
      languageHref: mainHref,
      ...mainBase
    } = careerVariant('?sportfirst=bplus-sport-hybrid-art&framing=Cplus');
    const {
      key: expKey,
      languageHref: expHref,
      ...expBase
    } = careerVariant('?sportfirst=bplus-sport-integrated-match&framing=B&matchDebug=1');

    // Exact gameplay parity across main and isolated experimental routes
    expect(expBase).toEqual(mainBase);
    // Authoritative main route uses existing working-main save key and enables C+ match renderer
    expect(mainKey).toBe('padel_road_to_glory_experiment_bplus_hybrid_art_v1');
    expect(isIntegratedMatchRoute('?sportfirst=bplus-sport-hybrid-art')).toBe(true);
    // Experimental saves remain isolated & recoverable under their dedicated namespace
    expect(expKey).toBe('padel_road_to_glory_experiment_bplus_integrated_match_v1');
    expect(expKey).not.toBe(mainKey);
    expect(isIntegratedMatchRoute('?sportfirst=bplus-sport-integrated-match')).toBe(true);
    // PR76 route remains untouched
    expect(isIntegratedMatchRoute('?sportfirst=bplus-sport-athlete-identity')).toBe(false);

    expect(mainHref(true)).toContain('bplus-sport-hybrid-art');
    expect(expHref(false)).toContain('bplus-sport-integrated-match');
    expect(expHref(false)).toContain('framing=B');
    expect(expHref(false)).toContain('matchDebug=1');
    expect(expHref(false)).toContain('lang=ru');
    expect(spectacleMode('?sportfirst=bplus-sport-hybrid-art')).toBe('H');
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

  it('keeps the replay usable while its canvas loads, then renders the integrated EN and reduced-motion RU HUD', async () => {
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

    const replay = (locale: 'en' | 'ru', reducedMotion: boolean) => (
      <PracticeMatchView
        match={match}
        locale={locale}
        kitStage={1}
        reducedMotion={reducedMotion}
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
        rivalAxes={locale === 'en' ? { power: 4, agility: 4, control: 4 } : undefined}
      />
    );

    // The synchronous render cannot await the dynamic import, which should
    // leave the score and the playable legacy presentation in place.
    const pendingHtml = renderToStaticMarkup(replay('en', false));
    expect(pendingHtml).toContain('data-testid="rally-court"');
    expect(pendingHtml).toContain('data-testid="integrated-score-header"');
    expect(pendingHtml).not.toContain('data-testid="integrated-match-stage"');

    // Resolve the real Suspense boundary using the real lazy component,
    // not a mock renderer or a static import that hides the loading state.
    const streamed = await renderAfterSuspense(replay('en', false));
    expect(streamed).toContain('data-testid="integrated-match-stage"');
    // Streaming can include the original shell and a replacement segment.
    // Render the same, now resolved React.lazy to inspect settled markup.
    const enHtml = renderToStaticMarkup(replay('en', false));

    expect(enHtml).toContain('data-integrated-match="true"');
    expect(enHtml).toContain('data-testid="integrated-score-header"');
    expect(enHtml).toContain('data-testid="integrated-match-stage"');
    expect(enHtml).toContain('class="integrated-court-canvas"');
    expect(enHtml).not.toContain('data-testid="rally-court"');
    expect(enHtml).toContain('data-testid="integrated-hero-strip"');
    expect(enHtml).toContain('Alex');
    expect(enHtml).toContain('Backyard Rally');
    // Truthful identity: MUST NOT display side-inferred personal hit counts as recorded athlete stats
    expect(enHtml).not.toContain(' hits');
    // Dev-only diagnostics MUST NOT appear by default
    expect(enHtml).not.toContain('data-testid="integrated-match-debug"');

    const ruHtml = renderToStaticMarkup(replay('ru', true));

    expect(ruHtml).toContain('data-integrated-match="true"');
    expect(ruHtml).toContain('data-testid="integrated-match-stage"');
    expect(ruHtml).toContain('aria-label="Парный матч на корте:');
    expect(ruHtml).not.toContain('data-testid="rally-court"');
    expect(ruHtml).toContain('Бэкъярд Ралли');
    expect(ruHtml).toContain('Играть'); // Reduced motion starts paused cleanly
    expect(ruHtml).toContain('Итог');
    expect(ruHtml).not.toContain(' уд.');
    expect(ruHtml).not.toContain('data-testid="integrated-match-debug"');
  });
});
