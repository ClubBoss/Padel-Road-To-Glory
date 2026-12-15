import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { createArchiveCareer } from '../v10g/sportFirst';
import { WaveX2Athlete } from './WaveX2Athlete';

describe('athlete gear copy', () => {
  it('names unavailable Focus without implying that saving PP opens it in either locale', () => {
    const noOp = () => {};
    const state = createArchiveCareer(1000, 'sport-stable');
    const target = /<button[^>]*data-testid="wx-buy-targeted-case"[^>]*>.*?<\/button>/s;
    for (const ru of [false, true]) {
      const props = {
        playtest: true, state, ru, disabled: false, tab: 'equipment' as const,
        t: (en: string, local: string) => ru ? local : en,
        onTab: noOp, onEquip: noOp, onBuyCase: noOp, onTrainAxis: noOp, onToggleHomeProgram: noOp,
        onCancelHomeProgram: noOp, onBuyHomeEquipment: noOp, onStartCoach: noOp, onImproveAxis: noOp,
        onSelectSide: noOp, onInviteTrial: noOp, onSwitchPartner: noOp, onChoosePerk: noOp,
      };
      const honest = renderToStaticMarkup(<WaveX2Athlete {...props} truthUi />);
      const button = honest.match(target)?.[0];
      expect(button).toContain(ru ? 'Целевой кейс' : 'Focus case');
      expect(button).toContain('disabled=""');
      expect(button).not.toContain(' PP');
      expect(button).toContain('aria-describedby="wx-focus-mode-description"');
      expect(honest).toContain(ru ? 'Целевые кейсы недоступны.' : 'Focus cases are unavailable.');
      const historical = renderToStaticMarkup(<WaveX2Athlete {...props} />);
      expect(historical.match(target)?.[0]).toContain(' PP');
    }
  });
});
