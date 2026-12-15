import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { PHYSICAL_POWER_V1_SCALE } from '../../src/experimental/livePractice/sportingSetup';
import { MemoryAuthority } from '../../src/experimental/liveSettlement/authority';
import { CandidateCareer } from '../../src/experimental/liveSettlement/candidateCareer';
import { preparedLiveSetup } from '../../src/experimental/liveSettlement/deltaAdapter';
import { playLiveSet } from '../../src/experimental/liveSettlement/driver';
import { createArchiveCareer } from '../../src/experimental/v10g/sportFirst';
import { lockDeltaTactic, prepareDeltaMatch, settleDeltaMatch, type DeltaState } from '../../src/experimental/w19/deltaEngine';
import { WaveX2Matchday } from '../../src/experimental/waveX2/WaveX2Matchday';
import { activePartner } from '../../src/experimental/waveX2/waveX2Model';
import { LastSetReplay, recordedScores } from '../../src/experimental/waveX3/LastSetReplay';

const now = 1796800400007;
const noop = () => {};
const matchday = (state: DeltaState, playtest: boolean) => renderToStaticMarkup(
  <WaveX2Matchday isX3 playtest={playtest} state={state} plan="balanced" ru={false} t={en => en}
    disabled={false} canPlayLive={false} pending={false} onSelectPlan={noop} onPlay={noop}
    onQuick={noop} onStartLive={noop} onCanonical={noop} onDiscard={noop} onRecover={noop}
    onStartTour={noop} onCancelTour={noop} />,
);

describe('Private playtest', () => {
  it('distinguishes a title invitation from a playable cup and keeps trial partners on ordinary sets', () => {
    // Presentation boundary only. No fixture with these synthetic flags is saved.
    const state = { ...createArchiveCareer(now, 'sport-stable'), cleared: 1, localWins: 2, trialPartner: 'partner_sofia' };
    expect(activePartner(state, false).id).toBe('partner_sofia');
    expect(activePartner(state, true).id).toBe(state.athlete.selectedPartnerId);
    expect(prepareDeltaMatch(state, true, 'balanced', 'glass').draft).toBeNull();
    expect(matchday(state, true)).toMatch(/data-testid="wx-arena-glass"[^>]*disabled/);
    expect(matchday(state, false)).not.toMatch(/data-testid="wx-arena-glass"[^>]*disabled/);
    const arena = { ...state, cleared: 4 };
    const view = matchday(arena, true);
    expect(view).not.toMatch(/data-testid="wx-arena-glass"[^>]*disabled/);
    expect(view).toContain('wx-play-event');
    expect(view).not.toContain('wx-play-now');
    expect(preparedLiveSetup(prepareDeltaMatch(arena, true, 'balanced', 'glass'))).toBeNull();
  });

  it('reads canonical score events in order', () => {
    const s = createArchiveCareer(now, 'sport-stable');
    const locked = lockDeltaTactic(prepareDeltaMatch(s, false, 'balanced'), 'balanced');
    const match = settleDeltaMatch(locked, 'balanced').last!.match;
    const scores = recordedScores(undefined, match);
    const html = renderToStaticMarkup(<LastSetReplay canonical={match} t={en => en} />);
    expect(html).toContain(`Played with ${match.partnerName}`);
    expect(scores).toEqual(match.events.map(e => e.scoreAfter));
    expect(scores.at(-1)).toEqual(match.finalScore);
  });

  it.each(['idle', 'wander'] as const)('replays the verified %s score without a new draft or claim', async style => {
    const career = new CandidateCareer(new MemoryAuthority());
    await career.write(await career.open(now), { type: 'prepare', args: [false, 'balanced'] });
    const { save } = await career.open();
    const record = playLiveSet(preparedLiveSetup(save.delta)!, PHYSICAL_POWER_V1_SCALE, style);
    expect((await career.settle(record, save.reservation!, now)).status).toBe('applied');
    const settled = await career.open();
    const result = settled.save.result;
    if (result?.source !== 'live') throw new Error('Missing live result');
    const scores = recordedScores(result.record);
    const html = renderToStaticMarkup(<LastSetReplay live={result.record} t={(_en, ru) => ru} />);
    expect(html).toContain(`Напарник в этом сете: ${result.record.setup.athletes[1].name}`);
    expect(scores).toHaveLength(record.outcome.scoredPoints);
    expect(scores.at(-1)).toEqual(record.outcome.finalScore);
    expect(recordedScores({ ...record, outcomeDigest: 'invalid' })).toEqual([]);
    expect(settled.save.delta.draft).toBeNull();
    expect((await career.open()).row).toEqual(settled.row);
    expect((await career.settle(record, save.reservation!, now)).status).toBe('duplicate');
    expect((await career.open()).row).toEqual(settled.row);
  });
});
