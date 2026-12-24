import { useState } from 'react';
import './upgradeTarget.css';
import { racketRoleOf, archiveModel, archivePrice, archivePurchaseAllowed, archiveTier, upgradeTargetEligible, upgradeTargetState, UPGRADE_PITY, type ModelId } from '../bplus/archive';
import { archiveModelName } from '../bplus/archiveLabels';
import { EQUIPMENT_MASTERY_THRESHOLDS, MASTERY_ROMAN, masteryCopies, masteryLevel, masteryRate } from '../bplus/equipmentMastery';
import type { DeltaState } from '../w19/deltaEngine';
import { upgradeOutlook } from './outlook';
import { KitIcon } from '../waveX2/PlaytestKit';
import { nextLevelGain, drawOdds } from './rules';
import type { T } from '../waveX2/waveX2Model';

const GRADE_ORDER = { legendary: 0, epic: 1, rare: 2, common: 3 } as const;

/** Collection Mastery TEST: choose one owned item (worn or not) to upgrade through bought Sport cases. */
export function UpgradeTargetPanel({ state, t, disabled, buy }: { state: DeltaState; t: T; disabled: boolean; buy: (id: ModelId) => void }) {
  const [picked, setPicked] = useState<ModelId>();
  const p = state.archive;
  if (!p?.upgradeTargetV1) return null;
  const open = archiveTier(state.cleared), copies = masteryCopies(p.cases), active = upgradeTargetState(p);
  const worn = new Set(Object.values(p.equipped));
  const eligible = p.owned.filter(id => archiveModel(id).tier <= open && upgradeTargetEligible(p, id, archiveModel(id).tier))
    .sort((a, b) => Number(worn.has(b)) - Number(worn.has(a)) || GRADE_ORDER[archiveModel(a).grade] - GRADE_ORDER[archiveModel(b).grade] || archiveModel(b).tier - archiveModel(a).tier);
  // Default suggestion: the item whose next level adds the most, worn items first.
  const gainOf = (id: ModelId) => (nextLevelGain(id, copies.get(id) ?? 0) ?? []).reduce((n, [, v]) => n + v, 0) * (worn.has(id) ? 1 : .5);
  const suggested = [...eligible].sort((a, b) => gainOf(b) - gainOf(a))[0];
  const target = active?.target ?? (picked && eligible.includes(picked) ? picked : suggested);
  if (!target) return null;
  const model = archiveModel(target), c = copies.get(target) ?? 0, level = masteryLevel(c);
  const otherRole = (id:ModelId) => Boolean(racketRoleOf(id) && p.equipped.racket && racketRoleOf(p.equipped.racket) && racketRoleOf(p.equipped.racket)!==racketRoleOf(id));
  const next = level < 5 ? (EQUIPMENT_MASTERY_THRESHOLDS as readonly number[])[level]! : undefined;
  const request = { kind: 'sport' as const, upgradeTarget: target };
  const price = archivePrice(model.tier, request), can = archivePurchaseAllowed(state, model.tier, request, p.revision);
  const pity = p.upgradeTargetV1 === 2 ? UPGRADE_PITY[model.grade] : undefined, since = active?.target === target ? active.sinceCopy : 0;
  return <section className="x2-card collection-upgrade-target" data-testid="upgrade-target" data-target={target} data-level={level}>
    <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
      <span style={{ width: 44, height: 44, display: 'grid', placeItems: 'center', flex: 'none' }} data-testid="upgrade-target-art"><KitIcon slot={model.slot} id={target} /></span>
      <p className="x2-eyebrow" style={{ margin: 0 }}>{t('Upgrade target · TEST', 'Цель улучшения · TEST')}</p>
    </div>
    {active ? <p style={{ margin: 0 }} data-testid="upgrade-target-locked">
      <strong>{archiveModelName(t, target, true)}</strong>{worn.has(target) ? t(' · worn', ' · надета') : t(' · in the collection', ' · в коллекции')}
      <br /><small className="x2-small">{t('Locked until it reaches the next item level.', 'Закреплена, пока не получит следующий уровень.')}</small></p>
      : <label className="x2-small collection-upgrade-target-picker">{t('Choose an owned item, worn or not', 'Выберите свою вещь, надетую или нет')}
        <select value={target} disabled={disabled} onChange={e => setPicked(e.target.value as ModelId)} data-testid="upgrade-target-select">
          {eligible.map(id => { const o = upgradeOutlook(p, id); return <option key={id} value={id}>{id === suggested ? '★ ' : ''}{archiveModelName(t, id, true)} · {MASTERY_ROMAN[masteryLevel(copies.get(id) ?? 0) - 1]}{worn.has(id) ? t(' · worn', ' · надета') : !otherRole(id) && o.beatsWornAt ? t(` · beats worn at ${MASTERY_ROMAN[o.beatsWornAt - 1]}`, ` · сильнее надетой на ${MASTERY_ROMAN[o.beatsWornAt - 1]}`) : ''}</option>; })}
        </select></label>}
    {(() => { const o = upgradeOutlook(p, target); return !o.worn && <p className="x2-small" style={{ margin: 0 }} data-testid="upgrade-target-outlook">
      {otherRole(target) ? t('A different racket shape: compare power and control in Gear. Only this model’s copies advance its level.', 'Другая форма ракетки: сравните силу и контроль в экипировке. Только копии этой модели повышают её уровень.') : o.beatsWornAt ? t(`Becomes stronger than your worn ${model.slot} at item level ${MASTERY_ROMAN[o.beatsWornAt - 1]}: a real alternative, never a forced swap.`,
        `На уровне ${MASTERY_ROMAN[o.beatsWornAt - 1]} станет сильнее надетой вещи в этом слоте: настоящая альтернатива, без обязательной замены.`)
        : t(`Even at level V it reaches ${Math.round(o.maxShare * 100)}% of your worn ${model.slot}: a collection goal rather than a stronger build.`,
          `Даже на уровне V это ${Math.round(o.maxShare * 100)}% от надетой вещи: цель коллекции, а не сила.`)}</p>; })()}
    <p className="x2-small" style={{ margin: 0 }} data-testid="upgrade-target-progress">
      {t(`Item level ${MASTERY_ROMAN[level - 1]} · +${masteryRate(c)}% to its bonuses`, `Уровень ${MASTERY_ROMAN[level - 1]} · +${masteryRate(c)}% к бонусам`)}
      {next !== undefined && <> · {t(`level ${(MASTERY_ROMAN as readonly string[])[level]} at ${next} ${next === 1 ? 'copy' : 'copies'} (${c}/${next})`, `уровень ${(MASTERY_ROMAN as readonly string[])[level]} на ${next} копиях (${c}/${next})`)}</>}
      {next !== undefined && <progress value={c} max={next} aria-label={t('Copies toward next level', 'Копии до следующего уровня')} style={{ display: 'block', width: '100%' }} />}
    </p>
    {(() => { const g = nextLevelGain(target, c); return g && <p className="x2-small" style={{ margin: 0 }} data-testid="upgrade-target-gain">
      <strong>{t('Next level', 'Следующий уровень')}</strong>: {g.map(([axis, v]) => `+${v.toFixed(2)} ${t(axis[0], axis[1])}`).join(' · ')} {t('in ordinary Live', 'в обычном Live')}</p>; })()}
    <details className="x2-small" data-testid="upgrade-target-rules"><summary style={{ minHeight: 44, display: 'flex', alignItems: 'center' }}>{t('How copies arrive', 'Как приходят копии')}</summary>
      <ul style={{ margin: 0, paddingLeft: 18, display: 'grid', gap: 2 }}>
        <li>{t(`Natural Tier ${model.tier} roll: ${drawOdds(model.tier)}.`, `Базовый бросок тира ${model.tier}: ${drawOdds(model.tier, true)}.`)}</li>
        <li>{t('A new item always stays new: discovery and the Legendary guarantee come first.', 'Новая вещь всегда остаётся новой: открытия и гарантия легендарки важнее.')}</li>
        <li>{t('Only a duplicate can turn into a copy of the target; copies you already have are never used up.', 'Копией цели может стать только дубликат; уже полученные копии не тратятся.')}</li>
        <li>{t('The target stays locked until it gains a level; changing what you wear does not affect it.', 'Цель закреплена до следующего уровня; смена экипировки на неё не влияет.')}</li>
        <li>{t('Item level V is the cap: +10% to the item’s own bonuses.', 'Уровень V — предел: +10% к бонусам вещи.')}</li>
      </ul></details>
    <p className="x2-small" style={{ margin: 0 }}>
      {t(`In a targeted Sport case, an unprotected non-Legendary duplicate of the same rarity (${model.grade}) becomes a copy of this item. New items and Legendary draws stay as they are.`,
        `В целевом спорт-кейсе незащищённый нелегендарный дубликат той же редкости становится копией этой вещи. Новые вещи и легендарные выпадения не меняются.`)}
      {pity && <span data-testid="upgrade-target-pity">{t(` Protection: after ${pity} targeted cases without a copy, the next eligible non-Legendary duplicate becomes a target copy, which may change its effective rarity (${since}/${pity}).`,
        ` Защита: после ${pity} целевых кейсов без копии следующий подходящий нелегендарный дубликат станет копией цели, что может изменить итоговую редкость (${since}/${pity}).`)}</span>}
    </p>
    <button type="button" className="x2-btn" data-testid="upgrade-target-buy" disabled={disabled || !can} onClick={() => buy(target)}>
      {p.ppHalf < price * 2 ? t(`Save PP · ${p.ppHalf / 2}/${price}`, `Накопите PP · ${p.ppHalf / 2}/${price}`) : t(`Open targeted Sport case · ${price} PP`, `Открыть целевой спорт-кейс · ${price} PP`)}
    </button>
  </section>;
}
