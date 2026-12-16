import { LegacyPier, type TideActions } from "./LegacyPier";
import type { EffortCurve } from "../v10c/development";
import type { ReactNode } from 'react';
import { HonorShelf } from '../livingCareerV05/LivingCareerExtras';
import { LivingCareerHeader, LivingCareerLadder } from './LivingCareerHeader';
import { Award, BookOpen, Check, ChevronDown, Coins, Film, Lock, Pause, Play, Trophy, Volume2, VolumeX, X } from 'lucide-react';
import { formatCashCents } from '../../core/economy/ledger';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import {
  DELTA_ARENA_EVENTS,
  DELTA_CAP_MS,
  DELTA_CHAPTERS,
  deltaChapterCount,
  deltaTourUnlocked,
  incomeCapacity,
  incomeRate,
  startDeltaStudy,
  type DeltaArenaEvent,
  type DeltaState,
} from '../w19/deltaEngine';
import type { LiveMatchRecord } from '../liveSettlement/record';
import { LastSetReplay } from '../waveX3/LastSetReplay';
import { X3PairArt } from '../waveX3/X3PairArt';
import { PairArt } from './PairArt';
import { DUET_CLUB_EMBLEMS, DUET_CUP_MEDALS } from '../duetVisualExcellence/careerArt';
import { CareerArtImg } from '../duetVisualExcellence/CareerArtImg';
import './clubhouseCareer.css';
import { ARENA_NAMES, currentObjective, sportingGoal, stageLabel, styleTail, titleProgress, venueName, type NextMatch, type T } from './waveX2Model';

/** Career is a road: where you are, what is next, what you have won. Systems sit behind disclosure. */
export function WaveX2Career({
  isX3 = false,
  playtest = false,
  liveRecord,
  living = false,
  truthUi = false,
  legacies = false,
  premiumStory = false,
  clubhouse = false,
  journalSeen = 0,
  tideActions,
  curve,
  story,
  universe,
  state,
  ru,
  t,
  disabled,
  muted,
  onToggleMute,
  onCollectBank,
  onStartStudy,
  onPauseStudy,
  onCancelStudy,
  onDismissChapter,
  onGoPlay,
  onOpenArenaCup,
  livingV05 = false,
  onOpenChapter,
  intent,
}: {
  isX3?: boolean;
  playtest?: boolean;
  liveRecord?: LiveMatchRecord;
  living?: boolean;
  truthUi?: boolean;
  legacies?: boolean;
  premiumStory?: boolean;
  clubhouse?: boolean;
  journalSeen?: number;
  tideActions?: TideActions;
  curve?: EffortCurve;
  story?: ReactNode;
  universe?: ReactNode;
  state: DeltaState;
  ru: boolean;
  t: T;
  disabled: boolean;
  muted: boolean;
  onToggleMute: () => void;
  onCollectBank: () => void;
  onStartStudy: () => void;
  onPauseStudy: () => void;
  onCancelStudy: () => void;
  onDismissChapter: () => void;
  onGoPlay: () => void;
  onOpenArenaCup?: (event: DeltaArenaEvent) => void;
  livingV05?: boolean;
  onOpenChapter?: (chapter: number, opener: HTMLButtonElement) => void;
  intent?: NextMatch | null;
}) {
  const lang = ru ? 'ru' : 'en';
  const progress = titleProgress(state);
  const road = sportingGoal(state, ru, t);
  const current = FRONTIERS[state.cleared];
  const rate = incomeRate(state);
  const cap = incomeCapacity(state);
  const chapters = DELTA_CHAPTERS.slice(0, Math.min(DELTA_CHAPTERS.length, deltaChapterCount(state)));
  const unread = state.seenChapters < chapters.length;
  const tours = state.tour?.completed;
  const study = truthUi ? startDeltaStudy(state).study : undefined;
  const clubhouseWorld = clubhouse && living && Boolean(story || universe || legacies);
  const schoolPractice = legacies && <LegacyPier restoredCanon={livingV05} premiumStory={premiumStory}
    state={state} ru={ru} tideActions={tideActions} curve={curve} />;
  const arenaCallback = clubhouseWorld && Boolean(story) && state.cleared === 3 && journalSeen >= 5
    && !state.draft && !state.tour?.active;


  return (
    <div className={playtest ? 'x2-enter x6 x7-career' : 'x2-enter'} style={{ display: 'flex', flexDirection: 'column', gap: 12 }} data-testid="wx-career-hub">

      {living ? <LivingCareerHeader livingV05={livingV05} state={state} ru={ru} t={t} intent={intent} disabled={disabled} onGoPlay={onGoPlay} /> : <section className="x2-card" data-testid="wx-career-now">
        <span className="x2-eyebrow">{t('Your road', 'Ваш путь')} · {t('titles', 'титулы')} {state.cleared}/{FRONTIERS.length}</span>
        <h2 className="x2-title">{playtest ? road.venue : currentObjective(state, ru)}</h2>
        {playtest && <>
          <div className="x7-goal"><Trophy size={18} aria-hidden="true" />{road.goal}</div>
          {current && (
            <div className="x7-rivals">
              {[...current.ordinaryRivals, current.champion].map(r => (
                <div key={r.name}>
                  <X3PairArt name={r.name} style={styleTail(r.style, ru)} variant="chip" eager />
                  <span>{r.name}</span>
                  {r === current.champion && <b>{t('Champions', 'Чемпионы')}</b>}
                </div>
              ))}
            </div>
          )}
        </>}
        <div className="x2-split">
          <span className="x2-muted x2-num">
            {t('Wins–losses', 'Победы–поражения')} {state.wins}–{Math.max(0, state.matchSeq - state.wins)} · {t('sets', 'сетов')} {state.matchSeq}
          </span>
          <button type="button" className={playtest ? 'x2-cta' : 'x2-btn is-small'} disabled={playtest && disabled} onClick={onGoPlay} data-testid="wx-career-play">
            {playtest && !state.draft
              ? intent === null ? t('Choose opponent', 'Соперник') : !current ? t('Choose event', 'Турниры') : (intent?.champion ?? progress.ready) ? t('Play title set', 'За титул') : t('New match', 'Новый матч')
              : t('To match', 'К матчу')}
          </button>
        </div>
      </section>}

      {arenaCallback && <p className="clubhouse-career-echo" data-testid="wx-career-story-echo">
        {t('Elena’s final went unplayed. Your road through the Arena is still open.',
          'Финал Елены так и не сыграли. Ваш путь на Арене ещё впереди.')}
      </p>}
      {clubhouseWorld ? (
        <section className="clubhouse-career-world" aria-label={t('Clubhouse world', 'Мир клуба')} data-testid="wx-career-world">
          <header className="clubhouse-career-world-heading">
            <h3>{t('Around the club', 'Вокруг клуба')}</h3>
          </header>
          {universe}
          {story}
          {schoolPractice && <details className="clubhouse-career-practice" data-testid="wx-career-school-practice">
            <summary><span>{t('School practice and local notes', 'Школьные тренировки и заметки')}</span><ChevronDown size={16} aria-hidden="true" /></summary>
            {schoolPractice}
          </details>}
        </section>
      ) : universe}
      {livingV05 && <HonorShelf state={state} ru={ru} t={t} onOpen={onOpenChapter} />}
      {!clubhouseWorld && schoolPractice}
      {living && <LivingCareerLadder state={state} ru={ru} t={t} />}

      {playtest && !state.draft && (liveRecord || state.last) && (
        <LastSetReplay key={state.matchSeq} live={liveRecord} canonical={state.last?.match} t={t} />
      )}

      {!living && <section className="x2-road" data-testid="wx-trophy-ladder" aria-label={t('Career stages', 'Этапы карьеры')}>
        {FRONTIERS.map((f, i) => {
          const won = i < state.cleared;
          const now = i === state.cleared;
          return (
            <div key={f.name} className={`x2-stop ${won ? 'is-won' : now ? 'is-now' : 'is-locked'}`} data-testid={`wx-stage-${i}`}>
              <span className="x2-stop-dot" aria-hidden="true">{playtest && i === 0 && f.name === 'Frontier 1 · Municipal Club'
                ? <img src="/assets/wave-x8/career/emblem-municipal-club.webp" alt="" width={32} height={32} />
                : playtest && i > 0 && (won || now) && DUET_CLUB_EMBLEMS[i]
                ? <CareerArtImg src={DUET_CLUB_EMBLEMS[i]} alt="" width={32} height={32} fallback={won ? <Trophy size={16} /> : i + 1} />
                : won ? <Trophy size={16} /> : now ? i + 1 : <Lock size={14} />}</span>
              <div className={now && !playtest ? 'x2-card' : ''} style={now && !playtest ? { padding: 12 } : { paddingTop: 6 }}>
                <span className="x2-eyebrow">{stageLabel(i, t)} · {won ? t('title won', 'титул взят') : now ? t('in progress', 'идёт') : t('locked', 'закрыт')}</span>
                <strong className="x2-h3" style={{ display: 'block', marginTop: 2 }}>{venueName(f.name, ru)}</strong>
                {now && !playtest && (
                  <>
                    <div className="x2-split" style={{ marginTop: 8 }}>
                      <span className="x2-muted">
                        {progress.ready
                          ? t('Title set is open', 'Титульный сет открыт')
                          : t(`Club wins to the title set: ${progress.wins}/${progress.needed}`, `Победы до титульного сета: ${progress.wins}/${progress.needed}`)}
                      </span>
                      <div className="x2-progress-pips" aria-hidden="true">
                        {Array.from({ length: progress.needed }, (_, k) => <span key={k} className={k < progress.wins || progress.ready ? 'is-on' : ''} />)}
                      </div>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6, marginTop: 10 }}>
                      {[...f.ordinaryRivals, f.champion].map((r, k) => (
                        <div key={r.name} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                          {isX3 ? (
                            <X3PairArt name={r.name} style={styleTail(r.style, ru)} variant="chip" />
                          ) : (
                            <PairArt name={r.name} style={styleTail(r.style, ru)} />
                          )}
                          <span className="x2-small" style={{ color: k === 2 ? 'var(--x2-gold)' : undefined }}>{r.name}</span>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </section>}

      <section className="x2-card" data-testid="wx-arena-medals">
        <span className="x2-eyebrow">{t('Arena cups', 'Кубки арены')}{onOpenArenaCup && t(' · Quick Result', ' · Быстрый результат')}</span>
        <div className="x2-medals">
          {DELTA_ARENA_EVENTS.map(ev => {
            const won = Boolean(state.arenaMedals?.includes(ev));
            const content = <>
                {playtest && won
                  ? <CareerArtImg src={DUET_CUP_MEDALS[ev]} alt="" width={34} height={34} fallback={<Award size={18} aria-hidden="true" />} />
                  : <Award size={18} aria-hidden="true" />}
                <span>{ARENA_NAMES[lang][ev]}</span>
                {won && <Check size={12} aria-hidden="true" />}
                {playtest && won && <b>{t('Won', 'Взят')}</b>}
            </>;
            const className = `x2-medal ${won ? 'is-won' : ''}`;
            return onOpenArenaCup ? <button type="button" key={ev} className={`${className} x2-medal-action`}
              data-testid={`wx-career-cup-${ev}`} onClick={() => onOpenArenaCup(ev)}>{content}</button>
              : <div key={ev} className={className}>{content}</div>;
          })}
        </div>
        {deltaTourUnlocked(state) && tours && (
          <p className="x2-small x2-num">
            {t('Tours completed', 'Пройдено туров')}: {t('styles', 'стили')} {tours.styles ?? 0} · {t('mastery', 'мастерство')} {tours.mastery ?? 0}
          </p>
        )}
      </section>

      <details className="x2-details" data-testid="wx-sponsor-panel" open={state.bankCents > 0}>
        <summary>
          <span><Coins size={14} aria-hidden="true" style={{ verticalAlign: -2, marginRight: 6 }} />{t('Sponsor', 'Спонсор')} · <span className="x2-num">{formatCashCents(rate)}/{t('h', 'ч')}</span></span>
          <ChevronDown size={16} aria-hidden="true" />
        </summary>
        <div className="x2-details-body">
          {playtest && legacies && <p className="x2-small" data-testid="wx-sponsor-away">
            {!rate ? t('Win your first set to start earning sponsor Cash.', 'Выиграйте первый сет, чтобы получать деньги от спонсора.')
              : t(`Sponsor Cash builds up while away, up to ${DELTA_CAP_MS / 3600000} h in the bank.`,
                `Деньги от спонсора копятся без вас, но не больше чем за ${DELTA_CAP_MS / 3600000} ч.`)}
          </p>}
          <div className="x2-meter is-gold"><span style={{ width: `${cap ? Math.min(100, (state.bankCents / cap) * 100) : 0}%` }} /></div>
          <div className="x2-split">
            <span className="x2-muted x2-num">{formatCashCents(state.bankCents)} / {formatCashCents(cap)}</span>
            <button type="button" className="x2-btn is-small is-gold" data-testid="wx-collect-bank" disabled={disabled || state.bankCents <= 0} onClick={onCollectBank}>
              {t('Collect', 'Забрать')}
            </button>
          </div>
        </div>
      </details>

      <details className="x2-details" data-testid="wx-study-panel">
        <summary>
          <span><Film size={14} aria-hidden="true" style={{ verticalAlign: -2, marginRight: 6 }} />{truthUi ? t('Study session', 'Теория') : t('Film study', 'Разбор матчей')}{state.study ? ` · ${Math.ceil(state.study.remainingMs / 1000)}s` : ''}</span>
          <ChevronDown size={16} aria-hidden="true" />
        </summary>
        <div className="x2-details-body">
          {playtest && <p className="x2-small">{truthUi ? t('Earn Career XP through timed study, without replaying matches. Home upgrades add up to 4 more Career XP to future sessions.',
            'Занятие на время даёт XP карьеры без повтора матча. Улучшение жилья добавляет до 4 XP карьеры к новым занятиям.')
            : t('Each home upgrade adds 4 XP to future Film Study sessions only. A session already started keeps its original XP.',
            'Каждое улучшение жилья даёт +4 XP только за будущие разборы матчей. Награда уже начатого разбора не меняется.')}</p>}
          {state.study ? (
            <div className="x2-split">
              <span className="x2-muted">{state.study.paused ? t('Paused', 'Пауза') : truthUi ? t('Studying', 'Идёт занятие') : t('Studying', 'Идёт разбор')} · {truthUi ? t(`up to +${state.study.xp} Career XP`, `до +${state.study.xp} XP карьеры`) : `+${state.study.xp} XP`}</span>
              <div className="x2-row">
                <button type="button" className="x2-btn is-small" data-testid="wx-study-pause" disabled={disabled} onClick={onPauseStudy}>
                  {state.study.paused ? <Play size={13} aria-hidden="true" /> : <Pause size={13} aria-hidden="true" />}
                  {state.study.paused ? t('Resume', 'Дальше') : t('Pause', 'Пауза')}
                </button>
                <button type="button" className="x2-btn is-small is-quiet" data-testid="wx-study-cancel" disabled={disabled} onClick={onCancelStudy} aria-label={truthUi ? t('Stop study', 'Остановить занятие') : t('Stop study', 'Остановить разбор')}>
                  <X size={13} aria-hidden="true" />
                </button>
              </div>
            </div>
          ) : (
            <div className="x2-split">
              <span className="x2-muted" data-testid={truthUi ? 'wx-study-value' : undefined}>{study
                ? t(`${Math.ceil(study.remainingMs / 1000)}s · up to +${study.xp} Career XP`, `${Math.ceil(study.remainingMs / 1000)} с · до +${study.xp} XP карьеры`)
                : truthUi ? t('Study reward unavailable.', 'Награда за занятие недоступна.') : t('Review recent points for XP.', 'Разбор розыгрышей даёт XP.')}</span>
              <button type="button" className="x2-btn is-small" data-testid="wx-study-start" disabled={disabled || Boolean(state.draft)} onClick={onStartStudy}>
                {t('Start', 'Начать')}
              </button>
            </div>
          )}
        </div>
      </details>

      {!(clubhouseWorld && story) && ((living ? story : undefined) ?? <details className="x2-details" data-testid="wx-journal-panel" open={unread}>
        <summary>
          <span><BookOpen size={14} aria-hidden="true" style={{ verticalAlign: -2, marginRight: 6 }} />{t('Journal', 'Дневник')} · {chapters.length}/{DELTA_CHAPTERS.length}{unread ? ` · ${t('new', 'новое')}` : ''}</span>
          <ChevronDown size={16} aria-hidden="true" />
        </summary>
        <div className="x2-details-body x2-journal">
          {chapters.slice().reverse().map((ch, idx) => (
            <article key={ch.title}>
              <strong>{chapters.length - idx}. {ru ? ch.ruTitle : ch.title}</strong>
              <p>{ru ? ch.ruText : ch.text}</p>
            </article>
          ))}
          {unread && (
            <button type="button" className="x2-btn is-small" data-testid="wx-journal-mark-read" disabled={disabled} onClick={onDismissChapter}>
              {t('Mark as read', 'Прочитано')}
            </button>
          )}
        </div>
      </details>)}

      <details className="x2-details" data-testid="wx-settings-panel">
        <summary>
          {t('Settings', 'Настройки')}
          <ChevronDown size={16} aria-hidden="true" />
        </summary>
        <div className="x2-details-body">
          <div className="x2-row">
            <button type="button" className="x2-btn is-small" data-testid="wx-settings-audio" onClick={onToggleMute}>
              {muted ? <VolumeX size={14} aria-hidden="true" /> : <Volume2 size={14} aria-hidden="true" />}
              {muted ? t('Sound off', 'Звук выкл.') : t('Sound on', 'Звук вкл.')}
            </button>
            {!playtest && <a className="x2-btn is-small is-quiet" href={ru ? '/career/live?lang=ru' : '/career/live'}>{t('Classic view', 'Классический вид')}</a>}
          </div>
        </div>
      </details>
    </div>
  );
}
