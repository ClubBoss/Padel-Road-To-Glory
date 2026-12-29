import { Medal, Sparkles } from 'lucide-react';
import type { ReactNode } from 'react';
import { CollectionItemArt } from '../waveX2/CollectionItemIdentity';
import { describeAlphaOutfitStyles } from '../bplus/alphaOutfits';
import type { RpgState } from '../../lib/legacies/progression';
import { primeLevel } from '../longTerm/athletePrime';
import { upgradeTargetState } from '../bplus/archive';
import { archiveModelName } from '../bplus/archiveLabels';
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
 * Cups), and the optional personal ambitions: the upgrade target's next item level, closest outfit and
 * next named Prime milestone. Competition guidance already lives in the ranked route. Nothing here grants or changes a reward.
 */
export function CareerAmbitions({ state, rpg, t }: { state: DeltaState; rpg?: RpgState; t: T }) {
  const cm = useCollectionMastery();
  if (!cm) return null;
  const { cups, finals } = cm.record;
  const p = state.archive, active = p && !p.manualMergeV1 ? upgradeTargetState(p) : undefined;
  const copies = p && active ? masteryCopies(p.cases).get(active.target) ?? 0 : 0, level = masteryLevel(copies);
  const prime = rpg ? primeLevel(rpg) : 0, title = prime > 0 ? primeTitle(prime) : undefined;
  const need = (EQUIPMENT_MASTERY_THRESHOLDS as readonly number[])[level];
  const roman = (MASTERY_ROMAN as readonly string[])[level];
  const from = title?.now?.[0] ?? 0;
  const goals: { key: string; icon: ReactNode; label: string; progress?: number; note?: string }[] = [];
  if (active && level < 5 && need !== undefined) goals.push({ key: 'gear', icon: <span style={{ width: 40, height: 40, display: 'grid', placeItems: 'center', overflow: 'hidden' }}><CollectionItemArt id={active.target} compact /></span>,
    label: t(`${archiveModelName(t, active.target, true)} to item level ${roman}`, `${archiveModelName(t, active.target, true)} до уровня вещи ${roman}`),
    progress: copies / need, note: t(`${copies}/${need} copies`, `копий ${copies}/${need}`) });
  // Outfit styles are the existing alternative loadouts: the closest one not yet worn, from owned and worn pieces only.
  const outfit = (state.archive?.outfitStyles === 1 ? describeAlphaOutfitStyles(state.archive) : []).filter(o => !o.fullyWorn)
    .sort((a, b) => b.ownedCount - a.ownedCount || b.tier - a.tier)[0];
  if (outfit && outfit.ownedCount >= 2) {
    const missing = outfit.pieces.find(piece => !piece.owned), name = outfit.id === 'movement' ? ['Movement', 'Подвижность'] : ['Precision', 'Точность'];
    const gain = outfit.id === 'movement' ? t(`+${outfit.bonus.agility} Agility`, `+${outfit.bonus.agility} к ловкости`) : t(`+${outfit.bonus.control} Control`, `+${outfit.bonus.control} к контролю`);
    goals.push({ key: 'outfit', icon: <span style={{ width: 40, height: 40, display: 'grid', placeItems: 'center', overflow: 'hidden' }}><CollectionItemArt id={(missing ?? outfit.pieces[0]!).id} compact /></span>,
      label: outfit.collected ? t(`Alternative: ${name[0]} outfit (Tier ${outfit.tier}) · set bonus ${gain}`, `Альтернатива: комплект «${name[1]}» (тир ${outfit.tier}) · бонус ${gain}`)
        : t(`${name[0]} outfit · Tier ${outfit.tier} · set bonus ${gain}`, `Комплект «${name[1]}» · тир ${outfit.tier} · бонус ${gain}`),
      progress: outfit.collected ? outfit.wornCount / 4 : outfit.ownedCount / 4,
      note: outfit.collected ? t(`${outfit.wornCount}/4 worn`, `надето ${outfit.wornCount}/4`) : t(`${outfit.ownedCount}/4 found`, `найдено ${outfit.ownedCount}/4`) });
  }
  if (title?.next) goals.push({ key: 'prime', icon: <Sparkles size={22} color="var(--x2-gold)" aria-hidden="true" />,
    label: t(`${title.next[1]} at Prime ${title.next[0]}`, `${title.next[2]} на Прайм ${title.next[0]}`),
    progress: (prime - from) / (title.next[0] - from), note: t(`${title.toNext} levels to go`, `ещё уровней: ${title.toNext}`) });
  return <div data-testid="career-ambitions" style={{ display: 'grid', gap: 6 }}>
    <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 6 }}>
      {CUP_TIERS.map(tier => <li key={tier} data-testid={`earned-cup-${tier}`} data-won={cups[tier] > 0}
        style={{ display: 'grid', justifyItems: 'center', gap: 2, minWidth: 0, textAlign: 'center', opacity: cups[tier] ? 1 : .38 }}>
        <Medal size={20} color={cups[tier] ? 'var(--x2-gold)' : 'currentColor'} aria-hidden="true" />
        <small className="x2-small" style={{ lineHeight: 1.15, overflowWrap: 'anywhere' }}>{t(...CUP_NAME[tier])}{cups[tier] > 1 ? ` ×${cups[tier]}` : ''}</small>
      </li>)}
    </ul>
    {finals > 0 && <p className="x2-small" style={{margin:0}} data-testid="career-cup-finals">{t(`Cup finals reached: ${finals}`, `Финалов кубков: ${finals}`)}</p>}
    {goals.length > 0 && <div data-testid="career-ambitions-goals" style={{ display: 'grid', gap: 6 }}>
      <strong className="x2-eyebrow">{t('Personal ambitions', 'Личные цели')}</strong>
      {goals.map(g => <div key={g.key} data-testid={`ambition-${g.key}`} style={{ display: 'grid', gridTemplateColumns: '40px 1fr', gap: 8, alignItems: 'center' }}>
        {g.icon}
        <span style={{ display: 'grid', gap: 3, minWidth: 0 }}>
          <span style={{ display: 'flex', justifyContent: 'space-between', gap: 6, fontSize: 13 }}>
            <span style={{ overflowWrap: 'anywhere' }}>{g.label}</span>{g.note && <small className="x2-small" style={{ flex: 'none' }}>{g.note}</small>}</span>
          {g.progress !== undefined && <span aria-hidden="true" style={{ height: 5, borderRadius: 3, background: 'rgba(255,255,255,.12)', overflow: 'hidden' }}>
            <i style={{ display: 'block', height: '100%', width: `${Math.max(0, Math.min(100, g.progress * 100))}%`, background: 'var(--x2-gold, #e8b84a)' }} /></span>}
        </span>
      </div>)}
    </div>}
  </div>;
}
