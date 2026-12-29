import { useState } from 'react';
import { ARCHIVE_GRADES, ARCHIVE_SLOTS, archiveModel, archivePrice, archivePurchaseAllowed, duplicateFocusEligible, duplicateFocusProgress, DUPLICATE_FOCUS_CASES, type ModelId } from './archive';
import { archiveModelName } from './archiveLabels';
import { masteryCopies, masteryLevel } from './equipmentMastery';
import type { DeltaState } from '../w19/deltaEngine';
import type { T } from '../waveX2/waveX2Model';

const SLOT_NAMES = {
  racket: ['Racket', 'Ракетка'], shoes: ['Shoes', 'Кроссовки'], jersey: ['Jersey', 'Футболка'],
  shorts: ['Shorts', 'Шорты'], overgrip: ['Overgrip', 'Обмотка'], wristband: ['Wristband', 'Напульсник'],
} as const;

/** Presentation only: the eligible items grouped by slot, worn item first, then highest tier and rarity. */
export function focusChoiceGroups(state: DeltaState, eligible: readonly ModelId[]) {
  const worn = new Set(Object.values(state.archive?.equipped ?? {}));
  return ARCHIVE_SLOTS.map(slot => ({ slot, items: eligible.filter(id => archiveModel(id).slot === slot)
    .sort((a, b) => Number(worn.has(b)) - Number(worn.has(a)) || archiveModel(b).tier - archiveModel(a).tier ||
      ARCHIVE_GRADES.indexOf(archiveModel(b).grade) - ARCHIVE_GRADES.indexOf(archiveModel(a).grade)) }))
    .filter(group => group.items.length > 0);
}

export function DuplicateFocusPanel({state,t,disabled,buy}:{state:DeltaState;t:T;disabled:boolean;buy:(id:ModelId)=>void}){
  const [selected,setSelected]=useState<ModelId>();
  const p=state.archive;
  if(p?.duplicateFocusV1!==1 || state.cleared!==4)return null;
  const active=duplicateFocusProgress(p);
  const eligible=p.owned.filter(id=>duplicateFocusEligible(p,id,archiveModel(id).tier));
  const target=active?.target??(selected&&eligible.includes(selected)?selected:undefined);
  const copies=masteryCopies(p.cases);
  const tier=target?archiveModel(target).tier:undefined;
  const request=target?{kind:'sport' as const,mergeTarget:target}:undefined;
  const price=tier&&request?archivePrice(tier,request):undefined;
  const count=active?.cases??0;
  return <section className="padel-panel rounded-xl p-3" data-testid="duplicate-focus">
    <h3>{t('Focus a favorite item','Цель: любимая вещь')}</h3>
    {p.equipmentJourneyV1===1 && <p className="x2-small" data-testid="equipment-journey-choices">
      {t('Earned Cash commissions missing non-Legendary models in Collection. Earned PP opens cases and can focus an owned item. A commission is not a case or a copy.',
        'За заработанные деньги можно заказать недостающие нелегендарные модели в Коллекции. За заработанные PP открывайте кейсы и выбирайте цель для уже полученной вещи. Заказ — не кейс и не копия.')}
    </p>}
    <p>{t('Choose an owned item below item Level 3. Starting with the third focused Sport case, an otherwise ordinary duplicate can become a copy of that item. New items and existing guarantees keep priority. Natural copies still work at every level.', 'Выберите свою вещь ниже уровня III. Начиная с третьего целевого спортивного кейса, обычный дубликат может стать копией этой вещи. Новые вещи и прежние гарантии важнее. Естественные копии работают на всех уровнях.')}</p>
    {active?<p>{t('Locked until an exact copy drops: ','Цель закреплена до получения копии: ')}<strong>{archiveModelName(t,active.target,true)}</strong></p>:
      <label>{t('Choose item','Выберите вещь')} <select className="block w-full max-w-full" aria-label={t('Choose focus item','Выберите целевую вещь')} value={target??''} disabled={disabled}
        onChange={e=>setSelected(e.target.value as ModelId)}>
        <option value="">{t('Select owned item','Выберите полученную вещь')}</option>
        {focusChoiceGroups(state,eligible).map(group=><optgroup key={group.slot} label={t(SLOT_NAMES[group.slot][0],SLOT_NAMES[group.slot][1])}>
          {group.items.map(id=><option value={id} key={id}>{archiveModelName(t,id,true)} · {t('Level','Уровень')} {['I','II','III'][masteryLevel(copies.get(id)??0)-1]}{Object.values(p.equipped).includes(id)?' · '+t('worn','надета'):''}</option>)}
        </optgroup>)}
      </select></label>}
    {target&&<p role="status">{t('Focused cases: ','Целевые кейсы: ')}{count}/{DUPLICATE_FOCUS_CASES} · {t('Exact duplicate copies: ','Точные копии: ')}{copies.get(target)??0}/3. {count>=DUPLICATE_FOCUS_CASES?t('Waiting for an eligible duplicate.','Ожидается подходящий дубликат.'):null}</p>}
    <button type="button" className="x2-btn min-h-11" disabled={disabled||!request||!tier||!archivePurchaseAllowed(state,tier,request,p.revision)} onClick={()=>target&&buy(target)}>
      {price?(p.ppHalf<price*2?t(`Save PP · ${p.ppHalf/2}/${price}`,`Накопите PP · ${p.ppHalf/2}/${price}`):t(`Open focused Sport case · ${price} earned PP`,`Открыть целевой кейс · ${price} заработанных PP`)):t('Choose a focus item first','Сначала выберите вещь')}
    </button>
    <small>{t('Normal cases remain available. Other cases do not add focused progress. There is no extra payment or reward.','Обычные кейсы доступны. Другие кейсы не продвигают цель. Дополнительной оплаты или награды нет.')}</small>
  </section>;
}
