import { OrdinaryKitComparison } from './OrdinaryKitComparison';
import { Award, Check, Sparkles } from 'lucide-react';
import { OutfitStyleVisualRow } from '../rewardExperience/OutfitVisualCards';
import { useRef, useState } from 'react';
import { describeAlphaOutfitStyles, describeAlphaRarityOutfits, type AlphaOutfitStyle } from '../bplus/alphaOutfits';
import { archiveTier, type ArchiveLoadout, type ArchiveTier } from '../bplus/archive';
import { archiveIdentityName, archiveModelName, archiveSeriesName } from '../bplus/ArchivePanels';
import type { DeltaState } from '../w19/deltaEngine';
import { SLOT } from './gearCompare';
import { createKitFitting, kitFittingCommitted, kitFittingPreview, type KitFitting } from './kitFitting';
import type { T } from './waveX2Model';

function styleName(id: AlphaOutfitStyle['id'],t:T) {
  return id==='movement'?t('Movement','Подвижность'):t('Precision','Точность');
}
function stat(axes: AlphaOutfitStyle['bonus'],ru:boolean,t:T) {
  const axis=axes.agility?'agility':'control';
  const name=axis==='agility'?t('Agility','Ловкость'):t('Control','Контроль');
  return name+' +'+axes[axis].toLocaleString(ru?'ru-RU':'en-US',{maximumFractionDigits:2});
}
export function styleFitting(state:DeltaState,style:AlphaOutfitStyle) {
  const real=describeAlphaOutfitStyles(state.archive).find(x=>x.tier===style.tier&&x.id===style.id);
  if (state.archive?.outfitStyles!==1 || !real?.collected || real.fullyWorn || real.tier>archiveTier(state.cleared)) return;
  const changes:ArchiveLoadout={};
  for(const piece of real.pieces) if(!piece.worn) changes[piece.slot]=piece.id;
  return createKitFitting(state,changes,'ordinary-collection');
}

export function AlphaOutfitStyles({state,tier,t,ru,disabled,confirm}:{
  state:DeltaState;tier:ArchiveTier;t:T;ru:boolean;disabled:boolean;confirm?:(fitting:KitFitting)=>Promise<boolean>;
}) {
  const [request,setRequest]=useState<{style:AlphaOutfitStyle;fitting:KitFitting}>();
  const [status,setStatus]=useState<'saving'|'reported'|'failed'>();
  const busy=useRef(false);
  if(state.archive?.outfitStyles!==1)return null;
  const styles=describeAlphaOutfitStyles(state.archive).filter(x=>x.tier===tier);
  if(!styles.length)return null;
  const lang=ru?'ru':'en';
  const preview=request&&kitFittingPreview(state,request.fitting);
  const saved=status==='reported'&&request&&kitFittingCommitted(state,request.fitting);
  const waiting=status==='saving'||(status==='reported'&&!!preview&&!saved);
  async function apply(){
    if(!request||!preview||!confirm||disabled||status||busy.current)return;
    busy.current=true;setStatus('saving');
    try{setStatus(await confirm(request.fitting)?'reported':'failed');}
    catch{setStatus('failed');}
    finally{busy.current=false;}
  }
  return <section className="x2-list rx-styles-section" data-testid="alpha-outfit-styles" aria-label={t('Outfit styles','Стили формы')}>
    <strong>{t('Two outfit styles','Два стиля формы')} · {archiveSeriesName(t,tier)}</strong>
    <p className="x2-small">{t('Choose four clothing pieces. Racket and grip stay yours. Mixed outfits keep every item bonus, but have no style bonus.',
      'Выберите четыре вещи. Ракетка и обмотка не меняются. Смешанный комплект сохраняет бонусы вещей, но без доп. бонуса стиля.')}</p>
    {styles.map(style=>{
      const offered=!disabled&&confirm&&styleFitting(state,style);
      return <article key={style.id} className={`x2-inset rx-style-card${style.fullyWorn ? ' is-worn' : style.collected ? ' is-collected' : ''}`} data-testid={`alpha-style-${style.id}`}>
        <div className="rx-style-head">
          <div>
            <strong>{styleName(style.id,t)}</strong>
            <p className="x2-small">{t(`Collected ${style.ownedCount}/4 · Worn ${style.wornCount}/4`,
              `Собрано ${style.ownedCount}/4 · Надето ${style.wornCount}/4`)}</p>
          </div>
          <span className="rx-style-bonus-pill">
            {style.fullyWorn ? <Check size={11} aria-hidden="true" /> : <Sparkles size={11} aria-hidden="true" />}
            <b>{stat(style.bonus,ru,t)}</b>
          </span>
        </div>
        <OutfitStyleVisualRow style={style} ru={ru} t={t} />
        <p className="x2-small">
          {style.fullyWorn?t('Bonus applies in eligible ordinary Live.','Бонус действует в допустимом обычном Live.')
            :t('Wear all four for this bonus in eligible ordinary Live.','Наденьте все четыре вещи для этого бонуса в допустимом обычном Live.')}
        </p>
        {style.collected&&<p className="x2-small" data-testid={`alpha-style-badge-${style.id}`}>
          {t('Style insignia earned · kept even when you change outfits',
             'Знак стиля получен и остаётся при смене одежды')}</p>}
        <details className="x2-small"><summary style={{minHeight:44}}>{t('Required clothing','Какие вещи нужны')}</summary>
          <ul>{style.pieces.map(piece=><li key={piece.slot}>{SLOT[lang][piece.slot]} · {archiveModelName(t,piece.id,true)} ·{' '}
            {piece.worn?t('Worn','Надето'):piece.owned?t('Owned','Есть'):t('Missing','Нет')}</li>)}</ul>
        </details>
        {!request&&offered&&<button type="button" className="x2-btn is-small" style={{minHeight:44}}
          data-testid={`alpha-style-review-${style.id}`} onClick={()=>{setStatus(undefined);setRequest({style,fitting:offered});}}>
          {t('Review clothing change','Примерить стиль')}</button>}
      </article>;
    })}
    {request&&!saved&&preview&&<div className="x2-inset" data-testid="alpha-style-preview">
      <OrdinaryKitComparison preview={preview} ru={ru} t={t} />
      <strong>{styleName(request.style.id,t)}</strong>
      <ul className="x2-small">{Object.entries(request.fitting.changes).map(([slot,id])=><li key={slot}>{archiveModelName(t,id,true)}</li>)}</ul>
      <button type="button" className="x2-btn" style={{minHeight:44}} data-testid="alpha-style-confirm"
        disabled={disabled||waiting||status==='failed'} onClick={()=>void apply()}>{t('Apply clothing only','Надеть только одежду')}</button>
    </div>}
    {saved&&<p role="status">{t('Clothing saved. Racket and grip unchanged.','Одежда сохранена. Ракетка и обмотка не изменились.')}</p>}
    {request&&!saved&&!waiting&&(!preview||status==='failed')&&<p role="status">{t('Review is stale. Close it and check your kit.',
      'Примерка устарела. Закройте её и проверьте свой комплект.')}</p>}
    {request&&!waiting&&<button type="button" className="x2-btn is-small is-quiet" style={{minHeight:44}}
      onClick={()=>{setRequest(undefined);setStatus(undefined);}}>{t('Close fitting','Закрыть примерку')}</button>}
  </section>;
}

/** A collector keeps each unique title after switching to a mixed outfit. */
export function OutfitInsigniaShelf({state,t}:{state:DeltaState;t:T}) {
  const earned=state.archive?.outfitStyles===1?describeAlphaOutfitStyles(state.archive).filter(style=>style.collected):[];
  const rarity=state.archive?.outfitPacing===2?describeAlphaRarityOutfits(state.archive).filter(outfit=>outfit.collected):[];
  if(!earned.length&&!rarity.length)return null;
  return <section className="x2-inset rx-insignia-shelf" data-testid="alpha-outfit-insignias" aria-label={t('Earned collection insignia','Заработанные знаки коллекции')}>
    <strong style={{display:'inline-flex',alignItems:'center',gap:6}}><Award size={14} aria-hidden="true" />{t('Earned collection insignia','Заработанные знаки коллекции')}</strong>
    <ul className="x2-small">{earned.map(style=><li key={`${style.tier}:${style.id}`}>
      {archiveSeriesName(t,style.tier)} · {styleName(style.id,t)}</li>)}
      {rarity.map(outfit=><li key={outfit.id} data-testid={`alpha-earned-rarity-${outfit.id}`}>
        {archiveSeriesName(t,outfit.tier)} · {archiveIdentityName(t,outfit.rarity)}</li>)}</ul>
  </section>;
}
