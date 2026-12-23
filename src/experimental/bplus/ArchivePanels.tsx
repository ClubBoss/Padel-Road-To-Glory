import { bestCollectionTier, collectionPlan } from './collectionPlan';
import { MASTERY_ROMAN, masteryDuplicateOutcome } from './equipmentMastery';
import { MasterclassAthlete } from '../w19/visual/MasterclassAthlete';
import { ItemPortrait, artKit, type ArtDirection } from './ArtSlice';
import { useLayoutEffect, useRef, useState } from 'react';
import { archiveSetProgress } from './presentation';
import { isPremiumCareer, RewardStage } from '../premiumCareer';
import { Footprints, Shirt, Watch, Grip, Scissors } from 'lucide-react';
import { formatCashCents } from '../../core/economy/ledger';
import { FrameArt } from '../v10b/EquipmentPanels';
import type { DeltaState } from '../w19/deltaEngine';
import {
  ARCHIVE_MODELS, ARCHIVE_SLOTS, ARCHIVE_TIERS, ARCHIVE_GRADES, archiveModel, archivePrice, archivePurchaseAllowed, archiveTarget, archiveTier,
  buyArchiveCase, equipArchiveModel, type ArchiveCase, type ArchiveRequest, type ArchiveSlot, type ArchiveTier,
} from './archive';

type Translate = (en: string, ru: string) => string;
const localize = (t: Translate, pair: readonly [string, string]) => t(pair[0], pair[1]);
interface PanelProps {
  state: DeltaState;
  active: boolean;
  action: (change: (s: DeltaState) => DeltaState) => Promise<void>;
  t: Translate;
  experience?: boolean;
  careerView?: 'gear' | 'collection';
  collectionAccessibility?: boolean;
  finalUx?: boolean;
  artDirection?:ArtDirection;
}
const control = 'padel-control min-h-[44px] px-2';
const slots = {
  racket: ['Racket', 'Ракетка'], shoes: ['Shoes', 'Кроссовки'], jersey: ['Jersey', 'Футболка'],
  shorts: ['Shorts', 'Шорты'], overgrip: ['Overgrip', 'Обмотка'], wristband: ['Wristband', 'Напульсник'],
} as const;
const grades = {
  common: ['Common', 'Обычная'], rare: ['Rare', 'Редкая'], epic: ['Epic', 'Эпическая'], legendary: ['Legendary', 'Легендарная'],
} as const;
const icons = { shoes: Footprints, jersey: Shirt, shorts: Scissors, overgrip: Grip, wristband: Watch };
const tierLabel = (t: Translate, tier: number) => t('Tier', 'Уровень') + ' ' + tier;
const series = { 1: ['Backyard', 'Задний двор'], 2: ['Northglass', 'Северное стекло'], 3: ['Saltline', 'Солтлайн'], 4: ['Crown', 'Корона'] } as const;
const identity = { common: ['Rally', 'Ралли'], rare: ['Match', 'Матч'], epic: ['Pro', 'Про'], legendary: ['Signature', 'Сигнатура'] } as const;
/** Stable series (tier) and identity (grade) names, shared with the private Gear collection. */
export const archiveSeriesName = (t: Translate, tier: ArchiveTier) => localize(t, series[tier]);
export const archiveIdentityName = (t: Translate, grade: typeof ARCHIVE_GRADES[number]) => localize(t, identity[grade]);
export const archiveRarityName = (t: Translate, grade: typeof ARCHIVE_GRADES[number]) => localize(t, grades[grade]);
export const archiveModelName = (t: Translate, id: ArchiveCase['draws'][number]['id'], stable = false) => {
  const item = archiveModel(id);
  return (stable ? localize(t, series[item.tier]) + ' ' + localize(t, identity[item.grade]) + ' ' + localize(t, slots[item.slot]) : localize(t, slots[item.slot])) + ' · ' + localize(t, grades[item.grade]) + ' · ' + tierLabel(t, item.tier);
};

function ArchiveArt({ slot, id, artDirection, large }: { slot: ArchiveSlot; id?: ArchiveCase['draws'][number]['id'];artDirection?:ArtDirection;large?:boolean }) {
  if(artDirection)return <ItemPortrait slot={slot} id={id} large={large}/>;
  if (slot === 'racket') return <FrameArt item={id ? ({common:'club-drive', rare:'club-blend', epic:'overhead', legendary:'kingfisher'} as const)[archiveModel(id).grade] : 'club-drive'} className="!size-8"/>;
  const Icon = icons[slot];
  return <Icon size={24} aria-hidden="true"/>;
}

function modelDelta(state: DeltaState, id: ArchiveCase['draws'][number]['id']) {
  const model = archiveModel(id);
  const current = state.archive!.equipped[model.slot];
  const previous = current ? archiveModel(current).bonus : { power: 0, agility: 0, control: 0 };
  const values = (['power','agility','control'] as const).map(axis => Math.round((model.bonus[axis] - previous[axis])*100)/100);
  return { current, values, upgrade: values.some(x=>x>0) && values.every(x=>x>=0) };
}
const signed = (value: number) => (value > 0 ? '+' : '') + value;

function datedDuplicateLine(state: DeltaState | undefined, receipt: ArchiveCase, id: ArchiveCase['draws'][number]['id'], t: Translate) {
  const merge = masteryDuplicateOutcome(state?.archive, receipt, id);
  if (!merge) return undefined;
  const level = MASTERY_ROMAN[merge.level - 1];
  return merge.kind === 'max' ? t(`Already at maximum Level ${level}. Extra copy adds no power.`,
    `Достигнут максимальный уровень ${level}. Лишняя копия не усиливает предмет.`)
    : merge.kind === 'promoted' ? t(`Upgraded to Level ${level}`, `Улучшено до уровня ${level}`)
      : t(`Merge progress ${merge.copies}/${merge.next} exact copies`, `Прогресс улучшения ${merge.copies}/${merge.next} точных копий`);
}

function pilotCaseRewards(receipt: ArchiveCase, t: Translate) {
  const chest = receipt.masteryChest;
  if (!chest) return undefined;
  return [
    t('Guaranteed chest Cash', 'Гарантированные деньги из кейса') + ' +' + formatCashCents(receipt.cashCents),
    ...(chest.pricePpHalf ? [t('Case price','Цена кейса') + ' ' + chest.pricePpHalf / 2 + ' PP'] : []),
    chest.bonusPpHalf ? '+' + chest.bonusPpHalf / 2 + ' PP' : t('No bonus PP','Нет бонусных PP'),
  ].join(' · ');
}

export function ArchiveReceipt({ receipt, t, state, onKit }: { receipt: ArchiveCase; t: Translate; state?: DeltaState; onKit?: () => void }) {
  const stable = state?.archive?.mode === 'sport-stable';
  return <section className="padel-inset rounded-lg p-2 text-sm" data-testid="archive-receipt">
    <h3 className="font-semibold">{receipt.kind === 'commission' ? t('Cash commission','Заказ за деньги') : receipt.kind === 'earned' ? t('Earned case', 'Заработанный кейс') :
      receipt.kind === 'focus' ? t('Focus case', 'Целевой кейс') : t('Sport case', 'Спортивный кейс')} · {tierLabel(t, receipt.tier)}</h3>
    <ul>{receipt.draws.map((item, index) => <li key={index}>
      {archiveModelName(t, item.id, stable)} · {item.duplicate ? t('Duplicate', 'Дубликат') : t('Added to collection', 'Добавлено в коллекцию')}
      {item.duplicate && (() => { const line = datedDuplicateLine(state, receipt, item.id, t); return line && <p>{line}</p>; })()}
      {item.protection === 'focus' && ' · ' + t('Focus guarantee', 'Целевая гарантия')}
      {item.protection === 'apparel' && ' · ' + t('Filled a missing outfit slot', 'Заполнен недостающий слот комплекта')}
      {item.protection === 'merge' && ' · ' + t('Focused duplicate','Целевой дубликат')}
      {item.protection === 'legendary' && ' · ' + t('Legendary guarantee', 'Гарантия легендарной вещи')}
      {stable && !item.duplicate && state && (() => { const d = modelDelta(state,item.id); return <p className="text-xs mt-1">{d.current===item.id ? t('Equipped','Экипировано') : d.upgrade ? t('Upgrade vs equipped: ','Улучшение к текущему: ') + t('P/A/C ','С/Л/К ') + d.values.map(signed).join(' / ') : t('Collection model · no sporting upgrade','Модель для коллекции · без спортивного улучшения')}</p>; })()}
    </li>)}</ul>
    <p>{receipt.kind==='commission'?t('Paid','Уплачено')+' '+formatCashCents(receipt.paidCents):pilotCaseRewards(receipt, t) ?? <>{receipt.ppHalf > 0 ? '+' : ''}{receipt.ppHalf / 2} PP
      {receipt.cashCents > 0 && ' · +' + formatCashCents(receipt.cashCents) + ' ' + t('for duplicates', 'за дубликаты')}</>}</p>
    {stable && onKit && receipt.draws.some(item=>!item.duplicate) && <button type="button" className={control+' mt-2'} onClick={onKit}>{t('Compare equipment','Сравнить экипировку')}</button>}
  </section>;
}

// Presentation-only ownership projection; borrowed/equipped items never count independently.
export function basicCollectionSlots(owned: readonly ArchiveCase['draws'][number]['id'][], tier: ArchiveTier) {
  return ARCHIVE_SLOTS.filter(slot => owned.some(id => {
    const item = archiveModel(id);
    return item.tier === tier && item.slot === slot;
  }));
}

export function ArchiveLocker({ state, action, active, t, experience, careerView, collectionAccessibility, finalUx, artDirection }: PanelProps) {
  const archive = state.archive!;
  const [tier, setTier] = useState<ArchiveTier | 0>(careerView ? archiveTier(state.cleared) : 0);
  const [slotChoice,setSlotChoice]=useState<ArchiveSlot>('racket');
  const slotModelsRef=useRef<HTMLElement>(null);
  const [grade,setGrade]=useState<typeof ARCHIVE_GRADES[number] | 'all'>('all');
  const stable = archive.mode === 'sport-stable';
  const latest = archive.cases.at(-1)?.draws.filter(x=>!x.duplicate).map(x=>x.id)??[];
  const filtered = archive.owned.filter(id => (!tier || archiveModel(id).tier === tier) && (!careerView || grade==='all' || archiveModel(id).grade===grade));
  const seriesModels = ARCHIVE_MODELS.filter(model=>model.tier===tier && (grade==='all'||model.grade===grade));
  return <section className="padel-panel rounded-xl p-3 flex flex-col gap-3" data-testid="archive-locker">
    {careerView!=='collection' && <><h2 className="font-bold">{t('Equipment', 'Экипировка')}</h2>
    <ul className="grid grid-cols-2 gap-2" data-testid={finalUx&&careerView==='gear'?'archive-slot-list':undefined}>
      {ARCHIVE_SLOTS.map(slot => {
        const id = archive.equipped[slot];
        if(finalUx&&careerView==='gear')return <li key={slot} className="min-w-0"><button type="button" className={control+' w-full h-full rounded-lg text-left flex flex-col gap-1 py-2'} aria-pressed={slotChoice===slot} onClick={()=>{setSlotChoice(slot);requestAnimationFrame(()=>{slotModelsRef.current?.focus({preventScroll:true});slotModelsRef.current?.scrollIntoView({block:'start',behavior:'instant'});});}}><ArchiveArt artDirection={artDirection} slot={slot} id={id}/><strong>{localize(t,slots[slot])}</strong><span className="text-sm">{id?localize(t,identity[archiveModel(id).grade])+' · '+tierLabel(t,archiveModel(id).tier):t('Starter kit','Стартовый комплект')}</span></button></li>;
        return <li key={slot} className="padel-inset rounded-lg p-2 text-sm"><ArchiveArt artDirection={artDirection} slot={slot} id={stable?id:undefined}/>
          <strong>{localize(t, slots[slot])}</strong>
          <p>{id ? stable ? archiveModelName(t,id,true) : localize(t, grades[archiveModel(id).grade]) + ' · ' + tierLabel(t, archiveModel(id).tier) : t('Starter kit', 'Стартовый комплект')}</p>
        </li>;
      })}
    </ul>{finalUx&&careerView==='gear'&&<section ref={slotModelsRef} tabIndex={-1} data-testid="archive-slot-models" className="flex flex-col gap-2">
      <h3>{localize(t,slots[slotChoice])} · {t('Owned models','Полученные модели')}</h3>
      {state.draft&&<p>{t('Finish the saved set to change equipment.','Завершите сохранённый сет, чтобы сменить экипировку.')}</p>}
      {!archive.owned.some(id=>archiveModel(id).slot===slotChoice)&&<p>{t('No owned models in this slot yet.','В этой ячейке пока нет полученных моделей.')}</p>}
      {archive.owned.filter(id=>archiveModel(id).slot===slotChoice).map(id=>{const model=archiveModel(id);const d=modelDelta(state,id);return <article key={id} className="padel-inset rounded-lg p-2" data-rarity={model.grade} data-testid="final-ux-gear-model" data-model={id}><div className="flex items-center gap-2"><ArchiveArt artDirection={artDirection} slot={model.slot} id={id}/><div className="min-w-0"><strong>{localize(t,series[model.tier])} · {localize(t,identity[model.grade])} {localize(t,slots[model.slot])}</strong><p className="text-sm">{localize(t,grades[model.grade])} · {tierLabel(t,model.tier)}</p></div></div>{d.current===id?<p>{t('Equipped','Экипировано')}</p>:<><p>{archive.equipmentMastery?t('Base Power / Agility / Control','Базовые сила / ловкость / контроль'):t('Power / Agility / Control','Сила / Ловкость / Контроль')}: {d.values.map(signed).join(' / ')}</p><button className={control} type="button" disabled={!active||Boolean(state.draft)} onClick={()=>void action(s=>equipArchiveModel(s,id,archive.revision))}>{t('Equip','Экипировать')}</button></>}</article>;})}
      </section>}</>}
    {careerView!=='gear' && <>
    <h3 className="font-semibold">{t('Collection', 'Коллекция')} · {archive.owned.length}{stable && ' / '+ARCHIVE_MODELS.length}</h3>
    {collectionAccessibility && careerView==='collection' && <p className="text-sm">{t('Basic collections: own all 6 equipment slots in one tier, any rarity. No need to equip them.','Базовые коллекции: владейте предметами всех 6 слотов одного уровня, любой редкости. Экипировать их не нужно.')}</p>}
    {experience && <div className="grid grid-cols-2 gap-2" data-testid="archive-series-progress">{ARCHIVE_TIERS.map(value => <button key={value} type="button" className={control+' text-left break-words'} aria-pressed={tier===value} onClick={()=>{setTier(value);setGrade('all');}}>{localize(t,series[value])} · {archive.owned.filter(id=>archiveModel(id).tier===value).length}/{ARCHIVE_MODELS.filter(model=>model.tier===value).length}{collectionAccessibility && careerView==='collection' && <span className="block text-xs" data-testid={'archive-basic-tier-'+value}>{t('Basic','Базовая')} · {basicCollectionSlots(archive.owned,value).length}/6{basicCollectionSlots(archive.owned,value).length===6?' ✓':''}</span>}</button>)}</div>}
    <label>
      <span className="sr-only">{t('Collection tier', 'Уровень предметов коллекции')}</span>
      <select className={control} value={tier} onChange={e => {setTier(Number(e.target.value) as ArchiveTier | 0);setGrade('all');}}>
        <option value={0}>{t('All tiers', 'Все уровни')}</option>
        {ARCHIVE_TIERS.map(value => <option key={value} value={value}>{tierLabel(t, value)}</option>)}
      </select>
    </label>
    {collectionAccessibility && careerView==='collection' && tier!==0 && (() => {
      const covered=basicCollectionSlots(archive.owned,tier);
      return <section className="padel-inset rounded-lg p-2 flex flex-col gap-2" data-testid="archive-basic-collection">
        <h3 className="font-semibold">{localize(t,series[tier])} · {t('Basic collection','Базовая коллекция')} · {covered.length}/6</h3>
        {covered.length===6 && <p className="text-sm font-semibold" data-testid="archive-basic-complete">{t('Collection complete','Коллекция собрана')} ✓</p>}
        <ul className="grid grid-cols-2 gap-1 text-xs" aria-label={t('Basic collection checklist','Состав базовой коллекции')}>{ARCHIVE_SLOTS.map(slot=><li key={slot} className="min-w-0 break-words" data-owned={covered.includes(slot)}>{covered.includes(slot)?'✓ ':'○ '}{localize(t,slots[slot])} · {covered.includes(slot)?t('Owned','Есть'):t('Missing','Нет')}</li>)}</ul>
      </section>;
    })()}
    {careerView==='collection' && tier!==0 && <section className="padel-inset rounded-lg p-2 flex flex-col gap-2" data-testid="archive-six-piece-series">
      <h3 className="font-semibold">{localize(t,series[tier])} · {collectionAccessibility?t('Prestige series · exact rarity','Престижные серии · точная редкость'):t('Six-piece series','Серии из 6 предметов')}</h3>
      <div className="grid grid-cols-2 gap-1">{ARCHIVE_GRADES.filter(g=>ARCHIVE_MODELS.some(m=>m.tier===tier&&m.grade===g)).map(g=>{const models=ARCHIVE_MODELS.filter(m=>m.tier===tier&&m.grade===g);const owned=models.filter(m=>archive.owned.includes(m.id)).length;return <button type="button" key={g} className={control+' text-left break-words'} aria-pressed={grade===g} onClick={()=>setGrade(grade===g?'all':g)}>{localize(t,grades[g])} · {owned}/{models.length}{owned===models.length?' ✓':''}</button>})}</div>
      {grade!=='all' && <ul className="grid grid-cols-2 gap-1 text-xs" aria-label={t('Series checklist','Состав серии')}>{seriesModels.map(m=><li key={m.id}>{archive.owned.includes(m.id)?'✓ ':'○ '}{localize(t,slots[m.slot])} · {archive.owned.includes(m.id)?t('Owned','Есть'):t('Missing','Нет')}</li>)}</ul>}
    </section>}
    {state.draft && <p>{t('Finish the saved set to change equipment.', 'Завершите сохранённый сет, чтобы сменить экипировку.')}</p>}
    {filtered.length === 0 && <p>{t('No models collected here yet.', 'Здесь пока нет предметов коллекции.')}</p>}
    <ul className="flex flex-col gap-2">
      {filtered.map(id => {
        const model = archiveModel(id);
        const current = archive.equipped[model.slot];
        const previous = current ? archiveModel(current).bonus : { power: 0, agility: 0, control: 0 };
        const equipped = current === id;
        const delta = (axis: keyof typeof previous) => {
          const value = Math.round((model.bonus[axis] - previous[axis]) * 100) / 100;
          return (value > 0 ? '+' : '') + value;
        };
        return <li key={id} className="padel-inset rounded-lg p-2 text-sm">
          {typeof window!=='undefined'&&['bplus-sport-living-world','bplus-sport-premium-diorama','bplus-sport-canonical-home','bplus-sport-premium-equipment','bplus-sport-premium-racket','bplus-sport-collection-identity','bplus-sport-shoes-art','bplus-sport-representative-kit','bplus-sport-athlete-identity','bplus-sport-hybrid-art','bplus-sport-integrated-match'].includes(new URLSearchParams(window.location.search).get('sportfirst')??'')&&(id==='1:shorts:common'||id==='1:racket:common'&&['bplus-sport-premium-racket','bplus-sport-collection-identity','bplus-sport-shoes-art','bplus-sport-representative-kit','bplus-sport-athlete-identity','bplus-sport-hybrid-art','bplus-sport-integrated-match'].includes(new URLSearchParams(window.location.search).get('sportfirst')??'')||['1:racket:epic','2:racket:common'].includes(id)&&['bplus-sport-collection-identity','bplus-sport-shoes-art','bplus-sport-representative-kit','bplus-sport-athlete-identity','bplus-sport-hybrid-art','bplus-sport-integrated-match'].includes(new URLSearchParams(window.location.search).get('sportfirst')??'')||id==='1:shoes:common'&&['bplus-sport-shoes-art','bplus-sport-representative-kit','bplus-sport-athlete-identity','bplus-sport-hybrid-art','bplus-sport-integrated-match'].includes(new URLSearchParams(window.location.search).get('sportfirst')??'')||['1:jersey:common','1:overgrip:common','1:wristband:common'].includes(id)&&['bplus-sport-representative-kit','bplus-sport-athlete-identity','bplus-sport-hybrid-art','bplus-sport-integrated-match'].includes(new URLSearchParams(window.location.search).get('sportfirst')??''))&&<ArchiveArt artDirection={artDirection} slot={model.slot} id={id}/>}<strong>{archiveModelName(t, id, stable)}</strong>{stable && latest.includes(id) && <span className="ml-1 text-xs text-[#f4cc87]">{t('New','Новое')}</span>}
          {equipped ? <p>{t('Equipped', 'Экипировано')}</p> : <>
            <p>{stable && <span className="font-semibold">{modelDelta(state,id).upgrade ? t('Upgrade · ','Улучшение · ') : t('Collection · ','Коллекция · ')}</span>}{t('Power', 'Сила')} {delta('power')} · {t('Agility', 'Ловкость')} {delta('agility')} · {t('Control', 'Контроль')} {delta('control')}</p>
            <button type="button" className={control} aria-label={t('Equip', 'Экипировать') + ' ' + archiveModelName(t, id, stable)}
              disabled={!active || Boolean(state.draft)} onClick={() => void action(s => equipArchiveModel(s, id, archive.revision))}>
              {t('Equip', 'Экипировать')}
            </button>
          </>}
        </li>;
      })}
    </ul></>}
  </section>;
}

export function ArchiveShop({ state, action, active, t, experience, finalUx, artDirection }: PanelProps) {
  const archive = state.archive!;

  const revealRef = useRef<HTMLDivElement>(null);
  const observed = useRef(archive.cases.length);
  useLayoutEffect(() => {
    const purchased = archive.cases.length > observed.current && ['sport','focus'].includes(archive.cases.at(-1)?.kind??'');
    observed.current = archive.cases.length;
    if (experience && purchased && revealRef.current) {
      revealRef.current.focus({preventScroll:true});
      revealRef.current.scrollIntoView({block:'start',behavior:'instant'});
    }
  }, [archive.cases, experience]);
  let latest: ArchiveCase | undefined;
  for (const entry of archive.cases) if (entry.kind === 'sport'||entry.kind === 'focus') latest = entry;
  return <section className="padel-panel rounded-xl p-3 flex flex-col gap-3" data-testid="archive-shop">
    <h2 className="font-bold">{t('Equipment shop', 'Магазин экипировки')}{!finalUx&&' · B+'}</h2>
    {experience && latest && <div ref={revealRef} tabIndex={-1} className="scroll-mt-3">{isPremiumCareer(window.location.search)?<RewardStage receipt={latest} state={state} t={t}><ExperienceReceipt key={archive.cases.lastIndexOf(latest)} receipt={latest} state={state} action={action} active={active} t={t} finalUx={finalUx} artDirection={artDirection}/></RewardStage>:<ExperienceReceipt key={archive.cases.lastIndexOf(latest)} receipt={latest} state={state} action={action} active={active} t={t} finalUx={finalUx} artDirection={artDirection}/>}</div>}
    <p>{experience ? t('PP balance','Баланс PP') : t('Earned PP', 'Заработанные PP')}: <strong>{archive.ppHalf / 2}</strong> · {t('Sets toward next PP award', 'Сеты до следующей награды PP')} {(archive.eligibleSets??state.matchSeq) % 8}/8</p>
    {archive.mode==='sport-stable' && <p className="text-xs">{t('Career wins and losses with a won game count. Repeating a completed opponent after qualification is practice; practice and scoreless defeats still earn Cash and XP.','Победы и поражения с выигранным геймом в карьерных испытаниях засчитываются. Повтор пройденного соперника после допуска — практика; практика и сухие поражения всё равно дают Cash и XP.')}</p>}
    {state.draft && <p>{t('Finish the saved set to buy a case.', 'Завершите сохранённый сет, чтобы купить кейс.')}</p>}
    {ARCHIVE_TIERS.map(tier => <details key={tier} className="padel-inset rounded-lg p-2" open={tier === archiveTier(state.cleared) || undefined}>
      <summary className="min-h-[44px] cursor-pointer py-2 font-semibold">
        {tierLabel(t, tier)}{tier > archiveTier(state.cleared) && ' · ' + t('Locked by title', 'Откроется после титула')}
      </summary>
      {tier > archiveTier(state.cleared) ? <p>{t('Win the prior tier title to open this shop.', 'Выиграйте титул предыдущего уровня, чтобы открыть этот магазин.')}</p> : <>
        <p>{t('Sport · one draw','Спортивный · один предмет')} · {archivePrice(tier, { kind: 'sport' })} PP</p>
        <button type="button" className={control} disabled={!active || !archivePurchaseAllowed(state, tier, { kind: 'sport' }, archive.revision)}
          onClick={() => void action(s => buyArchiveCase(s, tier, { kind: 'sport' }, archive.revision))}>
          {t('Buy & open Sport', 'Купить и открыть спортивный')}
        </button>
        {finalUx && archive.ppHalf<2*archivePrice(tier,{kind:'sport'})&&<p className="text-sm">{t('Still needed','Не хватает')}: {archivePrice(tier,{kind:'sport'})-archive.ppHalf/2} PP</p>}
        {archive.mode === 'focus' && <FocusOffer state={state} tier={tier} active={active} t={t}
          choose={request => void action(s => buyArchiveCase(s, tier, request, archive.revision))}/>}
        <p className="mt-2 text-xs">{tier < 3 ? t('Base draw: Common 80%, Rare 19%, Epic 1%.', 'Базовые шансы: обычная 80%, редкая 19%, эпическая 1%.') :
          t('Base draw: Common 79%, Rare 19%, Epic 1%, Legendary 1%.', 'Базовые шансы: обычная 79%, редкая 19%, эпическая 1%, легендарная 1%.')}</p>
        <p className="text-xs">{t('Duplicate protection: a duplicate non-Legendary first draw may fill a missing slot; after two all-duplicate cases in this tier it may award an unowned non-Legendary model.', 'Защита: дубликат первого предмета ниже легендарного может заполнить пустую ячейку; после двух кейсов только с дубликатами на этом уровне может выпасть новый предмет ниже легендарного.')}</p>
      </>}
    </details>)}
    {!experience && latest && <div role="status"><ArchiveReceipt receipt={latest} t={t} state={state}/></div>}
  </section>;
}

/** RPG & Incremental 3.0 TEST: what a Sport case of this open tier can still add to the collection. Read-only. */
export function CollectionFacts({ state, tier, t }: { state: DeltaState; tier: ArchiveTier; t: Translate }) {
  const plan = collectionPlan(state).find(x => x.tier === tier);
  if (!plan) return null;
  const best = bestCollectionTier(state)?.tier === tier && tier < archiveTier(state.cleared);
  return <p className="text-sm" data-testid={'archive-collection-facts-'+tier}>
    {best && <strong>{t('Best for the collection','Лучше всего для коллекции')} · </strong>}
    {t('Collection','Коллекция')} {plan.owned}/{plan.total} · {plan.owned < plan.total && plan.newChance === 100
      ? t("each case adds a model you don't own", 'каждый кейс даёт новую модель')
      : plan.owned < plan.total && plan.newChanceUnderOne
      ? t("under 1% chance of a model you don't own", 'шанс новой модели меньше 1%')
      : plan.owned < plan.total
      ? t(`at least ${plan.newChance}% chance of a model you don't own`, `шанс новой модели не меньше ${plan.newChance}%`)
      : t('complete: duplicates advance Merge', 'собрана: дубликаты идут в слияние')}
    {plan.basicMissing.length > 0 && ' · ' + t(`Basic ${6 - plan.basicMissing.length}/6`, `базовая ${6 - plan.basicMissing.length}/6`)}
    {tier < archiveTier(state.cleared) && ' · ' + t('duplicates here advance lower-tier Merge only', 'дубликаты здесь усиливают слияние только этого уровня')}
  </p>;
}

function FocusOffer({ state, tier, active, t, choose }: Omit<PanelProps, 'action'> & { tier: ArchiveTier; choose: (request: ArchiveRequest) => void }) {
  const archive = state.archive!;
  const [slot, setSlot] = useState<ArchiveSlot>('racket');
  const request = { kind: 'focus', slot } as const;
  const target = archiveTarget(tier, slot);
  const owned = archive.owned.includes(target);
  const misses = archive.focus[target] ?? 0;
  return <div className="mt-2 border-t border-white/15 pt-2">
    <p>{t('Focus · ordinary draw + Rare or higher in a chosen slot','Целевой · обычный предмет и редкий или выше в выбранной ячейке')} · {archivePrice(tier, request)} PP</p>
    <label className="flex flex-wrap items-center gap-2">{t('Focus slot', 'Целевая ячейка')}
      <select className={control} value={slot} onChange={e => setSlot(e.target.value as ArchiveSlot)}>
        {ARCHIVE_SLOTS.map(value => <option key={value} value={value}>{localize(t, slots[value])}</option>)}
      </select>
    </label>
    <p className="text-xs">{owned ? t('This tier’s target is already collected.', 'Целевой предмет этого уровня уже в коллекции.') :
      t('Declared target: ', 'Целевой предмет: ') + archiveModelName(t, target) + ' · ' + misses + '/2 ' +
      t('misses before the next Focus second-draw guarantee', 'промахов до гарантии во втором розыгрыше')}</p>
    <p className="text-xs">{tier < 3 ? t('Natural second draw: Rare 85%, Epic 15%.', 'Второй розыгрыш: редкая 85%, эпическая 15%.') :
      t('Natural second draw: Rare 85%, Epic 14%, Legendary 1%.', 'Второй розыгрыш: редкая 85%, эпическая 14%, легендарная 1%.')}</p>
    <button type="button" className={control} disabled={!active || !archivePurchaseAllowed(state, tier, request, archive.revision)}
      onClick={() => choose(request)}>{t('Buy & open Focus', 'Купить и открыть целевой')}</button>
  </div>;
}

export function ExperienceReceipt({receipt,state,action,active,t,history=false,finalUx,artDirection}: PanelProps & {receipt:ArchiveCase;history?:boolean}) {
  const [kept,setKept]=useState(false);
  const identityProof=typeof window!=='undefined'&&['bplus-sport-representative-kit','bplus-sport-athlete-identity','bplus-sport-hybrid-art','bplus-sport-integrated-match'].includes(new URLSearchParams(window.location.search).get('sportfirst')??'');
  const compactIdentity=identityProof&&['bplus-sport-athlete-identity','bplus-sport-hybrid-art','bplus-sport-integrated-match'].includes(new URLSearchParams(window.location.search).get('sportfirst')??'');
  const archive=state.archive!;
  const count=archive.owned.filter(id=>archiveModel(id).tier===receipt.tier).length;
  const total=ARCHIVE_MODELS.filter(model=>model.tier===receipt.tier).length;
  const draw=receipt.draws[0]!;
  const model=archiveModel(draw.id);
  const comparison=modelDelta(state,draw.id);
  const equipped=comparison.current===draw.id;
  const axes=['power','agility','control'] as const;
  const labels=[t('Power','Сила'),t('Agility','Ловкость'),t('Control','Контроль')];
  const duplicateLine = draw.duplicate ? datedDuplicateLine(state, receipt, draw.id, t) : undefined;
  const previous=comparison.current?archiveModel(comparison.current).bonus:{power:0,agility:0,control:0};
  return <section className={"padel-inset rounded-xl p-3 flex flex-col gap-2 break-words"+(compactIdentity&&draw.id==='1:jersey:common'&&!draw.duplicate&&!history?" identity-compact-receipt":"")} data-testid="archive-receipt" data-rarity={finalUx?model.grade:undefined}>
    <div className="flex items-start gap-3" data-testid="archive-item-reveal">
      <div className="shrink-0 pt-1"><ArchiveArt artDirection={artDirection} slot={model.slot} id={model.id} large/></div>
      <div className="min-w-0"><p className="text-xs text-[var(--padel-muted)]">{draw.duplicate?t('Duplicate','Дубликат'):t('New model','Новая модель')} · {receipt.kind==='earned'?t('Earned case','Заработанный кейс'):t('Sport case','Спортивный кейс')}</p><h3 className="font-bold">{finalUx?localize(t,series[model.tier])+' · '+localize(t,identity[model.grade])+' '+localize(t,slots[model.slot]):archiveModelName(t,draw.id,true)}</h3>{finalUx&&<p className="text-sm">{localize(t,grades[model.grade])} · {tierLabel(t,model.tier)}</p>}</div>
    </div>
    {identityProof&&draw.id==='1:jersey:common'&&!draw.duplicate&&!history&&<div className="kit-identity-receipt" data-testid="kit-identity-receipt"><svg viewBox="-26 -55 52 58" aria-hidden="true" className="kit-identity-art"><MasterclassAthlete athlete="hero" pose="ready" artDirection={artDirection} {...artKit(archive.equipped)}/></svg><div className="min-w-0"><strong>{state.athlete.athleteName}</strong><p className="text-sm">{compactIdentity?t('Wearing now','Сейчас надето'):t('Current equipped kit','Текущий комплект')}</p><p className="text-xs" aria-live="polite">{compactIdentity?(equipped?t('New jersey','Новая футболка'):t('Previous jersey','Прежняя футболка')):equipped?t('Backyard Rally Jersey equipped','Футболка Backyard Rally надета'):t('Jersey not equipped','Новая футболка не надета')}</p></div></div>}
    {draw.protection==='apparel' && <p className="text-xs">{t('Filled a missing outfit slot','Заполнен недостающий слот комплекта')}</p>}
    {!draw.duplicate && <div className="text-sm" data-testid="archive-item-comparison">
      <p className="text-xs">{equipped?t('Equipped attributes','Характеристики экипировки'):t('Equipped → new','Текущая → новая')}</p>
      {axes.map((axis,i)=><p key={axis}>{labels[i]}: {equipped?Number(model.bonus[axis].toFixed(2)):<>{Number(previous[axis].toFixed(2))} → {Number(model.bonus[axis].toFixed(2))} ({signed(comparison.values[i]!)})</>}</p>)}
    </div>}
    {!draw.duplicate && !history && !equipped && !kept && <div className="flex flex-wrap gap-2">
      <button type="button" className={control+' font-bold'} data-testid="archive-direct-equip" disabled={!active||Boolean(state.draft)} onClick={()=>void action(s=>equipArchiveModel(s,draw.id,archive.revision))}>{t('Equip','Экипировать')}</button>
      <button type="button" className={control} onClick={()=>setKept(true)}>{t('Keep current','Оставить текущую')}</button>
    </div>}
    {!draw.duplicate && (equipped||kept) && <p className="text-sm">{equipped?t('Equipped','Экипировано'):t('Current equipment kept','Текущая экипировка сохранена')}</p>}
    <p className="text-sm">{localize(t,series[receipt.tier])} · {count}/{total} {t('collected','в коллекции')}</p>
    {duplicateLine && <p className="text-xs">{duplicateLine}</p>}
    <p className="text-xs">{pilotCaseRewards(receipt, t) ?? <>{receipt.ppHalf>0?'+':''}{receipt.ppHalf/2} PP{draw.duplicate?' · +'+formatCashCents(receipt.cashCents)+' '+t('duplicate compensation','компенсация за дубликат'):''}</>}</p>
  </section>;
}

export function ArchiveSetFeedback({state,t}:Pick<PanelProps,'state'|'t'>) {
  const progress=archiveSetProgress(state);
  if(!progress)return null;
  const category=state.last?.archiveReward;
  return <section className="padel-inset rounded-xl p-2 text-sm" data-testid="archive-set-feedback">
    <strong>{category==='career'?t('Career set','Карьерный сет'):category==='shutout'?t('Scoreless defeat','Сухое поражение'):t('Practice set','Тренировочный сет')}</strong>
    <p>{progress.advanced?t('+1 eligible set','+1 зачётный сет'):t('No eligible set added','Без зачётного сета')} · +{progress.awarded} PP {t('from sets','за сеты')}</p>
    <progress className="block w-full h-2" max={8} value={progress.remainder} aria-label={t('Eligible sets toward next PP reward','Зачётные сеты до следующей награды PP')}/>
    <p>{progress.remainder}/8 · {8-progress.remainder} {t('eligible sets to next reward','зачётных сетов до награды')}</p>
    {category!=='career' && <p>{t('Cash and XP consolation; no renewable PP for this set.','Утешительные Cash и XP; без возобновляемых PP за этот сет.')}</p>}
  </section>;
}
