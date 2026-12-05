import { ACTIVITIES_CATALOG } from '../../content/catalogs/gameCatalog';
import { useState } from 'react';
import { useGameStore } from '../../application/store/gameStore';
import { activityDurationSec, canStartActivity, computeExpectedWorkPayCents } from '../../core/engine';
import { formatCashCents } from '../../core/economy/ledger';
import { townPlaces, type TownPlaceId } from '../../core/world/townPlaces';
import { BottomSheet } from './BottomSheet';

const sites: readonly TownPlaceId[] = ['home', 'cafe', 'gym', 'park', 'club', 'shop'];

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
  const activityId = state.activeActivity?.activityId;
  const activeLocation = activityId === 'work_proshop_desk' ? 'pro_shop' : activityId ? ACTIVITIES_CATALOG[activityId]?.location : 'home';
  return <section data-testid="town-map" className="flex flex-col gap-2">
    <div className="town-scene" aria-label="Neighborhood map">
      <img src="/assets/w07/town.webp" width="624" height="600" alt="" className="town-scene-art" />
      {sites.map(id => {
        const p = places.find(place => place.id === id)!;
        const here = activeLocation === (id === 'club' ? 'court' : id === 'shop' ? 'pro_shop' : id);
        return <button key={id} type="button" data-testid={'town-place-' + id}
          aria-label={p.name + (p.unlocked ? '' : ' (locked)')} onClick={() => setSelected(id)}
          className="town-destination">
          {here && <span className="town-presence" data-testid="town-current-place">{busy ? 'Busy' : 'You'}</span>}
          <span className="town-name">{p.name}{!p.unlocked ? ' (locked)' : ''}</span>
        </button>;
      })}
    </div>
    <p className="text-xs text-[#C6BCB0] px-1">
      Tap any neighborhood venue to work, train, shop for gear, or head to the padel club.
    </p>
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
            <div className="flex items-center justify-between gap-2"><strong className="text-sm">{act.name}</strong><span className="text-xs text-[#E8A449]">{activityDurationSec(state, act)}s</span></div>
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
