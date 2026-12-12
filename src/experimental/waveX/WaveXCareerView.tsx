import { Award, ChevronRight, Dumbbell, Home, Play, Sparkles, Trophy } from 'lucide-react';
import { useEffect, useState } from 'react';
import { formatCashCents } from '../../core/economy/ledger';
import type { MatchPlan } from '../../core/match/rallyTrace';
import type { PrimaryAxisId } from '../../core/types';
import {
  archiveModel,
  archiveTier,
  buyArchiveCase,
  equipArchiveModel,
} from '../bplus/archive';
import { startHomeProgram } from '../v10c/development';
import {
  canPlayChampion,
  deltaFrontier,
  deltaRival,
  effectiveAxes,
  improveDeltaAxis,
  improveDeltaHome,
  startDeltaTraining,
  type DeltaState,
} from '../w19/deltaEngine';
import type { LiveMatchRecord, RecorderCheckpoint } from '../liveSettlement/record';
import { WaveXEquipmentView } from './WaveXEquipmentView';
import { WaveXLivingRoom } from './WaveXLivingRoom';
import { WaveXMatchdayView } from './WaveXMatchdayView';
import './waveX.css';

type ModelId = Parameters<typeof archiveModel>[0];
type WaveXTab = 'home' | 'athlete' | 'matchday';

export interface WaveXRewardInfo {
  readonly scoreLabel: string;
  readonly rival: string;
  readonly source: 'live' | 'canonical';
  readonly cashCents: number;
  readonly xp: number;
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
  problemText: string;
  onReopen?: () => void;
  onDismissReward: () => void;
  onDevelop: (fn: (s: DeltaState) => DeltaState) => Promise<unknown>;
  onPrepare: (champion: boolean, plan: MatchPlan) => Promise<unknown>;
  onStartLive: () => void;
  onCanonical: () => Promise<unknown>;
  onDiscard: () => Promise<unknown>;
  onRecover: () => Promise<unknown>;
}) {
  const [tab, setTab] = useState<WaveXTab>(() => (state.draft ? 'matchday' : 'home'));
  const [plan, setPlan] = useState<MatchPlan>('balanced');

  // Returning with a saved draft brings the player straight to Matchday preparation.
  useEffect(() => {
    if (state.draft) setTab('matchday');
  }, [Boolean(state.draft)]);

  const eff = effectiveAxes(state);
  const champion = canPlayChampion(state);
  const nextRival = state.draft?.rivalName ?? deltaRival(state, champion).name;
  const frontier = deltaFrontier(state);
  const pp = (state.archive?.ppHalf ?? 0) / 2;

  return (
    <main
      className="wx-shell"
      lang={ru ? 'ru' : 'en'}
      data-testid="unified-career"
      data-ux="wave-x"
      data-match-seq={state.matchSeq}
    >
      {/* Clean editorial broadcast top status bar */}
      <header className="wx-topbar">
        <div className="wx-wallet">
          <span className="wx-pill"><strong>{formatCashCents(state.athlete.economy.cashCents)}</strong></span>
          <span className="wx-pill wx-pill-xp"><Sparkles size={12} aria-hidden="true" /><strong>{state.xp}</strong> XP</span>
          <span className="wx-pill wx-pill-pp">PP <strong>{pp}</strong></span>
        </div>
        <a className="wx-lang-link" href={languageHref} aria-label={ru ? 'Switch to English' : 'Переключить на русский'}>
          {ru ? 'EN' : 'RU'}
        </a>
      </header>

      {problemText && (
        <div role="alert" className="wx-alert">
          <span>{problemText}</span>
          {onReopen && (
            <button type="button" className="wx-ghost-btn" onClick={onReopen}>
              {t('Reopen', 'Открыть')}
            </button>
          )}
        </div>
      )}

      <div className="wx-content">
        {tab === 'home' && (
          <div className="wx-stack" data-testid="wx-home-screen">
            <WaveXLivingRoom
              state={state}
              ru={ru}
              t={t}
              disabled={disabled}
              onOpenWardrobe={() => setTab('athlete')}
              onOpenTraining={() => setTab('athlete')}
              onUpgradeHome={() => void onDevelop(s => improveDeltaHome(s))}
            />

            {/* Compact P/A/C status strip directly below the room */}
            <div className="wx-home-pac" aria-label={t('Current attributes', 'Текущие атрибуты')}>
              <div><span>{t('PWR', 'СИЛ')}</span><strong>{eff.power.toFixed(1)}</strong></div>
              <div><span>{t('AGI', 'ЛОВ')}</span><strong>{eff.agility.toFixed(1)}</strong></div>
              <div><span>{t('CTL', 'КОН')}</span><strong>{eff.control.toFixed(1)}</strong></div>
              <div><span>{t('SETS', 'СЕТЫ')}</span><strong data-testid="wx-sets-count">{state.matchSeq}</strong></div>
            </div>

            {/* Fast-access Matchday ticket — 1 tap to Matchday / Play */}
            <section className="wx-next-card">
              <div className="wx-next-meta">
                <span className="wx-eyebrow">
                  {champion ? t('Title Match', 'Титульный матч') : (frontier?.name ?? t('Next Club Set', 'Следующий сет'))}
                </span>
                <div className="wx-next-rivals">
                  <div className="wx-mini-sprites" aria-hidden="true">
                    <img src="/assets/hybrid-art/mia-front-ready.png" alt="" />
                    <img src="/assets/hybrid-art/leo-front-ready.png" alt="" />
                  </div>
                  <strong>{nextRival}</strong>
                </div>
              </div>
              <button
                type="button"
                className="wx-cta-optic wx-cta-compact"
                data-testid="wx-home-play"
                disabled={disabled}
                onClick={() => setTab('matchday')}
              >
                <Play size={15} aria-hidden="true" />
                <span>{state.draft ? t('Resume', 'Продолжить') : t('Matchday', 'К матчу')}</span>
                <ChevronRight size={15} aria-hidden="true" />
              </button>
            </section>
          </div>
        )}

        {tab === 'athlete' && (
          <WaveXEquipmentView
            state={state}
            ru={ru}
            t={t}
            disabled={disabled}
            onEquip={(id: ModelId) => void onDevelop(s => s.archive ? equipArchiveModel(s, id, s.archive.revision) : s)}
            onBuyCase={() => void onDevelop(s => s.archive ? buyArchiveCase(s, archiveTier(s.cleared), { kind: 'sport' }, s.archive.revision) : s)}
            onTrainAxis={(axis: PrimaryAxisId) => void onDevelop(s => (s.development ? startHomeProgram(s, axis) : startDeltaTraining(s, axis)))}
            onImproveAxis={(axis: PrimaryAxisId) => void onDevelop(s => improveDeltaAxis(s, axis))}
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
            onPrepare={(champ, p) => void onPrepare(champ, p)}
            onStartLive={onStartLive}
            onCanonical={() => void onCanonical()}
            onDiscard={() => void onDiscard()}
            onRecover={() => void onRecover()}
          />
        )}
      </div>

      {/* Cohesive Broadcast Reward Sheet */}
      {showReward && rewardInfo && (
        <div className="wx-modal-backdrop" role="dialog" aria-modal="true" aria-label={t('Set result', 'Итог сета')}>
          <section className="wx-modal" data-testid="unified-result" data-source={rewardInfo.source}>
            <div className="wx-modal-hero">
              <Award size={28} aria-hidden="true" />
              <span className="wx-eyebrow">
                {rewardInfo.source === 'live' ? t('Live Set Complete', 'Живой сет завершён') : t('Set Complete', 'Сет завершён')}
              </span>
              <h2>{rewardInfo.scoreLabel} · {rewardInfo.rival}</h2>
            </div>
            <div className="wx-reward-row">
              <div><span>{t('Cash', 'Деньги')}</span><strong>+{formatCashCents(rewardInfo.cashCents)}</strong></div>
              <div><span>XP</span><strong>+{rewardInfo.xp}</strong></div>
            </div>
            <button
              type="button"
              className="wx-cta-optic"
              data-testid="wx-reward-home"
              onClick={() => { onDismissReward(); setTab('home'); }}
            >
              {t('Back to Room', 'В комнату')}
            </button>
          </section>
        </div>
      )}

      {/* Clean 3-tab Floating Obsidian-Glass Navigation Dock */}
      <nav className="wx-dock" aria-label={t('Career navigation', 'Навигация карьеры')}>
        <button type="button" data-testid="wx-tab-home" aria-current={tab === 'home' ? 'page' : undefined} onClick={() => setTab('home')}>
          <Home size={18} aria-hidden="true" />
          <span>{t('Home', 'Дом')}</span>
        </button>
        <button type="button" data-testid="wx-tab-athlete" aria-current={tab === 'athlete' ? 'page' : undefined} onClick={() => setTab('athlete')}>
          <Dumbbell size={18} aria-hidden="true" />
          <span>{t('Athlete', 'Атлет')}</span>
        </button>
        <button type="button" data-testid="wx-tab-matchday" aria-current={tab === 'matchday' ? 'page' : undefined} onClick={() => setTab('matchday')}>
          <Trophy size={18} aria-hidden="true" />
          <span>{t('Matchday', 'Матч')}</span>
        </button>
      </nav>
    </main>
  );
}
