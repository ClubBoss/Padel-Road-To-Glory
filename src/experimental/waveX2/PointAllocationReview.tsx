import { gearValue } from './gearCompare';
import { allocate, angleAccess, availableSp, netRushAccess, permanentRank, techniqueAccessV1, techniqueEquippedCountV1, techniqueEquippedV1, techniqueTier, remainingSp,
  type Axis, type RpgState } from '../../lib/legacies/progression';
import { ordinaryTechniqueName } from '../talentV03/ordinaryTechniqueCopy';
import { TECHNIQUE_ACTIVE_CAP_V1, techniqueCatalogue } from '../athleteMastery9/techniqueRegistryV1';
import { archiveBonus } from '../bplus/archive';
import type { DeltaState } from '../w19/deltaEngine';
import type { T } from './waveX2Model';
import { GrowthComparison, growthComparison } from './GrowthComparison';
import { tierReach } from './techniqueMastery';

const names = {
  power: ['Power','Сила'], agility: ['Agility','Ловкость'],
  control: ['Control','Контроль'], endurance: ['Endurance','Выносливость'],
} as const;
type Angle = 'locked' | 'equipped' | 'learn-no-point' | 'learn-and-equip' | 'needs-point' | 'can-equip' | 'no-slot';

function angleStatus(rpg: RpgState, ordinary=false): Angle {
  if (!(ordinary ? techniqueAccessV1(rpg,'soft_angle') : angleAccess(rpg))) return 'locked';
  if (rpg.activeAngle) return 'equipped';
  if (ordinary && techniqueEquippedCountV1(rpg) >= TECHNIQUE_ACTIVE_CAP_V1) return 'no-slot';
  if (!rpg.learnedAngle) return availableSp(rpg) > 0 ? 'learn-and-equip' : 'learn-no-point';
  return availableSp(rpg) > 0 ? 'can-equip' : 'needs-point';
}

/** A comparison only: allocate returns a projected immutable RPG value. Do not commit
 * it here; the actual Invest button still uses the current saved-career authority. */
export function pointAllocationPreview(rpg: RpgState, delta: DeltaState, axis: Axis, ordinary=false) {
  if (delta.draft || availableSp(rpg) <= 0) return null;
  const next = allocate(rpg, axis);
  if (next === rpg) return null;
  const base = axis === 'endurance' ? 0 : delta.athlete.axes[axis];
  const kit = axis === 'endurance' ? 0 : archiveBonus(delta.archive?.equipped ?? {})[axis];
  const remaining = availableSp(next);
  const rushOpen = (state:RpgState) => ordinary ? techniqueAccessV1(state,'net_rush') : netRushAccess(state);
  const full = ordinary && techniqueEquippedCountV1(rpg) >= TECHNIQUE_ACTIVE_CAP_V1;
  const rankBefore = permanentRank(rpg, axis), rankAfter = permanentRank(next, axis);
  return { axis, current: base + rankBefore, after: base + rankAfter,
    rankBefore, rankAfter,
    comparison: axis === 'endurance' || !delta.archive ? undefined
      : growthComparison({ axis, base, beforeRank: rankBefore, afterRank: rankAfter, beforeKit: kit }),
    kit, remaining, finalPoint: remaining === 0 && remainingSp(next) === 0,
    angleBefore: angleStatus(rpg,ordinary), angleAfter: angleStatus(next,ordinary),
    unlocksNetRush: !rushOpen(rpg) && rushOpen(next), netRushLearned: next.learnedNetRush === true,
    rushCompetes: remaining === 0 && !full && rushOpen(rpg) && rpg.activeNetRush !== true,
    rushTierBefore: rushOpen(rpg) ? techniqueTier(rpg, 'rush') : undefined,
    rushTierAfter: rushOpen(next) ? techniqueTier(next, 'rush') : undefined,
    rushAlreadyEquipped: rpg.activeNetRush === true,
    /** Techniques this very point could put on court instead: open already, off, and nothing else left to pay for them. */
    techniquesWaiting: remaining === 0 && rpg.techniqueProfileV1 === 'ordinary-techniques-v1' && techniqueEquippedCountV1(rpg) < TECHNIQUE_ACTIVE_CAP_V1
      ? techniqueCatalogue(rpg).filter(id => techniqueAccessV1(rpg, id) && !techniqueEquippedV1(rpg, id)).map(id => ordinaryTechniqueName(id, false)) : [],
    full, canFreeRpgPoint: next.activeAngle && next.learnedAngle && angleAccess(next) };
}

export function PointAllocationReview({ choice, t, onInvest, onKeep, onReviewTechnique, onReviewNetRush, netRush = false, compact = false, detailId = 'allocate-review-detail' }: {
  choice: NonNullable<ReturnType<typeof pointAllocationPreview>>;
  t: T;
  onInvest: () => void;
  onKeep: () => void;
  onReviewTechnique?: () => void;
  onReviewNetRush?: (opener: HTMLButtonElement) => void;
  netRush?: boolean;
  compact?: boolean;
  detailId?: string;
}) {
  const name = t(names[choice.axis][0], names[choice.axis][1]);
  const rank = t(`${name}: development rank ${choice.rankBefore} → ${choice.rankAfter}`,
    `${name}: ранг развития ${choice.rankBefore} → ${choice.rankAfter}`);
  const angle = choice.angleAfter === choice.angleBefore ? undefined : {
    locked: undefined, equipped: undefined, 'no-slot': undefined,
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
  const rush = netRush && choice.unlocksNetRush ? [
    !choice.netRushLearned && t('Learn Net Rush for free after investing.','После вложения можно бесплатно изучить атаку у сетки.'),
    choice.full ? 'Free an equipped slot before adding Net Rush.' : choice.remaining > 0
      ? t('One more free point equips it for Live.','Ещё одно свободное очко позволит оснастить приём для Live.')
      : choice.canFreeRpgPoint
        ? t('You can equip it if you free the point used by Soft Angle.',
            'Приём можно оснастить, освободив очко, занятое «Мягким углом».')
        : choice.finalPoint
          ? t('This is the last point, so this build can learn Net Rush but cannot equip it.',
              'Это последнее очко: сборка сможет изучить атаку у сетки, но не сможет оснастить её.')
          : t('Equipping still needs another skill point.','Для оснащения понадобится ещё одно очко развития.'),
  ].filter(Boolean).join(' ') : undefined;
  const reviewRush = netRush && choice.rushCompetes && onReviewNetRush;
  const rushTierGain = netRush && choice.rushTierBefore && choice.rushTierAfter &&
    choice.rushTierAfter > choice.rushTierBefore ? choice.rushTierAfter : undefined;
  const kit = gearValue(choice.kit);
  const signedKit = kit > 0 ? '+'+kit : String(kit);
  return <div className="legacy-point-review" data-testid="allocate-review">
    <div role="status" id={detailId} className="legacy-point-detail">
      <strong>{compact ? `${name} · rank ${choice.rankBefore} → ${choice.rankAfter}` : rank}</strong>
      {choice.comparison && (compact ? <details className="r9-sp-breakdown"><summary>Base, rank &amp; gear</summary><GrowthComparison comparison={choice.comparison} t={t}/></details> : <GrowthComparison comparison={choice.comparison} t={t} />)}
      <small>{!choice.comparison && kit !== 0 && <>{t(`Gear bonus ${signedKit} unchanged`, `Бонус экипировки ${signedKit} не изменится`)} · </>}
        {compact ? `Permanent · ${choice.remaining} ${choice.remaining===1?'point':'points'} left` : choice.remaining === 1 ? t('After this: 1 skill point left','Останется 1 очко развития')
          : t(`After this: ${choice.remaining} skill points left`, `Остаток очков развития: ${choice.remaining}`)}</small>
      {!compact && <small>{t('Investing is permanent. You can keep the point and still play or train.',
        'Вложение необратимо. Можно сохранить очко и всё равно играть или тренироваться.')}</small>}
      {choice.techniquesWaiting.length > 0 && (!compact || !reviewRush) && <small data-testid="allocate-technique-waiting"><b>Your last free point.</b> Keep it to put {choice.techniquesWaiting[0]} on court.</small>}
      {angle && <small>{angle}</small>}
      {rush && <small>{rush}</small>}
      {rushTierGain && <small data-testid="allocate-rush-tier-gain">
        {t(`Net Rush tier ${choice.rushTierBefore} → ${rushTierGain}: ${tierReach('rush',rushTierGain,t)}.`,
          `Атака у сетки: уровень ${choice.rushTierBefore} → ${rushTierGain}, ${tierReach('rush',rushTierGain,t)}.`)}
        {' '}{choice.rushAlreadyEquipped
          ? t('Only when Auto finds the opening.','Только если Авто находит возможность.')
          : t('Applies only if equipped and Auto finds the opening.','Действует только при оснащении, если Авто находит возможность.')}
      </small>}
      {reviewRush && <small data-testid="allocate-rush-point-tradeoff">{t(
        'Keep this point to equip Net Rush, or spend it on a permanent rank. Investing uses your last free point.',
        'Сохраните очко для атаки у сетки или вложите его в постоянный ранг. Вложение использует последнее свободное очко.')}</small>}
    </div>
    <div className="legacy-point-actions">
      <button type="button" data-testid="allocate-confirm" aria-describedby={detailId} style={netRush ? {minHeight:44} : undefined} onClick={onInvest}>
        {t(`Invest 1 point in ${name}`, `Вложить 1 очко: ${name}`)}
      </button>
      <button type="button" data-testid="allocate-keep" style={netRush ? {minHeight:44} : undefined} onClick={onKeep}>{t('Keep point','Сохранить очко')}</button>
      {reviewRush && <button type="button" data-testid="allocate-review-net-rush" style={{minHeight:44}}
        onClick={event=>reviewRush(event.currentTarget)}>{t('Review Net Rush for Live','Посмотреть атаку у сетки для Live')}</button>}
      {techniqueAlternative && <button type="button" data-testid="allocate-review-technique" onClick={onReviewTechnique}>
        {t('Review Soft Angle for Live', 'Посмотреть «Мягкий угол» для Live')}
      </button>}
    </div>
  </div>;
}
