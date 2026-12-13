import { Award, BookOpen, Coins, Film, Pause, Play, Trophy, Volume2, VolumeX, X } from 'lucide-react';
import { formatCashCents } from '../../core/economy/ledger';
import {
  DELTA_ARENA_EVENTS,
  DELTA_CHAPTERS,
  deltaChapterCount,
  incomeCapacity,
  incomeRate,
  type DeltaArenaEvent,
  type DeltaState,
} from '../w19/deltaEngine';

const FRONTIER_CLUBS = {
  en: ['The Backyard Shield', 'Municipal Club Cup', 'Academy Championship', 'Grand Arena Masters'],
  ru: ['Щит Двора', 'Кубок Муниципального клуба', 'Чемпионат Академии', 'Гранд-Арена Мастерс'],
} as const;

const ARENA_LABELS: Record<'en' | 'ru', Record<DeltaArenaEvent, string>> = {
  en: { glass: 'Glass Reflex Cup', overhead: 'Overhead Smash Cup', precision: 'Precision Lob Cup' },
  ru: { glass: 'Кубок стекла', overhead: 'Кубок смэша', precision: 'Кубок точности' },
};

export function WaveXCareerHub({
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
}: {
  state: DeltaState;
  ru: boolean;
  t: (en: string, ru: string) => string;
  disabled: boolean;
  muted: boolean;
  onToggleMute: () => void;
  onCollectBank: () => void;
  onStartStudy: () => void;
  onPauseStudy: () => void;
  onCancelStudy: () => void;
  onDismissChapter: () => void;
}) {
  const lang = ru ? 'ru' : 'en';
  const rate = incomeRate(state);
  const cap = incomeCapacity(state);
  const bankPct = cap > 0 ? Math.min(100, Math.round((state.bankCents / cap) * 100)) : 0;
  const unlockedChapters = Math.min(DELTA_CHAPTERS.length, deltaChapterCount(state));
  const chapters = DELTA_CHAPTERS.slice(0, unlockedChapters);

  return (
    <div className="wx-stack" data-testid="wx-career-hub">
      {/* Frontier Trophy Ladder */}
      <section className="wx-panel" data-testid="wx-trophy-ladder">
        <div className="wx-panel-head">
          <div>
            <span className="wx-eyebrow">{t('Career Ladder', 'Карьерная лестница')}</span>
            <h3>{t('Club Titles & Arena Medals', 'Титулы и медали арены')}</h3>
          </div>
          <span className="wx-tier-chip">
            <Trophy size={12} aria-hidden="true" />
            {state.cleared}/4
          </span>
        </div>

        <div className="wx-ladder-list">
          {FRONTIER_CLUBS[lang].map((name, idx) => {
            const won = idx < state.cleared;
            const next = idx === state.cleared;
            return (
              <div key={name} className={`wx-ladder-row ${won ? 'is-won' : next ? 'is-next' : ''}`}>
                <span className="wx-ladder-icon">
                  <Trophy size={15} aria-hidden="true" />
                </span>
                <span className="wx-ladder-name">{name}</span>
                <span className="wx-ladder-state">
                  {won ? t('Won', 'Взят') : next ? t('Active', 'Цель') : t('Locked', 'Закрыт')}
                </span>
              </div>
            );
          })}
        </div>

        <div className="wx-medal-row">
          {DELTA_ARENA_EVENTS.map(ev => {
            const earned = Boolean(state.arenaMedals?.includes(ev));
            return (
              <div key={ev} className={`wx-medal-pill ${earned ? 'is-won' : ''}`}>
                <Award size={12} aria-hidden="true" />
                <span>{ARENA_LABELS[lang][ev]}</span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Sponsor Contract & Offline Bank */}
      <section className="wx-panel" data-testid="wx-sponsor-panel">
        <div className="wx-panel-head">
          <div>
            <span className="wx-eyebrow">{t('Offline Progression', 'Офлайн-доход')}</span>
            <h3>{t('Club Sponsor Contract', 'Спонсорский контракт')}</h3>
          </div>
          <span className="wx-xp-pill">
            <Coins size={12} aria-hidden="true" />
            {formatCashCents(rate)}/h
          </span>
        </div>
        <div className="wx-progress-track" aria-hidden="true">
          <div className="wx-progress-fill" style={{ width: `${bankPct}%` }} />
        </div>
        <div className="wx-inline-row">
          <span className="wx-muted">
            {t('Banked:', 'Накоплено:')} <strong>{formatCashCents(state.bankCents)}</strong> / {formatCashCents(cap)}
          </span>
          <button
            type="button"
            className="wx-case-btn"
            data-testid="wx-collect-bank"
            disabled={disabled || state.bankCents <= 0}
            onClick={onCollectBank}
          >
            <Coins size={13} aria-hidden="true" />
            <span>{t('Collect', 'Забрать')}</span>
          </button>
        </div>
      </section>

      {/* Match Film Study */}
      <section className="wx-panel" data-testid="wx-study-panel">
        <div className="wx-panel-head">
          <div>
            <span className="wx-eyebrow">{t('Tactical Review', 'Тактический разбор')}</span>
            <h3>{t('Match Film Study', 'Разбор матчей')}</h3>
          </div>
          <span className="wx-tier-chip">
            <Film size={12} aria-hidden="true" />
            {state.study ? `${Math.ceil(state.study.remainingMs / 1000)}s` : t('Ready', 'Готово')}
          </span>
        </div>

        {state.study ? (
          <div className="wx-inline-row">
            <span className="wx-muted">
              {state.study.paused ? t('Paused', 'Пауза') : t('Studying', 'Идёт разбор')} · +{state.study.xp} XP
            </span>
            <div className="wx-btn-pair">
              <button
                type="button"
                className="wx-sub-btn"
                data-testid="wx-study-pause"
                disabled={disabled}
                onClick={onPauseStudy}
              >
                {state.study.paused ? <Play size={12} aria-hidden="true" /> : <Pause size={12} aria-hidden="true" />}
                <span>{state.study.paused ? t('Resume', 'Продолжить') : t('Pause', 'Пауза')}</span>
              </button>
              <button
                type="button"
                className="wx-sub-btn"
                data-testid="wx-study-cancel"
                disabled={disabled}
                onClick={onCancelStudy}
              >
                <X size={12} aria-hidden="true" />
              </button>
            </div>
          </div>
        ) : (
          <div className="wx-inline-row">
            <span className="wx-muted">
              {t('Review recent points for bonus XP.', 'Разбор последних розыгрышей даёт XP.')}
            </span>
            <button
              type="button"
              className="wx-sub-btn wx-sub-xp"
              data-testid="wx-study-start"
              disabled={disabled || Boolean(state.draft)}
              onClick={onStartStudy}
            >
              <Film size={12} aria-hidden="true" />
              <span>{t('Start Review', 'Начать разбор')}</span>
            </button>
          </div>
        )}
      </section>

      {/* Career Journal */}
      <section className="wx-panel" data-testid="wx-journal-panel">
        <div className="wx-panel-head">
          <div>
            <span className="wx-eyebrow">{t('Story & Milestones', 'История и этапы')}</span>
            <h3>{t('Career Journal', 'Дневник карьеры')}</h3>
          </div>
          <span className="wx-tier-chip">
            <BookOpen size={12} aria-hidden="true" />
            {unlockedChapters}/{DELTA_CHAPTERS.length}
          </span>
        </div>
        <div className="wx-journal-list">
          {chapters.map((ch, idx) => (
            <article key={ch.title} className="wx-journal-entry">
              <strong>{idx + 1}. {ru ? ch.ruTitle : ch.title}</strong>
              <p>{ru ? ch.ruText : ch.text}</p>
            </article>
          ))}
        </div>
        {state.seenChapters < unlockedChapters && (
          <button
            type="button"
            className="wx-sub-btn"
            data-testid="wx-journal-mark-read"
            disabled={disabled}
            onClick={onDismissChapter}
          >
            {t('Mark chapters read', 'Отметить прочитанным')}
          </button>
        )}
      </section>

      {/* Audio & Route Settings */}
      <section className="wx-panel" data-testid="wx-settings-panel">
        <div className="wx-panel-head">
          <div>
            <span className="wx-eyebrow">{t('Preferences & Controls', 'Настройки')}</span>
            <h3>{t('Audio & Career Routes', 'Звук и маршруты')}</h3>
          </div>
        </div>
        <div className="wx-settings-row">
          <button
            type="button"
            className="wx-sub-btn"
            data-testid="wx-settings-audio"
            onClick={onToggleMute}
          >
            {muted ? <VolumeX size={14} aria-hidden="true" /> : <Volume2 size={14} aria-hidden="true" />}
            <span>{muted ? t('Sound: Off', 'Звук: Выкл') : t('Sound: On', 'Звук: Вкл')}</span>
          </button>
          <a className="wx-sub-btn wx-link-btn" href={ru ? '/career/live?lang=ru' : '/career/live'}>
            {t('PR98 Classic View', 'Классический PR98')}
          </a>
          <a className="wx-sub-btn wx-link-btn" href="/">
            {t('Ordinary Career', 'Обычная карьера')}
          </a>
        </div>
      </section>
    </div>
  );
}
