import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { createArchiveCareer } from '../v10g/sportFirst';
import { canPlayChampion, lockDeltaTactic, prepareDeltaMatch, settleDeltaMatch } from '../w19/deltaEngine';
import { serializeDelta } from '../w19/deltaStorage';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { MemoryAuthority } from './authority';
import { CandidateCareer } from './candidateCareer';
import { preparedLiveSetup } from './deltaAdapter';
import { playLiveSet } from './driver';
import { CONVERGENCE_SCALE } from '../livePractice/sportingSetup';
import { ordinaryCourtVenue } from '../livePractice/ordinaryCourtVenue';
import { canReviewTitleFinalLivePoint, isLawfulClubTitleFinal, titleFinalCourtVenue } from '../livePractice/titleFinalCourt';
import { stageSetup } from '../livePractice/careerSetup';
import { WaveX2Matchday } from '../waveX2/WaveX2Matchday';
import { matchIntent } from '../waveX2/waveX2Model';
import { LivingResult } from '../waveX2/LivingResult';

const NOW = 1_796_900_000_000;
const tEn = (en: string) => en;
const noop = () => undefined;

function earnedTitleState() {
  let s = createArchiveCareer(NOW, 'sport-stable');
  for (let i = 0; i < 8 && !canPlayChampion(s); i++) {
    const p = lockDeltaTactic(prepareDeltaMatch(s, false, 'balanced'), 'balanced');
    s = settleDeltaMatch(p, 'balanced');
  }
  expect(canPlayChampion(s)).toBe(true);
  return s;
}

describe('E4 significant-final Live Auto/Manual authority and presentation', () => {
  it('blocks canonical Quick Result bypass on a lawful Club Title Final while keeping ordinary Quick legal', async () => {
    const titleReady = earnedTitleState();

    // Non-RPG career: ordinary set retains its legal canonical Quick alternative.
    const ordinaryCareer = new CandidateCareer(new MemoryAuthority());
    const freshOrd = await ordinaryCareer.open(NOW);
    expect(await ordinaryCareer.write(freshOrd, { type: 'prepare', args: [false, 'balanced'] })).toBe('applied');
    expect(await ordinaryCareer.write(await ordinaryCareer.open(NOW), { type: 'canonical' })).toBe('applied');

    // Non-RPG career with legitimately earned title admission: title final MUST NOT bypass Live via canonical Quick.
    const titleCareer = new CandidateCareer(new MemoryAuthority());
    const init = await titleCareer.open(NOW);
    expect(await titleCareer.importCanonical(serializeDelta(titleReady), init.row.rev)).toBe('applied');
    expect(await titleCareer.write(await titleCareer.open(NOW), { type: 'prepare', args: [true, 'balanced'] })).toBe('applied');
    const drafted = await titleCareer.open(NOW);
    expect(drafted.save.delta.draft?.champion).toBe(true);
    expect(preparedLiveSetup(drafted.save.delta)).not.toBeNull();
    expect(await titleCareer.write(drafted, { type: 'canonical' })).toBe('rejected');

    // Live Auto set completes and settles the title lawfully with exact existing rewards.
    const setup = preparedLiveSetup(drafted.save.delta)!;
    const record = playLiveSet(setup, undefined, 'idle');
    expect((await titleCareer.settle(record, drafted.save.reservation!)).status).toBe('applied');
    const after = await titleCareer.open(NOW);
    expect(after.save.delta.draft).toBeNull();
    expect(after.save.result?.source).toBe('live');
    expect(after.save.delta.titles).toBe(titleReady.titles + Number(record.outcome.winner === 'near'));
  });

  it('never admits an unearned title final before club qualification', async () => {
    const freshCareer = new CandidateCareer(new MemoryAuthority(), true, true);
    const snap = await freshCareer.open(NOW);
    expect(canPlayChampion(snap.save.delta)).toBe(false);
    expect(await freshCareer.write(snap, { type: 'prepare', args: [true, 'balanced'] })).toBe('rejected');
  });

  it('hides Quick Result on Matchday for Club Title Finals even when liveOnly=false, while preserving ordinary Quick', () => {
    const s = earnedTitleState();
    const titleIntent = matchIntent(s, { kind: 'title' })!;
    const ordinaryIntent = matchIntent(s, { kind: 'ordinary', name: 'Mia & Leo' })!;
    expect(titleIntent.champion).toBe(true);
    expect(titleIntent.live).toBe(true);

    const baseProps = {
      playtest: true,
      living: true,
      premiumProgram: true,
      clubhouse: true,
      safeDraftExit: true,
      liveOnly: false,
      plan: 'balanced' as const,
      ru: false,
      t: tEn,
      disabled: false,
      canPlayLive: true,
      pending: false,
      onSelectPlan: noop,
      onPlay: noop,
      onQuick: noop,
      onStartLive: noop,
      onCanonical: noop,
      onDiscard: noop,
      onRecover: noop,
      onStartTour: noop,
      onCancelTour: noop,
    };

    const titleHtml = renderToStaticMarkup(<WaveX2Matchday {...baseProps} state={s} intent={titleIntent} />);
    expect(titleHtml).toContain('data-testid="wx-play-now"');
    expect(titleHtml).toContain('data-testid="wx-title-live-note"');
    expect(titleHtml).not.toContain('data-testid="wx-quick-result"');

    const ordinaryHtml = renderToStaticMarkup(<WaveX2Matchday {...baseProps} state={s} intent={ordinaryIntent} />);
    expect(ordinaryHtml).toContain('data-testid="wx-play-now"');
    expect(ordinaryHtml).toContain('data-testid="wx-quick-result"');

    // Reserved title draft also blocks wx-canonical-result bypass and requires discard confirmation.
    const draftedTitle = lockDeltaTactic(prepareDeltaMatch(s, true, 'balanced'), 'balanced');
    const draftHtml = renderToStaticMarkup(<WaveX2Matchday {...baseProps} state={draftedTitle} intent={titleIntent} />);
    expect(draftHtml).toContain('data-testid="wx-play-live"');
    expect(draftHtml).not.toContain('data-testid="wx-canonical-result"');
    expect(draftHtml).toContain('data-testid="wx-discard-dialog"');
  });

  it('scopes titleFinalCourtVenue strictly to the 4 Club Title Finals without altering ordinaryCourtVenue', () => {
    const base = stageSetup('early').setup;
    for (const frontier of FRONTIERS) {
      const titleSetup = { ...base, frontierIndex: frontier.index, champion: true, rivalName: frontier.champion.name };
      expect(isLawfulClubTitleFinal(titleSetup)).toBe(true);
      expect(titleFinalCourtVenue(true, titleSetup)).toEqual({ frontierIndex: frontier.index });
      expect(ordinaryCourtVenue(true, titleSetup)).toBeUndefined();
    }
    expect(titleFinalCourtVenue(false, { ...base, frontierIndex: 0, champion: true, rivalName: 'Inez & Dani' })).toBeUndefined();
    expect(titleFinalCourtVenue(true, { ...base, frontierIndex: 0, champion: false, rivalName: 'Mia & Leo' })).toBeUndefined();
    expect(titleFinalCourtVenue(true, { ...base, frontierIndex: 1, champion: true, rivalName: 'Inez & Dani' })).toBeUndefined();
    expect(titleFinalCourtVenue(true, {
      ...base, frontierIndex: 0, champion: true, rivalName: 'Inez & Dani',
      bo3Leg: { version: 'bo3-rpg-v2', ordinal: 0, first: 'near' },
    })).toBeUndefined();
  });

  it('enables final-point review on LivingResult for a genuine verified Live Club Title Final', () => {
    const s = earnedTitleState();
    const seq = s.matchSeq + 1;
    const setup = {
      ...stageSetup('early').setup,
      seed: `${s.athlete.createdAtMs}:delta:${seq}`,
      seq,
      frontierIndex: 0,
      champion: true,
      rivalName: 'Inez & Dani',
    };
    const liveRecord = playLiveSet(setup, CONVERGENCE_SCALE, 'idle');
    expect(canReviewTitleFinalLivePoint(liveRecord, true)).toBe(true);
    const score = liveRecord.outcome.finalScore;
    const settledState = { ...s, matchSeq: seq, draft: null };
    const html = renderToStaticMarkup(
      <LivingResult
        clubhouse
        explainRewardSource
        state={settledState}
        reward={{
          rival: 'Inez & Dani',
          scoreLabel: `${score.gamesPlayer}–${score.gamesOpponent}`,
          won: liveRecord.outcome.winner === 'near',
          source: 'live',
          cashCents: 6500,
          xp: 75,
          champion: true,
        }}
        liveRecord={liveRecord}
        t={tEn}
        ru={false}
        busy={false}
        equipFailed={false}
        onEquip={noop}
        onViewGear={noop}
        onTrain={noop}
        onNext={noop}
        nextLive
        onHome={noop}
      />,
    );
    expect(html).toContain('data-testid="result-review-final-point"');
  });
});
