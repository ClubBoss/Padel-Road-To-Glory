import { Award, Check, Dumbbell, Package, Play, Shield, Sparkles, Trophy } from 'lucide-react';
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

export function SportFirstChallenger({
  state, locale, onTrain, onEquip, onBuyCase, onSelectTactic, onSelectClub, onSimulateMatch, onDismissResult,
}: Props) {
  const [tab, setTab] = useState<UxTab>('home');
  const [selectedSlot, setSelectedSlot] = useState<GearSlot>('racket');
  const ru = locale === 'ru';
  const t = (en: string, r: string) => (ru ? r : en);
  const club = SAMPLE_CLUBS[state.clubIndex] ?? SAMPLE_CLUBS[0]!;
  const eff = effectiveAxes(state);
  const loadout = equipmentLoadoutOf(state);

  const axisLabels: Record<AxisId, string> = { power: t('PWR', 'СИЛ'), agility: t('AGI', 'ЛОВ'), control: t('CTL', 'КОН') };
  const axisFull: Record<AxisId, string> = { power: t('Power', 'Сила'), agility: t('Agility', 'Ловкость'), control: t('Control', 'Контроль') };
  const tacticLabels: Record<TacticId, string> = { balanced: t('Balanced', 'Баланс'), net_pressure: t('Net', 'Сетка'), patient_defense: t('Defense', 'Защита') };
  const slotLabels: Record<GearSlot, string> = {
    racket: t('Racket', 'Ракетка'), jersey: t('Jersey', 'Форма'), overgrip: t('Overgrip', 'Обмотка'),
    wristband: t('Wristband', 'Напульсник'), shorts: t('Shorts', 'Шорты'), shoes: t('Shoes', 'Обувь'),
  };

  return (
    <div className="ux-shell ux-sport" data-testid="ux-challenger-sport-first">
      {/* Compact Broadcast Athlete Identity Strip — always visible, zero bloat */}
      <header className="ux-sport-strip">
        <div className="ux-sport-id">
          <div className="ux-sport-avatar">
            <HeroKitCanvas equipment={loadout} width={56} height={64} />
          </div>
          <div className="ux-sport-bio">
            <div className="ux-sport-name-row">
              <strong>Alex</strong>
              <span className="ux-record-pill">{state.wins}W–{Math.max(0, state.sets - state.wins)}L</span>
            </div>
            <div className="ux-sport-tri">
              {AXES.map(a => <span key={a}>{axisLabels[a]} <strong>{eff[a].toFixed(1)}</strong></span>)}
            </div>
          </div>
        </div>
        <div className="ux-sport-wallet">
          <span><strong>${state.cash}</strong></span>
          <span><Sparkles size={11} aria-hidden="true" /> {state.xp} XP</span>
          <span>PP <strong>{state.pp}</strong></span>
        </div>
      </header>

      {/* Clean 3-segment top switcher — immediate mental model */}
      <nav className="ux-sport-tabs" aria-label={t('Career sections', 'Разделы карьеры')}>
        <button type="button" aria-pressed={tab === 'home'} onClick={() => setTab('home')}>
          <Play size={14} aria-hidden="true" /><span>{t('Matchday', 'Матч')}</span>
        </button>
        <button type="button" aria-pressed={tab === 'locker'} data-testid="sport-tab-locker" onClick={() => setTab('locker')}>
          <Dumbbell size={14} aria-hidden="true" /><span>{t('Athlete', 'Атлет')}</span>
        </button>
        <button type="button" aria-pressed={tab === 'tour'} data-testid="sport-tab-tour" onClick={() => setTab('tour')}>
          <Trophy size={14} aria-hidden="true" /><span>{t('Ladder', 'Тур')}</span>
        </button>
      </nav>

      <main className="ux-content ux-sport-content">
        {tab === 'home' && (
          <div className="ux-stack" data-testid="sport-matchday-screen">
            {/* Hero Matchday Card — 1 tap from app open to match, inline tactic */}
            <section className="ux-card ux-matchday-card">
              <div className="ux-matchday-banner">
                <img src="/assets/hybrid-art/municipal-court.webp" alt="" />
                <div className="ux-matchday-scrim" />
                <div className="ux-matchday-top">
                  <span className="ux-eyebrow">{club.name[locale]} · {t('Tier', 'Ур.')} {club.tier}</span>
                  <span className="ux-reward-chip">+${club.rewardCash} · +{club.rewardPp} PP</span>
                </div>
                <div className="ux-matchday-versus">
                  <div className="ux-pair-col">
                    <div className="ux-rival-sprites">
                      <img src="/assets/hybrid-art/alex-front-ready.png" alt="" />
                      <img src="/assets/hybrid-art/mateo-rear-ready.png" alt="" />
                    </div>
                    <strong>Alex &amp; Mateo</strong>
                  </div>
                  <span className="ux-vs-badge">VS</span>
                  <div className="ux-pair-col">
                    <div className="ux-rival-sprites">
                      <img src="/assets/hybrid-art/mia-front-ready.png" alt="" />
                      <img src="/assets/hybrid-art/leo-front-ready.png" alt="" />
                    </div>
                    <strong>{club.rivalPair}</strong>
                  </div>
                </div>
              </div>

              <div className="ux-matchday-body">
                <div className="ux-tactic-group" role="group" aria-label={t('Match tactic', 'Тактика матча')}>
                  {TACTICS.map(tac => (
                    <button key={tac} type="button" className="ux-tactic-btn" aria-pressed={state.tactic === tac} onClick={() => onSelectTactic(tac)}>
                      <Shield size={13} aria-hidden="true" /> {tacticLabels[tac]}
                    </button>
                  ))}
                </div>
                <button type="button" className="ux-cta-primary" data-testid="sport-sim-match" onClick={onSimulateMatch}>
                  <Play size={16} aria-hidden="true" />
                  <span>{t('Play Set Now (Sample Result)', 'Сыграть сет (Тест)')}</span>
                </button>
                <a className="ux-cta-secondary" href={liveMatchUrl(ru)}>
                  {t('Launch Live Interactive Court →', 'Запустить живой корт →')}
                </a>
              </div>
            </section>

            {/* Quick 1-tap Training Strip right below Matchday */}
            <section className="ux-card ux-quick-train">
              <div className="ux-section-head">
                <h2>{t('Quick Session', 'Быстрая тренировка')}</h2>
                <span className="ux-eyebrow">{t('+0.2 permanent', '+0.2 навсегда')}</span>
              </div>
              <div className="ux-train-btns">
                {AXES.map(a => (
                  <button key={a} type="button" className="ux-chip-btn" onClick={() => onTrain(a)}>
                    {axisFull[a]} <strong>{eff[a].toFixed(1)}</strong>
                  </button>
                ))}
              </div>
            </section>
          </div>
        )}

        {tab === 'locker' && (
          <div className="ux-stack" data-testid="sport-locker-screen">
            <section className="ux-card ux-sport-gear-head">
              <HeroKitCanvas equipment={loadout} width={96} height={110} />
              <div className="ux-sport-gear-summary">
                <h2>{t('Active Kit & Stats', 'Комплект и статы')}</h2>
                <p>{t('4 slots render live on Alex; shoes & shorts grant stats only.', '4 слота видны на Алексе; обувь и шорты дают только статы.')}</p>
                <button type="button" className="ux-case-btn" disabled={state.pp < 6} onClick={onBuyCase}>
                  <Package size={14} aria-hidden="true" />
                  <span>{t('Open Sport Case (6 PP)', 'Открыть кейс (6 PP)')}</span>
                </button>
              </div>
            </section>
            {state.caseNotice && <p className="ux-notice" role="status">{state.caseNotice[locale]}</p>}

            <section className="ux-card">
              <div className="ux-slot-grid">
                {SLOTS.map(slot => {
                  const item = gearById(state.equipped[slot]);
                  return (
                    <button key={slot} type="button" className="ux-slot-card" aria-pressed={selectedSlot === slot} onClick={() => setSelectedSlot(slot)}>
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
              <div className="ux-owned-list">
                {SAMPLE_GEAR.filter(g => g.slot === selectedSlot && state.ownedIds.includes(g.id)).map(item => {
                  const eq = state.equipped[selectedSlot] === item.id;
                  return (
                    <button key={item.id} type="button" className="ux-owned-item" data-testid={`sport-equip-${item.id}`} disabled={eq} onClick={() => onEquip(selectedSlot, item.id)}>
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
          <div className="ux-stack" data-testid="sport-ladder-screen">
            <section className="ux-card">
              <h2>{t('Club Frontier Ladder', 'Лестница клубов')}</h2>
              <div className="ux-club-list">
                {SAMPLE_CLUBS.map((c, idx) => (
                  <button key={c.id} type="button" className="ux-club-row" aria-pressed={idx === state.clubIndex} disabled={c.status === 'locked'} onClick={() => onSelectClub(idx)}>
                    <div>
                      <span className="ux-eyebrow">{t('Tier', 'Ур.')} {c.tier}</span>
                      <strong>{c.name[locale]}</strong>
                      <span>{c.rivalPair} · {c.rivalNote[locale]}</span>
                    </div>
                    <span className="ux-club-reward">{c.status === 'locked' ? t('Locked', 'Закрыт') : `+$${c.rewardCash}`}</span>
                  </button>
                ))}
              </div>
            </section>
          </div>
        )}
      </main>

      {/* Broadcast Box Score Result Sheet */}
      {state.lastOutcome && (
        <div className="ux-sheet-backdrop" role="dialog" aria-modal="true" aria-label={t('Match box score', 'Итог матча')}>
          <div className="ux-sheet" data-testid="sport-result-sheet">
            <div className="ux-result-hero">
              <Award size={26} aria-hidden="true" />
              <span className="ux-eyebrow">{t('Final Set Box Score', 'Итог сета')}</span>
              <h2>{state.lastOutcome.score} · vs {state.lastOutcome.rivalPair}</h2>
            </div>
            <div className="ux-boxscore-row">
              <span>{t('Shots', 'Удары')}: <strong>{state.lastOutcome.shots}</strong></span>
              <span>{t('Winners', 'Виннеры')}: <strong>{state.lastOutcome.winners}</strong></span>
            </div>
            <div className="ux-reward-grid">
              <div className="ux-reward-tile"><span>{t('Cash', 'Деньги')}</span><strong>+${state.lastOutcome.cashDelta}</strong></div>
              <div className="ux-reward-tile"><span>XP</span><strong>+{state.lastOutcome.xpDelta}</strong></div>
              <div className="ux-reward-tile"><span>PP</span><strong>+{state.lastOutcome.ppDelta}</strong></div>
            </div>
            <button type="button" className="ux-cta-primary" data-testid="sport-close-result" onClick={onDismissResult}>
              {t('Next Matchday', 'Следующий матч')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
