import { useEffect, useState } from 'react';
import type { MatchScoreState } from '../../core/match/contracts';
import type { PracticeMatch } from '../../core/match/practiceMatch';
import { verifyLiveRecord, type LiveMatchRecord } from '../liveSettlement/record';
import type { T } from '../waveX2/waveX2Model';

// The career retains one result. Only project scored points, never a draft or a new simulation.
export function recordedScores(live?: LiveMatchRecord, canonical?: PracticeMatch): MatchScoreState[] {
  if (!live) return canonical?.events.map(event => event.scoreAfter) ?? [];
  const replay = verifyLiveRecord(live);
  return replay.ok ? replay.points.map(point => point.scoreAfter) : [];
}

export function LastSetReplay({ live, canonical, t }: { live?: LiveMatchRecord; canonical?: PracticeMatch; t: T }) {
  const [scores, setScores] = useState<MatchScoreState[]>();
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const partner = live ? live.setup.athletes[1].name : canonical?.partnerName;
  const score = scores?.[index];
  const done = scores && index === scores.length - 1;

  useEffect(() => {
    if (!playing || done) return;
    const timer = window.setTimeout(() => setIndex(i => i + 1), 650);
    return () => window.clearTimeout(timer);
  }, [playing, done, index]);

  function start() {
    const frames = scores ?? recordedScores(live, canonical);
    setScores(frames);
    setIndex(0);
    setPlaying(frames.length > 0 && !window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  return (
    <section className="x2-card" data-testid="wx-history">
      <span className="x2-eyebrow">{t('Last set · Point by point', 'Последний сет · По очкам')}</span>
      <h3 className="x2-h3">{t('You vs', 'Вы против')} {live?.setup.rivalName ?? canonical?.opponentName}</h3>
      {partner && <p className="x2-small">{t('Played with', 'Напарник в этом сете:')} {partner}</p>}
      <p className="x2-small">{t('Score replay only. No rewards.', 'Повтор счёта без наград.')}</p>
      {score && scores && (
        <div data-testid="wx-replay-score" data-point={index + 1} data-total={scores.length}>
          <strong className="x2-title">{score.gamesPlayer}–{score.gamesOpponent}</strong>
          {' · '}{done ? t('Final', 'Итог') : score.pointDisplayPlayer + '–' + score.pointDisplayOpponent}
          {' · '}{index + 1}/{scores.length}
        </div>
      )}
      {scores && !score && <p role="alert">{t('Replay unavailable', 'Повтор недоступен')}</p>}
      <div className="x2-row">
        {!score || done ? (
          <button className="x2-btn" data-testid="wx-replay" onClick={start}>{t('Replay', 'Повтор')}</button>
        ) : (
          <>
            <button className="x2-btn" data-testid="wx-replay-toggle" onClick={() => setPlaying(p => !p)}>
              {playing ? t('Pause', 'Пауза') : t('Play', 'Смотреть')}
            </button>
            <button className="x2-btn" onClick={() => { setPlaying(false); setIndex(index + 1); }}>{t('Next point', 'Далее')}</button>
            <button className="x2-btn" onClick={() => setIndex(scores.length - 1)}>{t('Final', 'Итог')}</button>
          </>
        )}
      </div>
    </section>
  );
}
