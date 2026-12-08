import {accessory,awardAccessory,equipAccessory,ownedAccessories} from '../v10h/athleteKit';
import { equipmentAccess } from '../v10f/equipmentAccess';
import { usesTitleSeries } from '../v10d/career';
import { useLayoutEffect, useRef, useState } from 'react';
import { ArrowRight, Check, LockKeyhole } from 'lucide-react';
import { formatCashCents } from '../../core/economy/ledger';
import { axisDifference } from '../v10a/racketProjection';
import { DELTA_AXES, effectiveAxes, type DeltaState } from '../w19/deltaEngine';
import { BASIC_CASH_CENTS, CASE_POINT_PRICE, CASE_POOLS, FRAMES, frameIds, isTourFrame, type FrameId, type PoolId } from './catalog';
import { acknowledgeFrame, availablePool, buyBasicFrame, buyKnownTarget, buyPointCase, equipFrame, openEquipmentCase, tradeFrame, tradeValue, pointPurchaseEligibility, type PurchaseBlock, type EquipmentCase } from './rewards';
import {PP_CHANCE,PP_BONUS,GUARANTEE,TOUR_GUARANTEE,duplicateCash,permanentProgress} from './permanentRewards';
import './equipment.css';

type Translate = (en: string, ru: string) => string;
const translated = (t: Translate, text: readonly [string, string]) => t(text[0], text[1]);
type Action = (change: (state: DeltaState) => DeltaState) => Promise<void>;
interface PanelProps { state: DeltaState; action: Action; active: boolean; t: Translate }
const control = 'padel-control v10b-control';
const primary = control + ' sunny-primary';

export function FrameArt({ item, className = '' }: { item: FrameId; className?: string }) {
  return <img className={'v10b-frame-art ' + className} src={'/assets/v10b/' + (item==='tour-touch'?'placement':item==='tour-drive'?'overhead':item) + '.png'} width={64} height={64} alt="" draggable={false}/>;
}

const labels = [['Power', 'Сила'], ['Agility', 'Ловкость'], ['Control', 'Контроль']] as const;
const poolName = (pool: PoolId, t: Translate) => pool==='tour-1'?t('Tour class case','Кейс класса тура'):pool === 'club-1' ? t('Club racket case','Клубный кейс ракеток')
  : pool === 'circuit-1' ? t('Circuit racket case','Кейс ракеток тура') : t('Champions racket case','Чемпионский кейс ракеток');
const rarityName = (item: FrameId, t: Translate) => isTourFrame(item)?t('Tour class','Класс тура'):FRAMES[item].rarity === 'rare' ? t('Rare','Редкая')
  : FRAMES[item].rarity === 'club' ? t('Club','Клубная') : t('Basic','Базовая');

function PoolDetails({ pool, t, permanent=false }: { pool: PoolId; t: Translate; permanent?:boolean }) {
  return <details className="v10b-pool">
    <summary>{t('Models and odds','Модели и шансы')}</summary>
    {permanent&&<p>{t('Base odds before the missing-model guarantee.','Базовые шансы до гарантии недостающей модели.')}</p>}
    <ul>{CASE_POOLS[pool].map(([id, odds]) => <li key={id}><span>{translated(t, FRAMES[id].name)}</span><span>{odds}%</span></li>)}</ul>
  </details>;
}

function Comparison({ state, item, t }: Pick<PanelProps, 'state' | 't'> & { item: FrameId }) {
  const equipment = state.equipment!;
  const base = { ...state, preparedAxis: undefined };
  const current = effectiveAxes(base);
  const projection = effectiveAxes({ ...base, equipment: { ...equipment, equipped: item } });
  return <div className="v10b-comparison" data-testid="v10b-comparison">
    <p>{t('Compared with','По сравнению с')} {translated(t, FRAMES[equipment.equipped].name)}</p>
    <dl>{DELTA_AXES.map((axis, index) => {
      const diff = axisDifference(current[axis], projection[axis]);
      return <div key={axis}><dt>{translated(t, labels[index]!)}</dt><dd data-direction={Math.sign(diff.value)}>{diff.text}</dd></div>;
    })}</dl>
  </div>;
}

function Racket({ state, item, action, active, t, exchange = false, compact = false }: PanelProps & { item: FrameId; exchange?: boolean; compact?: boolean }) {
  const equipment = state.equipment!;
  const equipped = equipment.equipped === item;
  const [offer, setOffer] = useState<{ revision: number; value: number }>();
  const frame = FRAMES[item];
  const trade = tradeValue(state, item);
  const owned = equipment.owned.includes(item);
  return <div className="v10b-racket" data-rarity={frame.rarity} data-testid={'v10b-racket-' + item}>
    {compact ? <p>{translated(t, frame.use)}</p> : <div className="v10b-racket-heading">
      <FrameArt item={item}/>
      <div className="min-w-0">
        <p className="v10b-rarity">{rarityName(item,t)}{equipment.newItems.includes(item) && ' · ' + t('New','Новая')}</p>
        <h3>{translated(t, frame.name)}</h3>
        <p>{translated(t, frame.use)}</p>
      </div>
    </div>}
    {equipped ? <p className="v10b-equipped"><Check size={16} aria-hidden="true"/>{t('Equipped','Экипирована')}</p> :
      <>
        <Comparison state={state} item={item} t={t}/>
        <div className="v10b-buttons">
          <button className={primary} disabled={!active || !owned || Boolean(state.draft)} onClick={() => action(s => equipFrame(s,item))}>{t('Equip racket','Экипировать')}</button>
          {exchange && trade > 0 && <button className={control} disabled={!active}
            onClick={() => setOffer({ revision: equipment.revision, value: trade })}>{t('Trade in','Обменять')} · +{trade} PP</button>}
        </div>
        {state.draft && <p>{t('Finish your saved set to switch rackets.','Завершите сохранённый сет, чтобы сменить ракетку.')}</p>}
      </>}
    {offer && <div className="v10b-exchange" aria-label={t('Trade-in preview','Предпросмотр обмена')}>
      <p>{t('Remove this racket from your kit for','Убрать ракетку из экипировки за')} <strong>+{offer.value} PP</strong>. {t('It stays in your collection.','Она сохранится в коллекции.')} {state.world?.functional&&t('Getting it back is not guaranteed.','Повторное получение не гарантировано.')}</p>
      <div className="v10b-buttons">
        <button className={primary} disabled={!active || trade !== offer.value || equipment.revision !== offer.revision}
          onClick={async () => { await action(s => tradeFrame(s,item,offer.revision)); setOffer(undefined); }}>{t('Confirm trade','Подтвердить обмен')}</button>
        <button className={control} onClick={() => setOffer(undefined)}>{t('Cancel','Отмена')}</button>
      </div>
    </div>}
  </div>;
}

export function CaseCard({ state, action, active, t, entry, history = false, consolidatedPresentation = false, refinedPresentation=false }: PanelProps & { entry: EquipmentCase; history?: boolean; consolidatedPresentation?: boolean;refinedPresentation?:boolean }) {
  const [animate, setAnimate] = useState(false);
  const [compare, setCompare] = useState(false);
  const receipt = entry.receipt;
  const extra=state.athleteKit&&entry.seq!==undefined?awardAccessory(state,entry.id):undefined;
  const item = receipt?.item;
  const permanent=Boolean(state.equipment!.rewardPolicy);
  const owned = item !== undefined && state.equipment!.owned.includes(item);
  const opening = useRef(false);
  const receiptRef = useRef<HTMLParagraphElement>(null);
  useLayoutEffect(() => {
    if (receipt && opening.current) {
      opening.current = false;
      receiptRef.current?.focus({ preventScroll: true });
    }
  }, [receipt]);
  const open = (motion: boolean) => {
    setAnimate(motion);
    opening.current = true;
    void action(s => openEquipmentCase(s, entry.id));
  };
  if (history && !receipt) return <p className="v10b-case-saved">{poolName(entry.pool,t)} · {t('Saved in your kit','Сохранён в экипировке')}</p>;
  return <section className="v10b-case" data-testid="v10b-case" data-case-id={entry.id}
    data-exceptional={item !== undefined && FRAMES[item].rarity === 'rare'} data-reveal={Boolean(receipt && animate)} data-refined-reward={refinedPresentation||undefined}>
    <div className="v10b-case-stage">
      <div className="v10b-case-art" aria-hidden="true">
        {item && <FrameArt item={item}/>}
        {(!item || animate) && <img className={item ? 'v10b-case-afterimage' : ''}
          src="/assets/v10b/racket-case.png" width={88} height={64} alt="" draggable={false}/>}
      </div>
      <div className="min-w-0">
        <p className="v10b-rarity">{item ? rarityName(item,t) : entry.seq ? t('Earned on court','Заработано на корте') : t('Padel Points','Очки падела')}</p>
        <h3>{item ? translated(t, FRAMES[item].name) : poolName(entry.pool,t)}</h3>
        {receipt && item && <p data-testid="v10b-case-result" role="status" ref={receiptRef} tabIndex={-1}>
          {permanent?(receipt.duplicate?t('Duplicate','Дубликат')+' · +'+formatCashCents(receipt.cash??0):t('Added to your collection','Добавлена в коллекцию'))+(receipt.points?' · +'+receipt.points+' PP':'')+(receipt.guaranteed?' · '+t('Guaranteed new model','Гарантированная новая модель'):''):receipt.points ? t('Already owned','Уже есть') + ' · +' + receipt.points + ' PP' :
            owned ? t('Added to your kit','Добавлена в экипировку') : t('Discovered','В коллекции')}
        </p>}
      </div>
    </div>
    {refinedPresentation&&receipt?.duplicate&&<p className="text-xs">{t('You already own this model. Your sporting progress remains earned; compensation is recorded above.','Эта модель уже есть. Спортивный прогресс сохранён; компенсация указана выше.')}</p>}
    {refinedPresentation&&receipt?.points? <p className="text-xs">{t('Padel Points (PP) can buy known equipment models when unlocked.','Очки падела (PP) позволяют покупать известные модели экипировки после открытия доступа.')}</p>:null}
    {extra&&<p className="text-xs" data-testid="kit-reward-bonus">{receipt?t('Collected milestone bonus','Получена награда этапа'):t('Included milestone bonus','Дополнительная награда этапа')}: {translated(t,accessory(extra).name)}{refinedPresentation?' · '+(accessory(extra).slot==='apparel'||accessory(extra).slot==='bag'||accessory(extra).slot==='wristband'?t('Visible athlete identity','Внешний вид спортсмена'):translated(t,accessory(extra).role)):''}</p>}
    {refinedPresentation&&extra&&receipt&&state.athleteKit&&ownedAccessories(state).includes(extra)&&<button type="button" data-testid="refined-equip-milestone" className={control} disabled={!active||!!state.draft||state.athleteKit.active[accessory(extra).slot]===extra} onClick={()=>void action(s=>equipAccessory(s,extra,state.athleteKit!.revision))}>{state.athleteKit.active[accessory(extra).slot]===extra?t('Milestone item equipped','Награда этапа надета'):t('Equip milestone item','Надеть награду этапа')}</button>}
    {!receipt && <>
      <div className="v10b-buttons">
        <button className={primary} disabled={!active} onClick={() => open(true)}>{t('Open case','Открыть кейс')}</button>
        <button className={control} disabled={!active} onClick={() => open(false)}>{t('Quick open','Без анимации')}</button>
      </div>
      <PoolDetails pool={entry.pool} t={t} permanent={permanent}/>
      {permanent&&entry.earnedTier!==undefined&&<p className="text-xs">{t('Duplicate compensation at this earning tier','Компенсация дубликата для этого уровня')}: {formatCashCents(Math.min(...CASE_POOLS[entry.pool].map(([id])=>duplicateCash(entry.earnedTier!,id))))}–{formatCashCents(Math.max(...CASE_POOLS[entry.pool].map(([id])=>duplicateCash(entry.earnedTier!,id))))} · {PP_CHANCE}% / +{PP_BONUS} PP</p>}
    </>}
    {consolidatedPresentation && item && owned && !history && !receipt?.duplicate && <div className="v10b-buttons">
      <button className={primary} disabled={!active || !!state.draft || state.equipment!.equipped===item} onClick={()=>void action(s=>equipFrame(s,item))}>{state.equipment!.equipped===item?t('Equipped','Экипировано'):t('Equip now','Экипировать сейчас')}</button>
      <span className="text-xs">{t('Already stored in your collection','Уже сохранено в коллекции')}</span>
    </div>}
    {item && owned && !history && <div>
      <button className={control} aria-expanded={compare} onClick={() => setCompare(value => !value)}>
        {compare ? t('Hide comparison','Скрыть сравнение') : t('Compare racket','Сравнить ракетку')} <ArrowRight size={15} aria-hidden="true"/>
      </button>
      {compare && <Racket state={state} item={item} action={action} active={active} t={t} compact/>}
    </div>}
  </section>;
}

export function EquipmentGoal({ state, t }: Pick<PanelProps, 'state' | 't'>) {
  if (state.cleared >= 4 && state.arenaMedals?.length === 3) return null;
  return <p className="v10b-goal" data-testid="v10b-equipment-goal">{state.cleared >= 4
    ? t('First win in each Arena cup earns a Champions case.','Первая победа в каждом кубке Арены приносит чемпионский кейс.')
    : state.localWins >= 2
      ? usesTitleSeries(state) ? t('Win the title series to earn a racket case.','Выиграйте титульную серию и получите кейс ракеток.') : t('Win the title match to earn a racket case.','Выиграйте матч за титул и получите кейс ракеток.')
      : t('Your next qualifying win earns a racket case.','Следующая победа на пути к титулу принесёт кейс ракеток.')}</p>;
}

export function CaseInbox(props: PanelProps & {consolidatedPresentation?:boolean;refinedPresentation?:boolean}) {
  const [revealed, setRevealed] = useState<string[]>([]);
  const cases = props.state.equipment!.cases;
  const visibleCases = cases.filter(entry => !entry.receipt || revealed.includes(entry.id));
  if (!visibleCases.length) return null;
  const count = cases.filter(entry => !entry.receipt).length;
  return <details className="v10b-inbox">
    <summary>{props.t('Unopened racket cases','Неоткрытые кейсы')} · {count}</summary>
    {visibleCases.map(entry => <CaseCard key={entry.id} {...props} entry={entry} action={async change => {
      setRevealed(ids => ids.includes(entry.id) ? ids : [...ids, entry.id]);
      await props.action(change);
    }}/>) }
  </details>;
}

export function EquipmentLocker(props: PanelProps & {storeOnly?:boolean}) {
  const { state, t, active, action } = props;
  const equipment = state.equipment!;
  const [selected, setSelected] = useState<FrameId>();
  const item = selected && equipment.owned.includes(selected) ? selected : equipment.equipped;
  const pool = availablePool(state);
  const sportFirst=state.eliteCalibration==='sport-first-v1';
  const poolComplete=CASE_POOLS[pool].every(([id])=>equipment.owned.includes(id));
  const permanent=Boolean(equipment.rewardPolicy);
  const ids=frameIds(permanent);
  const progress=permanent?permanentProgress(equipment.cases):undefined;
  const targets=ids.filter(id=>FRAMES[id].rarity==='rare'&&!equipment.owned.includes(id));
  const randomQuote=pointPurchaseEligibility(state,equipment.revision,{pool});
  const reason=(block:PurchaseBlock|undefined)=>block==='capacity'?t('Reserved space for future sporting rewards.','Место зарезервировано для будущих спортивных наград.'):block==='points'?t('Not enough PP.','Недостаточно PP.'):block==='locked'?t('Unlock through sporting titles.','Откроется после спортивных титулов.'):block==='match'?t('Finish the saved set first.','Сначала завершите сохранённый сет.'):t('Purchase unavailable.','Покупка недоступна.');
  const bought = equipment.purchases ? equipment.cases.find(entry => entry.id === 'pp:' + equipment.purchases) : undefined;
  const select = (id: FrameId) => { setSelected(id); void action(s => acknowledgeFrame(s,id)); };
  return <section className="v10b-locker" data-testid="v10b-locker">
    <div className="v10b-locker-title">
      <h2>{props.storeOnly?t('Sporting rewards & PP','Спортивные награды и PP'):t('Racket locker','Шкаф ракеток')}</h2>
      <strong data-testid="v10b-point-balance" aria-live="polite" aria-label={t('Padel Points: ','Очки падела: ') + equipment.points}>{equipment.points} PP</strong>
    </div>
    {!props.storeOnly&&<Racket key={item} {...props} item={item} exchange={!permanent}/>}
    {!props.storeOnly&&equipment.owned.length > 1 && <ul className="v10b-frame-strip">
      {equipment.owned.map(id => <li key={id}>
        <button type="button" aria-pressed={item === id} onClick={() => select(id)}>
          <FrameArt item={id}/><span>{translated(t, FRAMES[id].name)}</span>
          {equipment.equipped === id ? <Check className="v10b-frame-marker" size={15} aria-label={t('Equipped','Экипирована')}/> :
            equipment.newItems.includes(id) && <span className="v10b-frame-marker" aria-label={t('New','Новая')}>●</span>}
        </button>
      </li>)}
    </ul>}
    <CaseInbox {...props}/>
    {permanent&&<p data-testid="permanent-guarantee" className="text-xs">{t('At most','Не более')} {GUARANTEE} {t('eligible rare-model openings per missing rare model;','подходящих открытий на недостающую редкую модель;')} {TOUR_GUARANTEE} {t('Tour-class openings per missing Tour model. Club cases grant missing club models first. Once Tour is complete, those cases help finish the rare collection.','открытия кейсов класса тура на недостающую модель этого класса. Клубные кейсы сначала дают недостающие клубные модели. После сбора класса тура его кейсы помогают завершить редкую коллекцию.')}</p>}
    {progress&&equipment.cases.length>0&&<p className="text-xs" data-testid="permanent-progress">{targets.some(id=>!isTourFrame(id))&&<>{t('Next new rare within','Следующая новая редкая модель не позднее чем за')} {GUARANTEE-progress.rareMisses} {t('eligible openings.','подходящих открытия.')}</>} {targets.some(isTourFrame)&&<>{t('Next new Tour model within','Следующая новая модель класса тура не позднее чем за')} {TOUR_GUARANTEE-progress.tourMisses} {t('Tour openings.','открытия класса тура.')}</>}</p>}

    {(equipment.cases.length > 0 || equipment.points > 0) && <details className="v10b-inbox">
      <summary>{t('Padel Points exchange','Обмен за очки падела')}</summary>
      <p>{permanent?t('Unique rackets stay forever. Sporting cases may grant PP independently; duplicates pay earned Cash.','Уникальные ракетки остаются навсегда. Спортивные кейсы могут независимо дать PP, дубликаты приносят деньги.'):t('Identical rackets you already own and voluntary trade-ins earn PP.','Дубликаты ракеток в экипировке и добровольный обмен приносят PP.')}</p>
      {permanent? <p className="text-xs">{t('Save PP for known models. No random PP purchases.','Копите PP для известных моделей. Случайных покупок за PP нет.')}</p>:sportFirst&&poolComplete?<p data-testid="sport-first-save-pp">{t('All models in this pool are owned. Save PP for future equipment.','Все модели этого пула уже получены. Сохраните PP для будущей экипировки.')}</p>:<>
      <p><strong>{poolName(pool,t)} · {CASE_POINT_PRICE} PP</strong></p>
      <button className={control} disabled={!active || !randomQuote.allowed}
        onClick={() => action(s => buyPointCase(s,equipment.revision,pool))}>{t('Get and open case','Получить и открыть кейс')}</button>
      {!randomQuote.allowed&&<p className="text-xs" data-testid="pp-random-block">{reason(randomQuote.reason)}</p>}
      <PoolDetails pool={pool} t={t}/></>}
      {sportFirst&&equipment.research&&targets.length>0&&<div className="border-t border-black/10 py-2" data-testid="sport-first-targets">
        <strong>{t('Choose a missing rare racket','Выберите недостающую редкую ракетку')}</strong>
        {targets.map(id=>{const q=pointPurchaseEligibility(state,equipment.revision,{item:id});return <div key={id}><button type="button" className={control} data-testid={'sport-first-target-'+id} disabled={!active||!q.allowed} onClick={()=>action(s=>buyKnownTarget(s,id,equipment.revision))}>{translated(t,FRAMES[id].name)} · {q.price} PP</button>{!q.allowed&&<p className="text-xs" data-testid={'pp-target-block-'+id}>{reason(q.reason)}</p>}</div>})}
        <p className="text-xs">{permanent?t('All unique models stay in your collection.','Все уникальные модели остаются в коллекции.'):t('Rare rackets stay in your kit.','Редкие ракетки остаются в экипировке.')}</p>
      </div>}
      {bought && <CaseCard key={bought.id} {...props} entry={bought}/>}
    </details>}
    {state.world?.functional&&!sportFirst&&<details className="v10b-inbox" data-testid="v10f-gear-guide">
      <summary>{t('Find a racket','Как получить ракетку')}</summary>
      <p className="text-xs">{t('Known models have fixed sporting profiles. Earn cases, use the existing PP exchange, or buy Copper Sparrow with earned Cash. Random cases never guarantee a specific model.','У моделей фиксированные спортивные профили. Зарабатывайте кейсы, используйте обмен PP или купите Медного воробья за заработанные деньги. Случайный кейс не гарантирует конкретную модель.')}</p>
      {ids.filter(id=>!equipment.owned.includes(id as FrameId)).map(id=>{const item=id as FrameId,a=equipmentAccess(state,item);return <div key={id} className="border-t border-black/10 py-2" data-testid={'v10f-access-'+id}>
        <strong>{translated(t,FRAMES[item].name)}</strong> · <small>{translated(t,FRAMES[item].use)}</small>
        <p className="text-xs">{a.deterministic?t('Fixed Cash purchase in Shop','Фиксированная покупка в магазине'): (a.unopened?t('Eligible unopened cases: ','Подходящие неоткрытые кейсы: ')+a.unopened+' · ':'')+(a.poolOdds?t('Current PP case chance: ','Шанс в текущем кейсе PP: ')+a.poolOdds+'%':t('Not in current PP pool','Нет в текущем пуле PP'))}</p>
        {!a.deterministic&&state.cleared<2&&a.poolOdds===0&&a.laterOdds>0&&<p className="text-xs">{t('After the Northglass title: ','После титула Северного стекла: ')}{a.laterOdds}% {t('in Circuit cases.','в кейсах тура.')}</p>}
        {!a.deterministic&&state.cleared<4&&a.championOdds>0&&<p className="text-xs">{t('Eligible Champions cases: ','В чемпионских кейсах: ')}{a.championOdds}%</p>}
        {!a.deterministic&&<p className="text-xs">{a.ppReady?t('You can open a PP case now.','Доступен кейс за PP.'):a.canFund?t('Trade-ins could fund a case; keep useful rackets.','Обмен может оплатить кейс; сохраняйте полезные ракетки.'):t('Not enough PP for a case.','Недостаточно PP для кейса.')} {!a.futureSport&&!a.unopened&&!a.canFund&&t('Sporting cases exhausted; no guaranteed way back.','Спортивные кейсы исчерпаны; гарантированного возврата нет.')}</p>}
      </div>})}
    </details>}
    {!props.storeOnly&&<details className="v10b-inbox">
      <summary>{t('Discovered rackets','Коллекция моделей')} · {equipment.discovered.length}/{ids.length}</summary>
      <ul className="v10b-collection">
        {equipment.discovered.map(id => <li key={id}><FrameArt item={id}/><span>{translated(t, FRAMES[id].name)}</span>
          {!equipment.owned.includes(id) && <small>{t('Traded','Обменяна')}</small>}</li>)}
        {ids.filter(id => !equipment.discovered.includes(id as FrameId)).map(id => <li key={id}><LockKeyhole size={16} aria-hidden="true"/><span>{t('Undiscovered model','Неизвестная модель')}</span></li>)}
      </ul>
    </details>}
  </section>;
}

export function BasicFrameOffer({ state, action, active, t }: PanelProps) {
  if (state.equipment!.owned.includes('sparrow')) return null;
  const item = FRAMES.sparrow;
  return <section className="v10b-locker">
    <div className="v10b-racket-heading">
      <FrameArt item="sparrow"/>
      <div><h3>{translated(t, item.name)}</h3><p>{translated(t, item.use)}</p></div>
    </div>
    <Comparison state={state} item="sparrow" t={t}/>
    <button className={control} disabled={!active || Boolean(state.draft) || state.athlete.economy.cashCents < BASIC_CASH_CENTS}
      onClick={() => action(buyBasicFrame)}>{t('Buy racket','Купить ракетку')} · {formatCashCents(BASIC_CASH_CENTS)}</button>
  </section>;
}
