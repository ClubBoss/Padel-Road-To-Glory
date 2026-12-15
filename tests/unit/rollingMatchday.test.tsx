import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { createArchiveCareer } from '../../src/experimental/v10g/sportFirst';
import { WaveX2Matchday } from '../../src/experimental/waveX2/WaveX2Matchday';

const now = 1796800400007;
const noop = () => {};
const matchday = (side?: "left" | "right", ru = false, cleared = 0, enabled = true, pending = false, plan: 'balanced' | 'net_pressure' | 'patient_defense' = 'balanced') => renderToStaticMarkup(
  <WaveX2Matchday isX3 playtest formation={enabled ? {side, select: noop} : undefined} state={{...createArchiveCareer(now, 'sport-stable'), cleared}} plan={plan} ru={ru} t={(en, russian) => ru ? russian : en}
    disabled={false} canPlayLive={false} pending={pending} onSelectPlan={noop} onPlay={noop}
    onQuick={noop} onStartLive={noop} onCanonical={noop} onDiscard={noop} onRecover={noop}
    onStartTour={noop} onCancelTour={noop} />,
);

describe('Matchday receiving context', () => {
  it('keeps formation optional and does not claim a selected side by default', () => {
    const view = matchday();
    expect(view).toContain('Default formation.');
    expect(view).not.toContain('wx-play-receive');
  });
  it('confirms the actual choice inside Play and explains reset', () => {
    expect(matchday('left')).toMatch(/wx-play-now[^]*?wx-play-receive">Receive left</);
    expect(matchday('right', true)).toContain('wx-play-receive">Приём справа<');
    expect(matchday('right', true)).toContain('ещё раз для сброса');
  });
  it('never advertises a side on Quick events, flag-off or pending launch', () => {
    for (const view of [matchday('left', false, 4), matchday('left', false, 0, false)]) {
      expect(view).not.toContain('wx-receive-hint');
      expect(view).not.toContain('wx-play-receive');
    }
    expect(matchday('left', false, 0, true, true)).not.toContain('wx-play-receive');
  });
});

describe('Matchday tactical expectations', () => {
  it('describes a Live profile as tendency and preserves Quick copy', () => {
    expect(matchday(undefined, false, 0, true, false, 'net_pressure')).toContain('tends to position closer to the net.');
    expect(matchday(undefined, true, 0, true, false, 'patient_defense')).toContain('чаще располагается в глубине корта.');
    expect(matchday(undefined, false, 4, true, false, 'patient_defense')).toContain('Use the glass, wait for the error.');
  });
});
