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

export function LegacyAthlete({ rpg, delta, remaining, disabled, ru, act, cupWithRpg = false }: {
  rpg: RpgState; delta: DeltaState; remaining?: number; disabled: boolean; ru: boolean;
  act: (a: CandidateAction) => void; cupWithRpg?: boolean;
}) {
  const t = (en:string, russian:string) => ru ? russian : en;
  const free = availableSp(rpg);
  const n = level(rpg);
  const nextXp = thresholds[n];
  const earthEffort = rpg.effort.endurance;
  const nextEarth = earthEffort < 30 ? 30 : earthEffort < 90 ? 90 : undefined;
  const canLearn = angleAccess(rpg);
  const angleState = rpg.activeAngle ? t('Equipped · 1 point in use','Оснащён · занято 1 очко')
    : rpg.learnedAngle ? t('Learned · not equipped','Изучен · не оснащён')
    : canLearn ? t('Ready to learn · free','Можно изучить · бесплатно')
    : t('Locked · finish a set and raise permanent Control','Закрыт · завершите сет и повысьте постоянный Контроль');
  const wait = disabled || Boolean(delta.draft);
  const gear = archiveBonus(delta.archive?.equipped ?? {});
  return <section className="legacy-athlete" data-testid="convergence-athlete" aria-label={t('Four Legacies athlete','Спортсмен четырёх школ')}>
    <div className="legacy-athlete-header"><strong>{t('Athlete','Спортсмен')} · {t('Level','Ур.')} {n}</strong><b data-testid="convergence-budget">{free} {t('point(s)','очк.')}</b></div>
    <div className="legacy-cadence" data-testid="convergence-cadence">
      {nextXp ? <>
        <progress aria-label={t('XP toward next point','Опыт до следующего очка')} value={rpg.xp} max={nextXp} />
        <small>{rpg.xp} / {nextXp} XP · {t('Win +12 XP, loss +10 XP', 'Победа +12 XP, поражение +10 XP')}</small>
      </> : <small>{t('All 8 points earned. Sets still advance career goals; XP no longer grants points.', 'Все 8 очков получены. Сеты двигают карьеру, но опыт больше не даёт очков.')}</small>}
    </div>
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
    <small>{t('Athlete + kit. Sets earn shared points; drills develop one stat without spending points.', 'Спортсмен + экипировка. Сеты дают общие очки; тренировки развивают один стат без траты очков.')}</small>
    <details>
      <summary>{t('Endurance and techniques', 'Выносливость и приёмы')}</summary>
      <p>{cupWithRpg ? t('Live career and the exhibition Cup use your ranks and active technique. Cup preparation is frozen at entry. Quick uses classic rules.', 'Матчи Live и выставочный кубок учитывают ранги и активный приём. В кубке подготовка фиксируется при входе. Быстрый режим использует классические правила.') : t('New ranks and Soft Angle affect on-court career sets, including Auto and Finish. Quick and the Cup use classic rules.', 'Новые ранги и Мягкий угол действуют в матчах карьеры на корте, включая Авто и Доиграть. Быстрый режим и Кубок используют классические правила.')}</p>
      <p>{t('Earth reduces scatter on some demanding returns. Experimental: no speed or reach bonus.', 'Земля уменьшает разброс при некоторых сложных возвратах. Тест: без прибавки к скорости или радиусу.')}</p>
      <p data-testid="earth-effort">{t('Earth effort','Усилие Земли')}: {nextEarth ? earthEffort + ' / ' + nextEarth : t('Both drill ranks earned','Оба ранга тренировки получены')}
        {remaining !== undefined && ' · ' + Math.ceil(remaining/1000) + t(' s left',' с осталось')}</p>
      <button type="button" data-testid="convergence-earth" disabled={wait || (remaining === undefined && (rpg.effort.endurance >= 90 || Boolean(delta.development?.home || delta.development?.coach || delta.training)))} onClick={() => act({type:remaining === undefined ? 'train-earth' : 'cancel-earth'})}>
        {remaining === undefined ? t('Train Earth · +15 effort · 1 min', 'Тренировать Землю · +15 усилия · 1 мин') : t('Cancel Earth drill', 'Отменить тренировку Земли')}
      </button>
      <div className="legacy-technique">
      <strong>{t('Soft Angle','Мягкий угол')}</strong>
      <small data-testid="convergence-angle-state">{angleState}</small>
      <p>{t('A prepared short diagonal volley aims closer. It can still miss or be returned.', 'Подготовленный короткий удар с лёта по диагонали целится ближе. Возможны ошибка или ответ соперника.')}</p>
      <button type="button" data-testid="convergence-angle" disabled={wait || (!rpg.learnedAngle ? !angleAccess(rpg) : !rpg.activeAngle && free===0)}
        onClick={() => act({type:rpg.learnedAngle ? 'toggle-angle' : 'learn-angle'})}>
        {rpg.activeAngle ? t('Unequip · return 1 point', 'Снять · вернуть 1 очко') : rpg.learnedAngle ? t('Equip · use 1 point', 'Оснастить · занять 1 очко') : t('Learn Soft Angle · free', 'Изучить Мягкий угол · бесплатно')}
      </button>
      </div>
    </details>
  </section>;
}
