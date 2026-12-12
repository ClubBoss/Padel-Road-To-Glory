import { Award, Check, ChevronRight, Dumbbell, Home, Package, Play, Shield, Sparkles, Trophy, X } from 'lucide-react';
import { useState } from 'react';
import { HeroKitCanvas } from './HeroKitCanvas';
import {
  effectiveAxes,
  equipmentLoadoutOf,
  gearById,
  liveMatchUrl,
  SAMPLE_CLUBS,
  SAMPLE_GEAR,
  type AxisId,
  type GearSlot,
  type PrototypeCareerState,
  type TacticId,
  type UxLocale,
  type UxTab,
} from './prototypeData';

interface Props {
  state: PrototypeCareerState;
  locale: UxLocale;
  onTrain: (axis: AxisId) => void;
  onEquip: (slot: GearSlot, id: string) => void;
  onBuyCase: () => void;
  onSelectTactic: (tactic: TacticId) => void;
  onSelectClub: (index: number) => void;
  onSimulateMatch: () => void;
  onDismissResult: () => void;
}

const SLOTS: readonly GearSlot[] = ['racket', 'jersey', 'overgrip', 'wristband', 'shorts', 'shoes'];
const TACTICS: readonly TacticId[] = ['balanced', 'net_pressure', 'patient_defense'];
const AXES: readonly AxisId[] = ['power', 'agility', 'control'];

export function WorldFirstChallenger({
  state, locale, onTrain, onEquip, onBuyCase, onSelectTactic, onSelectClub, onSimulateMatch, onDismissResult,
}: Props) {
  const [tab, setTab] = useState<UxTab>('home');
  const [prepOpen, setPrepOpen] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState<GearSlot>('jersey');
  const ru = locale === 'ru';
  const t = (en: string, r: string) => (ru ? r : en);
  const club = SAMPLE_CLUBS[state.clubIndex] ?? SAMPLE_CLUBS[0]!;
  const eff = effectiveAxes(state);
  const loadout = equipmentLoadoutOf(state);

  const axisLabels: Record<AxisId, string> = { power: t('Power', 'Сила'), agility: t('Agility', 'Ловкость'), control: t('Control', 'Контроль') };
  const tacticLabels: Record<TacticId, string> = { balanced: t('Balanced', 'Баланс'), net_pressure: t('Net Pressure', 'Давление у сетки'), patient_defense: t('Patient Defense', 'Защита') };
  const slotLabels: Record<GearSlot, string> = {
    racket: t('Racket', 'Ракетка'), jersey: t('Jersey', 'Форма'), overgrip: t('Overgrip', 'Обмотка'),
    wristband: t('Wristband', 'Напульсник'), shorts: t('Shorts', 'Шорты'), shoes: t('Shoes', 'Обувь'),
  };

  return (
    <div className="ux-shell ux-world" data-testid="ux-challenger-world-first">
      {/* Compact floating currency bar */}
      <header className="ux-topbar">
        <div className="ux-currencies">
          <span className="ux-pill"><strong>${state.cash}</strong></span>
          <span className="ux-pill ux-pill-xp"><Sparkles size={13} aria-hidden="true" /><strong>{state.xp}</strong> XP</span>
          <span className="ux-pill ux-pill-pp">PP <strong>{state.pp}</strong></span>
        </div>
        <span className="ux-club-tag">{club.name[locale]}</span>
      </header>

      <main className="ux-content">
        {tab === 'home' && (
          <div className="ux-world-home" data-testid="world-home-screen">
            {/* Uncluttered living athlete diorama — zero mystery unlabeled floating circles */}
            <section className="ux-world-stage" aria-label={t('Alex club apartment', 'Комната Алекса')}>
              <img className="ux-world-bg" src="/assets/premium-diorama/room-shared.jpg" alt="" />
              <div className="ux-world-scrim" />
              <div className="ux-world-caption">
                <span className="ux-eyebrow">{t('Borrowed Room · Club Journey', 'Снятая комната · Путь в клубе')}</span>
                <h1>Alex · {club.name[locale]}</h1>
              </div>
              <div className="ux-world-hero">
                <HeroKitCanvas equipment={loadout} width={116} height={132} transparent />
              </div>
              <div className="ux-world-pac">
                {AXES.map(a => (
                  <div key={a} className="ux-mini-stat">
                    <span>{axisLabels[a]}</span>
                    <strong>{eff[a].toFixed(1)}</strong>
                  </div>
                ))}
              </div>
            </section>

            {/* Primary story-driven Next Match card — never clipped behind bottom nav */}
            <section className="ux-card ux-story-card">
              <div className="ux-story-head">
                <span className="ux-eyebrow">{t('Next Club Set', 'Следующий клубный сет')}</span>
                <span className="ux-reward-chip">+${club.rewardCash} · +{club.rewardXp} XP · +{club.rewardPp} PP</span>
              </div>
              <div className="ux-rival-row">
                <div className="ux-rival-sprites" aria-hidden="true">
                  <img src="/assets/hybrid-art/mia-front-ready.png" alt="" />
                  <img src="/assets/hybrid-art/leo-front-ready.png" alt="" />
                </div>
                <div className="ux-rival-meta">
                  <strong>{club.rivalPair}</strong>
                  <span>{club.rivalNote[locale]}</span>
                </div>
              </div>
              <button
                type="button"
                className="ux-cta-primary"
                data-testid="world-open-prep"
                onClick={() => setPrepOpen(true)}
              >
                <Play size={16} aria-hidden="true" />
                <span>{t(`Prepare vs ${club.rivalPair}`, `Подготовиться к ${club.rivalPair}`)}</span>
                <ChevronRight size={16} aria-hidden="true" />
              </button>
            </section>

            {/* Calm quick action row connecting directly to Locker */}
            <div className="ux-quick-row">
              <button type="button" className="ux-quick-tile" onClick={() => setTab('locker')}>
                <Dumbbell size={16} aria-hidden="true" />
                <div>
                  <strong>{t('Train & Gear', 'Тренировка и форма')}</strong>
                  <span>{state.pp >= 6 ? t('Sport Case ready!', 'Спортивный кейс готов!') : t('Tune P/A/C & kit', 'Статы и экипировка')}</span>
                </div>
              </button>
              <button type="button" className="ux-quick-tile" onClick={() => setTab('tour')}>
                <Trophy size={16} aria-hidden="true" />
                <div>
                  <strong>{t('Club Ladder', 'Клубная лестница')}</strong>
                  <span>{state.wins} {t('wins', 'побед')} · {t('Tier', 'Уровень')} {club.tier}</span>
                </div>
              </button>
            </div>
          </div>
        )}

        {tab === 'locker' && (
          <div className="ux-stack" data-testid="world-locker-screen">
            <section className="ux-card ux-locker-hero">
              <div className="ux-locker-canvas">
                <HeroKitCanvas equipment={loadout} width={116} height={132} />
                <span className="ux-hero-badge">Alex · {t('YOU', 'ВЫ')}</span>
              </div>
              <div className="ux-locker-stats">
                <h2>{t('Athlete & Training', 'Атлет и тренировка')}</h2>
                {AXES.map(a => {
                  const bonus = eff[a] - state.axes[a];
                  return (
                    <div key={a} className="ux-axis-row">
                      <div className="ux-axis-head">
                        <span>{axisLabels[a]}</span>
                        <strong>{eff[a].toFixed(1)}{bonus > 0.05 ? <small> (+{bonus.toFixed(1)})</small> : null}</strong>
                      </div>
                      <div className="ux-bar"><div className="ux-bar-fill" style={{ width: `${Math.min(100, eff[a] * 6)}%` }} /></div>
                    </div>
                  );
                })}
                <div className="ux-train-btns">
                  {AXES.map(a => (
                    <button key={a} type="button" className="ux-chip-btn" onClick={() => onTrain(a)}>
                      + {axisLabels[a]}
                    </button>
                  ))}
                </div>
              </div>
            </section>

            <section className="ux-card">
              <div className="ux-section-head">
                <h2>{t('Equipment Locker', 'Экипировка')}</h2>
                <button
                  type="button"
                  className="ux-case-btn"
                  disabled={state.pp < 6}
                  onClick={onBuyCase}
                >
                  <Package size={14} aria-hidden="true" />
                  <span>{t('Sport Case (6 PP)', 'Кейс (6 PP)')}</span>
                </button>
              </div>
              {state.caseNotice && <p className="ux-notice" role="status">{state.caseNotice[locale]}</p>}

              <div className="ux-slot-grid">
                {SLOTS.map(slot => {
                  const item = gearById(state.equipped[slot]);
                  return (
                    <button
                      key={slot}
                      type="button"
                      className="ux-slot-card"
                      aria-pressed={selectedSlot === slot}
                      onClick={() => setSelectedSlot(slot)}
                    >
                      <i className="ux-swatch" style={{ background: item.visualSupported ? item.swatch : 'transparent' }} data-visual={item.visualSupported} />
                      <div>
                        <span className="ux-slot-kicker">{slotLabels[slot]}</span>
                        <strong>{item.name[locale]}</strong>
                        {!item.visualSupported && <small>{t('Stats only', 'Только статы')}</small>}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="ux-owned-list" aria-label={t('Owned items for slot', 'Доступные предметы')}>
                {SAMPLE_GEAR.filter(g => g.slot === selectedSlot && state.ownedIds.includes(g.id)).map(item => {
                  const eq = state.equipped[selectedSlot] === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      className="ux-owned-item"
                      data-testid={`world-equip-${item.id}`}
                      disabled={eq}
                      onClick={() => onEquip(selectedSlot, item.id)}
                    >
                      <span>{item.name[locale]}</span>
                      <span className="ux-owned-meta">
                        {item.bonus.power > 0 ? `+${item.bonus.power}P ` : ''}
                        {item.bonus.agility > 0 ? `+${item.bonus.agility}A ` : ''}
                        {item.bonus.control > 0 ? `+${item.bonus.control}C` : ''}
                        {eq ? <><Check size={14} aria-hidden="true" /> {t('Equipped', 'Надето')}</> : t('Equip', 'Надеть')}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>
        )}

        {tab === 'tour' && (
          <div className="ux-stack" data-testid="world-tour-screen">
            <section className="ux-card">
              <h2>{t('Clubs & Opponents', 'Клубы и соперники')}</h2>
              <div className="ux-club-list">
                {SAMPLE_CLUBS.map((c, idx) => (
                  <button
                    key={c.id}
                    type="button"
                    className="ux-club-row"
                    aria-pressed={idx === state.clubIndex}
                    disabled={c.status === 'locked'}
                    onClick={() => onSelectClub(idx)}
                  >
                    <div>
                      <span className="ux-eyebrow">{t('Tier', 'Уровень')} {c.tier}</span>
                      <strong>{c.name[locale]}</strong>
                      <span>{c.rivalPair} · {c.rivalNote[locale]}</span>
                    </div>
                    <span className="ux-club-reward">
                      {c.status === 'locked' ? t('Locked', 'Закрыт') : `+$${c.rewardCash} · +${c.rewardPp} PP`}
                    </span>
                  </button>
                ))}
              </div>
            </section>
          </div>
        )}
      </main>

      {/* Match Preparation Drawer */}
      {prepOpen && (
        <div className="ux-sheet-backdrop" role="dialog" aria-modal="true" aria-label={t('Match preparation', 'Подготовка к матчу')}>
          <div className="ux-sheet" data-testid="world-prep-sheet">
            <div className="ux-section-head">
              <h2>{t('Match Preparation', 'Подготовка к сету')}</h2>
              <button type="button" className="ux-icon-btn" aria-label={t('Close', 'Закрыть')} onClick={() => setPrepOpen(false)}>
                <X size={18} aria-hidden="true" />
              </button>
            </div>
            <div className="ux-versus-box">
              <div className="ux-versus-side">
                <HeroKitCanvas equipment={loadout} width={84} height={96} transparent />
                <strong>Alex &amp; Mateo</strong>
              </div>
              <span className="ux-vs-badge">VS</span>
              <div className="ux-versus-side">
                <div className="ux-rival-sprites">
                  <img src="/assets/hybrid-art/mia-front-ready.png" alt="" />
                  <img src="/assets/hybrid-art/leo-front-ready.png" alt="" />
                </div>
                <strong>{club.rivalPair}</strong>
              </div>
            </div>
            <div className="ux-tactic-group" role="group" aria-label={t('Choose tactic', 'Выберите тактику')}>
              {TACTICS.map(tac => (
                <button key={tac} type="button" className="ux-tactic-btn" aria-pressed={state.tactic === tac} onClick={() => onSelectTactic(tac)}>
                  <Shield size={13} aria-hidden="true" /> {tacticLabels[tac]}
                </button>
              ))}
            </div>
            <div className="ux-sheet-actions">
              <button
                type="button"
                className="ux-cta-primary"
                data-testid="world-sim-match"
                onClick={() => { setPrepOpen(false); onSimulateMatch(); }}
              >
                <Play size={16} aria-hidden="true" />
                <span>{t('Play Sample Set (Preview Result)', 'Сыграть тестовый сет')}</span>
              </button>
              <a className="ux-cta-secondary" href={liveMatchUrl(ru)}>
                {t('Open Live Interactive Court →', 'Открыть живой корт →')}
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Post-Match Result & Rewards Sheet */}
      {state.lastOutcome && (
        <div className="ux-sheet-backdrop" role="dialog" aria-modal="true" aria-label={t('Match result', 'Итог матча')}>
          <div className="ux-sheet" data-testid="world-result-sheet">
            <div className="ux-result-hero">
              <Award size={28} aria-hidden="true" />
              <span className="ux-eyebrow">{state.lastOutcome.won ? t('Set Victory', 'Победа в сете') : t('Tough Set', 'Упорный сет')}</span>
              <h2>{state.lastOutcome.score} · vs {state.lastOutcome.rivalPair}</h2>
            </div>
            <div className="ux-reward-grid">
              <div className="ux-reward-tile"><span>{t('Cash', 'Деньги')}</span><strong>+${state.lastOutcome.cashDelta}</strong></div>
              <div className="ux-reward-tile"><span>XP</span><strong>+{state.lastOutcome.xpDelta}</strong></div>
              <div className="ux-reward-tile"><span>PP</span><strong>+{state.lastOutcome.ppDelta}</strong></div>
            </div>
            <button type="button" className="ux-cta-primary" data-testid="world-close-result" onClick={onDismissResult}>
              {t('Back to Club', 'Вернуться в клуб')}
            </button>
          </div>
        </div>
      )}

      {/* Clean 3-tab bottom dock */}
      <nav className="ux-dock" aria-label={t('Main navigation', 'Основная навигация')}>
        <button type="button" aria-current={tab === 'home' ? 'page' : undefined} onClick={() => setTab('home')}>
          <Home size={18} aria-hidden="true" /><span>{t('Club', 'Клуб')}</span>
        </button>
        <button type="button" aria-current={tab === 'locker' ? 'page' : undefined} data-testid="world-tab-locker" onClick={() => setTab('locker')}>
          <Dumbbell size={18} aria-hidden="true" /><span>{t('Locker', 'Атлет')}</span>
        </button>
        <button type="button" aria-current={tab === 'tour' ? 'page' : undefined} data-testid="world-tab-tour" onClick={() => setTab('tour')}>
          <Trophy size={18} aria-hidden="true" /><span>{t('Tour', 'Тур')}</span>
        </button>
      </nav>
    </div>
  );
}
