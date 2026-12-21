import {useRef,useState} from 'react';
import {archiveIdentityName,archiveModelName,archiveSeriesName} from '../bplus/ArchivePanels';
import {describeAlphaRarityOutfits,type AlphaRarityOutfit} from '../bplus/alphaOutfits';
import {archiveTier,type ArchiveLoadout,type ArchiveTier} from '../bplus/archive';
import type {DeltaState} from '../w19/deltaEngine';
import {createKitFitting,kitFittingCommitted,kitFittingPreview,type KitFitting} from './kitFitting';
import {SLOT} from './gearCompare';
import type {T} from './waveX2Model';

export function rarityOutfitFitting(state:DeltaState,id:AlphaRarityOutfit['id']){
  if(state.archive?.outfitPacing!==1)return;
  const outfit=describeAlphaRarityOutfits(state.archive).find(o=>o.id===id);
  if(!outfit?.collected||outfit.fullyWorn||outfit.tier>archiveTier(state.cleared))return;
  const changes:ArchiveLoadout={};
  for(const piece of outfit.pieces)if(!piece.worn)changes[piece.slot]=piece.id;
  return createKitFitting(state,changes,'ordinary-collection');
}

export function AlphaRarityOutfits({state,tier,t,ru,disabled,confirm}:{
  state:DeltaState;tier:ArchiveTier;t:T;ru:boolean;disabled:boolean;confirm?:(fitting:KitFitting)=>Promise<boolean>;
}) {
  const [request,setRequest]=useState<{outfit:AlphaRarityOutfit;fit:KitFitting}>();
  const [phase,setPhase]=useState<'saving'|'done'|'failed'>();
  const busy=useRef(false);
  if(state.archive?.outfitPacing!==1)return null;
  const rows=describeAlphaRarityOutfits(state.archive).filter(x=>x.tier===tier);
  if(!rows.length)return null;
  const preview=request&&kitFittingPreview(state,request.fit);
  const saved=phase==='done'&&request&&kitFittingCommitted(state,request.fit);
  const waiting=phase==='saving'||(phase==='done'&&!!preview&&!saved);
  async function equip(){
    if(!request||!confirm||!preview||disabled||busy.current||phase)return;
    busy.current=true;setPhase('saving');
    try{setPhase(await confirm(request.fit)?'done':'failed');}
    catch{setPhase('failed');}
    finally{busy.current=false;}
  }
  return <section className="x2-list" data-testid="alpha-rarity-outfits" aria-label={t('Outfits by rarity','Комплекты по редкости')}>
    <strong>{t('Outfits by rarity','Комплекты по редкости')} · {archiveSeriesName(t,tier)}</strong>
    <p className="x2-small">{t('Collect four clothes of one rarity. Merge level does not matter. Racket and grip are separate.',
      'Соберите четыре вещи одной редкости. Уровень Merge не важен. Ракетка и обмотка отдельно.')}</p>
    {rows.map(row=>{
      const label=archiveIdentityName(t,row.rarity), offer=!disabled&&confirm&&rarityOutfitFitting(state,row.id);
      return <details className="x2-inset" key={row.id} data-testid={`alpha-rarity-${row.rarity}`}>
        <summary style={{minHeight:44}}><strong>{label}</strong>{' · '}
          {t(`${row.ownedCount}/4 collected`,`Собрано ${row.ownedCount}/4`)}
          {row.collected&&<span data-testid={`alpha-rarity-badge-${row.rarity}`}> · {t('Insignia earned','Знак получен')}</span>}
        </summary>
        <p className="x2-small">{t(`${row.wornCount}/4 worn · Collection recognition only; sporting style effects are listed below.`,
          `Надето ${row.wornCount}/4 · Это знак коллекции; игровые бонусы стилей показаны ниже.`)}</p>
        <ul className="x2-small">{row.pieces.map(x=><li key={x.slot}>{SLOT[ru?'ru':'en'][x.slot]} · {archiveModelName(t,x.id,true)} ·{' '}
          {x.worn?t('Worn','Надето'):x.owned?t('Owned','Есть'):t('Missing','Нет')}</li>)}</ul>
        {!request&&offer&&<button type="button" className="x2-btn is-small" style={{minHeight:44}}
          data-testid={`alpha-rarity-fit-${row.rarity}`} onClick={()=>{setPhase(undefined);setRequest({outfit:row,fit:offer});}}>
          {t('Review clothing only','Примерить только одежду')}</button>}
      </details>;
    })}
    {request&&!saved&&preview&&<div className="x2-inset" data-testid="alpha-rarity-preview">
      <strong>{archiveIdentityName(t,request.outfit.rarity)}</strong>
      <ul className="x2-small">{Object.values(request.fit.changes).map(id=><li key={id}>{archiveModelName(t,id,true)}</li>)}</ul>
      <button type="button" className="x2-btn" style={{minHeight:44}} disabled={disabled||waiting||phase==='failed'}
        onClick={()=>void equip()}>{t('Equip clothes','Надеть одежду')}</button>
    </div>}
    {saved&&<p role="status">{t('Clothes saved; racket and grip unchanged.','Одежда сохранена; ракетка и обмотка не изменились.')}</p>}
    {request&&!saved&&!waiting&&(!preview||phase==='failed')&&<p role="status">
      {t('This fitting is no longer current.','Примерка больше не актуальна.')}</p>}
    {request&&!waiting&&<button type="button" className="x2-btn is-small is-quiet" style={{minHeight:44}}
      onClick={()=>{setRequest(undefined);setPhase(undefined);}}>{t('Close fitting','Закрыть примерку')}</button>}
  </section>;
}
