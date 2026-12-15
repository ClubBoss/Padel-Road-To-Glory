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

describe('athlete side modes', () => {
  it('separates Quick preference from optional Live placement in both Partner layouts and locales', () => {
    const noOp = () => {};
    const state = { ...createArchiveCareer(1000, 'sport-stable'), cleared: 1 };
    for (const ru of [false, true]) for (const premiumAthlete of [false, true]) {
      const props = {
        playtest: true, state, ru, premiumAthlete, truthUi: true, disabled: false, tab: 'partner' as const,
        t: (en: string, local: string) => ru ? local : en,
        onTab: noOp, onEquip: noOp, onBuyCase: noOp, onTrainAxis: noOp, onToggleHomeProgram: noOp,
        onCancelHomeProgram: noOp, onStartCoach: noOp, onImproveAxis: noOp, onSelectSide: noOp,
        onInviteTrial: noOp, onSwitchPartner: noOp, onChoosePerk: noOp,
      };
      const old = renderToStaticMarkup(<WaveX2Athlete {...props} />);
      expect(old).toContain(ru ? 'В живом сете стороны назначаются автоматически.' : 'Live assigns sides automatically.');
      const active = renderToStaticMarkup(<WaveX2Athlete {...props} liveReceivingSide />);
      expect(active).toContain(ru ? 'Этот выбор действует только в режиме «Быстрый результат».' : 'This preference is for Quick Result only.');
      expect(active).toContain(ru ? 'сторону приёма можно выбрать на экране «Матч»' : 'choose your receiving side on Matchday');
      expect(active).not.toContain(ru ? 'стороны назначаются автоматически' : 'assigns sides automatically');
    }
  });
});
