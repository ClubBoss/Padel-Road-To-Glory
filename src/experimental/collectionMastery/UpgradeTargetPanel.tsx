import { claimedMasteryCopies } from '../bplus/manualMerge';
import { ManualMergeMeter } from '../waveX2/ManualMergePresentation';
import { useRef, useState } from 'react';
import './upgradeTarget.css';
import { racketRoleOf, ARCHIVE_SLOTS, archiveModel, archivePrice, archivePurchaseAllowed, archiveTier, upgradeTargetEligible, upgradeTargetState, UPGRADE_PITY, type ArchiveCase, type ModelId } from '../bplus/archive';
import { archiveModelName, displayMasteryRate } from '../bplus/archiveLabels';
import { EQUIPMENT_MASTERY_THRESHOLDS, MASTERY_ROMAN, masteryCopies, masteryLevel, masteryItemRate } from '../bplus/equipmentMastery';
import type { DeltaState } from '../w19/deltaEngine';
import { compareToEquipped, ordinaryKitBonus, gearValue, gearDeltaText, SLOT } from '../waveX2/gearCompare';
import { type MouseEvent } from 'react';
import { AdjacentRarityLine, CollectionItemArt } from '../waveX2/CollectionItemIdentity';
import { KitIcon } from '../waveX2/PlaytestKit';
import { nextLevelGain, drawOdds } from './rules';
import type { T } from '../waveX2/waveX2Model';
import { careerWorldPage } from '../careerWorld/flag';
import { ItemPick } from '../careerWorld/ItemPick';
import { GearSlotPicker } from '../waveX2/GearSlotPicker';

const GRADE_ORDER = { legendary: 0, epic: 1, rare: 2, common: 3 } as const;

/** An exact model picked below the action must return to the newly selected card. */
export function selectUpgradeTargetModel(id:ModelId,select:(id:ModelId)=>void,anchor?:()=>HTMLElement|null) {
  select(id);
  if(anchor) requestAnimationFrame(()=>{
    const identity=anchor();
    identity?.scrollIntoView({block:'center',behavior:'instant'});
    identity?.focus({preventScroll:true});
  });
}

/** Collection Mastery TEST: choose one owned item (worn or not) to upgrade through bought Sport cases. */
export function UpgradeTargetPanel({ state, openedCases, t, disabled, buy, picked: selected, onPick, reviewFit, ru=false, courtNoir=false }: {
  state: DeltaState; openedCases?: readonly ArchiveCase[]; t: T; disabled: boolean; buy: (id: ModelId) => void;
  picked?:ModelId; onPick?:(id:ModelId)=>void;
  reviewFit?:(id:ModelId,opener:HTMLButtonElement)=>void; ru?:boolean; courtNoir?:boolean;
}) {
  const [localPicked, setPicked] = useState<ModelId>();
  const targetIdentityRef=useRef<HTMLDivElement>(null);
  const picked = onPick ? selected : localPicked;
  const p = state.archive;
  if (!p?.upgradeTargetV1) return null;
  const open = archiveTier(state.cleared), copies = claimedMasteryCopies(p), active = upgradeTargetState(p);
  const worn = new Set(Object.values(p.equipped));
  const eligible = p.owned.filter(id => archiveModel(id).tier <= open && upgradeTargetEligible(p, id, archiveModel(id).tier))
    .sort((a, b) => Number(worn.has(b)) - Number(worn.has(a)) || GRADE_ORDER[archiveModel(a).grade] - GRADE_ORDER[archiveModel(b).grade] || archiveModel(b).tier - archiveModel(a).tier);
  // Default suggestion: the item whose next level adds the most, worn items first.
  const gainOf = (id: ModelId) => (nextLevelGain(id, copies.get(id) ?? 0, p,copies) ?? []).reduce((n, [, v]) => n + v, 0) * (worn.has(id) ? 1 : .5);
  const suggested = eligible.map(id=>({id,gain:gainOf(id)})).sort((a,b)=>b.gain-a.gain)[0]?.id;
  const target = active?.target ?? (picked && eligible.includes(picked) ? picked : suggested);
  if (!target) return null;
  const visibleCopies = p.manualMergeV1 ? copies : openedCases && openedCases !== p.cases ? masteryCopies(openedCases) : copies;
  const model = archiveModel(target), c = visibleCopies.get(target) ?? 0, level = masteryLevel(c);
  const eligibleSlots=ARCHIVE_SLOTS.filter(slot=>eligible.some(id=>archiveModel(id).slot===slot));
  const slotChoices=eligible.filter(id=>archiveModel(id).slot===model.slot);
  const chooseSlot=(slot:typeof model.slot)=>{
    if(disabled||active||slot===model.slot)return;
    const choices=eligible.filter(id=>archiveModel(id).slot===slot);
    // Keep the model picker in view until the player chooses among multiple models.
    if(choices[0]) selectUpgradeTargetModel(choices[0],onPick??setPicked,courtNoir&&!ru&&choices.length===1?()=>targetIdentityRef.current:undefined);
  };
  const comparison=compareToEquipped(p.equipped,target,p);
  const differentRole = Boolean(racketRoleOf(target) && p.equipped.racket && racketRoleOf(p.equipped.racket) && racketRoleOf(p.equipped.racket)!==racketRoleOf(target));
  const before=ordinaryKitBonus(p,p.equipped),after=ordinaryKitBonus(p,{...p.equipped,[model.slot]:target});
  const openFit=(event:MouseEvent<HTMLButtonElement>)=>reviewFit?.(target,event.currentTarget);
  const next = level < 5 ? (EQUIPMENT_MASTERY_THRESHOLDS as readonly number[])[level]! : undefined;
  const request = { kind: 'sport' as const, upgradeTarget: target };
  const price = archivePrice(model.tier, request), can = archivePurchaseAllowed(state, model.tier, request, p.revision);
  const pity = p.upgradeTargetV1 === 2 ? UPGRADE_PITY[model.grade] : undefined, since = active?.target === target ? active.sinceCopy : 0;
  const world = careerWorldPage(), roman = (id: ModelId) => t(`Level ${masteryLevel(visibleCopies.get(id) ?? 0)}`, MASTERY_ROMAN[masteryLevel(visibleCopies.get(id) ?? 0) - 1]!);
  const rule = <p className="x2-small" style={{ margin: 0 }}>
      {t(`In a targeted Sport case, an unprotected non-Legendary duplicate of the same rarity (${model.grade}) becomes a copy of this item. New items and Legendary draws stay as they are.`,
        `В целевом спорт-кейсе незащищённый нелегендарный дубликат той же редкости становится копией этой вещи. Новые вещи и легендарные выпадения не меняются.`)}
      {pity && <span data-testid="upgrade-target-pity">{t(` Protection: after ${pity} targeted cases without a copy, the next eligible non-Legendary duplicate becomes a target copy, which may change its effective rarity (${since}/${pity}).`,
        ` Защита: после ${pity} целевых кейсов без копии следующий подходящий нелегендарный дубликат станет копией цели, что может изменить итоговую редкость (${since}/${pity}).`)}</span>}
    </p>;
  const gain = (() => { const g = nextLevelGain(target, c, p,visibleCopies); return g && <p className="x2-small" style={{ margin: 0 }} data-testid="upgrade-target-gain">
      <strong>{t('Next level', 'Следующий уровень')}</strong>: {g.length ? g.map(([axis, v]) => `${v>0?'+':''}${v.toFixed(2)} ${t(axis[0], axis[1])}`).join(' · ') : t('No rounded stat change in this kit','В этом комплекте характеристики после округления не изменятся')} {t('in ordinary Live', 'в обычном Live')}</p>; })();
  const rulesDetails = <details className="x2-small" data-testid="upgrade-target-rules"><summary style={{ minHeight: 44, display: 'flex', alignItems: 'center' }}>{courtNoir ? 'Odds & upgrade details' : t('How copies arrive', 'Как приходят копии')}</summary>
      {courtNoir && gain}
      <ul style={{ margin: 0, paddingLeft: 18, display: 'grid', gap: 2 }}>
        <li>{t(`Natural Tier ${model.tier} roll: ${drawOdds(model.tier)}.`, `Базовый бросок тира ${model.tier}: ${drawOdds(model.tier, true)}.`)}</li>
        <li>{t('A new item always stays new: discovery and the Legendary guarantee come first.', 'Новая вещь всегда остаётся новой: открытия и гарантия легендарки важнее.')}</li>
        <li>{t('Only a duplicate can turn into a copy of the target; copies you already have are never used up.', 'Копией цели может стать только дубликат; уже полученные копии не тратятся.')}</li>
        <li>{p.manualMergeV1?'Target lock ends when enough copies arrive; claiming does not affect protection.':t('The target stays locked until it gains a level; changing what you wear does not affect it.', 'Цель закреплена до следующего уровня; смена экипировки на неё не влияет.')}</li>
        <li>{courtNoir ? 'Level 5 is the maximum item level.' : t(`Item level 5 is the cap: +${displayMasteryRate(masteryItemRate(p,target,10))}% to the item’s own bonuses.`, `Уровень V — предел: +${displayMasteryRate(masteryItemRate(p,target,10),true)}% к бонусам вещи.`)}</li>
      </ul>{world && <><AdjacentRarityLine archive={p} id={target} copies={c} t={t} />{rule}</>}</details>;
  const targetIdentity = courtNoir ? <div className="cn-gear-feature" data-testid="cn-target-identity" data-grade={model.grade} ref={targetIdentityRef} tabIndex={-1}><CollectionItemArt id={target} compact/><div><div className="cn-target-meta-pills"><i className="cn-rarity-pill" data-grade={model.grade}>{model.grade}</i><i className="cn-tier-pill">Tier {model.tier}</i><i className={`cn-state-pill ${worn.has(target)?'is-worn':'is-spare'}`}>{worn.has(target)?'Worn':'Owned spare'}</i></div><strong>{archiveModelName(t,target,true).replace(/ · [^·]+ · [^·]+$/, '')}</strong></div></div> : <>    <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
      <span style={{ width: 44, height: 44, display: 'grid', placeItems: 'center', flex: 'none' }} data-testid="upgrade-target-art"><KitIcon slot={model.slot} id={target} /></span>
      <p className="x2-eyebrow" style={{ margin: 0 }}>{t('Upgrade target', 'Цель улучшения')}</p>
    </div> </>;
  const picker = active ? <p style={{ margin: 0 }} data-testid="upgrade-target-locked" className={courtNoir ? 'cn-target-lock-pill' : undefined}>
      {!courtNoir && <><strong>{archiveModelName(t, target, true)}</strong>{worn.has(target) ? t(' · worn', ' · надета') : t(' · in the collection', ' · в коллекции')}<br /></>}<small className="x2-small">{courtNoir ? (p.manualMergeV1?'Locked until enough copies arrive':`Locked until Level ${Math.min(level+1,5)}`) : t('Locked until it reaches the next item level.', 'Закреплена, пока не получит следующий уровень.')}</small></p>
      : courtNoir ? <div className="cn-target-picks" data-testid="cn-owned-targets">
        {eligibleSlots.length>1&&<><small>Choose an owned slot</small><GearSlotPicker slots={eligibleSlots} picked={model.slot} testId="cn-upgrade-slots" itemPrefix="cn-upgrade-slot" onPick={chooseSlot} disabled={disabled}/></>}
        {slotChoices.length>1&&<><small>{SLOT.en[model.slot]} · {slotChoices.length} eligible models</small><ItemPick label={`Owned ${SLOT.en[model.slot]} upgrade choices`} testId="cn-change-target" picked={target} disabled={disabled} onPick={id=>selectUpgradeTargetModel(id,onPick??setPicked,()=>targetIdentityRef.current)} t={t} compact showStatus
          items={slotChoices.map(id=>({id,note:`${worn.has(id)?'Worn':'Owned'} · ${roman(id)}`}))}/></>}
        </div>
        : world ? <ItemPick label="Item to upgrade" testId="upgrade-target-pick" picked={target} disabled={disabled} onPick={onPick ?? setPicked} t={t}
          items={eligible.map(id => ({ id, note: `${worn.has(id) ? 'Worn' : 'Spare'} · ${roman(id)}` }))} />
      : <label className="x2-small collection-upgrade-target-picker">{t('Choose an owned item, worn or not', 'Выберите свою вещь, надетую или нет')}
        <select value={target} disabled={disabled} onChange={e => (onPick??setPicked)(e.target.value as ModelId)} data-testid="upgrade-target-select">
          {eligible.map(id => <option key={id} value={id}>{id === suggested ? '★ ' : ''}{archiveModelName(t, id, true)} · {roman(id)}{worn.has(id) ? t(' · worn', ' · надета') : ''}</option>)}
        </select></label>;
  const fullFit = <>
      <strong>{comparison.current ? t('Your current kit → if fitted','Надето → после примерки') : t('Starter kit → if fitted','Стартовый комплект → после примерки')}</strong>
      <p style={{margin:'4px 0'}}>{gearDeltaText(comparison,ru)}</p>
      <span>{t('Ordinary Live · total gear bonuses','Обычный Live · суммарные бонусы экипировки')}: {(['power','agility','control'] as const).map(axis=>`${gearValue(before[axis])} → ${gearValue(after[axis])}`).join(' / ')}</span>
      {(comparison.verdict==='starter'||comparison.verdict==='upgrade') && <p style={{margin:'4px 0'}}>{t('Already owned. Get this sporting benefit by fitting it for free, before spending PP on copies.','Предмет уже ваш. Получите этот спортивный бонус бесплатно при примерке, прежде чем тратить PP на Merge.')}</p>}
      {differentRole && <p style={{margin:'4px 0'}}>{t('Different racket shape. Choose the Power / Control trade-off you prefer. Only exact copies upgrade this item.','Другая форма ракетки. Выберите подходящее соотношение силы и контроля. Только точные копии идут в её Merge.')}</p>}
    </>;
  const fitButton = reviewFit && !state.draft && !state.tour?.active && <button className="x2-btn" type="button" style={{minHeight:44,width:'100%'}}
        data-testid="upgrade-target-fit" disabled={disabled} onClick={openFit}>{t('Review fitting · 0 PP','Примерить · 0 PP')}</button>;
  const outlook = !worn.has(target) && <div className="x2-small" data-testid="upgrade-target-outlook" data-verdict={comparison.verdict}>
    {courtNoir&&!ru ? <>
      <strong className={`cn-outlook-verdict is-${comparison.verdict}`}>{comparison.verdict==='starter'||comparison.verdict==='upgrade'?'Better than worn · equip for free':differentRole?'Power / Control trade-off':comparison.verdict==='weaker'?'Weaker than worn · compare before fitting':'Compare your worn kit'}</strong>
      {fitButton}
      <details className="cn-library-more" data-testid="cn-target-fit-details"><summary>Exact kit comparison</summary>{fullFit}</details>
    </> : <>{fullFit}{fitButton}</>}
  </div>;
  const progress = p.manualMergeV1 ? <><ManualMergeMeter archive={p} id={target} visibleCases={openedCases??p.cases}/><small>Claim upgrades in Collection when ready.</small></> : <p className="x2-small" style={{ margin: 0 }} data-testid="upgrade-target-progress">
      {courtNoir && !ru ? (next === undefined ? 'Maximum level' : <span className="cn-copy-progress-line"><b>Level {level} → {Math.min(level+1,5)}</b><span><strong>{c}/{next} exact copies</strong></span></span>) : t(`Item level ${level} · +${displayMasteryRate(masteryItemRate(p,target,c),ru)}% to its bonuses`, `Уровень ${MASTERY_ROMAN[level - 1]} · +${displayMasteryRate(masteryItemRate(p,target,c),ru)}% к бонусам`)}
      {!courtNoir && next !== undefined && <> · {t(`level ${level+1} at ${next} ${next === 1 ? 'copy' : 'copies'} (${c}/${next})`, `уровень ${(MASTERY_ROMAN as readonly string[])[level]} — копий ${c} из ${next}`)}</>}
      {next !== undefined && <progress value={c} max={next} aria-label={t('Copies toward next level', 'Копии до следующего уровня')} style={{ display: 'block', width: '100%' }} />}
    </p>;
  const caseHint = world ? <p className="x2-small" style={{ margin: 0 }}>{courtNoir?(p.manualMergeV1?'Exact copies are saved. Targeted case · copy not guaranteed.':'Copies level up automatically. Targeted case · copy not guaranteed.'):'A case opened for this item turns duplicates of the same rarity into its copies.'}</p> : rule;
  const purchase = <button type="button" className="x2-btn" data-testid="upgrade-target-buy" disabled={disabled || !can} onClick={() => buy(target)}>
      {courtNoir && p.ppHalf < price*2 ? `Need ${price-p.ppHalf/2} PP · ${p.ppHalf/2}/${price}` : p.ppHalf < price * 2 ? t(`Save PP · ${p.ppHalf / 2}/${price}`, `Накопите PP · ${p.ppHalf / 2}/${price}`) : t(`Open targeted Sport case · ${price} PP`, `Открыть целевой спорт-кейс · ${price} PP`)}
    </button>;
  return <section className="x2-card collection-upgrade-target" data-testid="upgrade-target" data-target={target} data-level={level}>
    {targetIdentity}
    {courtNoir&&!ru ? <>
      {progress}
      {active&&picker}
      {outlook}
      {caseHint}
      {purchase}
      {!active&&picker}
      {rulesDetails}
    </> : <>
      {picker}
      {outlook}
      {progress}
      {!courtNoir&&gain}
      {!world&&<AdjacentRarityLine archive={p} id={target} copies={c} t={t}/>}
      {!courtNoir&&rulesDetails}
      {caseHint}
      {purchase}
      {courtNoir&&rulesDetails}
    </>}
  </section>;
}
