import type { SettledCup } from '../liveSettlement/objectives';
import {
  Award,
  ChevronRight,
  Coins,
  Dumbbell,
  Home,
  Play,
  Shield,
  Sparkles,
  Swords,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { soundFx } from '../../adapters/audio/soundFx';
import { formatCashCents } from '../../core/economy/ledger';
import type { MatchPlan } from '../../core/match/rallyTrace';
import type { CourtSide, PrimaryAxisId } from '../../core/types';
import {
  archiveModel,
  archiveTier,
  buyArchiveCase,
  equipArchiveModel,
  type ArchiveSlot,
} from '../bplus/archive';
import type { LiveMatchRecord, RecorderCheckpoint } from '../liveSettlement/record';
import {
  cancelHomeProgram,
  startCoach,
  startHomeProgram,
  toggleHomeProgram,
} from '../v10c/development';
import {
  buyHomeTrainingEquipment,
  cancelDeltaStudy,
  cancelDeltaTour,
  canPlayChampion,
  chooseDeltaPerk,
  collectDelta,
  deltaFrontier,
  deltaRival,
  dismissDeltaChapter,
  effectiveAxes,
  improveDeltaAxis,
  improveDeltaHome,
  inviteDeltaTrial,
  pauseDeltaStudy,
  selectDeltaSide,
  startDeltaStudy,
  startDeltaTour,
  startDeltaTraining,
  switchDeltaPartner,
  type DeltaArenaEvent,
  type DeltaState,
  type DeltaTourFormat,
} from '../w19/deltaEngine';
import { WaveXCareerHub } from './WaveXCareerHub';
import { WaveXEquipmentView, type AthleteSubTab } from './WaveXEquipmentView';
import { WaveXLivingRoom } from './WaveXLivingRoom';
import { WaveXMatchdayView } from './WaveXMatchdayView';
import { resolveRivalPortrait } from './waveXAssets';
import './waveX.css';

type ModelId = Parameters<typeof archiveModel>[0];
type WaveXTab = 'home' | 'athlete' | 'matchday' | 'career';

export interface WaveXRewardInfo {
  readonly scoreLabel: string;
  readonly rival: string;
  readonly source: 'live' | 'canonical';
  /** Career World TEST: a court set that Quick played out of sight. */
  readonly quick?: true;
  readonly cashCents: number;
  readonly xp: number;
  readonly won: boolean;
  readonly champion?: boolean;
  readonly arenaEvent?: DeltaArenaEvent;
  /** Set when an Arena cup was played on court. */
  readonly liveCup?: SettledCup;
}

export function WaveXCareerView({
  state,
  ru,
  t,
  disabled,
  languageHref,
  canPlayLive,
  checkpoint,
  finished,
  rewardInfo,
  showReward,
  problemText,
  onReopen,
  onDismissReward,
  onDevelop,
  onPrepare,
  onStartLive,
  onCanonical,
  onDiscard,
  onRecover,
}: {
  state: DeltaState;
  ru: boolean;
  t: (en: string, ru: string) => string;
  disabled: boolean;
  languageHref: string;
  canPlayLive: boolean;
  checkpoint?: RecorderCheckpoint;
  finished?: LiveMatchRecord;
  rewardInfo?: WaveXRewardInfo;
  showReward: boolean;
  problemText?: string;
  onReopen?: () => void;
  onDismissReward: () => void;
  onDevelop: (fn: (s: DeltaState) => DeltaState) => Promise<unknown>;
  onPrepare: (
    champion: boolean,
    plan: MatchPlan,
    arenaEvent?: DeltaArenaEvent,
    elite?: boolean,
    ordinaryName?: string,
  ) => Promise<unknown>;
  onStartLive: () => void;
  onCanonical: () => Promise<unknown>;
  onDiscard: () => Promise<unknown>;
  onRecover: () => Promise<unknown>;
}) {
  const [tab, setTab] = useState<WaveXTab>(() => (state.draft ? 'matchday' : 'home'));
  const [athleteSubTab, setAthleteSubTab] = useState<AthleteSubTab>('equipment');
  const [plan, setPlan] = useState<MatchPlan>(state.draft?.plan ?? 'balanced');
  const [muted, setMuted] = useState(() => soundFx.isMuted());

  useEffect(() => {
    soundFx.setMuted(muted);
  }, [muted]);

  useEffect(() => {
    if (state.draft) {
      setPlan(state.draft.plan);
      setTab('matchday');
    }
  }, [state.draft]);

  const frontier = deltaFrontier(state);
  const championReady = canPlayChampion(state);
  const nextRival = deltaRival(state, championReady);
  const nextRivalArt = resolveRivalPortrait({
    champion: championReady,
    rivalName: nextRival.name,
    slotIndex: state.matchSeq % frontier.ordinaryRivals.length,
  });
  const eff = effectiveAxes(state);
  const pp = state.archive ? state.archive.ppHalf / 2 : 0;

  const rewardTone = rewardInfo
    ? rewardInfo.won
      ? (rewardInfo.champion || rewardInfo.arenaEvent ? 'milestone' : 'victory')
      : 'defeat'
    : 'victory';

  return (
    <div
      className="wx-shell"
      data-testid="unified-career"
      data-ux="wave-x"
      data-match-seq={state.matchSeq}
      data-draft={state.draft ? 'yes' : 'no'}
      data-racket={state.archive?.equipped.racket ?? 'starter'}
      data-jersey={state.archive?.equipped.jersey ?? 'starter'}
    >
      {/* Broadcast Top Bar with Currency, Audio Mute & EN/RU */}
      <header className="wx-topbar">
        <div className="wx-wallet">
          <span className="wx-pill wx-pill-cash">{formatCashCents(state.athlete.economy.cashCents)}</span>
          <span className="wx-pill wx-pill-xp">
            <Sparkles size={12} aria-hidden="true" />
            {state.xp} XP
          </span>
          <span className="wx-pill wx-pill-pp">PP {pp % 1 === 0 ? pp : pp.toFixed(1)}</span>
        </div>
        <div className="wx-top-actions">
          <button
            type="button"
            className="wx-icon-btn"
            data-testid="wx-audio-toggle"
            aria-pressed={muted}
            aria-label={muted ? t('Unmute sound', 'Включить звук') : t('Mute sound', 'Выключить звук')}
            onClick={() => setMuted(v => !v)}
          >
            {muted ? <VolumeX size={15} aria-hidden="true" /> : <Volume2 size={15} aria-hidden="true" />}
          </button>
          <a className="wx-lang-btn" href={languageHref} aria-label={t('Switch language', 'Сменить язык')}>
            {ru ? 'EN' : 'RU'}
          </a>
        </div>
      </header>

      {problemText && (
        <div role="alert" className="wx-alert">
          <span>{problemText}</span>
          {onReopen && (
            <button type="button" className="wx-sub-btn" onClick={onReopen}>
              {t('Reopen', 'Открыть')}
            </button>
          )}
        </div>
      )}

      {/* Main Content */}
      <main className={`wx-main ${tab === 'matchday' ? 'wx-main-bleed' : ''}`}>
        {tab === 'home' && (
          <div className="wx-stack" data-testid="wx-home-screen">
            <WaveXLivingRoom
              state={state}
              ru={ru}
              t={t}
              disabled={disabled}
              onOpenWardrobe={() => { setAthleteSubTab('equipment'); setTab('athlete'); }}
              onOpenTraining={() => { setAthleteSubTab('training'); setTab('athlete'); }}
              onUpgradeHome={() => void onDevelop(improveDeltaHome)}
            />

            {/* Compact Athlete Strip */}
            <section className="wx-home-stats" aria-label={t('Athlete summary', 'Сводка атлета')}>
              <div><span>{t('PWR', 'СИЛ')}</span><strong>{eff.power.toFixed(1)}</strong></div>
              <div><span>{t('AGI', 'ЛОВ')}</span><strong>{eff.agility.toFixed(1)}</strong></div>
              <div><span>{t('CTL', 'КОН')}</span><strong>{eff.control.toFixed(1)}</strong></div>
              <div><span>{t('SETS', 'СЕТЫ')}</span><strong data-testid="wx-sets-count">{state.matchSeq}</strong></div>
            </section>

            {/* Sponsor Bank Quick Collect (only appears when cash is ready) */}
            {state.bankCents > 0 && (
              <section className="wx-bank-strip">
                <span className="wx-bank-label">
                  <Coins size={14} aria-hidden="true" />
                  {t('Sponsor income ready:', 'Доход спонсора:')} <strong>{formatCashCents(state.bankCents)}</strong>
                </span>
                <button
                  type="button"
                  className="wx-case-btn"
                  data-testid="wx-home-collect"
                  disabled={disabled}
                  onClick={() => void onDevelop(collectDelta)}
                >
                  {t('Collect', 'Забрать')}
                </button>
              </section>
            )}

            {/* Fast-Access Matchday Card with Real Portrait */}
            <section className="wx-next-card">
              <div className="wx-next-info">
                <span className="wx-eyebrow">{frontier.name}</span>
                <div className="wx-next-pair">
                  <img src={nextRivalArt.src} alt="" className="wx-next-portrait" aria-hidden="true" />
                  <strong>{nextRival.name}</strong>
                </div>
              </div>
              <button
                type="button"
                className="wx-cta-compact"
                data-testid="wx-home-play"
                onClick={() => setTab('matchday')}
              >
                <Play size={15} aria-hidden="true" />
                <span>{t('Matchday', 'Матч')}</span>
                <ChevronRight size={15} aria-hidden="true" />
              </button>
            </section>
          </div>
        )}

        {tab === 'athlete' && (
          <WaveXEquipmentView
            key={athleteSubTab}
            state={state}
            ru={ru}
            t={t}
            disabled={disabled}
            initialSubTab={athleteSubTab}
            onEquip={(id: ModelId) => void onDevelop(s => (s.archive ? equipArchiveModel(s, id, s.archive.revision) : s))}
            onBuyCase={(req: { kind: 'sport' } | { kind: 'focus'; slot: ArchiveSlot }) =>
              void onDevelop(s => (s.archive ? buyArchiveCase(s, archiveTier(s.cleared), req, s.archive.revision) : s))
            }
            onTrainAxis={(axis: PrimaryAxisId, extended = false) =>
              void onDevelop(s => (s.development ? startHomeProgram(s, axis, extended) : startDeltaTraining(s, axis)))
            }
            onToggleHomeProgram={() => void onDevelop(toggleHomeProgram)}
            onCancelHomeProgram={() => void onDevelop(cancelHomeProgram)}
            onBuyHomeEquipment={(axis: PrimaryAxisId) => void onDevelop(s => buyHomeTrainingEquipment(s, axis))}
            onStartCoach={(axis: PrimaryAxisId) => void onDevelop(s => startCoach(s, axis))}
            onImproveAxis={(axis: PrimaryAxisId) => void onDevelop(s => improveDeltaAxis(s, axis))}
            onSelectSide={(side: CourtSide) => void onDevelop(s => selectDeltaSide(s, side))}
            onInviteTrial={(id: string) => void onDevelop(s => inviteDeltaTrial(s, id))}
            onSwitchPartner={(id: string) => void onDevelop(s => switchDeltaPartner(s, id))}
            onChoosePerk={(axis: PrimaryAxisId) => void onDevelop(s => chooseDeltaPerk(s, axis))}
          />
        )}

        {tab === 'matchday' && (
          <WaveXMatchdayView
            state={state}
            plan={plan}
            ru={ru}
            t={t}
            disabled={disabled}
            canPlayLive={canPlayLive}
            checkpoint={checkpoint}
            finished={finished}
            onSelectPlan={setPlan}
            onPrepare={(champ, p, ev, elite, ordName) => void onPrepare(champ, p, ev, elite, ordName)}
            onStartLive={onStartLive}
            onCanonical={() => void onCanonical()}
            onDiscard={() => void onDiscard()}
            onRecover={() => void onRecover()}
            onStartTour={(fmt: DeltaTourFormat, elite: boolean) => void onDevelop(s => startDeltaTour(s, fmt, elite))}
            onCancelTour={() => void onDevelop(cancelDeltaTour)}
          />
        )}

        {tab === 'career' && (
          <WaveXCareerHub
            state={state}
            ru={ru}
            t={t}
            disabled={disabled}
            muted={muted}
            onToggleMute={() => setMuted(v => !v)}
            onCollectBank={() => void onDevelop(collectDelta)}
            onStartStudy={() => void onDevelop(startDeltaStudy)}
            onPauseStudy={() => void onDevelop(pauseDeltaStudy)}
            onCancelStudy={() => void onDevelop(cancelDeltaStudy)}
            onDismissChapter={() => void onDevelop(dismissDeltaChapter)}
          />
        )}
      </main>

      {/* Differentiated Broadcast Post-Match Reward Modal */}
      {showReward && rewardInfo && (
        <div className="wx-modal-backdrop" role="dialog" aria-modal="true" aria-label={t('Set result', 'Результат сета')}>
          <section
            className={`wx-modal wx-modal-${rewardTone}`}
            data-testid="unified-result"
            data-source={rewardInfo.source}
            data-outcome={rewardTone}
          >
            <div className={`wx-modal-emblem wx-emblem-${rewardTone}`} aria-hidden="true">
              {rewardTone === 'milestone' ? <Trophy size={30} /> : rewardTone === 'victory' ? <Award size={28} /> : <Shield size={26} />}
            </div>
            <span className="wx-eyebrow">
              {rewardTone === 'milestone'
                ? t('Championship Milestone', 'Титульное достижение')
                : rewardTone === 'victory'
                  ? (rewardInfo.source === 'live' ? t('Live Set Victory', 'Победа в живом сете') : t('Set Victory', 'Победа в сете'))
                  : (rewardInfo.source === 'live' ? t('Live Set Debrief', 'Итоги живого сета') : t('Match Debrief', 'Итоги сета'))}
            </span>
            <h2 className="wx-modal-score">{rewardInfo.scoreLabel} · {rewardInfo.rival}</h2>
            <p className="wx-modal-note">
              {rewardTone === 'milestone'
                ? t('Title secured! New club prestige and progression unlocked.', 'Титул взят! Открыт новый этап карьеры.')
                : rewardTone === 'victory'
                  ? t('Clean doubles execution — rewards banked to your career.', 'Уверенная игра в паре — награды зачислены в карьеру.')
                  : t('Experience banked. Sharpen an attribute or take an immediate rematch.', 'Опыт зачислен. Прокачайте навык или возьмите реванш.')}
            </p>
            <div className="wx-reward-grid">
              <div><span>{t('Cash', 'Деньги')}</span><strong>+{formatCashCents(rewardInfo.cashCents)}</strong></div>
              <div><span>{t('XP', 'Опыт')}</span><strong>+{rewardInfo.xp}</strong></div>
            </div>
            {rewardTone === 'defeat' && (
              <div className="wx-secondary-row">
                <button
                  type="button"
                  className="wx-sub-btn wx-sub-xp"
                  data-testid="wx-reward-train"
                  onClick={() => { onDismissReward(); setAthleteSubTab('training'); setTab('athlete'); }}
                >
                  <Dumbbell size={14} aria-hidden="true" />
                  <span>{t('Train', 'Тренировка')}</span>
                </button>
                <button
                  type="button"
                  className="wx-sub-btn"
                  data-testid="wx-reward-rematch"
                  onClick={() => { onDismissReward(); setTab('matchday'); }}
                >
                  <Swords size={14} aria-hidden="true" />
                  <span>{t('Rematch', 'Реванш')}</span>
                </button>
              </div>
            )}
            <button
              type="button"
              className="wx-primary-btn"
              data-testid="wx-reward-home"
              onClick={() => { onDismissReward(); setTab('home'); }}
            >
              {t('Back to Room', 'Вернуться в комнату')}
            </button>
          </section>
        </div>
      )}

      {/* 4-Tab Obsidian-Glass Bottom Navigation */}
      <nav className="wx-nav" aria-label={t('Career navigation', 'Навигация карьеры')}>
        <button type="button" data-testid="wx-tab-home" aria-current={tab === 'home' ? 'page' : undefined} onClick={() => setTab('home')}>
          <Home size={19} aria-hidden="true" />
          <span>{t('Home', 'Дом')}</span>
        </button>
        <button type="button" data-testid="wx-tab-athlete" aria-current={tab === 'athlete' ? 'page' : undefined} onClick={() => setTab('athlete')}>
          <Dumbbell size={19} aria-hidden="true" />
          <span>{t('Athlete', 'Атлет')}</span>
        </button>
        <button type="button" data-testid="wx-tab-matchday" aria-current={tab === 'matchday' ? 'page' : undefined} onClick={() => setTab('matchday')}>
          <Swords size={19} aria-hidden="true" />
          <span>{t('Matchday', 'Матч')}</span>
        </button>
        <button type="button" data-testid="wx-tab-career" aria-current={tab === 'career' ? 'page' : undefined} onClick={() => setTab('career')}>
          <Trophy size={19} aria-hidden="true" />
          <span>{t('Career', 'Карьера')}</span>
        </button>
      </nav>
    </div>
  );
}
