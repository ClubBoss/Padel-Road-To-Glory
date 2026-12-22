import { Medal } from 'lucide-react';
import type { RpgState } from '../../lib/legacies/progression';
import { primeLevel } from '../longTerm/athletePrime';
import { upgradeTargetState } from '../bplus/archive';
import { archiveModelName } from '../bplus/ArchivePanels';
import { EQUIPMENT_MASTERY_THRESHOLDS, MASTERY_ROMAN, masteryCopies, masteryLevel } from '../bplus/equipmentMastery';
import type { DeltaState } from '../w19/deltaEngine';
import type { T } from '../waveX2/waveX2Model';
import { CUP_TIERS, useCollectionMastery, type CupTier } from './context';
import { primeTitle } from './primeTitles';

const CUP_NAME: Record<CupTier, readonly [string, string]> = {
  open: ['Open Cup', 'Открытый кубок'], regional: ['Regional Cup', 'Региональный кубок'], national: ['National Cup', 'Национальный кубок'], world: ['World Cup', 'Кубок мира'],
};

/**
 * Collection Mastery TEST, on the Home trophy shelf: the Cups the player actually won (SigmaDot's signed knockout
 * Cups), and the three voluntary ambitions that tie the loop together: the next Cup to win, the upgrade target's next
 * item level, and the next named Prime milestone. Nothing here grants or changes a reward.
 */
export function CareerAmbitions({ state, rpg, t }: { state: DeltaState; rpg?: RpgState; t: T }) {
  const cm = useCollectionMastery();
  if (!cm) return null;
  const { cups, finals } = cm.record;
  const nextCup = CUP_TIERS.find(tier => cups[tier] === 0);
  const p = state.archive, active = p ? upgradeTargetState(p) : undefined;
  const copies = p && active ? masteryCopies(p.cases).get(active.target) ?? 0 : 0, level = masteryLevel(copies);
  const prime = rpg ? primeLevel(rpg) : 0, title = prime > 0 ? primeTitle(prime) : undefined;
  const goals = [
    nextCup && t(`Win the ${CUP_NAME[nextCup][0]}`, `Выиграть: ${CUP_NAME[nextCup][1]}`),
    active && level < 5 && t(`${archiveModelName(t, active.target, true)} to item level ${(MASTERY_ROMAN as readonly string[])[level]} (${copies}/${(EQUIPMENT_MASTERY_THRESHOLDS as readonly number[])[level]} copies)`,
      `${archiveModelName(t, active.target, true)} до уровня ${(MASTERY_ROMAN as readonly string[])[level]} (копий ${copies}/${(EQUIPMENT_MASTERY_THRESHOLDS as readonly number[])[level]})`),
    title?.next && t(`${title.next[1]} at Prime ${title.next[0]} (${title.toNext} to go)`, `${title.next[2]} на Прайм ${title.next[0]} (ещё ${title.toNext})`),
  ].filter(Boolean) as string[];
  return <div data-testid="career-ambitions" style={{ display: 'grid', gap: 6 }}>
    <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 6 }}>
      {CUP_TIERS.map(tier => <li key={tier} data-testid={`earned-cup-${tier}`} data-won={cups[tier] > 0}
        style={{ display: 'grid', justifyItems: 'center', gap: 2, minWidth: 0, textAlign: 'center', opacity: cups[tier] ? 1 : .38 }}>
        <Medal size={20} color={cups[tier] ? 'var(--x2-gold)' : 'currentColor'} aria-hidden="true" />
        <small className="x2-small" style={{ lineHeight: 1.15, overflowWrap: 'anywhere' }}>{t(...CUP_NAME[tier])}{cups[tier] > 1 ? ` ×${cups[tier]}` : ''}</small>
      </li>)}
    </ul>
    {finals > 0 && <p className="x2-small" style={{ margin: 0 }}>{t(`Cup finals reached: ${finals}`, `Финалов кубков: ${finals}`)}</p>}
    {goals.length > 0 && <p className="x2-small" style={{ margin: 0 }} data-testid="career-ambitions-goals">
      <strong>{t('Ambitions', 'Цели')}</strong> · {goals.join(' · ')}</p>}
  </div>;
}
