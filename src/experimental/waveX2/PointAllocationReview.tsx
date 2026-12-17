import { allocate, angleAccess, availableSp, level, permanentRank, thresholds,
  type Axis, type RpgState } from '../../lib/legacies/progression';
import { archiveBonus } from '../bplus/archive';
import type { DeltaState } from '../w19/deltaEngine';
import type { T } from './waveX2Model';

const names = {
  power: ['Power','Сила'], agility: ['Agility','Ловкость'],
  control: ['Control','Контроль'], endurance: ['Endurance','Выносливость'],
} as const;
type Angle = 'locked' | 'equipped' | 'learn-no-point' | 'learn-and-equip' | 'needs-point' | 'can-equip';

function angleStatus(rpg: RpgState): Angle {
  if (!angleAccess(rpg)) return 'locked';
  if (rpg.activeAngle) return 'equipped';
  if (!rpg.learnedAngle) return availableSp(rpg) > 0 ? 'learn-and-equip' : 'learn-no-point';
  return availableSp(rpg) > 0 ? 'can-equip' : 'needs-point';
}

/** A comparison only: allocate returns a projected immutable RPG value. Do not commit
 * it here; the actual Invest button still uses the current saved-career authority. */
export function pointAllocationPreview(rpg: RpgState, delta: DeltaState, axis: Axis) {
  if (delta.draft || availableSp(rpg) <= 0) return null;
  const next = allocate(rpg, axis);
  if (next === rpg) return null;
  const base = axis === 'endurance' ? 0 : delta.athlete.axes[axis];
  const kit = axis === 'endurance' ? 0 : archiveBonus(delta.archive?.equipped ?? {})[axis];
  const remaining = availableSp(next);
  return { axis, current: base + permanentRank(rpg, axis), after: base + permanentRank(next, axis),
    kit, remaining, finalPoint: remaining === 0 && level(next) === thresholds.length,
    angleBefore: angleStatus(rpg), angleAfter: angleStatus(next) };
}

export function PointAllocationReview({ choice, t, onInvest, onKeep, onReviewTechnique }: {
  choice: NonNullable<ReturnType<typeof pointAllocationPreview>>;
  t: T;
  onInvest: () => void;
  onKeep: () => void;
  onReviewTechnique?: () => void;
}) {
  const name = t(names[choice.axis][0], names[choice.axis][1]);
  const rank = t(`${name}: permanent rank ${choice.current} → ${choice.after}`,
    `${name}: постоянный ранг ${choice.current} → ${choice.after}`);
  const angle = choice.angleAfter === choice.angleBefore ? undefined : {
    locked: undefined, equipped: undefined,
    'learn-no-point': choice.finalPoint
      ? t('Learn Soft Angle for free after investing. This build will have no free point left to equip it.',
        'После вложения можно бесплатно изучить «Мягкий угол», но свободных очков для оснащения не останется.')
      : t('Learn Soft Angle for free after investing. Equipping still needs a free point.',
        'После вложения можно бесплатно изучить «Мягкий угол». Для оснащения ещё нужно свободное очко.'),
    'learn-and-equip': t('You can learn Soft Angle for free after investing, then choose whether to equip it.',
      'После вложения можно бесплатно изучить «Мягкий угол», а затем решить, оснащать ли его.'),
    'needs-point': choice.finalPoint
      ? t('This build will have no free point left to equip Soft Angle.', 'В этой сборке не останется свободного очка для «Мягкого угла».')
      : t('Equipping Soft Angle after investing will require another free point.', 'После вложения для оснащения «Мягкого угла» понадобится ещё одно свободное очко.'),
    'can-equip': undefined,
  }[choice.angleAfter];
  const techniqueAlternative = onReviewTechnique &&
    (choice.angleBefore === 'can-equip' || choice.angleBefore === 'learn-and-equip') &&
    (choice.angleAfter === 'needs-point' || choice.angleAfter === 'learn-no-point');
  const kit = Number(choice.kit.toFixed(3));
  const signedKit = kit > 0 ? '+'+kit : String(kit);
  return <div className="legacy-point-review" data-testid="allocate-review">
    <div role="status" id="allocate-review-detail" className="legacy-point-detail">
      <strong>{rank}</strong>
      <small>{kit !== 0 && <>{t(`Gear bonus ${signedKit} unchanged`, `Бонус экипировки ${signedKit} не изменится`)} · </>}
        {choice.remaining === 1 ? t('1 development point left','Останется 1 очко развития')
          : t(`${choice.remaining} development points left`, `Остаток очков развития: ${choice.remaining}`)}</small>
      <small>{t('Investing is permanent. You can keep the point and still play or train.',
        'Вложение необратимо. Можно сохранить очко и всё равно играть или тренироваться.')}</small>
      {angle && <small>{angle}</small>}
    </div>
    <div className="legacy-point-actions">
      <button type="button" data-testid="allocate-confirm" aria-describedby="allocate-review-detail" onClick={onInvest}>
        {t(`Invest 1 point in ${name}`, `Вложить 1 очко: ${name}`)}
      </button>
      <button type="button" data-testid="allocate-keep" onClick={onKeep}>{t('Keep point','Сохранить очко')}</button>
      {techniqueAlternative && <button type="button" data-testid="allocate-review-technique" onClick={onReviewTechnique}>
        {t('Review Soft Angle for Live', 'Посмотреть «Мягкий угол» для Live')}
      </button>}
    </div>
  </div>;
}
