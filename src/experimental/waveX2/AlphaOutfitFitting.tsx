import { OrdinaryKitComparison } from './OrdinaryKitComparison';
import { Award, Check } from 'lucide-react';
import { useRef, useState } from 'react';
import { archiveModel, archiveTier, type ArchiveLoadout, type ArchiveTier } from '../bplus/archive';
import { archiveModelName, archiveSeriesName } from '../bplus/archiveLabels';
import { describeAlphaOutfits } from '../bplus/alphaOutfits';
import { OutfitSlotsVisualRow } from '../rewardExperience/OutfitVisualCards';
import type { DeltaState } from '../w19/deltaEngine';
import { SLOT } from './gearCompare';
import { createKitFitting, kitFittingCommitted, kitFittingPreview, type KitFitting } from './kitFitting';
import type { T } from './waveX2Model';

// Existing atomic fitting action, never a reward, a purchase, or a sport multiplier.
export function outfitReview(state: DeltaState, outfit: ReturnType<typeof describeAlphaOutfits>[number]) {
  if (!outfit.collected || outfit.fullyWorn || outfit.tier > archiveTier(state.cleared)) return;
  const changes: ArchiveLoadout = {};
  for (const piece of outfit.slots) {
    const id = piece.wornId ?? piece.ownedIds.at(-1);
    if (!id || archiveModel(id)?.slot !== piece.slot) return;
    if (id !== state.archive?.equipped[piece.slot]) changes[piece.slot] = id;
  }
  return createKitFitting(state, changes, 'ordinary-collection');
}

export function AlphaOutfitFitting({state,tier,ru,t,disabled,confirm}: {
  state:DeltaState; tier:ArchiveTier; ru:boolean; t:T; disabled:boolean;
  confirm?: (fitting:KitFitting)=>Promise<boolean>;
}) {
  const [request,setRequest]=useState<KitFitting>();
  const [status,setStatus]=useState<'saving'|'reported'|'failed'>();
  const busy=useRef(false);
  const outfit=describeAlphaOutfits(state.archive).find(row=>row.tier===tier);
  if (!outfit) return null;
  const lang=ru?'ru':'en', caseName=archiveSeriesName(t,tier);
  const offered=!disabled && confirm && outfitReview(state,outfit);
  const checked=request && kitFittingPreview(state,request);
  const saved=status==='reported' && request && kitFittingCommitted(state,request);
  const waiting=status==='saving'||(status==='reported'&&!!checked&&!saved);
  async function apply() {
    if (!request||!checked||!confirm||disabled||busy.current||status) return;
    busy.current=true;
    setStatus('saving');
    try { setStatus(await confirm(request)?'reported':'failed'); }
    catch { setStatus('failed'); }
    finally { busy.current=false; }
  }
  return <section className="x2-list rx-outfit-card" data-testid="alpha-outfit" aria-label={t('Four-piece outfit','Комплект из четырёх вещей')}>
    <header className="rx-outfit-header">
      <div>
        <strong>{caseName} · {t('Four-piece outfit','Комплект из четырёх вещей')}</strong>
        <p className="x2-small">
          {t(`Collected ${outfit.ownedCount}/4 · Worn ${outfit.wornCount}/4`,
            `Собрано ${outfit.ownedCount}/4 · Надето ${outfit.wornCount}/4`)}
        </p>
      </div>
      {outfit.fullyWorn ? <span className="rx-style-status-pill is-active"><Check size={11} aria-hidden="true" />{t('Worn','Надето')}</span>
        : outfit.collected ? <span className="rx-style-status-pill is-earned"><Award size={11} aria-hidden="true" />{t('Complete','Собрано')}</span> : null}
    </header>
    <OutfitSlotsVisualRow outfit={outfit} ru={ru} />
    {outfit.collected && <p className="x2-small" data-testid="alpha-outfit-badge">
      {t('Collection badge earned · no currency or extra stat bonus','Знак коллекционера получен · без валюты и бонуса к характеристикам')}
    </p>}
    <p className="x2-small">{t('Racket and grip stay independent. Mixed outfits are allowed.',
      'Ракетка и обмотка не меняются. Вещи из разных серий можно сочетать.')}</p>
    {!outfit.collected && <ul className="x2-small">{outfit.slots.filter(x=>!x.ownedIds.length).map(x=><li key={x.slot}>
      {t('Missing','Не хватает')}: {SLOT[lang][x.slot]}</li>)}</ul>}
    {!request && offered && <button type="button" className="x2-btn is-small" style={{minHeight:44}}
      data-testid="alpha-outfit-review" onClick={()=>{setStatus(undefined);setRequest(offered);}}>
      {t('Review outfit','Примерить комплект')}
    </button>}
    {request && !saved && checked && <div className="x2-list" data-testid="alpha-outfit-preview" role="region"
      aria-label={t('Clothing changes only','Меняется только одежда')}>
      <OrdinaryKitComparison preview={checked} ru={ru} t={t} />
      <ul className="x2-small">{outfit.slots.map(({slot})=><li key={slot}>
        {SLOT[lang][slot]} · {archiveModelName(t,checked.after[slot]!,true)}</li>)}</ul>
      <button type="button" className="x2-btn" style={{minHeight:44}} data-testid="alpha-outfit-confirm"
        disabled={disabled||waiting||status==='failed'} onClick={()=>void apply()}>{t('Equip four pieces','Надеть четыре вещи')}</button>
    </div>}
    {saved && <p role="status">{t('Outfit saved. Racket and grip unchanged.','Комплект сохранён. Ракетка и обмотка не изменились.')}</p>}
    {request && !saved && !waiting && (!checked||status==='failed') && <p role="status">
      {t('The kit changed. Close this review to try again.','Экипировка изменилась. Закройте примерку и попробуйте снова.')}</p>}
    {request && !waiting && <button type="button" className="x2-btn is-small is-quiet" style={{minHeight:44}}
      onClick={()=>{setRequest(undefined);setStatus(undefined);}}>{t('Close fitting','Закрыть примерку')}</button>}
  </section>;
}
