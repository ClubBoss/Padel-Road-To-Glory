import {useEffect,useRef,useState} from 'react';
import {Check,Footprints,Shirt,BriefcaseBusiness,Watch,Grip,LockKeyhole} from 'lucide-react';
import {MasterclassAthlete} from '../w19/visual/MasterclassAthlete';
import {heroArt} from '../../game/assets/livingAthleteArt';
import {FRAMES,frameIds,type FrameId} from '../v10b/catalog';
import {EquipmentLocker,FrameArt} from '../v10b/EquipmentPanels';
import {equipFrame} from '../v10b/rewards';
import {effectiveAxes,DELTA_AXES,type DeltaState} from '../w19/deltaEngine';
import {accessory,accessoryIds,equipAccessory,ownedAccessories,racketMeta,SLOTS,type Slot,type AccessoryId,type Grade} from './athleteKit';
import './athleteKit.css';

type T=(en:string,ru:string)=>string;
const slots:Record<Slot,readonly [string,string]>={racket:['Racket','Ракетка'],shoes:['Shoes','Обувь'],apparel:['Apparel','Форма'],bag:['Bag','Сумка'],wristband:['Wristband','Напульсник'],overgrip:['Overgrip','Овергрип']};
const grades:Record<Grade,readonly [string,string]>={starter:['Starter','Базовый'],common:['Common','Обычный'],rare:['Rare','Редкий'],epic:['Epic','Эпический'],legendary:['Legendary','Легендарный'],mythic:['Mythic','Мифический'],ultimate:['Ultimate','Высший']};
const equipmentLabels=[['Power','Мощность'],['Handling','Манёвренность'],['Precision','Точность']] as const;
const labels=[['Power','Сила'],['Agility','Ловкость'],['Control','Контроль']] as const;
const Icons={shoes:Footprints,apparel:Shirt,bag:BriefcaseBusiness,wristband:Watch,overgrip:Grip};
const caption=(t:T,tuple:readonly [string,string])=>t(tuple[0],tuple[1]);
function Art({slot,id,pixel=false}:{slot:Slot;id:string;pixel?:boolean}){
 if(slot==='racket')return <FrameArt item={id as FrameId}/>;
 const Icon=Icons[slot],a=accessory(id as AccessoryId);
 if(pixel){
  const shapes={shoes:'M3 10h4V6h5v5h3v3H3z',apparel:'M3 3h4l2 2 2-2h4l3 5-4 2v7H4v-7L0 8z',bag:'M3 6h12v10H3z M6 2h6v4h-2V4H8v2H6z',wristband:'M4 5h10v10H4z',overgrip:'M6 2h6v14H6z'} as const;
  return <svg viewBox="0 0 18 18" width="30" height="30" shapeRendering="crispEdges" aria-hidden="true"><path d={shapes[slot]} fill="#243b38" stroke="#243b38" strokeWidth="2"/><path d={shapes[slot]} fill={a.color}/><path d={slot==='shoes'?'M3 14h12':slot==='overgrip'?'M6 6h6M6 10h6M6 14h6':slot==='bag'?'M5 9h8M5 13h8':'M5 8h8'} stroke="#fff9ec" strokeOpacity=".75" strokeWidth="1.5"/></svg>;
 }
 return <Icon size={25} strokeWidth={2} color={a.color} aria-hidden="true"/>;
}
function meta(slot:Slot,id:string){
 if(slot==='racket'){const f=FRAMES[id as FrameId],m=racketMeta(id as FrameId);return {...m,name:f.name,use:f.use};}
 const a=accessory(id as AccessoryId);return {...a,use:a.role};
}
export function AthleteKitPanel({state,active,action,t,consolidatedPresentation=false,refinedPresentation=false}:{state:DeltaState;active:boolean;action:(fn:(s:DeltaState)=>DeltaState)=>Promise<void>;t:T;consolidatedPresentation?:boolean;refinedPresentation?:boolean}){
 const kit=state.athleteKit!,equipment=state.equipment!;
 const [slot,setSlot]=useState<Slot>('racket');
 const [selection,setSelection]=useState<string>();
 const [showAll,setShowAll]=useState(false);
 const [inspect,setInspect]=useState(false);
 const dialogRef=useRef<HTMLDialogElement>(null);
 useEffect(()=>{const d=dialogRef.current;if(!d)return;if(inspect&&!d.open)d.showModal();else if(!inspect&&d.open)d.close();},[inspect]);
 const owned=ownedAccessories(state);
 const current=(s:Slot)=>s==='racket'?equipment.equipped:kit.active[s];
 const selected=selection??current(slot);
 const own=(id:string)=>slot==='racket'?equipment.owned.includes(id as FrameId):owned.includes(id as AccessoryId);
 const items=(slot==='racket'?frameIds(true):accessoryIds.filter(id=>accessory(id).slot===slot)).filter(id=>showAll||own(id));
 const item=items.includes(selected as never)?selected:current(slot);
 const model=meta(slot,item);
 const base={...state,preparedAxis:undefined};
 const now=effectiveAxes(base);
 const comparison=(own(item)||state.rpg)?effectiveAxes(slot==='racket'?{...base,equipment:{...equipment,equipped:item as FrameId}}:{...base,athleteKit:{...kit,active:{...kit.active,[slot]:item}}}):null;
 const chooseSlot=(s:Slot)=>{setSlot(s);setSelection(undefined);setShowAll(false);};
 const card=(s:Slot)=>{
  const id=current(s),m=meta(s,id);
  return <button key={s} data-testid={'kit-slot-'+s} type="button" className="kit-slot" data-grade={m.grade} aria-pressed={s===slot} onClick={()=>chooseSlot(s)}>
   <Art slot={s} id={id} pixel={consolidatedPresentation}/><span>{caption(t,slots[s])}</span><small>{caption(t,m.name)}</small><small>{caption(t,grades[m.grade])}</small>
  </button>;
 };
 const detail=<div className="kit-detail" data-testid="kit-comparison">
   <div>{consolidatedPresentation&&<Art slot={slot} id={item} pixel/>}<strong>{model.maker} · {caption(t,model.name)}</strong><small>{caption(t,grades[model.grade])} · {t('Gen','Поколение')} {model.generation}</small></div>
   <p>{refinedPresentation&&(slot==='apparel'||slot==='bag'||slot==='wristband')?t('Visible identity; no sporting bonus','Внешний вид; без спортивного бонуса'):caption(t,model.use)}</p>
   {state.rpg&&slot==='racket'&&<p className="text-xs">{t('Power: attacking finish · Handling: coverage · Precision: placement. Comparison shows changes vs equipped frame.','Мощность: завершение атаки · Манёвренность: покрытие · Точность: направление. Сравнение с текущей ракеткой.')}</p>}
   {refinedPresentation&&comparison&&item!==current(slot)&&(()=>{
     const diffs=DELTA_AXES.map((axis,i)=>({axis,i,delta:Math.round((comparison[axis]-now[axis])*100)/100}));
     const best=[...diffs].sort((a,b)=>b.delta-a.delta)[0]!,worst=[...diffs].sort((a,b)=>a.delta-b.delta)[0]!;
     const name=(i:number)=>caption(t,[['Overhead finishing','Завершение сверху'],['Court coverage','Движение по корту'],['Placement','Точность']][i]! as [string,string]);
     return <div data-testid="refined-kit-role" className="rounded-lg padel-panel p-2"><p>{best.delta>0?t('Better: ','Лучше: ')+name(best.i):t('No functional gain over equipped model','Нет функционального преимущества над текущей моделью')}</p><p>{worst.delta<0?t('Tradeoff: ','Компромисс: ')+name(worst.i):t('No lower attribute in this comparison','Нет снижения характеристик в этом сравнении')}</p></div>;
   })()}
   {refinedPresentation&&comparison?<details><summary className="min-h-[44px] cursor-pointer">{t('Numerical comparison','Числовое сравнение')}</summary>{comparison?<div className="kit-axes">{DELTA_AXES.map((a,i)=>{const d=Math.round((comparison[a]-now[a])*100)/100;return <div key={a}><small>{caption(t,state.rpg&&slot==='racket'?equipmentLabels[i]!:labels[i]!)}</small><strong data-delta={Math.sign(d)}>{d>0?'+':''}{d}</strong></div>})}</div>:<p>{t('Not collected yet. Earn sporting rewards.','Ещё не получено. Зарабатывайте спортивные награды.')}</p>}</details>:comparison?<div className="kit-axes">{DELTA_AXES.map((a,i)=>{const d=Math.round((comparison[a]-now[a])*100)/100;return <div key={a}><small>{caption(t,state.rpg&&slot==='racket'?equipmentLabels[i]!:labels[i]!)}</small><strong data-delta={Math.sign(d)}>{d>0?'+':''}{d}</strong></div>})}</div>:<p>{t('Not collected yet. Earn sporting rewards.','Ещё не получено. Зарабатывайте спортивные награды.')}</p>}
   {slot!=='racket'&&!own(item)&&accessory(item as AccessoryId).award&&<p className="kit-source">{t('Known sporting milestone','Известная спортивная награда')}: {milestoneLabel(t,accessory(item as AccessoryId).award!)}</p>}
   {slot==='racket'&&!own(item)&&<p>{t('See sporting rewards and known PP models below.','Спортивные награды и известные модели за PP ниже.')}</p>}
   <button type="button" className="padel-control sunny-primary" data-testid="kit-equip" disabled={!active||!!state.draft||!own(item)||item===current(slot)} onClick={async()=>{await action(s=>slot==='racket'?equipFrame(s,item as FrameId):equipAccessory(s,item as AccessoryId,kit.revision));if(consolidatedPresentation)setInspect(false);}}>{item===current(slot)?t('Equipped','Экипировано'):t('Equip','Экипировать')}</button>
   {state.draft&&<p>{t('Finish the saved set to switch equipment.','Завершите сохранённый сет для смены экипировки.')}</p>}
  </div>;
 return <section className="kit-panel" data-consolidated-kit={consolidatedPresentation||undefined} data-testid="athlete-kit">
  <div className="kit-title"><div><h2>{state.athlete.athleteName}</h2><small>{t('Athlete equipment','Экипировка спортсмена')}</small></div><span>{equipment.owned.length+owned.length}/{frameIds(true).length+accessoryIds.length}</span></div>
  <div className="kit-portrait">
   <div>{SLOTS.slice(0,3).map(card)}</div>
   <svg viewBox="0 0 90 136" role="img" aria-label={t('Athlete portrait','Портрет спортсмена')}><ellipse cx="45" cy="119" rx="32" ry="7" fill="#132d38" opacity=".45"/><g transform="translate(45 118)"><MasterclassAthlete athlete={heroArt(state.cleared>=2?3:1)} pose="ready" scale={2.2} racketStyle={FRAMES[equipment.equipped].visual} kitColors={{shirt:accessory(kit.active.apparel).color,shoes:accessory(kit.active.shoes).color,wrist:accessory(kit.active.wristband).color,grip:accessory(kit.active.overgrip).color}}/></g><g aria-hidden="true" transform="translate(65 104)"><rect x="-2" y="-1" width="18" height="12" rx="2" fill={accessory(kit.active.bag).color} stroke="#24313b"/><path d="M3 -1v-3h8v3" fill="none" stroke="#26343d" strokeWidth="2"/></g></svg>
   <div>{SLOTS.slice(3).map(card)}</div>
  </div>
  {!state.rpg&&<div className="kit-axes">{DELTA_AXES.map((a,i)=><div key={a}><small>{caption(t,labels[i]!)}</small><strong>{now[a]}</strong><span>{state.athlete.axes[a]} {t('base','база')}</span></div>)}</div>}
  <div className="kit-section-title"><h3>{caption(t,slots[slot])}</h3><button type="button" className="padel-control" onClick={()=>setShowAll(x=>!x)}>{showAll?t('Owned','Полученные'):t('All models','Все модели')}</button></div>
  <div className="kit-models">{items.map(id=>{const m=meta(slot,id);return <button type="button" key={id} data-testid={'kit-item-'+id} data-grade={m.grade} aria-pressed={item===id} onClick={()=>{setSelection(id);if(consolidatedPresentation)setInspect(true);}}><Art slot={slot} id={id} pixel={consolidatedPresentation}/><span>{caption(t,m.name)}</span><small>{caption(t,grades[m.grade])}</small>{current(slot)===id?<Check size={14}/>:!own(id)?<LockKeyhole size={14}/>:slot==='racket'&&equipment.newItems.includes(id as FrameId)?<span aria-label={t('New','Новая')}>●</span>:null}</button>})}</div>
  {consolidatedPresentation?<dialog ref={dialogRef} className="kit-compare-sheet" aria-label={t('Equipment details','Детали экипировки')} onClose={()=>setInspect(false)}><div className="kit-sheet-head"><strong>{t('Compare equipment','Сравнение экипировки')}</strong><button type="button" className="padel-control" onClick={()=>setInspect(false)}>{t('Close','Закрыть')}</button></div>{detail}</dialog>:detail}
  {consolidatedPresentation?<details className="kit-store"><summary>{t('Equipment shop & collection','Магазин и коллекция')}</summary><EquipmentLocker state={state} active={active} action={action} t={t} storeOnly/></details>:<EquipmentLocker state={state} active={active} action={action} t={t} storeOnly/>}
 </section>;
}
function milestoneLabel(t:T,id:string){
 if(id==='milestone:first-win')return t('First sporting win','Первая спортивная победа');
 const p=id.split(':');
 if(p[0]==='win')return t('Qualifying win','Квалификационная победа')+' '+p[2]+' · '+t('Tier','Уровень')+' '+(Number(p[1])+1);
 if(p[1]==='title')return t('Title','Титул')+' '+p[2];
 if(p[1]==='cup')return t('Arena cup','Кубок арены')+' · '+(p[2]==='glass'?t('Glass','Стекло'):p[2]==='overhead'?t('Overhead','Удары сверху'):t('Precision','Точность'));
 return t('First completed Elite tour','Первый завершённый тур Elite');
}
