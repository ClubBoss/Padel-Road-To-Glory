import { ACTIVITIES_CATALOG } from '../../content/catalogs/gameCatalog';
import { useState } from 'react';
import { useGameStore } from '../../application/store/gameStore';
import { canStartActivity, computeExpectedWorkPayCents } from '../../core/engine';
import { formatCashCents } from '../../core/economy/ledger';
import { townPlaces, type TownPlaceId } from '../../core/world/townPlaces';
import { BottomSheet } from './BottomSheet';

const sites = [
  { id: 'home', x: 7, y: 6, color: '#CF8B6A' },
  { id: 'cafe', x: 38, y: 6, color: '#D7AD66' },
  { id: 'gym', x: 69, y: 6, color: '#819BB0' },
  { id: 'park', x: 7, y: 56, color: '#6EA878' },
  { id: 'club', x: 38, y: 56, color: '#65A9C8' },
  { id: 'shop', x: 69, y: 56, color: '#B49AC9' },
] as const;

function Building({ id, color }: { id: TownPlaceId; color: string }) {
  return <svg viewBox="0 0 88 58" shapeRendering="crispEdges" className="w-full h-auto max-h-[58px]" aria-hidden="true">
    <path d="M6 47H82V53H6Z" fill="#243E36" opacity=".65"/>
    {id === 'park' ? <>
      <rect x="8" y="29" width="72" height="21" rx="4" fill="#47775A"/>
      <path d="M13 48L73 31" stroke="#D6C49B" strokeWidth="7"/>
      {[18,65].map(x => <g key={x}><rect x={x-2} y="24" width="4" height="19" fill="#906743"/><rect x={x-11} y="8" width="22" height="23" rx="5" fill={color}/><rect x={x-7} y="6" width="12" height="9" fill="#95BF80"/></g>)}
      <rect x="35" y="36" width="18" height="4" fill="#B99163"/>
    </> : id === 'club' ? <>
      <rect x="5" y="6" width="78" height="44" rx="3" fill="#294D62" stroke="#B2DBE5" strokeWidth="2"/>
      <rect x="11" y="11" width="66" height="34" fill={color}/>
      <path d="M11 28H77M44 11V45M11 18H77M11 38H77" stroke="#E4EDE7" strokeWidth="1.4"/>
      <path d="M9 28H79" stroke="#253B4B" strokeWidth="3"/>
      <circle cx="30" cy="19" r="4" fill="#F5C36D"/><circle cx="59" cy="37" r="4" fill="#F5C36D"/>
    </> : <>
      <path d="M12 17H76V49H12Z" fill={color} stroke="#35434A" strokeWidth="2"/><path d="M66 21H76V49H66Z" fill="#35434A" opacity=".28"/><path d="M14 45H74V49H14Z" fill="#775744" opacity=".55"/>
      <path d="M7 20L16 7H72L81 20Z" fill="#6D4D4A" stroke="#293B43" strokeWidth="2"/><path d="M17 10H71M13 14H75M9 18H79" stroke="#A57864" strokeWidth="1.5"/>
      <rect x="36" y="30" width="16" height="19" fill="#34454F"/>
      <rect x="19" y="26" width="12" height="11" fill="#F6D89B"/><rect x="57" y="26" width="12" height="11" fill="#F6D89B"/><path d="M25 26V37M19 31H31M63 26V37M57 31H69" stroke="#70564D" strokeWidth="1"/>
      {id === 'cafe' && <path d="M12 22H76V29H12Z" fill="#F0D2A0" stroke="#A06851" strokeWidth="2"/>}
      {id === 'gym' && <path d="M34 16H54M34 12V20M54 12V20" stroke="#E7E4D5" strokeWidth="4"/>}
      {id === 'shop' && <path d="M42 10L49 17L42 24L35 17Z" fill="#F6D89B"/>}
    </>}
  </svg>;
}

export function TownMap({ onShop }: { onShop: () => void }) {
  const state = useGameStore(s => s.state);
  const start = useGameStore(s => s.cmdStartActivity);
  const queue = useGameStore(s => s.cmdQueueActivity);
  const navigate = useGameStore(s => s.setActiveTab);
  const locked = useGameStore(s => s.futureSchemaLocked || s.multiTabConflict || s.careerMatchSaving);
  const [selected, setSelected] = useState<TownPlaceId | null>(null);
  const places = townPlaces(state);
  const place = places.find(p => p.id === selected);
  const busy = Boolean(state.activeActivity);
  const activeLocation = state.activeActivity ? ACTIVITIES_CATALOG[state.activeActivity.activityId]?.location : 'home';
  return <section data-testid="town-map" className="flex flex-col gap-2">
    <div className="relative overflow-hidden rounded-2xl border border-[#72968A]/50 bg-[#416A61] aspect-[1.04]" aria-label="Neighborhood map">
      <svg viewBox="0 0 100 84" preserveAspectRatio="none" className="absolute inset-0 w-full h-full" aria-hidden="true">
        <rect width="100" height="84" fill="#416A61"/>{Array.from({length:12},(_,i)=><path key={i} d={"M"+(i*9)+" 0V84"} stroke="#82A274" opacity=".08" strokeWidth="4"/>)}<path d="M0 41H100M34 0V84M65 0V84" stroke="#B6A58B" strokeWidth="7"/>
        <path d="M0 41H100M34 0V84M65 0V84" stroke="#E3D0A6" strokeDasharray="2 3" strokeWidth=".5"/>
        {[3,96].map(x => [8,25,57,76].map(y => <circle key={x+':'+y} cx={x} cy={y} r="2.8" fill="#30534D"/>))}
      </svg>
      {sites.map(site => {
        const p = places.find(p => p.id === site.id)!;
        const here = activeLocation === (site.id === 'club' ? 'court' : site.id === 'shop' ? 'pro_shop' : site.id);
        return <button key={site.id} type="button" data-testid={'town-place-' + site.id}
          aria-label={p.name + (p.unlocked ? '' : ' (locked)')} onClick={() => setSelected(site.id)}
          style={{ left: site.x + '%', top: site.y + '%' }}
          className={'absolute w-[24%] min-h-[44px] rounded-lg flex flex-col items-center px-1 py-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#F6D89B] ' + (p.unlocked ? 'bg-[#203A3A]/70' : 'bg-[#203A3A]/90 opacity-70')}>
          {here && <span className="absolute -top-1 right-0 rounded bg-[#F6D89B] px-1 text-[10px] font-bold text-[#293B43]" data-testid="town-current-place">{busy ? 'Busy' : 'You'}</span>}
          <Building id={site.id} color={site.color}/><span className="text-xs font-bold text-[#FFF3D9] leading-tight text-center">{p.name}{!p.unlocked ? ' (locked)' : ''}</span>
        </button>;
      })}
    </div>
    <p className="text-xs text-[#B5ABA0]">Explore your neighborhood. Tap a building to visit.</p>
    <details className="rounded-xl bg-[#191624] px-3 py-2"><summary className="text-xs font-semibold min-h-[44px]">Places list</summary><div className="grid grid-cols-2 gap-1">
      {places.map(p => <button key={p.id} type="button" onClick={() => setSelected(p.id)} className="min-h-[44px] rounded-lg bg-[#29243C] text-xs">{p.name}</button>)}
    </div></details>
    <BottomSheet open={Boolean(place)} onClose={() => setSelected(null)} title={place?.name ?? 'Town'} subtitle={place?.subtitle}>
      {place && !place.unlocked ? <p className="text-sm text-[#C6BCB0]">Complete your first training session to discover the club.</p> : place && <>
        {place.id === 'home' && <button type="button" onClick={() => navigate('home')} className="min-h-[44px] rounded-xl bg-[#62BF94] text-[#14131A] font-bold text-sm">Go home</button>}
        {place.id === 'club' && <button type="button" onClick={() => navigate('court')} className="min-h-[44px] rounded-xl bg-[#62BF94] text-[#14131A] font-bold text-sm">Prepare match</button>}
        {place.id === 'shop' && <button type="button" onClick={() => { setSelected(null); onShop(); }} className="min-h-[44px] rounded-xl bg-[#E8A449] text-[#14131A] font-bold text-sm">Browse equipment</button>}
        {place.activities.map(act => {
          const check = canStartActivity(state, act.id, busy);
          const disabled = locked || (busy ? state.activityQueue.length >= 2 : !check.allowed);
          return <div key={act.id} className="rounded-xl bg-[#13111B] p-3 flex flex-col gap-1">
            <div className="flex items-center justify-between gap-2"><strong className="text-sm">{act.name}</strong><span className="text-xs text-[#E8A449]">{act.durationSec}s</span></div>
            <p className="text-xs text-[#B5ABA0]">{act.category === 'work' ? 'Earn ' + formatCashCents(computeExpectedWorkPayCents(state, act.id)) : act.costCents ? 'Cost ' + formatCashCents(act.costCents) : 'Free'} · {act.description}</p>
            {!check.allowed && <p className="text-xs text-[#E37A74]">{check.reason}</p>}
            {busy && state.activityQueue.length >= 2 && <p className="text-xs text-[#E37A74]">Queue full. Edit it at home.</p>}
            <button type="button" data-testid={'town-action-' + act.id} disabled={disabled} onClick={() => { if (busy) queue(act.id); else start(act.id); setSelected(null); navigate('home'); }}
              className="min-h-[44px] rounded-lg bg-[#29243C] text-sm font-semibold disabled:opacity-50">{busy ? 'Queue' : 'Start'}</button>
          </div>;
        })}
      </>}
    </BottomSheet>
  </section>;
}
