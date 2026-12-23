import { usePremiumVisualPilot } from '../premiumVisualPilot/flag';
import { SLOT } from './gearCompare';
import { archiveIdentityName, archiveModelName, archiveSeriesName } from '../bplus/ArchivePanels';
import { archiveModel, archiveTier, type ArchiveCase, type ModelId } from '../bplus/archive';
import { describeAlphaRarityOutfits,describeAlphaOutfitStyles } from '../bplus/alphaOutfits';
import type { DeltaState } from '../w19/deltaEngine';
import type { T } from './waveX2Model';

export type CollectionReceiptTarget={model:ModelId;keyboard:boolean};

/** Derive a meaningful reachable collection goal from the current, committed inventory.
 * Never imply that the next chest will drop the target. */
export function receiptCollectionPath(state:DeltaState,receipt:ArchiveCase){
  const archive=state.archive;
  if(archive?.equipmentMastery!==1||!archive.cases.includes(receipt))return;
  const items=receipt.draws.filter(d=>archive.owned.includes(d.id)).map(d=>d.id);
  if(!items.length)return;
  const current=archiveTier(state.cleared);
  const rows=[
    ...(archive.outfitPacing===2?describeAlphaRarityOutfits(archive).map(x=>({...x,kind:'rarity' as const})):[]),
    ...(archive.outfitStyles===1?describeAlphaOutfitStyles(archive).map(x=>({...x,kind:'style' as const})):[]),
  ].filter(x=>!x.collected&&x.ownedCount>0&&x.tier<=current);
  // Prefer an incomplete recipe the latest item belongs to, then the closest
  // reachable collection. Older series remain inspectable, not promised drops.
  const relates=(x:typeof rows[number])=>x.pieces.some(p=>items.includes(p.id));
  const goal=rows.sort((a,b)=>Number(relates(b))-Number(relates(a))||
    b.ownedCount-a.ownedCount||Number(b.tier===receipt.tier)-Number(a.tier===receipt.tier)||b.tier-a.tier)[0];
  const missing=goal?.pieces.find(p=>!p.owned)?.id;
  return {items,goal,missing};
}

export function ReceiptCollectionPath({state,receipt,t,inspect}:{state:DeltaState;receipt:ArchiveCase;t:T;
  inspect:(target:CollectionReceiptTarget)=>void}){
  const premium=usePremiumVisualPilot();
  const path=receiptCollectionPath(state,receipt);
  if(!path)return null;
  const goal=path.goal;
  const goalName=goal?.kind==='rarity'?archiveIdentityName(t,goal.rarity):
    goal?.id==='movement'?t('Movement','Подвижность'):t('Precision','Точность');
  return <div className={premium ? "x2-list pv-receipt-collection" : "x2-list"} data-testid="wx-receipt-collection-path">
    {path.items.map(id=><button key={id} type="button" className="x2-btn is-small is-quiet" style={{minHeight:44}} data-testid="wx-receipt-inspect-exact"
      data-model={id} aria-label={premium ? `${t('Inspect in collection','Посмотреть в коллекции')}: ${archiveModelName(t,id,true)}` : undefined} onClick={event=>inspect({model:id,keyboard:event.detail===0})}>
      {t('Inspect in collection','Посмотреть в коллекции')}{!premium ? ' · '+archiveModelName(t,id,true) : path.items.length>1 ? ' · '+t(SLOT.en[archiveModel(id).slot],SLOT.ru[archiveModel(id).slot]) : ''}
      {!premium && state.archive?.equipped[archiveModel(id).slot]===id?' · '+t('Worn','Надето'):''}
    </button>)}
    {goal&&path.missing&&<div className="x2-inset">
      <strong>{t('Next collection goal','Следующая цель коллекции')} · {archiveSeriesName(t,goal.tier)} · {goalName}</strong>
      {premium ? <div className="pv-receipt-goal-status">
        <span>{t(`${goal.ownedCount}/4 collected`,`Собрано ${goal.ownedCount}/4`)}</span>
        <progress value={goal.ownedCount} max={4} aria-label={t('Collection progress','Прогресс коллекции')} />
        <small>{t('Missing:', 'Не хватает:')} {goal.pieces.filter(p=>!p.owned).map(p=>t(SLOT.en[p.slot],SLOT.ru[p.slot])).join(' · ')}</small>
      </div> : <p className="x2-small">{t(`${goal.ownedCount}/4 collected · still missing`,`Собрано ${goal.ownedCount}/4 · не хватает`)}: {goal.pieces.filter(p=>!p.owned).map(p=>archiveModelName(t,p.id,true)).join(' · ')}</p>}
      <button type="button" className="x2-btn is-small is-quiet" style={{minHeight:44}} data-testid="wx-receipt-next-collection" data-model={path.missing}
        onClick={event=>inspect({model:path.missing!,keyboard:event.detail===0})}>{t('Review missing item','Посмотреть недостающий предмет')}</button>
      <p className="x2-small">{t('A case does not guarantee this item.','Кейс не гарантирует этот предмет.')}</p>
    </div>}
  </div>;
}
