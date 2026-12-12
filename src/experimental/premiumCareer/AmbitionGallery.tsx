import { Crown, Medal, Trophy } from 'lucide-react';
import { RivalPairPortrait } from '../../ui/components/RivalPairPortrait';
import { worldRivalProfile } from '../v10d/rivals';
import { careerRivalStyle } from '../w19/playerFeedback';
import { CLUBS } from '../v10d/career';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import type { DeltaState } from '../w19/deltaEngine';

/** Career tab header: the sporting world you are climbing through, from existing clubs, rivals and titles. */
export function AmbitionGallery({ state, t }: { state: DeltaState; t: (en: string, ru: string) => string }) {
  const club = CLUBS[Math.min(state.cleared, CLUBS.length - 1)]!;
  const frontier = FRONTIERS[Math.min(state.cleared, FRONTIERS.length - 1)]!;
  const rivals = [...frontier.ordinaryRivals.map(r => ({ ...r, title: false })), { ...frontier.champion, title: true }];
  return <section className="pc-ambition" data-testid="premium-ambition" style={{ ['--club' as string]: club.color }}>
    <div className="pc-amb-head">
      <p className="pc-kicker"><Trophy size={14} aria-hidden="true" /> {t(club.division[0], club.division[1])}</p>
      <h2 className="pc-goal">{t(club.name[0], club.name[1])}</h2>
      <p className="pc-amb-quote">“{t(club.philosophy[0], club.philosophy[1])}”</p>
      <p className="pc-amb-stats"><strong>{state.titles}</strong> {t(state.titles === 1 ? 'title' : 'titles', 'титулов')} · <strong>{state.wins}</strong> {t(state.wins === 1 ? 'win' : 'wins', 'побед')}</p>
    </div>
    <ul className="pc-shelf" aria-label={t('Trophy shelf', 'Полка трофеев')}>
      {CLUBS.map((c, i) => <li key={c.id} data-state={i < state.cleared ? 'won' : i === state.cleared ? 'next' : 'ahead'}>
        {i < state.cleared ? <Trophy size={22} aria-hidden="true" /> : i === state.cleared ? <Medal size={22} aria-hidden="true" /> : <Crown size={22} aria-hidden="true" />}
        <span>{t(c.event[0], c.event[1])}</span><small>{i < state.cleared ? t('Won', 'Взят') : i === state.cleared ? t('Now', 'Сейчас') : t('Ahead', 'Впереди')}</small>
      </li>)}
    </ul>
    <h3 className="pc-sub">{t('Who you will meet', 'Кого вы встретите')}</h3>
    <ul className="pc-rivals">
      {rivals.map(r => { const p = worldRivalProfile(r.name, r.axes); return <li key={r.name} className={r.title ? 'is-title' : ''}>
        <RivalPairPortrait profile={p} size="md" />
        <div className="min-w-0"><strong>{r.name}</strong><span>{r.title ? t('Title holders', 'Обладатели титула') : t(p.styleLabel, careerRivalStyle(p, true))}</span></div>
        <em aria-label={t('Power / Agility / Control', 'Сила / Ловкость / Контроль')}>{r.axes.power}/{r.axes.agility}/{r.axes.control}</em>
      </li>; })}
    </ul>
  </section>;
}
