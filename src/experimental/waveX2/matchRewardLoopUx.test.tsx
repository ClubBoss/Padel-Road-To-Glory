import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { freshArchive, type ArchiveCase, type ArchiveProgress } from '../bplus/archive';
import { masteryChest } from '../bplus/equipmentMastery';
import { NextClubCard } from '../careerWorld/ClubRoad';
import { CaseOpening, CaseSaved } from '../careerWorld/CaseOpening';
import { ChestRevealStage } from '../rewardExperience/ChestRevealStage';
import type { DeltaState } from '../w19/deltaEngine';

afterEach(() => vi.unstubAllGlobals());

const t = (en: string) => en;

describe('Match -> Result -> Reward -> Next Match UX wave invariants', () => {
  it('NextClubCard renders a single disclosure chevron without an extra inline › character', () => {
    const html = renderToStaticMarkup(
      <NextClubCard
        next={{
          club: 1,
          name: 'Regional Clay Circuit',
          pairs: ['Lina & Hugo', 'Rafa & Bea'],
          champion: 'Tomas & Valeria',
          sponsor: [600, 1200],
        }}
      />,
    );
    expect(html).toContain('<summary>Meet the new rivals</summary>');
    expect(html).not.toContain('Meet the new rivals <span');
  });

  it('S64 CaseOpening CSS clips horizontal overflow and contains modal overscroll', () => {
    const css = readFileSync(new URL('../careerWorld/caseOpening.css', import.meta.url), 'utf8');
    expect(css).toContain('overflow-x: clip');
    expect(css).toContain('overscroll-behavior: contain');
    expect(css).toContain('.cw-case-saved { display: flex; align-items: center; gap: 10px; width: 100%;');
  });

  it('S64-S67 CaseOpening preserves exact sequential reveal, stat delta pill, and balanced Cash/PP summary', () => {
    const id = '1:shorts:common' as const;
    const receipt = {
      kind: 'earned',
      milestone: 'milestone:first-win',
      seq: 1,
      tier: 1,
      draws: [{ id, duplicate: false }],
      ppHalf: 6,
      cashCents: 25,
    } as unknown as ArchiveCase;
    const state = {
      archive: { cases: [receipt], owned: [id], equipped: {} },
    } as unknown as DeltaState;
    const html = renderToStaticMarkup(
      <CaseOpening courtNoir firstJourney receipt={receipt} state={state} onWear={() => {}} onClose={() => {}} />,
    );
    expect(html).toContain('cw-reveal-delta');
    expect(html).toContain('data-loot="cash"');
    expect(html).toContain('data-loot="pp"');
    expect(html).toContain('+$0.25');
    expect(html).toContain('+3 Padel Points');
    expect(html).toContain('Wear &amp; continue');
    expect(html).toContain('Keep current kit');
    const saved = renderToStaticMarkup(<CaseSaved count={2} onOpen={() => {}} />);
    expect(saved).toContain('2 waiting at Home');
  });

  it('S33 PaidReceiptStage keeps opening chest neutral before reveal and shows upgrade verdict on item reveal', () => {
    const rareId = '1:shoes:rare' as const;
    const paid: ArchiveCase = {
      tier: 1,
      kind: 'sport',
      seq: 4,
      draws: [{ id: rareId, duplicate: false }],
      cashCents: 25,
      ppHalf: -24,
      masteryChest: masteryChest(1, false, 99),
    };
    const archive: ArchiveProgress = {
      ...freshArchive('sport-stable'),
      equipmentMastery: 1,
      cases: [paid],
      owned: [rareId],
      equipped: {},
    };
    // Fresh opening with motion enabled: must NOT spoil rare grade before reveal!
    vi.stubGlobal('window', { location: { search: '' }, matchMedia: () => ({ matches: true }) });
    const openingHtml = renderToStaticMarkup(
      <ChestRevealStage receipt={paid} archive={archive} title="Sport case" fresh ru={false} t={t} compact courtNoirPaid />,
    );
    expect(openingHtml).toContain('data-page="opening"');
    expect(openingHtml).toContain('data-grade="common"');
    expect(openingHtml).toContain('/assets/career-art/cases/common-closed.webp');
    expect(openingHtml).not.toContain('rare-ajar.webp');

    // Reduced-motion fresh reveal lands straight on item page with immediate upgrade verdict
    vi.stubGlobal('window', { location: { search: '' }, matchMedia: () => ({ matches: false }) });
    const itemHtml = renderToStaticMarkup(
      <ChestRevealStage receipt={paid} archive={archive} title="Sport case" fresh ru={false} t={t} compact courtNoirPaid />,
    );
    expect(itemHtml).toContain('data-page="item"');
    expect(itemHtml).toContain('data-grade="rare"');
    expect(itemHtml).toContain('data-testid="cn-paid-item-verdict"');
    expect(itemHtml).toContain('Upgrade');

    // Restored receipt starts directly at summary (claim once preserved)
    const restoredHtml = renderToStaticMarkup(
      <ChestRevealStage receipt={paid} archive={archive} title="Sport case" fresh={false} ru={false} t={t} compact courtNoirPaid />,
    );
    expect(restoredHtml).toContain('data-page="summary"');
    expect(restoredHtml).toContain('data-loot="cash"');
  });

  it('keeps the compact Home open-title badge in flow and reserves space for its subtitle', () => {
    const css = readFileSync(new URL('../careerWorld/clubRoad.css', import.meta.url), 'utf8');
    expect(css).toMatch(/\.pv-home-objective:has\(> \.cr-pips\.cr-plain\[data-open\]\)\s*\{[^}]*display: flex;[^}]*gap: 7px;/);
    expect(css).toMatch(/\.pv-home-objective > \.cr-pips\.cr-plain\[data-open\]\s*\{[^}]*position: static;[^}]*order: -1;[^}]*translate: none;/);
  });

  it('gives a diagnosed, still-open title defeat the same compact upper receipt as an ordinary loss', () => {
    const css = readFileSync(new URL('../careerWorld/screensPolish.css', import.meta.url), 'utf8');
    const scoped = '.is-defeat:is([data-receipt-adaptive], :where(:has(.cr-road[data-open][data-lost]):has(.living-result-earned-development:not([data-title-recovery]) > [data-testid="result-development"]))):has(.cw-loss > :is([data-testid="cw-loss-drill"], [data-testid="cw-loss-practice"]))';
    for (const part of ['.living-result-main', '.living-result-scorecard', '.living-result-top', '.living-result-board', '.cw-loss > .cw-loss-diagnosis']) {
      expect(css).toContain(scoped + ' ' + part + ' {');
    }
  });

  it('Court Noir Result uses a real painted matchday venue backdrop element and de-boxed hierarchy', () => {
    const css = readFileSync(new URL('../careerWorld/courtNoirResult.css', import.meta.url), 'utf8');
    expect(css).toContain('> .cn-result-venue-art');
    expect(css).toMatch(/\.living-result\[data-court-noir-result\] \.living-result-main\s*\{[^}]*background:\s*transparent/);
    expect(css).toContain('--cn-pair-bust: clamp(50px, 17vw, 72px)');
    expect(css).toContain('.living-result[data-court-noir-result].is-defeat .living-result-earned-development');
    const tsx = readFileSync(new URL('./LivingResult.tsx', import.meta.url), 'utf8');
    expect(tsx).toContain('className="cn-result-venue-art"');
    expect(tsx).toContain('/assets/career-art/matchday/');
  });

  it('keeps safe Keep/Done keyboard focus on earned summary and allows long currency values to wrap cleanly', () => {
    const caseTsx = readFileSync(new URL('../careerWorld/CaseOpening.tsx', import.meta.url), 'utf8');
    expect(caseTsx).toContain('(summary ? done.current : next.current)?.focus({ preventScroll: true })');
    expect(caseTsx).not.toContain('wearBtn');

    const caseCss = readFileSync(new URL('../careerWorld/caseOpening.css', import.meta.url), 'utf8');
    expect(caseCss).toContain(':focus-visible');
    expect(caseCss).toContain('.cw-case-extra { display: flex; flex-wrap: wrap;');
    expect(caseCss).toContain('overflow-wrap: anywhere');

    const id = '1:shorts:common' as const;
    const longReceipt = {
      kind: 'earned',
      milestone: 'milestone:title:4',
      seq: 42,
      tier: 4,
      draws: [{ id, duplicate: false }],
      ppHalf: 250,
      cashCents: 1_250_000,
    } as unknown as ArchiveCase;
    const state = {
      archive: { cases: [longReceipt], owned: [id], equipped: {} },
    } as unknown as DeltaState;
    const html = renderToStaticMarkup(
      <CaseOpening courtNoir receipt={longReceipt} state={state} onWear={() => {}} onClose={() => {}} />,
    );
    expect(html).toContain('+$12,500');
    expect(html).toContain('+125 Padel Points');
    expect(html).toContain('data-testid="cw-case-done"');
  });
});
