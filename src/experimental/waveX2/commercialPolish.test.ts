import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const commercialCss = readFileSync(new URL('./commercialPolish.css', import.meta.url), 'utf8');
const liveCss = readFileSync(new URL('../livePractice/livePractice.css', import.meta.url), 'utf8');
const careerHeader = readFileSync(new URL('./LivingCareerHeader.tsx', import.meta.url), 'utf8');
const partnershipPanel = readFileSync(new URL('../livingWorld7/PartnershipPursuitPanel.tsx', import.meta.url), 'utf8');

describe('CGX commercial presentation invariants', () => {
  it('scopes commercial shell polish to Clubhouse and preserves reduced-motion & focus-not-obscured parity', () => {
    expect(commercialCss).toContain('.cgx-diagnostic-strip');
    expect(commercialCss).toContain('.x2[data-ux-direction="clubhouse"]');
    expect(commercialCss).toContain('scroll-padding-bottom:');
    expect(commercialCss).toContain('@media (prefers-reduced-motion: no-preference)');
    expect(commercialCss).toContain('@media (prefers-reduced-motion: reduce)');
    expect(commercialCss).toContain('.x3-bust-tile.is-ally-bust');
    expect(commercialCss).toContain('.x3-bust-tile.is-rival-bust');
  });

  it('exposes read-only club stage identity and consistent Career disclosure chevron', () => {
    expect(careerHeader).toContain('data-club-stage={Math.min(state.cleared, FRONTIERS.length)}');
    expect(partnershipPanel).toContain('<ChevronDown');
  });

  it('keeps broadcast Live HUD event distinctions and stamina styling scoped to Clubhouse', () => {
    expect(liveCss).toContain('.live-practice[data-ux-direction="clubhouse"] [data-testid="live-set-point-cue"]');
    expect(liveCss).toContain('.live-practice[data-ux-direction="clubhouse"] .unified-stamina.unified-stamina-career');
    expect(liveCss).toContain('.live-practice[data-ux-direction="clubhouse"] .playtest-guidance.court-zone-guide');
  });
});
