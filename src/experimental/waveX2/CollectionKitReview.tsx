import { OrdinaryKitComparison } from './OrdinaryKitComparison';
import { useEffect, useRef, useState } from 'react';
import { archiveIdentityName, archiveModelName, archiveSeriesName } from '../bplus/ArchivePanels';
import { ARCHIVE_SLOTS, type ArchiveTier } from '../bplus/archive';
import { DELTA_AXES, type DeltaState } from '../w19/deltaEngine';
import { reviewCollectionSet, type CollectionSetKind } from './collectionSetFitting';
import { SLOT } from './gearCompare';
import { kitFittingCommitted, kitFittingPreview, ordinaryCollectionFittingAvailable, type KitFitting } from './kitFitting';
import { AXIS, type T } from './waveX2Model';

type Request = { kind: CollectionSetKind; fitting: KitFitting; keyboard: boolean };

export function CollectionSetFitting({state,tier,grade,disabled,ru,t,confirm}: {
  state: DeltaState; tier: ArchiveTier; grade: Exclude<CollectionSetKind,'basic'>; disabled: boolean; ru: boolean; t: T;
  confirm: (fitting: KitFitting) => Promise<boolean>;
}) {
  const [request,setRequest] = useState<Request>();
  const [status,setStatus] = useState<'saving'|'reported'|'failed'>();
  const inFlight = useRef(false);
  const previewRef = useRef<HTMLDivElement>(null);
  useEffect(()=>{
    if (request?.keyboard) previewRef.current?.focus({preventScroll:true});
  },[request]);
  const basic = reviewCollectionSet(state,tier,'basic');
  const exact = reviewCollectionSet(state,tier,grade);
  const same = basic && exact && ARCHIVE_SLOTS.every(s=>basic.changes[s] === exact.changes[s]);
  const canReview = !disabled && ordinaryCollectionFittingAvailable(state) && !request;
  if ((!basic && !exact || disabled) && !request) return null;
  const saved = status === 'reported' && request && kitFittingCommitted(state,request.fitting);
  const preview = request && ordinaryCollectionFittingAvailable(state) && kitFittingPreview(state,request.fitting);
  const waiting = status === 'saving' || (status === 'reported' && Boolean(preview) && !saved);
  const lang = ru ? 'ru' : 'en';
  const begin = (kind: CollectionSetKind, fitting: KitFitting, keyboard: boolean)=>{
    if (!canReview || inFlight.current) return;
    setStatus(undefined);
    setRequest({kind,fitting,keyboard});
  };
  async function save() {
    if (!request || !preview || disabled || waiting || inFlight.current || status === 'failed') return;
    inFlight.current = true;
    setStatus('saving');
    try { setStatus(await confirm(request.fitting) ? 'reported' : 'failed'); }
    catch { setStatus('failed'); }
    finally { inFlight.current = false; }
  }
  const clear = ()=>{
    if (inFlight.current || waiting) return;
    setRequest(undefined);
    setStatus(undefined);
  };
  return <div className="x2-list" data-testid="wx-col-fit-set">
    {canReview && <div className="x2-row">
      {basic && <button type="button" className="x2-btn is-small is-quiet" style={{minHeight:44}}
        data-testid="wx-col-fit-basic" onClick={event=>begin('basic',basic,event.detail===0)}>
        {t('Review as a match kit','Примерить как игровой комплект')}
      </button>}
      {exact && !same && <button type="button" className="x2-btn is-small is-quiet" style={{minHeight:44}}
        data-testid="wx-col-fit-rarity" onClick={event=>begin(grade,exact,event.detail===0)}>
        {t('Review ','Примерить: ')}{archiveIdentityName(t,grade)}
      </button>}
    </div>}
    {request && !saved && preview && <div className="x2-list" tabIndex={-1} ref={previewRef}
      data-testid="wx-col-fit-preview" role="region" aria-label={t('Owned set fitting','Примерка собранного набора')}>
      <OrdinaryKitComparison preview={preview} ru={ru} t={t} />
      <strong>{archiveSeriesName(t,tier)} · {request.kind === 'basic' ? t('Basic set','Базовый набор') : archiveIdentityName(t,request.kind)}</strong>
      <p className="x2-small">{t('Owned items only. Applying only changes what you wear; collection recognition itself adds no bonus.',
        'Только свои предметы. Меняется только экипировка; сам знак коллекции не даёт бонуса.')}</p>
      <dl className="x2-small" style={{display:'grid',gridTemplateColumns:'repeat(3,minmax(0,1fr))',gap:4}}>
        {DELTA_AXES.map(axis=><div key={axis}><dt>{AXIS[lang][axis]}</dt><dd>{preview.before[axis]} → {preview.projected[axis]}</dd></div>)}
      </dl>
      <details className="x2-small">
        <summary style={{minHeight:44}}>{t('See the six items','Посмотреть шесть предметов')}</summary>
        <ul>{ARCHIVE_SLOTS.map(slot=><li key={slot}>
          {SLOT[lang][slot]} · {archiveModelName(t,preview.after[slot]!,true)}</li>)}</ul>
      </details>
      {status !== 'failed' && <button type="button" className="x2-btn" style={{minHeight:44}}
        disabled={disabled || waiting} data-testid="wx-col-fit-confirm" onClick={()=>void save()}>
        {t('Equip this set','Надеть этот набор')}
      </button>}
    </div>}
    {waiting && <p role="status">{t('Waiting for the saved kit…','Ждём сохранения комплекта…')}</p>}
    {saved && <p role="status" data-testid="wx-col-fit-saved">{t('Set equipped and saved.','Набор надет и сохранён.')}</p>}
    {request && !saved && !waiting && (!preview || status === 'failed') &&
      <p role="status">{!preview
        ? t('This review is no longer current. Close it before trying again.','Примерка устарела. Закройте её и попробуйте снова.')
        : t('The set could not be confirmed. Check your worn kit before trying again.',
          'Набор не подтверждён. Проверьте надетый комплект перед повтором.')}</p>}
    {request && !waiting && <button type="button" className="x2-btn is-small is-quiet" style={{minHeight:44}}
      onClick={clear}>{t('Close fitting','Закрыть примерку')}</button>}
  </div>;
}
