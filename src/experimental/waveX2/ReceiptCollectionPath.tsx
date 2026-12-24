import { usePremiumVisualPilot } from '../premiumVisualPilot/flag';
import { useRef, useState } from 'react';
import { Award } from 'lucide-react';
import { SLOT } from './gearCompare';
import { CollectionItemArt } from './CollectionItemIdentity';
import { OrdinaryKitComparison } from './OrdinaryKitComparison';
import { rarityOutfitFitting } from './AlphaRarityOutfits';
import { styleFitting } from './AlphaOutfitStyles';
import { kitFittingCommitted, kitFittingPreview, type KitFitting } from './kitFitting';
import { archiveIdentityName, archiveModelName, archiveSeriesName } from '../bplus/archiveLabels';
import { archiveModel, archiveTier, type ArchiveCase, type ArchiveProgress, type ModelId } from '../bplus/archive';
import { describeAlphaRarityOutfits,describeAlphaOutfitStyles } from '../bplus/alphaOutfits';
import type { DeltaState } from '../w19/deltaEngine';
import type { T } from './waveX2Model';

export type CollectionReceiptTarget={model:ModelId;keyboard:boolean};

function outfitRows(archive: ArchiveProgress) {
  return [
    ...(archive.outfitPacing===2 ? describeAlphaRarityOutfits(archive).map(row=>({...row,kind:'rarity' as const})) : []),
    ...(archive.outfitStyles===1 ? describeAlphaOutfitStyles(archive).map(row=>({...row,kind:'style' as const})) : []),
  ];
}
type CompletedOutfit = ReturnType<typeof outfitRows>[number];
const outfitKey = (row: CompletedOutfit) => row.tier+':'+row.kind+':'+row.id;
const outfitName = (row: CompletedOutfit,t:T) => row.kind==='rarity' ? archiveIdentityName(t,row.rarity) :
  row.id==='movement' ? t('Movement','Подвижность') : t('Precision','Точность');

/** Read-only recognition for the first receipt that completed these four exact
 * owned clothing identities. Never infer completion from a later inventory or
 * a duplicate receipt, and never create a reward, entitlement or save event. */
export function receiptOutfitCompletions(archive: ArchiveProgress | undefined, receipt: ArchiveCase) {
  if (archive?.equipmentMastery!==1 || !archive.cases.includes(receipt) || !receipt.masteryChest) return [];
  const index=archive.cases.indexOf(receipt), owned=new Set(archive.owned);
  const earned=new Set<ModelId>();
  for (const c of archive.cases.slice(0,index)) for (const d of c.draws)
    if (!d.duplicate && owned.has(d.id)) earned.add(d.id);
  const before=outfitRows({...archive,owned:[...earned],equipped:{}}).filter(row=>row.collected);
  const seen=new Set(before.map(outfitKey));
  for (const d of receipt.draws) if (!d.duplicate && owned.has(d.id)) earned.add(d.id);
  return outfitRows({...archive,owned:[...earned],equipped:{}}).filter(row=>row.collected&&!seen.has(outfitKey(row)));
}

type CompletionProps={state:DeltaState;receipt:ArchiveCase;t:T;ru:boolean;disabled:boolean;confirm?:(fitting:KitFitting)=>Promise<boolean>;reviewInGear?:(id:ModelId)=>void};

/** The same optional, atomic owned-clothing fitting as the wardrobe. Persistent
 * history is a static receipt acknowledgement; no new animation or grant. */
export function ReceiptOutfitFitting(props:CompletionProps) {
  const rows=receiptOutfitCompletions(props.state.archive,props.receipt);
  if(!rows.length)return null;
  return <div className="x2-list" data-testid="wx-receipt-outfit-completions">
    {rows.map(row=><CompletedOutfitCard key={outfitKey(row)+':'+props.receipt.seq} row={row} {...props}/>)}
  </div>;
}
function CompletedOutfitCard({row,state,t,ru,disabled,confirm,reviewInGear}:CompletionProps&{row:CompletedOutfit}) {
  const [request,setRequest]=useState<KitFitting>();
  const [status,setStatus]=useState<'saving'|'reported'|'failed'>();
  const lock=useRef(false);
  const fit=row.kind==='rarity'?rarityOutfitFitting(state,row.id):styleFitting(state,row);
  const worn=row.pieces.every(p=>state.archive?.equipped[p.slot]===p.id);
  const preview=request&&kitFittingPreview(state,request);
  const saved=status==='reported'&&request&&kitFittingCommitted(state,request);
  const waiting=status==='saving'||(status==='reported'&&!!preview&&!saved);
  async function apply(){
    if(!request||!preview||!confirm||disabled||status||lock.current)return;
    lock.current=true;setStatus('saving');
    try{setStatus(await confirm(request)?'reported':'failed');}
    catch{setStatus('failed');}
    finally{lock.current=false;}
  }
  return <section className="x2-inset" data-testid="wx-receipt-outfit-complete" data-outfit={outfitKey(row)}>
    <strong style={{display:'flex',alignItems:'center',gap:6}}><Award size={16} aria-hidden="true"/>
      <span>{t('Outfit completed','Комплект собран')} · 4/4</span></strong>
    <span className="x2-small">{archiveSeriesName(t,row.tier)} · {outfitName(row,t)} · {t('Insignia earned with this case','Знак получен с этим кейсом')}</span>
    <div style={{display:'grid',gridTemplateColumns:'repeat(4,minmax(0,1fr))',justifyItems:'center',gap:4}}>
      {row.pieces.map(p=><span key={p.slot} aria-label={SLOT[ru?'ru':'en'][p.slot]}><CollectionItemArt id={p.id} compact/></span>)}
    </div>
    {worn||saved?<p className="x2-small" role="status">{saved ? t('Outfit saved · racket and grip unchanged','Комплект сохранён · ракетка и обмотка не изменились') : t('Outfit worn','Комплект надет')}</p>:null}
    {!request&&!worn&&fit&&confirm&&<button type="button" className="x2-btn is-small" style={{minHeight:44}} data-testid="wx-receipt-review-outfit"
      disabled={disabled} onClick={()=>{setRequest(fit);setStatus(undefined)}}>{t('Review four-piece fitting','Примерить четыре вещи')}</button>}
    {!confirm&&!worn&&fit&&reviewInGear&&<button type="button" className="x2-btn is-small" style={{minHeight:44}}
      data-testid="wx-receipt-outfit-gear" disabled={disabled}
      onClick={()=>reviewInGear(row.pieces[0].id)}>{t('Open Gear · fit for free','В экипировку · примерка бесплатно')}</button>}
    {request&&!saved&&preview&&<div data-testid="wx-receipt-outfit-preview">
      <OrdinaryKitComparison preview={preview} t={t} ru={ru}/>
      <p className="x2-small">{t('Only the four clothing slots change. Racket and grip stay yours.','Меняются только четыре предмета одежды. Ракетка и обмотка остаются.')}</p>
      <button type="button" className="x2-btn" style={{minHeight:44}} data-testid="wx-receipt-outfit-apply" disabled={disabled||waiting||status==='failed'}
        onClick={()=>void apply()}>{t('Equip clothing','Надеть одежду')}</button>
    </div>}
    {request&&!saved&&!waiting&&(!preview||status==='failed')&&<p role="status">{t('Fitting not confirmed; review your current kit again.','Примерка не подтверждена; проверьте текущий комплект.')}</p>}
    {request&&!waiting&&<button className="x2-btn is-small is-quiet" type="button" style={{minHeight:44}}
      onClick={()=>{setRequest(undefined);setStatus(undefined)}}>{t('Close fitting','Закрыть примерку')}</button>}
  </section>;
}

/** Derive a meaningful reachable collection goal from the current, committed inventory.
 * Never imply that the next chest will drop the target. */
export function receiptCollectionPath(state:DeltaState,receipt:ArchiveCase){
  const archive=state.archive;
  if(archive?.equipmentMastery!==1||!archive.cases.includes(receipt))return;
  const items=receipt.draws.filter(d=>archive.owned.includes(d.id)).map(d=>d.id);
  if(!items.length)return;
  const current=archiveTier(state.cleared);
  const rows=outfitRows(archive).filter(x=>!x.collected&&x.ownedCount>0&&x.tier<=current);
  // Prefer an incomplete recipe the latest item belongs to, then the closest
  // reachable collection. Older series remain inspectable, not promised drops.
  const relates=(x:typeof rows[number])=>x.pieces.some(p=>items.includes(p.id));
  const goal=rows.sort((a,b)=>Number(relates(b))-Number(relates(a))||
    b.ownedCount-a.ownedCount||Number(b.tier===receipt.tier)-Number(a.tier===receipt.tier)||b.tier-a.tier)[0];
  const missing=goal?.pieces.find(p=>!p.owned)?.id;
  return {items,goal,missing,completed:receiptOutfitCompletions(archive,receipt)};
}

export function ReceiptCollectionPath({state,receipt,t,inspect,confirm,ru=false,disabled=false}:{state:DeltaState;receipt:ArchiveCase;t:T;
  inspect:(target:CollectionReceiptTarget)=>void;confirm?:CompletionProps['confirm'];ru?:boolean;disabled?:boolean}){
  const premium=usePremiumVisualPilot();
  const path=receiptCollectionPath(state,receipt);
  if(!path)return null;
  const goal=path.goal;
  const goalName=goal?.kind==='rarity'?archiveIdentityName(t,goal.rarity):
    goal?.id==='movement'?t('Movement','Подвижность'):t('Precision','Точность');
  return <div className={premium ? "x2-list pv-receipt-collection" : "x2-list"} data-testid="wx-receipt-collection-path">
    <ReceiptOutfitFitting state={state} receipt={receipt} t={t} ru={ru} disabled={disabled} confirm={confirm}/>
    {path.items.map(id=><button key={id} type="button" className="x2-btn is-small is-quiet" style={{minHeight:44}} data-testid="wx-receipt-inspect-exact"
      data-model={id} aria-label={premium ? `${t('Inspect in collection','Посмотреть в коллекции')}: ${archiveModelName(t,id,true)}` : undefined} onClick={event=>inspect({model:id,keyboard:event.detail===0})}>
      {t('Inspect in collection','Посмотреть в коллекции')}{!premium ? ' · '+archiveModelName(t,id,true) : path.items.length>1 ? ' · '+t(SLOT.en[archiveModel(id).slot],SLOT.ru[archiveModel(id).slot]) : ''}
      {!premium && state.archive?.equipped[archiveModel(id).slot]===id?' · '+t('Worn','Надето'):''}
    </button>)}
    {!path.completed.length&&goal&&path.missing&&<div className="x2-inset">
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
