import { angleAccess, availableSp, axes, level, permanentRank, thresholds, type RpgState } from '../../lib/legacies/progression';
import type { CandidateAction } from '../liveSettlement/candidateCareer';
import type { DeltaState } from '../w19/deltaEngine';
import { archiveBonus } from '../bplus/archive';
import './legacyAthlete.css';

const copy = {
  power: ['Fire · Power', 'Огонь · Сила'],
  agility: ['Air · Agility', 'Воздух · Ловкость'],
  control: ['Water · Control', 'Вода · Контроль'],
  endurance: ['Earth · Endurance', 'Земля · Выносливость'],
} as const;

export function LegacyAthlete({ rpg, delta, remaining, disabled, ru, act, cupWithRpg = false, directEarthTraining = false }: {
  rpg: RpgState; delta: DeltaState; remaining?: number; disabled: boolean; ru: boolean;
  act: (a: CandidateAction) => void; cupWithRpg?: boolean; directEarthTraining?: boolean;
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
  return <section className="legacy-athlete" data-testid="convergence-athlete" aria-label={t('Four Legacies athlete','Атлет четырёх школ')}>
    <div className="legacy-athlete-header"><strong>{t('Athlete','Атлет')} · {t('Level','Ур.')} {n}</strong><b data-testid="convergence-budget">{free > 0 && !wait ? t('Allocate: ', 'Вложить: ') : t('Points: ', 'Очки: ')}{free}</b></div>
    <div className="legacy-cadence" data-testid="convergence-cadence">
      {nextXp ? <>
        <progress aria-label={t('XP toward next point','Опыт до следующего очка')} value={rpg.xp} max={nextXp} />
        <small>{t('Athlete XP','XP атлета')} {rpg.xp}/{nextXp} · {t('Win +12 XP, loss +10 XP', 'Победа +12 XP, поражение +10 XP')}</small>
      </> : <small>{t('All 8 points earned. Sets still advance career goals; XP no longer grants points.', 'Все 8 очков получены. Сеты двигают карьеру, но опыт больше не даёт очков.')}</small>}
    </div>
    <div className="legacy-axes">
      {axes.map(axis => {
        const core = (axis === 'endurance' ? 0 : delta.athlete.axes[axis]) + permanentRank(rpg, axis);
        const kit = axis === 'endurance' ? 0 : gear[axis];
        const [element, name] = copy[axis][ru ? 1 : 0].split(' · ');
        const rank = core + (kit ? ' +' + Number(kit.toFixed(3)) : '');
        const ready = !wait && free > 0;
        return <button type="button" data-axis={axis} key={axis} data-testid={'convergence-allocate-' + axis} disabled={wait || free === 0} onClick={() => act({type:'allocate',axis})}
          aria-label={(ready ? t('Invest a point: ', 'Вложить очко: ') : '') + copy[axis][ru ? 1 : 0] + ' ' + rank}>
          <span>{element}</span><strong>{rank}</strong>
          <b>{name}</b>{ready && <i aria-hidden="true">+</i>}
        </button>;
      })}
    </div>
    <small>{t('Base + kit. Athlete XP earns points; Career XP is separate. Drills cost no points.', 'База + экипировка. Очки даёт XP атлета, не XP карьеры. Тренировки очков не тратят.')}</small>
    {directEarthTraining && <details>
      <summary>{t('What changes on court?', 'Что меняется на корте?')}</summary>
      <dl className="max-legacy-effects">
        <div><dt>{t('Power','Сила')}</dt><dd>{t('Pace on harder shots.','Скорость сильных ударов.')}</dd></div>
        <div><dt>{t('Agility','Ловкость')}</dt><dd>{t('Movement and reach.','Движение и радиус.')}</dd></div>
        <div><dt>{t('Control','Контроль')}</dt><dd>{t('Less shot scatter.','Меньше разброс ударов.')}</dd></div>
        <div><dt>{t('Endurance','Выносливость')}</dt><dd>{t('May steady some difficult returns after sustained movement. No speed or reach bonus.','Может снизить разброс на некоторых сложных возвратах после долгого движения. Скорость и радиус не меняются.')}</dd></div>
      </dl>
    </details>}
    <details>
      <summary>{directEarthTraining ? t('Soft Angle technique','Приём «Мягкий угол»') : t('Endurance and techniques', 'Выносливость и приёмы')}</summary>
      <p>{cupWithRpg ? t('Live career and the exhibition Cup use your ranks and active technique. Cup preparation is frozen at entry. Quick uses classic rules.', 'Матчи Live и выставочный кубок учитывают ранги и активный приём. В кубке подготовка фиксируется при входе. Быстрый режим использует классические правила.') : t('New ranks and Soft Angle affect on-court career sets, including Auto and Finish. Quick and the Cup use classic rules.', 'Новые ранги и Мягкий угол действуют в матчах карьеры на корте, включая Авто и Доиграть. Быстрый режим и Кубок используют классические правила.')}</p>
      {!directEarthTraining && <>
      <p>{t('Earth may steady some demanding returns. Speed and reach stay the same.', 'Земля может уменьшить разброс при некоторых сложных возвратах. Скорость и радиус не меняются.')}</p>
      <p data-testid="earth-effort">{t('Earth effort','Усилие Земли')}: {nextEarth ? earthEffort + ' / ' + nextEarth : t('Both drill ranks earned','Оба ранга тренировки получены')}
        {remaining !== undefined && ' · ' + Math.ceil(remaining/1000) + t(' s left',' с осталось')}</p>
      <button type="button" data-testid="convergence-earth" disabled={wait || (remaining === undefined && (rpg.effort.endurance >= 90 || Boolean(delta.development?.home || delta.development?.coach || delta.training)))} onClick={() => act({type:remaining === undefined ? 'train-earth' : 'cancel-earth'})}>
        {remaining === undefined ? t('Train Earth · +15 effort · 1 min', 'Тренировать Землю · +15 усилия · 1 мин') : t('Cancel Earth drill', 'Отменить тренировку Земли')}
      </button>
      </>}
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
