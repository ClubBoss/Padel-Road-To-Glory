import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { freshRpg } from '../../lib/legacies/progression';
import { InteractiveTalentTree } from '../athleteMastery9/InteractiveTalentTree';
import { createArchiveCareer } from '../v10g/sportFirst';
import { IntegratedLiveBuild } from '../waveX2/IntegratedLiveBuild';
import { NextSetLedger, nextSetLedger } from '../waveX2/NextSetLedger';
import { AthleteStageSpotlight, ClubhouseSunRays, ResultHeroSpotlight } from './ClubhouseStageArt';

const tEn = (en: string) => en;
const tRu = (_en: string, ru: string) => ru;

describe('Art Direction — Sunlit Mediterranean Clubhouse contracts', () => {
  it('keeps all decorative SVG stage layers strictly aria-hidden and non-interactive', () => {
    for (const node of [
      <ClubhouseSunRays />,
      <AthleteStageSpotlight />,
      <ResultHeroSpotlight tone="victory" />,
      <ResultHeroSpotlight tone="milestone" />,
      <ResultHeroSpotlight tone="defeat" />,
    ]) {
      const html = renderToStaticMarkup(node);
      expect(html).toContain('aria-hidden="true"');
      expect(html).toContain('focusable="false"');
      expect(html).not.toContain('<button');
      expect(html).not.toContain('<a ');
    }
  });

  it('collapses NextSetLedger and IntegratedLiveBuild into scannable drawers without dropping authoritative rows', () => {
    const state = createArchiveCareer(1, 'sport-stable');
    const rpg = {...freshRpg(), athleteDevelopmentV1:3 as const};
    const ledgerHtml = renderToStaticMarkup(
      <NextSetLedger compact rows={nextSetLedger(state, rpg, 'balanced')} ru={false} t={tEn} />,
    );
    expect(ledgerHtml).toMatch(/^<details /);
    expect(ledgerHtml).toContain('data-testid="next-set-ledger"');
    expect(ledgerHtml).toContain('data-testid="next-set-ledger-summary"');
    expect(ledgerHtml).toContain('data-testid="next-set-one"');
    expect(ledgerHtml).toContain('data-testid="next-set-kit"');
    expect(ledgerHtml).toContain('data-testid="next-set-base"');
    expect(ledgerHtml).toContain('data-testid="next-set-ranks"');
    expect(ledgerHtml).toContain('data-testid="next-set-training"');

    const buildHtml = renderToStaticMarkup(<IntegratedLiveBuild rpg={rpg} t={tRu} staminaCareer />);
    expect(buildHtml).toMatch(/^<details /);
    expect(buildHtml).toContain('data-testid="wx-integrated-live-build"');
    expect(buildHtml).toContain('Сборка на этот Live-сет');
    expect(renderToStaticMarkup(<NextSetLedger rows={nextSetLedger(state, freshRpg(), 'balanced')} ru={false} t={tEn}/>)).toMatch(/^<section /);
    expect(renderToStaticMarkup(<IntegratedLiveBuild rpg={freshRpg()} t={tEn}/>)).toMatch(/^<section /);
  });

  it('shows the Selected Technique Spotlight in InteractiveTalentTree while preserving all 7 nodes', () => {
    const old = { ...freshRpg(), techniqueProfileV1: 'ordinary-techniques-v1' as const };
    const rpg = {...old, athleteDevelopmentV1:3 as const};
    const html = renderToStaticMarkup(
      <InteractiveTalentTree rpg={rpg} ru={false} locked={false} act={() => {}} />,
    );
    expect(html).toContain('data-testid="ad-talent-spotlight"');
    expect(renderToStaticMarkup(<InteractiveTalentTree rpg={old} ru={false} locked={false} act={() => {}}/>)).not.toContain('ad-talent-spotlight');
    expect(html).toContain('data-testid="ad-talent-all-drawer"');
    for (const id of ['flat_drive', 'net_rush', 'soft_angle', 'reset_lob', 'overhead_finish', 'glass_counter', 'patient_bandeja']) {
      expect(html).toContain(`data-testid="ordinary-technique-${id}"`);
    }
    expect(html).not.toContain('ordinary-technique-reset_lob-action');
    expect(html).not.toContain('ordinary-technique-patient_bandeja-action');
  });
});
