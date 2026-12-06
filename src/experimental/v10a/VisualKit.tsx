import { useLayoutEffect, useRef, useState } from 'react';
import { ChevronDown, Gift, LockKeyhole } from 'lucide-react';
import { RacketThumbnail } from '../../ui/components/RacketThumbnail';
import { PrizeBag } from '../v8b/LootPanels';
import { lootState, toggleChampionShirt } from '../v8b/earnedLoot';
import { earnedFrames, revealFrame, type FramePrize } from '../v9a/earnedFrames';
import { FrameOpportunity } from '../v9a/EquipmentKit';
import type { DeltaState } from '../w19/deltaEngine';
import { axisDifference, equipVisibleRacket, projectRackets, racketIdentity, racketNames, type RacketSelection } from './racketProjection';
import type { Localize } from './SunnyUi';

type Action = (modify:(s:DeltaState)=>DeltaState)=>void;
const button = 'padel-control min-h-[44px] rounded-lg px-3 py-2 text-sm font-bold';
const tuple = (values:readonly [string,string],t:Localize) => t(values[0],values[1]);
const axisLabels = {power:['Power','Сила'],agility:['Agility','Ловкость'],control:['Control','Контроль']} as const;
const axes = ['power','agility','control'] as const;
const profiles = {
  control:['Placement and recovery · gives up overhead power','Точность и движение · меньше мощи сверху'],
  attack:['Overhead power · gives up touch and agility','Мощь сверху · меньше точности и ловкости'],
  balanced:['Power and placement with a lighter agility trade-off','Мощь и точность ценой небольшой потери ловкости'],
} as const;

export function VisualReward({prize,t,action,active,onCompare,history=false}: {
  prize:FramePrize;t:Localize;action:Action;active:boolean;onCompare:(item:RacketSelection)=>void;history?:boolean;
}) {
  const waiting = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const [justOpened,setJustOpened] = useState(false);
  useLayoutEffect(()=>{
    if (!waiting.current || !prize.opened) return;
    waiting.current = false;
    setJustOpened(true);
    heading.current?.focus({preventScroll:true});
  },[prize.opened]);
  const frame = racketIdentity(prize.item);
  const look = 'visualStyle' in frame ? frame.visualStyle : undefined;
  return <section className="sunny-reward" data-testid={'v9a-frame-prize-'+prize.event} data-revealed={justOpened}>
    <div className="flex min-w-0 items-center gap-2.5" aria-live="polite">
      <div className="sunny-reward-art" aria-hidden="true">
        {prize.opened ? <RacketThumbnail size={66} style={look ?? 'starter'}/> : <PrizeBag/>}
      </div>
      <div className="min-w-0">
        <p className="sunny-kicker">{history ? t('Saved reward','Сохранённая награда') : t('Sporting reward','Спортивная награда')}</p>
        <h4 ref={heading} tabIndex={-1}>{prize.opened ? tuple(frame.name,t) : t('Racket bag','Сумка с ракеткой')}</h4>
        <p className="text-xs">
          {!prize.opened ? t('Saved. Open whenever you like.','Сохранена. Откройте в любое время.') :
            prize.duplicate ? t('Already owned · full purse kept','Уже есть · призовые сохранены полностью') : tuple(profiles[frame.profile],t)}
        </p>
      </div>
    </div>
    {prize.opened ? <button type="button" className={button+' sunny-primary'} onClick={()=>onCompare(prize.item)}>
      {t('Compare rackets','Сравнить ракетки')}
    </button> : <button type="button" className={button+' sunny-primary'} disabled={!active} onClick={()=>{
      waiting.current = true;
      action(s=>revealFrame(s,prize.event));
    }}>{t('Open racket bag','Открыть сумку')}</button>}
  </section>;
}

export function RewardInbox({state,t,action,active,onCompare}: {
  state:DeltaState;t:Localize;action:Action;active:boolean;onCompare:(item:RacketSelection)=>void;
}) {
  const prizes = earnedFrames(state)?.prizes ?? [];
  const [seen,setSeen] = useState<FramePrize['event'][]>([]);
  const inbox = prizes.filter(prize=>!prize.opened||seen.includes(prize.event));
  if (!inbox.length) return null;
  return <details className="sunny-inbox" data-testid="v10a-reward-inbox" onToggle={event=>{
    if (event.currentTarget.open) setSeen(inbox.map(prize=>prize.event));
  }}>
    <summary><Gift size={18} aria-hidden="true"/>{t('Racket rewards','Награды: ракетки')} · {inbox.filter(prize=>!prize.opened).length} {t('unopened','не открыто')}<ChevronDown size={16} className="ml-auto" aria-hidden="true"/></summary>
    <div className="mt-2 grid gap-2">{inbox.map(prize=><VisualReward key={prize.event} {...{prize,t,action,active,onCompare}} history/>)}</div>
  </details>;
}

export function VisualKit({state,t,action,active,requested,onResume}: {
  state:DeltaState;t:Localize;action:Action;active:boolean;requested?:RacketSelection;onResume:()=>void;
}) {
  const rackets = projectRackets(state);
  const current = rackets.find(racket=>racket.current)!;
  const [chosen,select] = useState(requested);
  const requestedRacket = rackets.find(racket=>racket.id===chosen);
  const candidate = requestedRacket ?? rackets.find(racket=>!racket.current) ?? current;
  return <section className="sunny-kit" data-testid="v9a-equipment" aria-label={t('Your rackets','Ваши ракетки')}>
    <h2>{t('Your rackets','Ваши ракетки')}</h2>
    {state.draft && <div className="rounded-lg bg-[#f6e7cc] p-2 text-xs" data-testid="v10a-equip-locked">
      <p className="flex items-center gap-1"><LockKeyhole size={15} aria-hidden="true"/>{t('Finish the saved set to switch rackets.','Завершите сохранённый сет, чтобы сменить ракетку.')}</p>
      <button type="button" className={button+' mt-1'} onClick={onResume}>{t('Return to saved set','Вернуться в сохранённый сет')}</button>
    </div>}
    {rackets.length>1 && <label className="grid gap-1 text-xs font-bold">
      {t('Compare an owned racket','Выберите ракетку для сравнения')}
      <select className={button} value={candidate.id} onChange={event=>select(rackets.find(racket=>racket.id===event.target.value)?.id)}>
        {rackets.map(racket=><option key={racket.id} value={racket.id}>{tuple(racket.identity.name,t)}</option>)}
      </select>
    </label>}
    <div className="sunny-item-pair">
      {(rackets.length>1?[current,candidate]:[current]).map((racket,index)=><div key={index}
        className="sunny-item" data-current={index===0} data-testid={index===0?'v10a-equipped-card':'v10a-candidate-card'}>
        <span className="sunny-kicker">{index===0?t('Equipped','В игре'):t('Selected','Для сравнения')}</span>
        <RacketThumbnail style={racket.look} size={62}/>
        <strong>{tuple(racket.identity.name,t)}</strong>
        {'rarity' in racket.identity && <span className="text-xs">{tuple(racketNames[racket.identity.rarity],t)} · {racket.identity.tier==='club'?t('Club tier','Клубный класс'):t('Academy tier','Класс академии')}</span>}
        <span className="text-xs">{tuple(racketNames[racket.identity.profile],t)}</span>
      </div>)}
    </div>
    <table className="sunny-value-table">
      <caption className="sr-only">{t('Effective racket attributes for the next set','Характеристики ракеток для следующего сета')}</caption>
      <thead><tr><th scope="col">{t('Next set','Следующий сет')}</th><th scope="col">{t('Equipped','В игре')}</th>
        {rackets.length>1 && <><th scope="col">{t('Selected','Выбрана')}</th><th scope="col">{t('Change','Разница')}</th></>}
      </tr></thead>
      <tbody>{axes.map(axis=>{
        const difference = axisDifference(current.axes[axis],candidate.axes[axis]);
        return <tr key={axis}><th scope="row">{tuple(axisLabels[axis],t)}</th><td>{current.axes[axis].toFixed(2)}</td>
          {rackets.length>1 && <><td>{candidate.axes[axis].toFixed(2)}</td><td className={difference.value>0?'sunny-up':difference.value<0?'sunny-down':''}>{difference.text}</td></>}
        </tr>;
      })}</tbody>
    </table>
    {candidate.id!==current.id && <button type="button" className={button+' sunny-primary'} disabled={!active||Boolean(state.draft)} onClick={()=>action(s=>equipVisibleRacket(s,candidate.id))}>{t('Equip racket','Выбрать ракетку')}</button>}
    {lootState(state)?.prizes.some(prize=>prize.item==='champion-shirt') &&
      <button type="button" className={button} aria-pressed={lootState(state)?.championShirt} disabled={!active} onClick={()=>action(toggleChampionShirt)}>
        {lootState(state)?.championShirt?t('Wear original jersey','Надеть исходную форму'):t('Wear champion jersey','Надеть форму чемпиона')}
      </button>}
    {earnedFrames(state) && <FrameOpportunity state={state} t={t}/>}
  </section>;
}
