import { useEffect, useState } from 'react';
import type { MatchScoreState } from '../../core/match/contracts';
import type { PracticeMatch } from '../../core/match/practiceMatch';
import { reviewLiveRecord, verifyLiveRecord, type LiveMatchRecord } from '../liveSettlement/record';
import type { LivePoint } from '../livePractice/liveObjectives';
import { canReviewTitleFinalLivePoint } from '../livePractice/titleFinalCourt';
import { observeRivalResponses, summarizeAgencyChange } from '../livePractice/sportingAgency';
import { summarizeLivePoints, summarizeLostPoints } from '../livePractice/liveMatchReadout';
import { CONVERGENCE_SCALE } from '../livePractice/sportingSetup';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { isDecisiveGlassReturn, pointFeedback } from './playtestFeedback';
import type { T } from '../waveX2/waveX2Model';
import { courtContactClips } from './courtContactClips';
import { projectLateTacticalReview } from '../waveX2/postCrownTacticalReview';

type ReplayFrame = { score: MatchScoreState; feedback?: ReturnType<typeof pointFeedback> };

export function canReviewOrdinaryLivePoint(live: LiveMatchRecord | undefined, pointReview: boolean) {
  return Boolean(pointReview && live?.scale === CONVERGENCE_SCALE && !live.setup.champion && !live.setup.bo3Leg &&
    live.setup.frontierIndex >= 0 && live.setup.frontierIndex < FRONTIERS.length);
}

// Verify lazily on explicit Replay, and project only scored points and the
// frozen lineup. This never starts a match or submits a result.
export function recordedPointFrames(live: LiveMatchRecord | undefined, canonical: PracticeMatch | undefined, t: T, pointReview: boolean): ReplayFrame[] {
  if (!live) return canonical?.events.map(event => ({score:event.scoreAfter})) ?? [];
  const replay = verifyLiveRecord(live);
  if (!replay.ok) return [];
  if (!canReviewOrdinaryLivePoint(live, pointReview)) return replay.points.map(point=>({score:point.scoreAfter}));
  return reviewedFrames(live, replay.points, t);
}

export function pairRoleCounts(points: readonly Pick<LivePoint, 'events'>[]) {
  const counts = [{ returns: 0, glass: 0 }, { returns: 0, glass: 0 }];
  const actorIndex = (actor: string) => actor === 'alex' ? 0 : actor === 'mateo' ? 1 : -1;
  for (const { events } of points) {
    const serve = events.find(event => event.kind === 'serve');
    let firstContact = true;
    for (const event of events) {
      if (event.kind !== 'stroke' || (serve && event.tick <= serve.tick)) continue;
      const row = counts[actorIndex(event.actor)];
      if (row) {
        if (firstContact && (serve?.actor === 'mia' || serve?.actor === 'leo')) row.returns++;
        if (event.offGlass) row.glass++;
      }
      firstContact = false;
    }
  }
  return counts;
}

export function reviewOrdinarySet(live: LiveMatchRecord, t: T) {
  if (!canReviewOrdinaryLivePoint(live, true)) return;
  const replay = verifyLiveRecord(live);
  if (!replay.ok || !replay.points.length) return;
  return { final: reviewedFrames(live, replay.points.slice(-1), t)[0]?.feedback,
    roles: pairRoleCounts(replay.points) };
}

/** Ranked review is opt-in by the exact settled Result caller. The replay
 * verifier still authenticates the frozen setup and every scored point. */
export function canReviewRankedLivePoint(live:LiveMatchRecord|undefined, ordinal:number|undefined, cup:boolean){
  if(!live||ordinal===undefined||live.scale!==CONVERGENCE_SCALE||live.setup.unifiedAlphaV1!==1||
    live.setup.premiumJourneyV1!==3||live.setup.primeSportV1!==3||live.setup.champion||live.setup.bo3Leg)return false;
  const mark=cup?live.setup.rankedCupEventV1:live.setup.rankedEventV1;
  return mark?.ordinal===ordinal && !(cup?live.setup.rankedEventV1:live.setup.rankedCupEventV1);
}

export function reviewClubLiveSet(live: LiveMatchRecord, t: T, lateTactical = false, ranked?:{ordinal:number;cup:boolean}) {
  const rankedMarked=Boolean(live.setup.rankedCupEventV1||live.setup.rankedEventV1);
  if(ranked ? !canReviewRankedLivePoint(live,ranked.ordinal,ranked.cup) : !canReviewOrdinaryLivePoint(live,true)&&!canReviewTitleFinalLivePoint(live,true))return;
  const equippedReview=live.setup.unifiedAlphaV1===1 && Array.isArray(live.setup.techniqueLoadoutV1?.active) && live.setup.techniqueLoadoutV1.active.length>0;
  const inspect = !(rankedMarked&&ranked) && (lateTactical||equippedReview) && canReviewOrdinaryLivePoint(live, true) ? reviewLiveRecord(live) : undefined;
  const replay = inspect ?? verifyLiveRecord(live);
  if (!replay.ok || !replay.points.length) return;
  const readout = summarizeLivePoints(replay.points);
  return {
    final: reviewedFrames(live, replay.points.slice(-1), t)[0]?.feedback,
    roles: pairRoleCounts(replay.points),
    readout,
    lostPoints:summarizeLostPoints(replay.points),
    tacticalObservation:observeRivalResponses(replay.points),
    agencyChange:live.setup.unifiedAlphaV1===1 && live.changeover ? summarizeAgencyChange(replay.points) : undefined,
    ...(inspect?.ok ? {
      ...(lateTactical?{lateTactical:projectLateTacticalReview(live.setup,replay.points,live.changeover?.plan,readout)}:{}),
      contactClips:courtContactClips(replay.points, inspect.pairAt, true,live.setup,lateTactical),
    } : {}),
  };
}

function reviewedFrames(live: LiveMatchRecord, points: Extract<ReturnType<typeof verifyLiveRecord>, {ok:true}>['points'], t: T): ReplayFrame[] {
  const far = live.setup.rivalName.split(' & ');
  const names = {
    alex: live.setup.athletes[0].name,
    mateo: live.setup.athletes[1].name,
    mia: far.length === 2 ? far[0]?.trim() || undefined : undefined,
    leo: far.length === 2 ? far[1]?.trim() || undefined : undefined,
  };
  return points.map(point => {
    const terminal = point.events.find(event => event.kind === 'point')?.terminal;
    const lastStroke = point.events.slice().reverse().find(event => event.kind === 'stroke');
    const decisiveGlass = isDecisiveGlassReturn(point.result, terminal, lastStroke?.kind === 'stroke' ? lastStroke : undefined);
    // The verifier excludes unscored first service faults.
    const fault = point.result.reason === 'service_fault' ? 'double' : undefined;
    return { score: point.scoreAfter, feedback: pointFeedback(point.result, terminal, fault, names, live.setup.rivalName, t, decisiveGlass) };
  });
}

export function recordedScores(live?: LiveMatchRecord, canonical?: PracticeMatch): MatchScoreState[] {
  return recordedPointFrames(live, canonical, en=>en, false).map(frame=>frame.score);
}

export function LastSetReplay({ live, canonical, t, pointReview = false, openedByPlayer }: {
  live?: LiveMatchRecord; canonical?: PracticeMatch; t: T; pointReview?: boolean; openedByPlayer?: boolean;
}) {
  const [frames, setFrames] = useState<ReplayFrame[]>();
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const partner = live ? live.setup.athletes[1].name : canonical?.partnerName;
  const review = canReviewOrdinaryLivePoint(live, pointReview);
  const frame = frames?.[index];
  const score = frame?.score;
  const done = Boolean(frames && index === frames.length - 1);

  useEffect(() => {
    if (!playing || done) return;
    const timer = window.setTimeout(() => setIndex(i => i + 1), 650);
    return () => window.clearTimeout(timer);
  }, [playing, done, index]);

  // Opening the archive's explicit replay door is itself a replay request.
  // Keep other callers unchanged and stop the timer when the player closes it.
  useEffect(() => {
    if (openedByPlayer === false) { setPlaying(false); return; }
    if (openedByPlayer !== true || frames) return;
    const next = recordedPointFrames(live, canonical, t, pointReview);
    setFrames(next); setIndex(0);
    setPlaying(!review && next.length > 0 && !window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }, [openedByPlayer, frames, live, canonical, t, pointReview, review]);

  function seek(value: number) {
    setPlaying(false);
    setIndex(value);
  }

  function start() {
    const next = frames ?? recordedPointFrames(live, canonical, t, pointReview);
    setFrames(next);
    setIndex(0);
    setPlaying(!review && next.length > 0 && !window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  return (
    <section className="x2-card" data-testid="wx-history">
      <span className="x2-eyebrow">{t('Last set · Point by point', 'Последний сет · По очкам')}</span>
      <h3 className="x2-h3">{t('You vs', 'Вы против')} {live?.setup.rivalName ?? canonical?.opponentName}</h3>
      {partner && <p className="x2-small">{t('Played with', 'Напарник в этом сете:')} {partner}</p>}
      <p className="x2-small">{review ? t('Review the score and how each point ended. No rewards.', 'Счёт и причины завершения очков. Без наград.') : t('Score replay only. No rewards.', 'Повтор счёта без наград.')}</p>
      {score && frames && (
        <div data-testid="wx-replay-score" data-point={index + 1} data-total={frames.length}>
          <strong className="x2-title">{score.gamesPlayer}–{score.gamesOpponent}</strong>
          {' · '}{done ? t('Final', 'Итог') : score.pointDisplayPlayer + '–' + score.pointDisplayOpponent}
          {' · '}{index + 1}/{frames.length}
        </div>
      )}
      {review && frame?.feedback && <div className="x2-small" data-testid="wx-replay-point-feedback" aria-live={playing ? 'off' : 'polite'}>
        <strong>{frame.feedback.title}</strong>
        {frame.feedback.detail && <div>{frame.feedback.detail}</div>}
      </div>}
      {frames && !score && <p role="alert">{t('Replay unavailable', 'Повтор недоступен')}</p>}
      <div className="x2-row" style={review ? {flexWrap: 'wrap'} : undefined}>
        {review && score && <button className="x2-btn" data-testid="wx-replay-previous" style={{minHeight:44}} disabled={index === 0}
          onClick={() => seek(Math.max(0,index - 1))}>{t('Previous point', 'Предыдущее очко')}</button>}
        {!score || done ? (
          <button className="x2-btn" data-testid="wx-replay" style={review ? {minHeight:44} : undefined} onClick={start}>{t('Replay', 'Повтор')}</button>
        ) : (
          <>
            <button className="x2-btn" data-testid="wx-replay-toggle" style={review ? {minHeight:44} : undefined} onClick={() => setPlaying(p => !p)}>
              {playing ? t('Pause', 'Пауза') : t('Play', 'Смотреть')}
            </button>
            <button className="x2-btn" data-testid="wx-replay-next" style={review ? {minHeight:44} : undefined} onClick={() => seek(index + 1)}>{t('Next point', 'Далее')}</button>
            <button className="x2-btn" data-testid="wx-replay-final" style={review ? {minHeight:44} : undefined} onClick={() => seek((frames?.length ?? 1) - 1)}>{t('Final', 'Итог')}</button>
          </>
        )}
      </div>
    </section>
  );
}
