import { nextTierRank, permanentRank, techniqueAxis, techniqueTier, type RpgState, type TechniqueId } from '../../lib/legacies/progression';
import { careerWorldPage } from '../careerWorld/flag';
import type { T } from './waveX2Model';

/** Integrated RPG v3 technique mastery copy. Read-only: each line mirrors what applyRpg freezes into the
 * next ordinary Live preparation (tier from permanent rank; Earth window from permanent Endurance). */
// The element rank (skill points plus training ranks), not the attribute total shown on the athlete card.
const axisName = (t: T, technique: TechniqueId) => technique === 'angle' ? t('Water rank', 'ранг Воды') : t('Air rank', 'ранг Воздуха');

/** Career World courts play the wide technique law (simulation.ts: 5, 6, 7 m for the angle; a longer stretch per tier). English only for now. */
const WORLD_REACH: Record<TechniqueId, readonly [string, string, string]> = {
  angle: ['soft angles up to 5 m from the net', 'also from 6 m, and at a longer stretch', 'also from 7 m, and at nearly full stretch'],
  rush: ['comfortable balls, deep into the open corner', 'also balls at a longer stretch', 'also balls at nearly full stretch'],
};

export function tierReach(technique: TechniqueId, tier: 1 | 2 | 3, t: T): string {
  if (careerWorldPage()) return WORLD_REACH[technique][tier - 1]!;
  if (technique === 'angle') return tier === 1 ? t('short volleys close to the net', 'короткие удары с лёта у самой сетки')
    : tier === 2 ? t('also volleys aimed deep, angled to land within 4 m', 'также удары с лёта в глубину, переведённые в угол не дальше 4 м')
    : t('also faster balls, wider stretches and a step further from the net', 'также быстрые мячи, широкий вынос и шаг дальше от сетки');
  return tier === 1 ? t('unhurried volleys at the net', 'спокойные удары с лёта у сетки')
    : tier === 2 ? t('also a drop off the back glass while both opponents stay back', 'также укороченный после заднего стекла, пока оба соперника сзади')
    : t('also stretched volleys', 'также удары с лёта в широком выносе');
}

export function masteryLine(rpg: RpgState, technique: TechniqueId, t: T): string {
  const tier = techniqueTier(rpg, technique), rank = permanentRank(rpg, techniqueAxis[technique]);
  const next = nextTierRank(rpg, technique);
  if (rank < 1) return t(`Mastery 0/3: starts at ${axisName(t, technique)} 1, rises at 3 and 5.`, `Мастерство 0/3: с ${axisName(t, technique)} 1, растёт на 3 и 5.`);
  const now = t(`Mastery ${tier}/3 (${axisName(t, technique)} ${rank}): ${tierReach(technique, tier, t)}.`,
    `Мастерство ${tier}/3 (${axisName(t, technique)} ${rank}): ${tierReach(technique, tier, t)}.`);
  return next === undefined ? now + t(' Highest tier.', ' Высший уровень.')
    : now + t(` Next at ${axisName(t, technique)} ${next}: ${tierReach(technique, (tier + 1) as 2 | 3, t)}.`,
      ` Следующий при ${axisName(t, technique)} ${next}: ${tierReach(technique, (tier + 1) as 2 | 3, t)}.`);
}

export function TechniqueMastery({ rpg, technique, t }: { rpg: RpgState; technique: TechniqueId; t: T }) {
  const tier = permanentRank(rpg, techniqueAxis[technique]) < 1 ? 0 : techniqueTier(rpg, technique);
  return <div className="legacy-technique-mastery" data-testid={`technique-mastery-${technique}`} data-tier={tier}
    style={{ display: 'grid', gap: 4, marginTop: 8 }}>
    <small>{masteryLine(rpg, technique, t)}</small>
    <small>{technique === 'angle'
      ? t('Water rank counts skill points in Control plus Control training ranks.', 'Ранг Воды — очки развития в Контроле плюс ранги тренировки Контроля.')
      : t('Air rank counts skill points in Agility plus Agility training ranks.', 'Ранг Воздуха — очки развития в Ловкости плюс ранги тренировки Ловкости.')}</small>
    <small>{t('Every tier still plays the ordinary shot unless the court read says the return gets harder. Technique mastery never overrides your Manual shot choice.',
      'На любом уровне остаётся обычный удар, если по расположению ответ не станет труднее. Мастерство приёма не меняет выбранный вами удар в ручном режиме.')}</small>
  </div>;
}
