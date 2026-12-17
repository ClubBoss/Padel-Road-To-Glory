import { useEffect, useState } from 'react';
import type { MatchScoreState } from '../../core/match/contracts';
import type { PracticeMatch } from '../../core/match/practiceMatch';
import { verifyLiveRecord, type LiveMatchRecord } from '../liveSettlement/record';
import { CONVERGENCE_SCALE } from '../livePractice/sportingSetup';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { isDecisiveGlassReturn, pointFeedback } from './playtestFeedback';
import type { T } from '../waveX2/waveX2Model';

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
  const far = live.setup.rivalName.split(' & ');
  const names = {
    alex: live.setup.athletes[0].name,
    mateo: live.setup.athletes[1].name,
    mia: far.length === 2 ? far[0]?.trim() || undefined : undefined,
    leo: far.length === 2 ? far[1]?.trim() || undefined : undefined,
  };
  return replay.points.map(point => {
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

export function LastSetReplay({ live, canonical, t, pointReview = false }: {
  live?: LiveMatchRecord; canonical?: PracticeMatch; t: T; pointReview?: boolean;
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
