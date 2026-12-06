import { useState, type ReactNode } from 'react';
import { EQUIPMENT_CATALOG } from '../../content/catalogs/gameCatalog';
import { formatCashCents } from '../../core/economy/ledger';
import { heroArt } from '../../game/assets/livingAthleteArt';
import { RacketThumbnail } from '../../ui/components/RacketThumbnail';
import { MasterclassAthlete } from '../w19/visual/MasterclassAthlete';
import { DELTA_TIER_ENTRY_CENTS, equipDeltaEdition, type DeltaState } from '../w19/deltaEngine';
import { lootState, openPrize, resolvePrizeChoice, PRIZE_CATALOG, toggleChampionShirt, type PrizeItem } from './earnedLoot';

const button = 'min-h-[44px] rounded-lg padel-control px-3 py-2 text-sm font-semibold disabled:opacity-45';
const panel = 'rounded-xl border border-[#bfa17a]/35 bg-[#18252c] p-3 flex flex-col gap-2';
type Action = (fn: (state: DeltaState) => DeltaState, origin?: string) => void;
type Localize = (en: string, ru: string) => string;
const itemName = (item: PrizeItem, t: Localize) => ({
  'club-pin': t('First club pin','Значок первой победы'),
  'champion-shirt': t('Champion jersey','Форма чемпиона'),
  placement: t('Placement Carbon','Карбон Контроль'),
  overhead: t('Overhead Carbon','Карбон Атака'),
})[item];

export function PrizeBag() {
  return <svg aria-hidden="true" width="64" height="64" viewBox="0 0 64 64" className="shrink-0" shapeRendering="crispEdges">
    <rect x="5" y="10" width="54" height="48" rx="7" fill="#101d27"/>
    <path d="M21 20v-8h22v8h-4v-4H25v4z" fill="#d9bc82"/>
    <path d="M9 24h46v29H9z" fill="#243c47" stroke="#d7aa65" strokeWidth="2"/>
    <path d="M12 27h12v23H12zM40 27h12v23H40z" fill="#3e6b68"/>
    <path d="M24 24h16v29H24z" fill="#b17d47"/>
    <path d="M32 30l8 6-8 11-8-11z" fill="#f3d395"/>
    <path d="M29 35h6v7h-6z" fill="#38545a"/>
  </svg>;
}
export function EarnedPrizePanel({ state, t, onChange, disabled, latestOnly = false, compact = false, feedback, compactLabel, history = false }: {
  state: DeltaState; t: Localize; onChange: Action; disabled: boolean; latestOnly?: boolean; compact?: boolean; feedback?: ReactNode; compactLabel?: string; history?: boolean
}) {
  const l = lootState(state);
  const [animate, setAnimate] = useState('');
  if (!l) return null;
  const latest = l.prizes.filter(p => !latestOnly || p.seq === state.matchSeq);
  if (latestOnly && !latest.length) return null;
  const body = <section className={panel} data-testid="v8b-prizes">
    <h2 className="font-bold text-[#f4c87a]">{t('Sporting prizes','Спортивные награды')}</h2>
    {!latestOnly && l.mode === 'choice' && <p className="text-xs">{t('Full cash is credited immediately. Eligible titles offer a fixed frame at its normal workshop price; keeping cash is always free.','Все призовые начисляются сразу. За подходящий титул можно выбрать ракетку по обычной цене мастерской или сохранить деньги.')}</p>}
    {!latestOnly && l.mode !== 'choice' && <p className="text-xs">{t('First win and first title: keepsakes. Titles 2–4: one carbon frame from the existing $90 workshop range replaces $90 of that title purse, or the full Cash purse if already owned. Each milestone prize can be earned once.','Первая победа и первый титул: памятные награды. Титулы 2–4: ракетка за $90 из мастерской вместо $90 призовых, либо все призовые деньгами, если ракетка уже есть. Каждая такая награда выдаётся один раз.')}</p>}
    {!latest.length && <p className="text-sm">{t('Win your first club set to earn a keepsake.','Выиграйте первый клубный сет, чтобы получить памятную награду.')}</p>}
    {latest.map(p => <div key={p.id} data-testid={'v8b-prize-'+p.id} className={'rounded-lg border border-white/15 p-2 flex flex-col gap-2 '+(animate===p.id && p.opened ? 'motion-safe:[animation:celebration-slide_220ms_ease-out]' : '')}>
      <p className="text-xs text-[#f4c87a]">{p.id==='first-win' ? t('First club victory','Первая победа клуба') : t('Career title ','Титул карьеры ')+p.id.slice(-1)}</p>
      {!p.opened ? <>
        <div className="flex items-center gap-2"><PrizeBag/><p className="text-sm">{t('Earned prize bag. Your reward is already saved; opening is optional.','Призовая сумка уже сохранена; открывать необязательно.')}</p></div>
        <button type="button" className={button} disabled={disabled} onClick={()=>{setAnimate(p.id);onChange(s=>openPrize(s,p.id));}}>{t('Open prize bag','Открыть призовую сумку')}</button>
        <button type="button" className={button} disabled={disabled} onClick={()=>{setAnimate('');onChange(s=>openPrize(s,p.id));}}>{t('Reveal without animation','Показать без анимации')}</button>
      </> : <div className="flex items-center gap-3">
        {p.item==='placement'||p.item==='overhead' ? <RacketThumbnail style={PRIZE_CATALOG[p.item].appearance} size={56}/> :
          <div aria-hidden="true" className="text-3xl text-[#f4c87a]">{p.item==='club-pin'?'✦':'★'}</div>}
        <div className="min-w-0"><strong>{itemName(p.item,t)}</strong>
          <p className="text-xs">{p.choice === 'pending' ? t('Full cash received. Optional equipment choice.','Все призовые получены. Выбор ракетки необязателен.') : p.choice === 'cash' ? t('Full cash retained','Все призовые сохранены') : p.cashRetained ? t('Already owned — full Cash purse retained (including ','Уже есть — все призовые деньгами (включая ')+formatCashCents(p.cashRetained)+')' :
            p.spent ? (history ? t('Frame recorded · from title purse: ','Ракетка сохранена · из призовых: ') : t('New frame owned; from title purse: ','Новая ракетка; из призовых: '))+formatCashCents(p.spent) : t('Cosmetic keepsake — no sporting power','Памятная награда без бонуса к игре')}</p>
        </div>
      </div>}
      {p.choice === 'pending' && <div className="grid grid-cols-2 gap-1"><button className={button} disabled={disabled} onClick={()=>onChange(s=>resolvePrizeChoice(s,p.id,'cash'))}>{t('Keep cash','Оставить деньги')}</button><button className={button} disabled={disabled || Boolean(state.draft) || state.athlete.economy.cashCents < DELTA_TIER_ENTRY_CENTS || state.workshop?.[p.item as 'placement'|'overhead'] !== undefined} onClick={()=>onChange(s=>resolvePrizeChoice(s,p.id,'gear'), 'prize')}>{t('Get frame','Получить ракетку')} · $90</button></div>}
      {p.seq === state.matchSeq && feedback}
    </div>)}
  </section>;
  return compact && latestOnly ? <details className="rounded-lg padel-inset px-2"><summary className="min-h-[44px] flex items-center cursor-pointer text-sm font-semibold" data-testid="v8c-reward-summary">{compactLabel ?? t('Earned reward','Полученная награда')} · {latest.length}</summary>{body}</details> : body;
}
export function LootIdentity({ state, t, onChange, disabled, kit }: {
  state: DeltaState; t: Localize; onChange: Action; disabled: boolean; kit: number
}) {
  const l = lootState(state);
  if (!l) return null;
  const racket = state.athlete.equippedItems.racket;
  const visual = EQUIPMENT_CATALOG[racket]?.racketSpecs?.visualStyle ?? 'starter';
  const active = state.workshop?.active ?? 'original';
  const ownsShirt = l.prizes.some(p=>p.item==='champion-shirt');
  return <section className={panel} data-testid="v8b-identity">
    <h2 className="font-bold text-[#f4c87a]">{t('My kit','Моя экипировка')}</h2>
    <div className="flex items-center gap-3">
      <svg role="img" aria-label={t('Athlete holding equipped racket','Спортсмен с выбранной ракеткой')} data-testid="v8b-equipped-athlete" data-racket={racket} viewBox="-28 -54 56 58" width="104" height="112" className="shrink-0 rounded-lg bg-[#243c47]">
        <MasterclassAthlete athlete={heroArt(kit)} pose="ready" racketStyle={visual} championShirt={l.championShirt}/>
      </svg>
      <div className="min-w-0"><strong>{active==='original' ? t('Original frame','Исходная ракетка') : itemName(active,t)}</strong><p className="text-xs">{t('Equipped now','Экипировано')}</p>
        <p className="text-xs">{t('Career jersey and pin do not change stats.','Форма и значок не меняют характеристики.')}</p></div>
    </div>
    {ownsShirt && <button type="button" className={button} disabled={disabled} aria-pressed={l.championShirt} onClick={()=>onChange(toggleChampionShirt)}>{l.championShirt?t('Wear original jersey','Надеть исходную форму'):t('Wear champion jersey','Надеть форму чемпиона')}</button>}
    <p className="text-xs">{t('Carbon collection','Коллекция карбоновых ракеток')} · {Number(state.workshop?.placement!==undefined)+Number(state.workshop?.overhead!==undefined)}/2</p>
    {(['placement','overhead'] as const).map(item=>{
      const owned=state.workshop?.[item]!==undefined;
      const profile=PRIZE_CATALOG[item];
      return <div key={item} className="rounded-lg border border-white/15 p-2 flex flex-col gap-1" data-testid={'v8b-owned-'+item}>
        <div className="flex items-center gap-2"><RacketThumbnail style={profile.appearance}/><div className="min-w-0"><strong className="text-sm">{itemName(item,t)}</strong><p className="text-xs">{t('Academy carbon','Карбон академии')} · {item==='placement'?t('Control','Контроль'):t('Attack','Атака')}</p></div></div>
        <p className="text-xs">{owned ? active===item?t('Equipped','Экипирована'):t('Owned','В коллекции') : state.cleared<2?t('Unlock after title 2','После второго титула'):t('Available in workshop','Доступна в мастерской')+' · '+formatCashCents(DELTA_TIER_ENTRY_CENTS)}</p>
        {owned && active!==item && <button type="button" className={button} disabled={disabled||Boolean(state.draft)} onClick={()=>onChange(s=>equipDeltaEdition(s,item))}>{t('Equip','Экипировать')}</button>}
      </div>;
    })}
    {active!=='original' && <button type="button" className={button} disabled={disabled||Boolean(state.draft)} onClick={()=>onChange(s=>equipDeltaEdition(s,'original'))}>{t('Equip original','Экипировать исходную')}</button>}
  </section>;
}
