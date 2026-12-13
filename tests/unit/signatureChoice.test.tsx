import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { chooseDeltaPerk, type DeltaState } from '../../src/experimental/w19/deltaEngine';
import { createArchiveCareer } from '../../src/experimental/v10g/sportFirst';
import { WaveX2Athlete } from '../../src/experimental/waveX2/WaveX2Athlete';
const now = 1796800400007;
const noop = () => {};
const partner = (state: DeltaState, playtest = true) => renderToStaticMarkup(
  <WaveX2Athlete state={state} playtest={playtest} ru={false} t={text => text} disabled={false} tab="partner"
    onTab={noop} onEquip={noop} onBuyCase={noop} onTrainAxis={noop} onToggleHomeProgram={noop} onCancelHomeProgram={noop}
    onBuyHomeEquipment={noop} onStartCoach={noop} onImproveAxis={noop} onSelectSide={noop} onInviteTrial={noop} onSwitchPartner={noop} onChoosePerk={noop} />,
);

describe('Playtest signature decision', () => {
  const fresh = createArchiveCareer(now, 'sport-stable');
  const state = { ...fresh, cleared: 1, xp: 30, athlete: { ...fresh.athlete, axes: { power: 4, agility: 6, control: 5 } },
    development: { ...fresh.development!, effort: { power: 12, agility: 0, control: 0 } } };
  it('separates conditional Quick shots from permanent progression and Live', () => {
    const html = partner(state);
    expect(html).toContain('Live sets: no effect.');
    expect(html).toContain('Quick result');
    expect(html).toContain('Glass return · 30 XP');
    expect(html).toContain('Power without gear 4 · Need 5');
    expect(html).toContain('Raise +1 · 30 XP or 18 more effort');
    expect(html).toContain('Raise +1 · 40 XP or 40 more effort');
    expect(partner(state, false)).not.toContain('wx-signature-rules');
  });
  it('keeps learned rank and removes the purchase price after learning', () => {
    const html = partner(chooseDeltaPerk(state, 'agility'));
    expect(html).toContain('Glass return · Rank 1');
    expect(html).not.toContain('Glass return · 30 XP');
    expect(html).toMatch(/wx-equip-perk-agility[^>]*disabled/);
  });
});
