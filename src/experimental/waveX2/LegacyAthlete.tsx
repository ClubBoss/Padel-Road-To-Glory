import { angleAccess, availableSp, axes, level, permanentRank, thresholds, type RpgState } from '../../lib/legacies/progression';
import type { CandidateAction } from '../liveSettlement/candidateCareer';
import type { DeltaState } from '../w19/deltaEngine';
import { archiveBonus } from '../bplus/archive';
import './legacyAthlete.css';

const copy = {
  power: ['Fire · Power', 'Огонь · Сила', '🔥'],
  agility: ['Air · Agility', 'Воздух · Ловкость', '◇'],
  control: ['Water · Control', 'Вода · Контроль', '≈'],
  endurance: ['Earth · Endurance', 'Земля · Выносливость', '◆'],
} as const;

export function LegacyAthlete({ rpg, delta, remaining, disabled, ru, act }: {
  rpg: RpgState; delta: DeltaState; remaining?: number; disabled: boolean; ru: boolean;
  act: (a: CandidateAction) => void;
}) {
  const t = (en:string, russian:string) => ru ? russian : en;
  const free = availableSp(rpg);
  const n = level(rpg);
  const wait = disabled || Boolean(delta.draft);
  const gear = archiveBonus(delta.archive?.equipped ?? {});
  return <section className="legacy-athlete" data-testid="convergence-athlete" aria-label={t('Four Legacies athlete','Спортсмен четырёх школ')}>
    <div className="legacy-athlete-header"><strong>{t('Athlete','Спортсмен')} · {t('Level','Ур.')} {n}</strong><b data-testid="convergence-budget">{free} {t('point(s)','очк.')}</b></div>
    <progress aria-label={t('Match experience','Опыт матчей')} value={rpg.xp} max={thresholds[n] ?? thresholds[thresholds.length - 1]} />
    <div className="legacy-axes">
      {axes.map(axis => {
        const core = (axis === 'endurance' ? 0 : delta.athlete.axes[axis]) + permanentRank(rpg, axis);
        const kit = axis === 'endurance' ? 0 : gear[axis];
        return <button type="button" key={axis} data-testid={'convergence-allocate-' + axis} disabled={wait || free === 0} onClick={() => act({type:'allocate',axis})}
          aria-label={t('Invest a point: ', 'Вложить очко: ') + copy[axis][ru ? 1 : 0]}>
          <span aria-hidden="true">{copy[axis][2]}</span> {copy[axis][ru ? 1 : 0]} <strong>{core}{kit ? ' +' + kit : ''}</strong>
        </button>;
      })}
    </div>
    <small>{t('Athlete + kit. Earn points from sets; train for targeted growth.', 'Спортсмен + экипировка. Очки за сеты; тренировки развивают выбранный стат.')}</small>
    <details>
      <summary>{t('Endurance and techniques', 'Выносливость и приёмы')}</summary>
      <p>{t('Earth helps reduce some errors after long, demanding points. Experimental; does not change speed or reach. Quick and the trophy cup use classic rules.', 'Земля уменьшает часть ошибок в долгих напряжённых розыгрышах. Тест: скорость и радиус не меняются. Быстрый режим и кубок используют классические правила.')}</p>
      <p data-testid="earth-effort">{t('Earth effort','Усилие Земли')} {rpg.effort.endurance} · {remaining !== undefined ? Math.ceil(remaining/1000) + ' s' : t('First rank at 30','Первый ранг за 30')}</p>
      <button type="button" data-testid="convergence-earth" disabled={wait || (remaining === undefined && (rpg.effort.endurance >= 90 || Boolean(delta.development?.home || delta.development?.coach || delta.training)))} onClick={() => act({type:remaining === undefined ? 'train-earth' : 'cancel-earth'})}>
        {remaining === undefined ? t('Train Earth · 1 min', 'Тренировать Землю · 1 мин') : t('Cancel Earth drill', 'Отменить тренировку Земли')}
      </button>
      <p>{t('Soft Angle: shorter legal volley when close to the net. Elena teaches it after a set and one allocated Control rank. Requires an active point to equip; supported in Live only.', 'Мягкий угол: более короткий удар с лёта у сетки. Елена научит после сета и одного очка Контроля. Оснащение занимает очко; только в Live.')}</p>
      <button type="button" data-testid="convergence-angle" disabled={wait || (!rpg.learnedAngle ? !angleAccess(rpg) : !rpg.activeAngle && free===0)}
        onClick={() => act({type:rpg.learnedAngle ? 'toggle-angle' : 'learn-angle'})}>
        {rpg.activeAngle ? t('Unequip Soft Angle', 'Снять Мягкий угол') : rpg.learnedAngle ? t('Equip Soft Angle', 'Оснастить Мягкий угол') : t('Learn Soft Angle', 'Изучить Мягкий угол')}
      </button>
    </details>
  </section>;
}
