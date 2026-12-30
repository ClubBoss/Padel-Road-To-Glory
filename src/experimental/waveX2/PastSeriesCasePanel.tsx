import { useEffect, useRef, useState } from 'react';
import { CollectionDesiredChance } from '../bplus/CollectionFacts';
import type { KitFitting } from './kitFitting';
import { archiveModelName, archiveSeriesName } from '../bplus/archiveLabels';
import { archiveModelsFor, type ModelId, archivePrice, archiveTier, type ArchiveTier } from '../bplus/archive';
import type { DeltaState } from '../w19/deltaEngine';
import { ReceiptCollectionPath, type CollectionReceiptTarget } from './ReceiptCollectionPath';
import { ReceiptDraws } from './GearDecision';
import { ChestRevealStage } from '../rewardExperience/ChestRevealStage';
import { CaseInside, CaseShopHero } from '../careerWorld/CaseInside';
import { CollectionItemArt } from './CollectionItemIdentity';
import { careerWorldPage } from '../careerWorld/flag';
import { isCurrentPastSeriesQuote, latestPastSeriesReceipt, pastSeriesCaseQuote, readPastSeriesReceipt, type PastSeriesQuote } from './pastSeriesCase';
import type { T } from './waveX2Model';
import './collectionClarity.css';



export type OpenPastSeriesCase = (quote: PastSeriesQuote) => Promise<DeltaState | undefined>;

export function PastSeriesCasePanel({state,tier,disabled,ru,t,openCase,initialHandoff,onKeepTarget,onInspectReceipt,onFitCollection,courtNoir=false}: {
  state: DeltaState;
  tier: ArchiveTier;
  courtNoir?: boolean;
  disabled: boolean;
  ru: boolean;
  t: T;
  openCase: OpenPastSeriesCase;
  initialHandoff?: { quote:PastSeriesQuote; keyboard:boolean; target?:ModelId };
  onKeepTarget?: (target:ModelId, keyboard:boolean) => void;
  onInspectReceipt?: (target:CollectionReceiptTarget)=>void;
  onFitCollection?: (fitting:KitFitting)=>Promise<boolean>;
}) {
  const archive = state.archive;
  const admittedHandoff = initialHandoff?.quote.tier === tier ? initialHandoff : undefined;
  const [review, setReview] = useState<PastSeriesQuote | undefined>(() => admittedHandoff?.quote);
  const [saving, setSaving] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const inFlight = useRef(false);
  const panel = useRef<HTMLDivElement>(null);
  const handoff = useRef(admittedHandoff);
  useEffect(() => {
    if (!courtNoir || !review || submitted) return;
    const quote = panel.current?.querySelector<HTMLElement>('[data-testid="wx-past-series-quote"]');
    quote?.scrollIntoView({block:'start',behavior:'instant'});
    quote?.focus({preventScroll:true});
  },[courtNoir,review,submitted]);
  useEffect(() => {
    if (!handoff.current) return;
    panel.current?.scrollIntoView({block:'nearest'});
    if (handoff.current.keyboard) panel.current?.focus({preventScroll:true});
    handoff.current=undefined;
  }, []);
  if (!archive || archive.mode !== 'sport-stable' || tier >= archiveTier(state.cleared)) return null;
  const available = pastSeriesCaseQuote(state,tier);
  const current = review && isCurrentPastSeriesQuote(state,review);
  const receipt = review && readPastSeriesReceipt(state,review);
  const history = latestPastSeriesReceipt(state,tier);
  const saved = receipt ?? history;
  const selected = archiveSeriesName(t,tier);
  const owned = new Set(archive.owned);
  const pool = archiveModelsFor(archive).filter(model => model.tier === tier && !owned.has(model.id));
  const target = pool.find(model => model.id === admittedHandoff?.target)?.id;
  const price = archivePrice(tier,{kind:'sport'});
  const casual=Boolean(courtNoir&&!ru&&archive.equipmentMastery===1);
  // Keep the chosen model distinct from the random case and its actual odds.
  const targetName = casual && target ? archiveModelName(t,target,true).split(' · ') : [];
  const compactTarget = casual && target ? <section className="cn-past-target" data-testid="wx-past-series-target" aria-label="Target model, not a guaranteed drop">
    <CollectionItemArt id={target} />
    <div><small>Looking for · {targetName.slice(-2).join(' · ')}</small><strong>{targetName.slice(0,-2).join(' · ')}</strong>
      <CollectionDesiredChance state={state} id={target} t={t} ru={ru} quoteCompact/>
    </div>
  </section> : undefined;
  const pp = (half: number) => new Intl.NumberFormat(ru ? 'ru' : 'en',{maximumFractionDigits:1}).format(half / 2) + ' PP';
  async function confirm() {
    if (!review || !current || disabled || inFlight.current || submitted || receipt) return;
    inFlight.current = true;
    setSubmitted(true);
    setSaving(true);
    // A successful response alone is insufficient; display the receipt from authoritative current state.
    try { await openCase(review); } catch { /* Resolve through current career readback only. */ }
    finally { inFlight.current = false; setSaving(false); }
  }
  return <div className="x2-list" data-cn-past-case={courtNoir||undefined} data-testid="wx-past-series-case" ref={panel} tabIndex={admittedHandoff ? -1 : undefined}
    role={admittedHandoff ? 'region' : undefined} aria-label={admittedHandoff ? t('Sport case review', 'Проверка спорт-кейса') : undefined}>
    {courtNoir && !review && <div className="cn-past-preview"><img src="/assets/career-art/cases/common-closed.webp" alt="" width={72} height={72} decoding="async"/><div><small>Earlier series</small><strong>{selected}</strong><span>{pool.length} missing models</span></div></div>}
    {!review && <button type="button" className="x2-btn is-small is-quiet" style={{minHeight:44}}
      data-testid="wx-past-series-review" disabled={!available || disabled} onClick={() => setReview(available)}>
      {t('Review Sport case', 'Проверить спорт-кейс')} · {price} PP
    </button>}
    {!review && !available && archive.ppHalf < 2 * price && <p className="x2-small">
      {t('You need ', 'Не хватает: ')}{pp(2 * price - archive.ppHalf)}
    </p>}
    {review && !submitted && current && <div className="x2-list" data-testid="wx-past-series-quote" data-casual-quote={casual||undefined} tabIndex={courtNoir?-1:undefined}>
      {courtNoir?<><CaseShopHero tier={tier} series={selected} pp={archive.ppHalf/2} price={price} casual={casual} showPrice/><CaseInside archive={archive} tier={tier} series={selected} courtNoir casual={casual} beforeOdds={compactTarget}/></>:<strong>{selected} · {t('Tier', 'Уровень')} {tier} · {price} PP</strong>}
      {!casual&&<span className="x2-small">{archive.equipmentMastery?t('Balance after full price, before any PP bonus','Баланс после полной цены, до бонусных PP'):t('Balance', 'Баланс')}: {pp(review.balanceHalf)} → {pp(review.balanceHalf - 2 * review.cost)}</span>}
      {target && !casual && <span className="x2-small" data-testid="wx-past-series-target">{t(casual?'Your target:':'You were looking for:', 'Вы искали:')} <strong>{archiveModelName(t,target,true)}</strong></span>}
      {target&&!casual&&<CollectionDesiredChance state={state} id={target} t={t} ru={ru}/>}
      {!casual&&<span className="x2-small">{archive.equipmentMastery
        ? t(`One random item, guaranteed Cash and a chance of bonus PP. Exact copies ${archive.manualMergeV1?'are saved for upgrades.':'upgrade items automatically.'} Unowned models remaining: ${pool.length}.`,
          `Один случайный предмет, гарантированные деньги и шанс бонусных PP. Точные дубликаты развивают предмет до максимума. Несобранных моделей: ${pool.length}.`)
        : pool.length
        ? t(`One random item. ${pool.length} unowned models remain in this series; no specific item is guaranteed. A duplicate pays Cash.`,
          `Один случайный предмет. В серии ещё не собрано: ${pool.length}; конкретный предмет не гарантирован. За дубликат начисляются деньги.`)
        : t('No new model remains in this series. This case can only return a duplicate.',
          'В этой серии уже собраны все модели. В кейсе будет только дубликат.')}</span>}
      <div className={casual?"cn-past-actions":"x2-list"}>
      <button type="button" className={courtNoir?"x2-btn cn-primary":"x2-btn"} style={{minHeight:44}} data-testid="wx-past-series-buy"
        disabled={disabled} onClick={() => void confirm()}>{t('Buy and open', 'Купить и открыть')} · {price} PP</button>
      <button type="button" className="x2-btn is-small is-quiet" style={{minHeight:44}}
        data-testid="wx-past-series-keep" onClick={event => {
          setReview(undefined);
          if (target) onKeepTarget?.(target,event.detail===0);
        }}>
        {t(`Keep ${pp(review.balanceHalf)}`, `Сохранить ${pp(review.balanceHalf)}`)}
      </button>
      </div>
    </div>}
    {saving && !receipt && <p role="status">{t('Checking the purchase receipt…','Проверяем чек покупки…')}</p>}
    {review && !saving && !receipt && (submitted || !current) && <div className="x2-list">
      <p role="status">{t('Purchase not confirmed here. Check the saved receipt before trying again.',
        'Покупка здесь не подтверждена. Перед повтором проверьте сохранённый чек.')}</p>
      <button type="button" className="x2-btn is-small is-quiet" style={{minHeight:44}} onClick={() => {
        setReview(undefined);
        setSubmitted(false);
      }}>{t('Close review','Закрыть проверку')}</button>
    </div>}
    {saved && <div data-testid="wx-past-series-receipt">
      {!courtNoir&&<strong role="status">{selected} · {receipt ? t('Purchase saved','Покупка сохранена') : t('Latest saved case receipt','Последний сохранённый чек')} · {saved.masteryChest?t('price','цена')+' '+pp(saved.masteryChest.pricePpHalf):pp(-saved.ppHalf)}</strong>}
      {/* Career World: a past-series case opens like any other case, with the prize as the hero. */}
      <ChestRevealStage receipt={saved} archive={archive} enabled={careerWorldPage()} compact courtNoirPaid={courtNoir} fresh={Boolean(receipt)} ru={ru} t={t} title={t('Sport case', 'Спорт-кейс')}>
        <ReceiptDraws receipt={saved} archive={archive} equipped={archive.equipped} ru={ru} t={t} compact casualReceipt={courtNoir&&!ru}/>
        {courtNoir&&onInspectReceipt&&<ReceiptCollectionPath state={state} receipt={saved} t={t} inspect={onInspectReceipt} ru={ru} disabled={disabled||saving} confirm={onFitCollection}/>}
        {courtNoir&&receipt&&<button type="button" className="x2-btn is-quiet" style={{minHeight:44}} onClick={()=>{if(!inFlight.current){setReview(undefined);setSubmitted(false);}}}>{t('Done','Готово')}</button>}
      </ChestRevealStage>
      {!courtNoir&&onInspectReceipt&&<ReceiptCollectionPath state={state} receipt={saved} t={t} inspect={onInspectReceipt} ru={ru} disabled={disabled||saving} confirm={onFitCollection}/> }
      {!courtNoir && receipt && <button type="button" className="x2-btn is-small is-quiet" style={{minHeight:44}} onClick={() => {
        if (!inFlight.current) { setReview(undefined); setSubmitted(false); }
      }}>{t('Done','Готово')}</button>}
    </div>}
  </div>;
}
