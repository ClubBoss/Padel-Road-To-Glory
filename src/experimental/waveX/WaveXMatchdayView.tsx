import { Play, Shield, Trophy } from 'lucide-react';
import type { MatchPlan } from '../../core/match/rallyTrace';
import {
  canPlayChampion,
  DELTA_PLANS,
  deltaFrontier,
  deltaRival,
  type DeltaState,
} from '../w19/deltaEngine';
import type { LiveMatchRecord, RecorderCheckpoint } from '../liveSettlement/record';

const PLAN_LABELS = {
  en: { balanced: 'Balanced', net_pressure: 'Net Pressure', patient_defense: 'Defense' },
  ru: { balanced: 'Баланс', net_pressure: 'У сетки', patient_defense: 'Защита' },
} as const;

export function WaveXMatchdayView({
  state,
  plan,
  ru,
  t,
  disabled,
  canPlayLive,
  checkpoint,
  finished,
  onSelectPlan,
  onPrepare,
  onStartLive,
  onCanonical,
  onDiscard,
  onRecover,
}: {
  state: DeltaState;
  plan: MatchPlan;
  ru: boolean;
  t: (en: string, ru: string) => string;
  disabled: boolean;
  canPlayLive: boolean;
  checkpoint?: RecorderCheckpoint;
  finished?: LiveMatchRecord;
  onSelectPlan: (plan: MatchPlan) => void;
  onPrepare: (champion: boolean, plan: MatchPlan) => void;
  onStartLive: () => void;
  onCanonical: () => void;
  onDiscard: () => void;
  onRecover: () => void;
}) {
  const lang = ru ? 'ru' : 'en';
  const frontier = deltaFrontier(state);
  const champion = canPlayChampion(state);
  const draft = state.draft;
  const previewRival = draft?.rivalName ?? deltaRival(state, champion).name;
  const activePlan = draft?.selected ?? draft?.plan ?? plan;
  const clubTitle = frontier ? frontier.name : t('Club Tour', 'Клубный тур');

  return (
    <div className="wx-stack" data-testid="wx-matchday-view">
      <section className="wx-matchday-hero">
        <img
          src="/assets/hybrid-art/municipal-court.webp"
          alt=""
          className="wx-matchday-bg"
        />
        <div className="wx-matchday-scrim" aria-hidden="true" />

        <div className="wx-matchday-top">
          <div>
            <span className="wx-eyebrow">
              {champion ? t('Title Matchday', 'Матч за титул') : t('Matchday', 'Матч дня')} · {clubTitle}
            </span>
            <h2>{t('Club Doubles', 'Клубные пары')}</h2>
          </div>
          <span className="wx-record-chip">
            <Trophy size={12} aria-hidden="true" /> {state.wins}W–{Math.max(0, state.matchSeq - state.wins)}L
          </span>
        </div>

        {/* Direction B Split Broadcast Versus Showcase */}
        <div className="wx-versus-banner">
          <div className="wx-pair-card wx-pair-near">
            <div className="wx-pair-sprites" aria-hidden="true">
              <img src="/assets/hybrid-art/alex-front-ready.png" alt="" />
              <img src="/assets/hybrid-art/mateo-rear-ready.png" alt="" />
            </div>
            <strong>Alex &amp; Mateo</strong>
          </div>

          <span className="wx-vs-emblem" aria-hidden="true">VS</span>

          <div className="wx-pair-card wx-pair-far">
            <div className="wx-pair-sprites" aria-hidden="true">
              <img src="/assets/hybrid-art/mia-front-ready.png" alt="" />
              <img src="/assets/hybrid-art/leo-front-ready.png" alt="" />
            </div>
            <strong>{previewRival}</strong>
          </div>
        </div>

        {/* Smoked-Glass Tactical Control Bar */}
        <div className="wx-matchday-controls">
          <div className="wx-tactic-bar" role="group" aria-label={t('Match tactic', 'Тактика матча')}>
            {DELTA_PLANS.map(id => (
              <button
                key={id}
                type="button"
                className="wx-tactic-btn"
                aria-pressed={activePlan === id}
                disabled={disabled || Boolean(draft)}
                onClick={() => onSelectPlan(id)}
              >
                <Shield size={12} aria-hidden="true" />
                <span>{PLAN_LABELS[lang][id]}</span>
              </button>
            ))}
          </div>

          {!draft ? (
            <button
              type="button"
              className="wx-cta-optic"
              data-testid="wx-prepare-set"
              disabled={disabled}
              onClick={() => onPrepare(champion, plan)}
            >
              <Play size={16} aria-hidden="true" />
              <span>
                {champion
                  ? t('Prepare Title Set', 'Подготовить титульный сет')
                  : t('Prepare Club Set', 'Подготовить клубный сет')}
              </span>
            </button>
          ) : (
            <div className="wx-draft-actions" data-testid="wx-draft-actions">
              {canPlayLive && !finished && (
                <button
                  type="button"
                  className="wx-cta-optic"
                  data-testid="wx-play-live"
                  disabled={disabled}
                  onClick={onStartLive}
                >
                  <Play size={16} aria-hidden="true" />
                  <span>
                    {checkpoint?.attempts.length
                      ? t('Resume Live Set', 'Продолжить живой сет')
                      : t('Play Live Set', 'Сыграть живой сет')}
                  </span>
                </button>
              )}

              {finished ? (
                <button
                  type="button"
                  className="wx-cta-optic"
                  data-testid="wx-recover-live"
                  disabled={disabled}
                  onClick={onRecover}
                >
                  <span>{t('Recover Live Result', 'Восстановить результат')}</span>
                </button>
              ) : (
                <div className="wx-secondary-row">
                  <button
                    type="button"
                    className="wx-ghost-btn"
                    data-testid="wx-canonical-result"
                    disabled={disabled}
                    onClick={onCanonical}
                  >
                    {t('Canonical result', 'Обычный результат')}
                  </button>
                  <button
                    type="button"
                    className="wx-ghost-btn"
                    data-testid="wx-cancel-prep"
                    disabled={disabled}
                    onClick={onDiscard}
                  >
                    {t('Cancel', 'Отмена')}
                  </button>
                </div>
              )}

              {checkpoint?.attempts.length ? (
                <p className="wx-muted-note">
                  {t('Saved points are preserved. Active point restarts.', 'Сыгранные очки сохранены. Текущий розыгрыш начнётся заново.')}
                </p>
              ) : null}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
