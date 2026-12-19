import { CONTROL_RACKET_V1, POWER_RACKET_V1, type RacketModelChoiceV1 } from '../bplus/racketChoiceV1';
import { angleAccess, netRushAccess, permanentRank, type RpgState } from '../../lib/legacies/progression';
import type { T } from './waveX2Model';

/** What the next ordinary Live set will actually execute in the Integrated Sporting RPG candidate.
 * Read-only: every line mirrors the frozen preparation (applyRpg + preparedLiveSetup), never a promise of a win. */
export function integratedLiveBuildLines(rpg: RpgState, racket: RacketModelChoiceV1 | undefined, t: T): string[] {
  const lines: string[] = [];
  if (racket === CONTROL_RACKET_V1) lines.push(t('Racket: Backyard Control (−0.20 Power, +0.20 Control)', 'Ракетка: Backyard Control (−0,20 силы, +0,20 контроля)'));
  else if (racket === POWER_RACKET_V1) lines.push(t('Racket: Backyard Power (+0.20 Power, −0.20 Control)', 'Ракетка: Backyard Power (+0,20 силы, −0,20 контроля)'));
  if (rpg.activeAngle && rpg.learnedAngle && angleAccess(rpg))
    lines.push(t('Water · Soft Angle: a prepared short diagonal volley can aim closer', 'Вода · «Мягкий угол»: подготовленный короткий удар с лёта может уйти ближе'));
  if (rpg.activeNetRush && rpg.learnedNetRush && netRushAccess(rpg))
    lines.push(t('Air · Net Rush: unhurried Auto volleys can go to the short front corner', 'Воздух · атака у сетки: спокойные удары с лёта в Авто могут уйти в короткий угол'));
  const endurance = permanentRank(rpg, 'endurance');
  if (endurance > 0) lines.push(t(`Earth · Endurance ${endurance}: steadier stretched or off-glass returns late in long points (under evaluation)`,
    `Земля · Выносливость ${endurance}: ровнее трудные возвраты в конце долгих розыгрышей (эффект оценивается)`));
  return lines;
}

export function IntegratedLiveBuild({ rpg, racket, t }: { rpg: RpgState; racket?: RacketModelChoiceV1; t: T }) {
  const lines = integratedLiveBuildLines(rpg, racket, t);
  return <section className="x2-card x2-small" data-testid="wx-integrated-live-build" aria-label={t('Live build for this set', 'Сборка на этот Live-сет')}>
    <strong>{t('Live build for this set', 'Сборка на этот Live-сет')}</strong>
    {lines.length ? <ul>{lines.map(line => <li key={line}>{line}</li>)}</ul>
      : <p>{t('Ordinary shots only. Learn and equip Soft Angle or Net Rush in Athlete, or choose your earned racket in Equipment.',
        'Только обычные удары. Изучите и оснастите «Мягкий угол» или атаку у сетки в разделе спортсмена, или выберите заработанную ракетку в экипировке.')}</p>}
    <p>{t('Manual shots are never changed. Quick and title sets use their usual rules.', 'Ручные удары не меняются. Быстрые и титульные сеты идут по обычным правилам.')}</p>
  </section>;
}
