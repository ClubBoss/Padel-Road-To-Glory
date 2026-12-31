import { displayGearPoints } from './statPointsDisplay';
import { ordinaryKitBonus,gearValue } from './gearCompare';
import { allocate, axes, angleAccess, availableSp, netRushAccess, permanentRank, techniqueAccessV1, techniqueEquippedCountV1, techniqueEquippedV1, techniqueLearnedV1, techniqueTier, remainingSp,
  type Axis, type RpgState } from '../../lib/legacies/progression';
import { ordinaryTechniqueName } from '../talentV03/ordinaryTechniqueCopy';
import { TECHNIQUE_ACTIVE_CAP_V1, techniqueCatalogue, type TechniqueIdV1 } from '../athleteMastery9/techniqueRegistryV1';
import { archiveBonus } from '../bplus/archive';
import type { DeltaState } from '../w19/deltaEngine';
import type { T } from './waveX2Model';
import { GrowthComparison, growthComparison } from './GrowthComparison';
import { tierReach } from './techniqueMastery';
import { courtShifts } from './attributeReadout';
import { CourtShiftList } from './CourtShiftList';
import { ordinaryAthlete } from '../careerWorld/courtNumbers';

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

const letsLearnOrdinary = (d: DeltaState) => !d.draft && !d.tour?.active && !d.trialPartner && !d.sportResearch;
function unlockedLessons(before: RpgState, after: RpgState, d: DeltaState): readonly TechniqueIdV1[] {
  if (!letsLearnOrdinary(d)) return [];
  return techniqueCatalogue(before).filter(id => !techniqueLearnedV1(before,id) &&
    !techniqueAccessV1(before,id) && techniqueAccessV1(after,id));
}

export type PointAllocationMark = Readonly<{before:RpgState; axis:Axis; career:number; set:number}>;
/** This feedback never applies an action. Match only a newly published saved
 * rank and budget; the speculative review and a rejected write are not receipts. */
export function pointAllocationReceipt(mark: PointAllocationMark | undefined, current: RpgState, d: DeltaState) {
  if (!mark || d.draft || mark.career !== d.athlete.createdAtMs || mark.set !== d.matchSeq) return null;
  const expected = allocate(mark.before,mark.axis);
  if (expected === mark.before || current.xp !== expected.xp || current.sets !== expected.sets ||
      availableSp(current) !== availableSp(expected) ||
      axes.some(a => current.ranks[a] !== expected.ranks[a] || current.effort[a] !== expected.effort[a]) ||
      JSON.stringify(current.earnedSets) !== JSON.stringify(expected.earnedSets) ||
      JSON.stringify(techniqueCatalogue(current).map(id=>[techniqueLearnedV1(current,id),techniqueEquippedV1(current,id)])) !==
        JSON.stringify(techniqueCatalogue(expected).map(id=>[techniqueLearnedV1(expected,id),techniqueEquippedV1(expected,id)]))) return null;
  return { axis:mark.axis, rankBefore:permanentRank(mark.before,mark.axis), rankAfter:permanentRank(current,mark.axis),
    remaining:availableSp(current), lessons:unlockedLessons(mark.before,current,d) };
}

const courtRole: Record<Axis,string> = {power:'Pace on harder shots in Live',agility:'Better movement and reach in Live',
  control:'Tighter shot placement in Live',endurance:'Endurance support during demanding Live points'};

/** A comparison only: allocate returns a projected immutable RPG value. Do not commit
 * it here; the actual Invest button still uses the current saved-career authority. */
export function pointAllocationPreview(rpg: RpgState, delta: DeltaState, axis: Axis, ordinary=false) {
  if (delta.draft || availableSp(rpg) <= 0) return null;
  const next = allocate(rpg, axis);
  if (next === rpg) return null;
  const base = axis === 'endurance' ? 0 : delta.athlete.axes[axis];
  const integerGear=(delta.archive?.rarityPoolV1===4||(delta.archive?.rarityPoolV1===5||(delta.archive?.rarityPoolV1===6||delta.archive?.rarityPoolV1===7)));
  const kit = axis === 'endurance' ? 0 : (integerGear?ordinaryKitBonus(delta.archive,delta.archive!.equipped):archiveBonus(delta.archive?.equipped ?? {}))[axis];
  const remaining = availableSp(next);
  const rushOpen = (state:RpgState) => ordinary ? techniqueAccessV1(state,'net_rush') : netRushAccess(state);
  const full = ordinary && techniqueEquippedCountV1(rpg) >= TECHNIQUE_ACTIVE_CAP_V1;
  const rankBefore = permanentRank(rpg, axis), rankAfter = permanentRank(next, axis);
  return { axis, current: base + rankBefore, after: base + rankAfter,
    rankBefore, rankAfter,
    /** The same reference shot the set is played with: what this one point moves, if the court can show it. */
    shifts: courtShifts(axis, ordinaryAthlete(delta, rpg), ordinaryAthlete(delta, next)),
    comparison: axis === 'endurance' || !delta.archive ? undefined
      : growthComparison({ axis, base, beforeRank: rankBefore, afterRank: rankAfter, beforeKit: kit }),
    integerGear, kit, remaining, finalPoint: remaining === 0 && remainingSp(next) === 0,
    angleBefore: angleStatus(rpg,ordinary), angleAfter: angleStatus(next,ordinary),
    unlocksNetRush: !rushOpen(rpg) && rushOpen(next), netRushLearned: next.learnedNetRush === true,
    rushCompetes: remaining === 0 && !full && rushOpen(rpg) && rpg.activeNetRush !== true,
    rushTierBefore: rushOpen(rpg) ? techniqueTier(rpg, 'rush') : undefined,
    rushTierAfter: rushOpen(next) ? techniqueTier(next, 'rush') : undefined,
    rushAlreadyEquipped: rpg.activeNetRush === true,
    /** Techniques this very point could put on court instead: open already, off, and nothing else left to pay for them. */
    techniquesWaiting: remaining === 0 && rpg.techniqueProfileV1 === 'ordinary-techniques-v1' && techniqueEquippedCountV1(rpg) < TECHNIQUE_ACTIVE_CAP_V1
      ? techniqueCatalogue(rpg).filter(id => techniqueAccessV1(rpg, id) && !techniqueEquippedV1(rpg, id)).map(id => ordinaryTechniqueName(id, false)) : [],
    lessons:ordinary ? unlockedLessons(rpg,next,delta) : [],
    full, canFreeRpgPoint: next.activeAngle && next.learnedAngle && angleAccess(next) };
}

export function PointAllocationReview({ choice, t, onInvest, onKeep, onReviewTechnique, onReviewNetRush, netRush = false, compact = false, sportingChoice = false, detailId = 'allocate-review-detail' }: {
  choice: NonNullable<ReturnType<typeof pointAllocationPreview>>;
  t: T;
  onInvest: () => void;
  onKeep: () => void;
  onReviewTechnique?: () => void;
  onReviewNetRush?: (opener: HTMLButtonElement) => void;
  netRush?: boolean;
  compact?: boolean;
  /** Current English ordinary Sporting Choice only. Historical disclosures stay intact. */
  sportingChoice?: boolean;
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
  const visibleAlternative = sportingChoice && (techniqueAlternative || reviewRush);
  const kit = choice.integerGear?displayGearPoints(choice.kit,{rarityPoolV1:4}):gearValue(choice.kit);
  const signedKit = kit > 0 ? '+'+kit : String(kit);
  if (compact) return <div className="legacy-point-review road13-point-review" data-testid="allocate-review">
    <div role="status" id={detailId} className="legacy-point-detail">
      <strong>{name}{choice.axis === 'endurance' ? ' ★' : ''} {choice.current} → {choice.after}</strong>
      <span data-testid="road13-point-effect">{courtRole[choice.axis]}</span>
      <CourtShiftList shifts={choice.shifts} testId="point-court-shift"/>
      {choice.lessons.length > 0 && <small data-testid="road13-point-unlocks">
        <b>{choice.lessons.map(id=>ordinaryTechniqueName(id,false)).join(' and ')} {choice.lessons.length===1?'lesson opens':'lessons open'}.</b>{' '}
        {choice.remaining === 0 ? 'Learning is free. Equip needs another point.' : 'Learning is free. Equipping is separate.'}
      </small>}
      <small>Permanent · {choice.remaining} {choice.remaining===1?'point':'points'} left</small>
      {choice.techniquesWaiting.length > 0 && <small data-testid="allocate-technique-waiting">
        Keep this point if you want to equip {choice.techniquesWaiting[0]} instead.
        {visibleAlternative && ' Equipping reserves a refundable point.'}
      </small>}
    </div>
    <div className="legacy-point-actions">
      <button type="button" data-testid="allocate-confirm" aria-describedby={detailId} onClick={onInvest}>Invest 1 point in {name}</button>
      {sportingChoice && reviewRush && <button type="button" data-testid="allocate-review-net-rush" onClick={event=>reviewRush(event.currentTarget)}>Review Net Rush for Live</button>}
      {sportingChoice && techniqueAlternative && <button type="button" data-testid="allocate-review-technique" onClick={onReviewTechnique}>Review Soft Angle for Live</button>}
      <button type="button" data-testid="allocate-keep" onClick={onKeep}>Keep point</button>
    </div>
    {(choice.comparison || (!sportingChoice && (reviewRush || techniqueAlternative)) || rushTierGain) && <details className="r9-sp-breakdown">
      <summary>Base, rank &amp; gear</summary>
      {choice.comparison && <GrowthComparison comparison={choice.comparison} t={t} integerGear={choice.integerGear}/>}
      {rushTierGain && <small data-testid="allocate-rush-tier-gain">Net Rush mastery {choice.rushTierBefore} → {rushTierGain}. Requires an equipped technique and an Auto opening.</small>}
      {!sportingChoice && reviewRush && <button type="button" data-testid="allocate-review-net-rush" onClick={event=>reviewRush(event.currentTarget)}>Review Net Rush for Live</button>}
      {!sportingChoice && techniqueAlternative && <button type="button" data-testid="allocate-review-technique" onClick={onReviewTechnique}>Review Soft Angle for Live</button>}
    </details>}
  </div>;
  return <div className="legacy-point-review" data-testid="allocate-review">
    <div role="status" id={detailId} className="legacy-point-detail">
      <strong>{rank}</strong>
      {choice.comparison && <GrowthComparison comparison={choice.comparison} t={t} integerGear={choice.integerGear}/>}
      <small>{!choice.comparison && kit !== 0 && <>{t(`Gear bonus ${signedKit} unchanged`, `Бонус экипировки ${signedKit} не изменится`)} · </>}
        {choice.remaining === 1 ? t('After this: 1 skill point left','Останется 1 очко развития')
          : t(`After this: ${choice.remaining} skill points left`, `Остаток очков развития: ${choice.remaining}`)}</small>
      <small>{t('Investing is permanent. You can keep the point and still play or train.',
        'Вложение необратимо. Можно сохранить очко и всё равно играть или тренироваться.')}</small>
      {choice.techniquesWaiting.length > 0 && <small data-testid="allocate-technique-waiting"><b>Your last free point.</b> Keep it to put {choice.techniquesWaiting[0]} on court.</small>}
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
