import type { ReactNode } from 'react';
import { Compass } from 'lucide-react';
import { RivalPairPortrait } from '../../ui/components/RivalPairPortrait';
import { worldRivalProfile } from '../v10d/rivals';
import { careerRivalStyle } from '../w19/playerFeedback';
import { CLUBS } from '../v10d/career';
import type { PrimaryAxes } from '../../core/types';

type Props = {
  t: (en: string, ru: string) => string; goal: string; clubIndex: number; rivalName: string; rivalAxes: Readonly<PrimaryAxes>;
  you: Readonly<PrimaryAxes>; action: ReactNode; compact?: boolean; chips?: string[]; note?: string; tacticHint?: string;
};
const AXES = [['power', 'Power', 'Сила'], ['agility', 'Agility', 'Ловкость'], ['control', 'Control', 'Контроль']] as const;

/** Presents the next opponent as a desirable, readable challenge using only existing rival and athlete data. */
export function PremiumObjective({ t, goal, clubIndex, rivalName, rivalAxes, you, action, compact, chips, note, tacticHint }: Props) {
  const club = CLUBS[Math.min(clubIndex, CLUBS.length - 1)]!;
  const profile = worldRivalProfile(rivalName, rivalAxes);
  const max = Math.max(12, ...AXES.map(([a]) => Math.max(you[a], rivalAxes[a]))) * 1.1;
  return <section className="pc-objective" data-testid="premium-objective" style={{ ['--club' as string]: club.color }}>
    <p className="pc-kicker"><Compass size={14} aria-hidden="true" /> {t('Next objective', 'Следующая цель')} · {t(club.event[0], club.event[1])}</p>
    <h2 className="pc-goal">{goal}</h2>
    <div className="pc-rival">
      <RivalPairPortrait profile={profile} size="lg" />
      <div className="min-w-0"><strong className="pc-rival-name">{rivalName}</strong><span className="pc-rival-style">{t(profile.styleLabel, careerRivalStyle(profile, true))}</span></div>
    </div>
    {!compact && <>
      <ul className="pc-matchup" aria-label={t('You versus rivals', 'Вы и соперники')}>
        {AXES.map(([a, en, ru]) => <li key={a}>
          <span className="pc-mu-label">{t(en, ru)}</span>
          <span className="pc-mu-track" aria-hidden="true"><i className="pc-mu-you" style={{ width: Math.min(100, you[a] / max * 100) + '%' }} /><b className="pc-mu-rival" style={{ left: Math.min(98, rivalAxes[a] / max * 100) + '%' }} /></span>
          <span className="pc-mu-num">{Number(you[a].toFixed(1))}<small> / {rivalAxes[a]}</small></span>
        </li>)}
      </ul>
      <p className="pc-legend"><i className="pc-dot-you" />{t('You', 'Вы')} <b className="pc-dot-rival" />{t('Rivals', 'Соперники')} · {t('before partner, talents and tactics', 'без учёта партнёра, талантов и тактики')}</p>
      {tacticHint && <p className="pc-hint">{tacticHint}</p>}
    </>}
    <div className="pc-cta">{action}</div>
    {note && <p className="pc-note">{note}</p>}
    {chips && chips.length > 0 && <ul className="pc-chiprow">{chips.map(c => <li key={c}>{c}</li>)}</ul>}
  </section>;
}
