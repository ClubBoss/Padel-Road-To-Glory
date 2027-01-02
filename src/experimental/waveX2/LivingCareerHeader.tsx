import { arenaCopy } from '../careerWorld/alphaArenaLabels';
import type { ReactNode } from 'react';
import { careerLifeEnabled } from '../livingCareer8/lifeModel';
import './closedAlphaVisual.css';
import { clubBiomeForStage } from '../megaWave2/ClosedAlphaWorld';
import { StoryLink } from '../livingCareerV05/LivingCareerExtras';
import { titleChapter } from '../livingCareerV05/livingV05';
import { X3PairArt } from '../waveX3/X3PairArt';
import { ArrowRight, Check, ChevronRight, Flag, Lock, Trophy } from 'lucide-react';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import type { DeltaState } from '../w19/deltaEngine';
import { livingDestination } from './livingCareerProgress';
import { rivalryRoad } from './rivalryRoad';
import { earlierRivalries } from './earlierRivalries';
import { DUET_CLUB_EMBLEMS } from '../duetVisualExcellence/careerArt';
import { duetMatchdayBackdrop } from '../duetVisualExcellence/matchdayArt';
import { CareerArtImg } from '../duetVisualExcellence/CareerArtImg';
import { titleProgress, venueName, type NextMatch, type T } from './waveX2Model';
import './livingCareerProgress.css';
import { MeetingLine } from '../livingWorld7/LivingWorld';
import { EarnedTrophyCase } from '../visualWorld/EarnedTrophyCase';
import { visualWorldClubTrophy } from '../visualWorld/visualWorldAssets';
import { road7ExperienceEnabled } from '../road7Experience/road7Flag';

export function LivingCareerHeader({
  state,
  ru,
  t,
  livingV05 = false,
  clubhouse = false,
  world = false,
  compact = false,
  premiumCareer = false,
  premiumRoad,
  intent,
  disabled,
  onGoPlay,
  onResumeOrdinaryLive,
}: {
  state: DeltaState;
  ru: boolean;
  t: T;
  livingV05?: boolean;
  clubhouse?: boolean;
  /** world7: default-off Living World head-to-head line. */
  world?: boolean;
  compact?: boolean;
  premiumCareer?: boolean;
  premiumRoad?: ReactNode;
  intent?: NextMatch | null;
  disabled: boolean;
  onGoPlay: (keyboard?: boolean) => void;
  onResumeOrdinaryLive?: () => void;
}) {
  const d = livingDestination(state, ru, t, intent);
  const worldFirst = clubhouse && road7ExperienceEnabled();
  const road = clubhouse ? rivalryRoad(state, ru, t) : undefined;
  const earlier = clubhouse ? earlierRivalries(state, ru, state.draft?.rivalName ?? intent?.rivalName) : [];
  const resumeLive = d.draft ? onResumeOrdinaryLive : undefined;
  const remaining = d.goal - d.count;
  const target = livingV05 && remaining > 0 && d.club ? d.club.champion : undefined;
  const nextPortrait = clubhouse && d.destination && !state.tour?.active &&
    !(state.draft ? state.draft.arenaEvent : intent?.arenaEvent) ? d.destination : undefined;
  const venueBackdrop = nextPortrait && d.club && (!state.draft || state.draft.frontierIndex === d.club.index)
    ? duetMatchdayBackdrop(d.club.index, true) : undefined;
  const header = <div className="lc-title">
        <span aria-hidden="true" className="lc-crest">
          {DUET_CLUB_EMBLEMS[state.cleared] ? (
            <CareerArtImg src={DUET_CLUB_EMBLEMS[state.cleared]} alt="" width={44} height={44} fallback={d.club ? <Flag size={24} /> : <Trophy size={24} />} />
          ) : d.club ? (
            <Flag size={24} />
          ) : (
            <Trophy size={24} />
          )}
        </span>
        <div>
          <p className="x2-eyebrow">
            {t('Career', 'Карьера')} · {t('Titles', 'Титулы')} {state.cleared}/{FRONTIERS.length}
          </p>
          <h2 className="x2-title" data-testid="wx-living-destination">
            {d.title}
          </h2>
        </div>
      </div>;
  const matchup = d.destination && (
        nextPortrait ? <div className="lc-next clubhouse-encounter">
          <div className="clubhouse-encounter-art" aria-hidden="true">
            <X3PairArt name={nextPortrait} variant="faceoff" testId="wx-career-next-art" />
          </div>
          <div className="clubhouse-encounter-copy">
            <span>{d.draft ? t('Prepared matchup', 'Матч подготовлен') : t('Next opponents', 'Следующие соперники')}</span>
            <strong>{d.destination}</strong>
          </div>
        </div> : <div className="lc-next">
          <span>{d.draft ? t('Prepared', 'Подготовлено') : t('Next up', 'Далее')}</span>{' '}
          <strong>{d.destination}</strong>
        </div>
      );
  const history = earlier.length > 0 && <section className="lc-earlier-rivals" data-testid="wx-prior-rivalries" aria-label={t('Earlier rivalries', 'Прежние соперники')}>
        <h3 className="x2-eyebrow">{t('Earlier rivalries', 'Прежние соперники')}</h3>
        <ul>{earlier.map(row => <li key={row.name} className={worldFirst ? 'wf-history-rival' : undefined}>
          {worldFirst && <span className="wf-history-art" aria-hidden="true" data-testid="wf-history-art"><X3PairArt name={row.name} variant="chip" eager /></span>}
          <div><strong>{row.name}</strong><span>{row.venue} · {row.style}</span></div>
          <span className="x2-num">{t(`Recorded sets: ${row.won}W–${row.lost}L`, `Учтённые сеты: ${row.won}В–${row.lost}П`)}</span>
        </li>)}</ul>
      </section>;
  const meeting = world && nextPortrait ? <MeetingLine state={state} name={nextPortrait} ru={ru} /> : null;
  const playAction = <button type="button" className="x2-cta lc-play" disabled={disabled}
    onClick={event => resumeLive ? resumeLive() : onGoPlay(event.detail === 0)} data-testid="wx-career-play">
    {resumeLive ? t('Resume live set', 'Продолжить сет') : d.action} <ArrowRight size={18} aria-hidden="true" />
  </button>;
  // Career World TEST: the goal card below already carries the club road, so an open match or tour needs one line and its button.
  if (compact) return <section className="x2-card cw-now" data-testid="cw-career-open">
    {nextPortrait && <X3PairArt name={nextPortrait} variant="chip" />}<strong>{d.destination ?? d.title}</strong>{playAction}
  </section>;
  if (premiumCareer) return <section className="x2-card lc-destination premium-career-destination"
      data-testid="wx-career-now" data-club-biome={clubBiomeForStage(state.cleared)} data-club-stage={Math.min(state.cleared, FRONTIERS.length)}>
    <div className="premium-career-route-heading">
      <h2>{t('Club circuit', 'Путь по клубам')}</h2>
      <span>{state.cleared}/{FRONTIERS.length} {t('titles', 'титула')}</span>
    </div>
    {premiumRoad}
    <div className="premium-career-next" data-testid="wx-stage-requirement">
      {nextPortrait && <span className="premium-career-pair-art" aria-hidden="true">
        <X3PairArt name={nextPortrait} variant="chip" testId="wx-career-next-art" />
      </span>}
      <div className="premium-career-next-copy">
        <small data-testid="wx-living-destination">{d.title}</small>
        {d.destination && <strong>{d.destination}</strong>}
        <span>{d.titleTrack} · {d.count}/{d.goal}</span>
      </div>
    </div>
    {playAction}
    {(meeting || history || road?.earned || road?.payoff) && <details className="premium-career-history">
      <summary>{t('Match history', 'История матчей')}</summary>
      {meeting}{history}
      {road?.earned && <p data-testid="wx-road-earned">{road.earned.label} · {road.earned.name}</p>}
      {road?.payoff && <p data-testid="wx-road-payoff">{road.payoff.label} · {road.payoff.name}</p>}
    </details>}
  </section>;
  return (
    <section className={`x2-card lc-destination${nextPortrait ? " has-clubhouse-encounter" : ""}`} data-testid="wx-career-now" data-club-biome={clubhouse ? clubBiomeForStage(state.cleared) : undefined} data-club-stage={Math.min(state.cleared, FRONTIERS.length)}>
      {venueBackdrop ? <div className="lc-venue-window" data-testid="wx-career-venue-window">
        <CareerArtImg src={venueBackdrop} alt="" className="lc-venue-art" aria-hidden="true" loading="lazy" decoding="async" fallback={null} />
        {header}
        {matchup}
      </div> : header}
      {road?.earned && <div className="lc-road-beat" data-testid="wx-road-earned">
        <Check size={16} aria-hidden="true" />
        <div><span>{road.earned.label}</span><strong>{road.earned.name}</strong></div>
      </div>}
      <div data-testid="wx-stage-requirement" className="lc-progress">
        <div>
          {target ? (
            <div className="lc-challenge" data-testid="wx-title-target">
              {!nextPortrait && <div aria-hidden="true"><X3PairArt name={target.name} eager /></div>}
              <div>
                <span>{remaining === 1
                  ? t('1 win to title match vs', 'Ещё 1 победа до матча за титул')
                  : t(`${remaining} wins to title match vs`, `Ещё ${remaining} победы до матча за титул`)}</span>
                <strong>{target.name}</strong>
              </div>
            </div>
          ) : <span>{d.titleTrack}</span>}
          <b className="x2-num">
            {d.count}/{d.goal}
          </b>
        </div>
        <div className="lc-track" aria-hidden="true">
          {Array.from({ length: d.goal }, (_, i) => (
            <span key={i} data-on={i < d.count} />
          ))}
        </div>
      </div>
      {!venueBackdrop && matchup}
      {world && nextPortrait && <MeetingLine state={state} name={nextPortrait} ru={ru} />}
      {road?.payoff && <div className="lc-road-beat" data-testid="wx-road-payoff">
        <Flag size={16} aria-hidden="true" />
        <div><span>{road.payoff.label}</span><strong>{road.payoff.name}</strong></div>
      </div>}
      <button
        type="button"
        className="x2-cta lc-play"
        disabled={disabled}
        onClick={event => resumeLive ? resumeLive() : onGoPlay(event.detail === 0)}
        data-testid="wx-career-play"
      >
        {resumeLive ? t('Resume live set', 'Продолжить сет') : d.action} <ArrowRight size={18} aria-hidden="true" />
      </button>
      {history}
    </section>
  );
}

export function LivingCareerLadder({ state, ru, t, chronicle = false, onOpenChapter, learnedTechnique, onReviewTechnique, clubMap = false, premiumCareer = false, recordsOnly = false, onInspectClub, intent, disabled = false, onOpenMatchday, onResumeOrdinaryLive }: {
  state: DeltaState; ru: boolean; t: T; chronicle?: boolean;
  onOpenChapter?: (chapter: number, opener: HTMLButtonElement) => void;
  clubMap?: boolean;
  recordsOnly?: boolean;
  premiumCareer?: boolean;
  onInspectClub?: (index: number, keyboard: boolean) => void;
  learnedTechnique?: boolean;
  onReviewTechnique?: (keyboard: boolean) => void;
  intent?: NextMatch | null;
  disabled?: boolean;
  onOpenMatchday?: (keyboard?: boolean) => void;
  onResumeOrdinaryLive?: () => void;
}) {
  const showClubGoal = clubMap && typeof window !== 'undefined' && careerLifeEnabled(window.location);
  const progress = showClubGoal && state.cleared < FRONTIERS.length ? titleProgress(state) : undefined;
  const road7Map = clubMap && road7ExperienceEnabled();
  const activeDestination = road7Map ? livingDestination(state, ru, t, intent) : undefined;
  const activeNextRival = road7Map && activeDestination?.destination && !state.tour?.active &&
    !(state.draft ? state.draft.arenaEvent : intent?.arenaEvent)
    ? activeDestination.destination : undefined;
  const activeResumeLive = activeDestination?.draft ? onResumeOrdinaryLive : undefined;
  if (recordsOnly) return <>
    <EarnedTrophyCase state={state} ru={ru} t={t} />
    <p data-testid="wx-career-record">{t('Wins–losses', 'Победы–поражения')} {state.wins}–{Math.max(0, state.matchSeq - state.wins)}</p>
    {chronicle && FRONTIERS.slice(0,state.cleared).map((club,i) =>
      <StoryLink key={club.name} state={state} ru={ru} chapter={titleChapter(state,i)} onOpen={onOpenChapter} testId={`living5-story-title-${i}`} />)}
    {chronicle && learnedTechnique && <div data-testid="wx-season-technique">
      <strong>{t('Soft Angle', 'Мягкий угол')}</strong>
      {onReviewTechnique && <button className="x2-btn is-small is-quiet" type="button"
        data-testid="wx-season-technique-review" onClick={event => onReviewTechnique(event.detail === 0)}>
        {t('Review Soft Angle', 'Открыть «Мягкий угол»')}
      </button>}
    </div>}
  </>;
  if (premiumCareer) return <section className="premium-career-road" data-testid="wx-trophy-ladder" aria-label={t('Career stages', 'Этапы карьеры')}>
    <ol>{FRONTIERS.map((club, i) => {
      const won = i < state.cleared, now = i === state.cleared;
      const backdrop = duetMatchdayBackdrop(i, true);
      const crest = DUET_CLUB_EMBLEMS[i];
      const reached = won || now;
      const actionable = reached && onInspectClub;
      const venue = venueName(club.name,ru);
      const status = won ? t('Title won', 'Титул взят') : now ? t('Current', 'Текущий') :
        t('Previous title needed', 'Нужен предыдущий титул');
      const face = <>
        <span className="lc-road-icon" aria-hidden="true">
          {crest ? <CareerArtImg src={crest} alt="" width={40} height={40} fallback={<Flag size={18} />} /> : <Flag size={18} />}
        </span>
        <span><strong>{venue}{actionable && <ChevronRight size={14} className="pv-career-club-arrow" aria-hidden="true" />}</strong>
          <small>{status}</small>
        </span>
      </>;
      return <li key={club.name} data-testid={`wx-stage-${i}`} data-stage-state={won ? 'won' : now ? 'now' : 'locked'}
        aria-current={now ? 'step' : undefined} data-won={won || undefined}>
        {backdrop && <CareerArtImg src={backdrop} className="mw2-club-map-backdrop" alt="" aria-hidden="true" loading="eager" decoding="async" fallback={null} />}
        {actionable
          ? <button type="button" className="pv-career-club-review" data-testid={`pv-career-club-${i}`}
              aria-label={t(`${venue}: inspect club rivals, ${status}`, `${venue}: соперники клуба, ${status}`)}
              onClick={event => onInspectClub(i, event.detail === 0)}>{face}</button>
          : face}
      </li>;
    })}</ol>
  </section>;
  return (
    <>
    {clubMap && <EarnedTrophyCase state={state} ru={ru} t={t} />}
    <section
      className={`x2-card lc-road${clubMap ? " mw2-club-map" : ""}`}
      data-testid="wx-trophy-ladder"
      aria-label={t('Career stages', 'Этапы карьеры')}
    >
      <h3 className="x2-h3">{chronicle ? t('Career seasons', 'Сезоны карьеры') : t('Club road', 'Путь по клубам')}</h3>
      {chronicle && <p className="x2-small">
        {t('Titles advance your career. Journal chapters are optional.', 'Титулы продвигают карьеру. Главы дневника необязательны.')}
      </p>}
      {<p className="x2-small x2-num lc-record" data-testid="wx-career-record">
        {t('Wins–losses', 'Победы–поражения')} {state.wins}–{Math.max(0, state.matchSeq - state.wins)}
      </p>}
      <ol>
        {FRONTIERS.map((f, i) => {
          const won = i < state.cleared,
            now = i === state.cleared;
          const backdrop = clubMap && (won || now) ? duetMatchdayBackdrop(i, true) : undefined;
          const last = state.last;
          const clincher = chronicle && i + 1 === state.cleared && last?.advanced && last.champion && !last.arenaEvent &&
            last.match.winner === 'player_pair' && last.match.opponentName === f.champion.name &&
            last.match.seed === state.athlete.createdAtMs + ':delta:' + state.matchSeq ? last.match : undefined;
          return (
            <li
              key={f.name}
              data-testid={`wx-stage-${i}`}
              data-club-biome={clubMap ? clubBiomeForStage(i) : undefined}
              data-stage-state={clubMap ? won ? "won" : now ? "now" : "locked" : undefined}
              aria-current={now ? 'step' : undefined}
              data-won={won || undefined}
            >
              {backdrop && <CareerArtImg src={backdrop} className="mw2-club-map-backdrop" alt="" aria-hidden="true" loading="lazy" decoding="async" fallback={null} />}
              <span className="lc-road-icon" aria-hidden="true">
                {road7Map && won && visualWorldClubTrophy(i) ? (
                  <CareerArtImg className="r7-circuit-trophy" src={visualWorldClubTrophy(i)!} alt="" width={34} height={34} data-art="club-trophy" fallback={<Trophy size={17} />} />
                ) : (won || now) && DUET_CLUB_EMBLEMS[i] ? (
                  <CareerArtImg src={DUET_CLUB_EMBLEMS[i]} alt="" width={28} height={28} data-art="club-emblem" fallback={won ? <Trophy size={17} /> : <Flag size={16} />} />
                ) : won ? <Trophy size={17} /> : now ? <Flag size={16} /> : <Lock size={14} />}
              </span>
              <span>
                {road7Map && (now || won) && (
                  <span className={`r7-circuit-badge ${now ? 'is-now' : 'is-won'}`}>
                    {now ? t('Here now', 'Вы здесь') : t('Title won', 'Титул взят')}
                  </span>
                )}
                <strong>{venueName(f.name, ru)}</strong>
                <small>
                  {won ? t('Title won', 'Титул взят') : now ? t('Current club', 'Текущий клуб') : t('Locked', 'Закрыт')}
                </small>
                {now && progress && <small className="alpha-current-club-goal" data-testid="wx-map-current-club-goal">
                  {progress.ready ? t('Title set ready', 'Титульный сет доступен')
                    : t(`Club wins for title: ${progress.wins}/${progress.needed}`, `Победы до титула: ${progress.wins}/${progress.needed}`)}
                </small>}
                {road7Map && now && progress && !progress.ready && (
                  <div className="r7-circuit-pips" aria-hidden="true">
                    {Array.from({ length: progress.needed }, (_, idx) => (
                      <span key={idx} className={idx < progress.wins ? 'is-on' : ''} />
                    ))}
                  </div>
                )}
                {clincher && <small data-testid="career-season-clincher">
                  {t('Title clinched against', 'Титул завоёван в матче против')} {clincher.opponentName} · {clincher.finalScore.gamesPlayer}–{clincher.finalScore.gamesOpponent}
                </small>}
                {chronicle && won && <StoryLink state={state} ru={ru} chapter={titleChapter(state, i)} onOpen={onOpenChapter}
                  testId={`living5-story-title-${i}`} />}
              </span>
              {won && <Check size={15} aria-hidden="true" />}
              {road7Map && now && activeNextRival && (
                <div className="r7-circuit-next-match" data-testid="r7-circuit-next-match">
                  <div className="r7-circuit-match-pair">
                    <X3PairArt name={activeNextRival} variant="chip" eager />
                    <div className="r7-circuit-match-copy">
                      <small>{activeDestination?.draft ? t('Prepared match', 'Подготовленный матч') : t('Next match', 'Следующий матч')}</small>
                      <strong>{activeNextRival}</strong>
                    </div>
                  </div>
                  {(activeResumeLive || onOpenMatchday) && (
                    <button
                      type="button"
                      className="x2-btn is-small"
                      disabled={disabled}
                      data-testid="r7-circuit-play-next"
                      onClick={event => activeResumeLive ? activeResumeLive() : onOpenMatchday?.(event.detail === 0)}
                    >
                      {activeResumeLive ? t('Resume', 'Продолжить') : t('Matchday', 'К матчу')} <ArrowRight size={14} aria-hidden="true" />
                    </button>
                  )}
                </div>
              )}
            </li>
          );
        })}
        {chronicle && state.cleared === FRONTIERS.length && (
          <li data-testid="career-season-arena" aria-current="step">
            <span className="lc-road-icon" aria-hidden="true"><Flag size={16}/></span>
            <span><strong>{t('Champions Arena', 'Арена чемпионов')}</strong>
              <small>{t(arenaCopy('Current destination after Crown'), 'Текущий этап после Короны')}</small></span>
          </li>
        )}
      </ol>
      {chronicle && learnedTechnique && <div className="lc-road-beat" data-testid="wx-season-technique">
        <Check size={16} aria-hidden="true" />
        <div>
          <span>{t('Learned technique · Tide', 'Изученный приём · Прилив')}</span>
          <strong>{t('Soft Angle', 'Мягкий угол')}</strong>
          {onReviewTechnique && <button className="x2-btn is-small is-quiet" type="button"
            data-testid="wx-season-technique-review"
            onClick={event => onReviewTechnique(event.detail === 0)}>
            {t('Review Soft Angle', 'Открыть «Мягкий угол»')}
          </button>}
        </div>
      </div>}
    </section>
    </>
  );
}
