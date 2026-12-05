import { canStartActivity, activityDurationSec, computeExpectedWorkPayCents } from '../../../core/engine';
import { ArrowRight, Check, Dumbbell, Moon, Package, ShoppingBag, Utensils } from 'lucide-react';
import { useGameStore } from '../../../application/store/gameStore';
import { ACTIVITIES_CATALOG, EQUIPMENT_CATALOG } from '../../../content/catalogs/gameCatalog';
import { formatCashCents } from '../../../core/economy/ledger';
import { isFeatureUnlocked } from '../../../core/discovery/discovery';
import type { RoomHotspotId } from '../../../game/bridge/gameBridge';
import { BottomSheet } from '../BottomSheet';
import { RacketThumbnail } from '../RacketThumbnail';

export function RoomObjectSheet({
  hotspot,
  onClose,
  onOpenUpgrade,
}: {
  hotspot: RoomHotspotId | null;
  onClose: () => void;
  onOpenUpgrade: () => void;
}) {
  const state = useGameStore((s) => s.state);
  const nowMs = useGameStore((s) => s.nowMs);
  const cmdStartActivity = useGameStore((s) => s.cmdStartActivity);
  const cmdQueueActivity = useGameStore((s) => s.cmdQueueActivity);
  const cmdEquipOwnedItem = useGameStore((s) => s.cmdEquipOwnedItem);
  const cmdCancelDelivery = useGameStore((s) => s.cmdCancelDelivery);
  const openShopFocused = useGameStore((s) => s.openShopFocused);

  if (!hotspot) return null;

  const isBusy = Boolean(state.activeActivity);
  const shopUnlocked = isFeatureUnlocked(state, 'pro_shop');

  const triggerAct = (actId: string) => {
    if (isBusy) cmdQueueActivity(actId);
    else cmdStartActivity(actId);
    onClose();
  };

  if (hotspot === 'racket_rack') {
    const ownedRackets = state.ownedItemIds
      .map((id) => EQUIPMENT_CATALOG[id])
      .filter((i): i is NonNullable<typeof i> => Boolean(i && i.slot === 'racket'));
    const equippedId = state.equippedItems.racket;

    return (
      <BottomSheet
        open
        onClose={onClose}
        title="Wall Racket Rack"
        subtitle="Swap owned padel rackets anytime — each frame has genuine trade-offs"
      >
        <div className="flex flex-col gap-2">
          {ownedRackets.map((racket) => {
            const isEquipped = racket.id === equippedId;
            return (
              <div
                key={racket.id}
                className={`rounded-xl p-3 border flex items-center justify-between gap-2.5 ${
                  isEquipped
                    ? 'bg-[#211E33] border-[#E8A449]/45'
                    : 'bg-[#13111B] border-[#FFE8C8]/10'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  {racket.racketSpecs && (
                    <RacketThumbnail style={racket.racketSpecs.visualStyle} size={42} />
                  )}
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#F5EFE6] truncate">{racket.name}</div>
                    <div className="text-[11px] text-[#B5ABA0] truncate">{racket.effectSummary}</div>
                  </div>
                </div>
                {isEquipped ? (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#62BF94] shrink-0">
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Active</span>
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => cmdEquipOwnedItem(racket.id)}
                    className="min-h-[38px] px-3 rounded-lg bg-[#262238] hover:bg-[#E8A449] hover:text-[#14131A] text-xs font-semibold text-[#F5EFE6] shrink-0"
                  >
                    Equip
                  </button>
                )}
              </div>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => {
            onClose();
            if (shopUnlocked) openShopFocused('racket_light_control');
            else onOpenUpgrade();
          }}
          className="min-h-[44px] px-3.5 rounded-xl bg-[#E8A449] text-[#14131A] text-xs font-bold flex items-center justify-between"
        >
          <span className="inline-flex items-center gap-2">
            <ShoppingBag className="w-4 h-4" aria-hidden="true" />
            <span>Compare Specialized Rackets</span>
          </span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </button>
      </BottomSheet>
    );
  }

  if (hotspot === 'parcel') {
    const activeDeliveries = state.deliveries.filter(
      (d) => d.status === 'ordered' || d.status === 'in_transit',
    );
    return (
      <BottomSheet
        open
        onClose={onClose}
        title="Delivery Parcel"
        subtitle="Courier packages arrive automatically — even while offline"
      >
        {activeDeliveries.length === 0 ? (
          <p className="text-xs text-[#C6BCB0]">No deliveries currently in transit.</p>
        ) : (
          activeDeliveries.map((del) => {
            const item = EQUIPMENT_CATALOG[del.itemId];
            const remSec = Math.max(0, Math.ceil((del.arrivalAtMs - nowMs) / 1000));
            const canCancel = del.status === 'ordered' && nowMs < del.dispatchAtMs;
            return (
              <div
                key={del.orderId}
                className="rounded-xl bg-[#13111B] border border-[#FFE8C8]/10 p-3 flex items-center justify-between gap-2"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Package className="w-5 h-5 text-[#E8A449] shrink-0" aria-hidden="true" />
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#F5EFE6] truncate">
                      {item?.name ?? del.itemId}
                    </div>
                    <div className="text-[11px] font-mono-nums text-[#B5ABA0]">
                      {del.status === 'ordered' ? 'Packing' : 'In Transit'} · {remSec}s left
                    </div>
                  </div>
                </div>
                {canCancel && (
                  <button
                    type="button"
                    onClick={() => cmdCancelDelivery(del.orderId)}
                    className="min-h-[38px] px-2.5 rounded-lg border border-[#E37A74]/35 text-xs text-[#E37A74]"
                  >
                    Refund
                  </button>
                )}
              </div>
            );
          })
        )}
      </BottomSheet>
    );
  }

  // Room furniture hotspots (bed, training_gear, desk, decor, door)
  const hotspotMeta: Record<
    Exclude<RoomHotspotId, 'racket_rack' | 'parcel'>,
    { title: string; itemId?: string; actions: string[] }
  > = {
    bed: {
      title: 'Recovery Bed',
      itemId: state.equippedItems.bed,
      actions: ['rest_bed_recovery', 'eat_pantry_bowl'],
    },
    training_gear: {
      title: 'Home Training Corner',
      itemId: state.equippedItems.training_gear,
      actions: ['train_home_ball_control', 'train_strength_circuit', 'rest_stretch_walk'],
    },
    desk: {
      title: 'Tactics & Grip Desk',
      itemId: state.equippedItems.desk,
      actions: ['train_wall_drills', 'work_cafe_shift'],
    },
    decor: {
      title: 'Athlete Living Space',
      itemId: state.equippedItems.decor,
      actions: ['rest_stretch_walk', 'eat_pantry_bowl'],
    },
    door: {
      title: 'Sports Bag & Front Door',
      actions: ['train_park_run', 'work_courier_run', 'train_wall_drills'],
    },
  };

  const meta = hotspotMeta[hotspot];
  const equippedItem = meta.itemId ? EQUIPMENT_CATALOG[meta.itemId] : null;

  return (
    <BottomSheet
      open
      onClose={onClose}
      title={meta.title}
      subtitle={equippedItem ? `${equippedItem.name} · ${equippedItem.effectSummary}` : 'Head out to train or earn court funds'}
    >
      <div className="flex flex-col gap-2">
        {meta.actions.map((actId) => {
          const act = ACTIVITIES_CATALOG[actId];
          if (!act) return null;
          const gate = isBusy ? { allowed: state.activityQueue.length < 2 } : canStartActivity(state, actId);
          const Icon =
            act.category === 'rest'
              ? Moon
              : act.category === 'food'
                ? Utensils
                : Dumbbell;
          return (
            <button
              key={act.id}
              type="button"
              disabled={!gate.allowed}
              onClick={() => triggerAct(act.id)}
              className="min-h-[46px] px-3.5 py-2 rounded-xl bg-[#232032] hover:bg-[#2F2A45] disabled:opacity-60 text-left flex items-center justify-between gap-2 transition-colors"
            >
              <div className="flex items-center gap-2 min-w-0">
                <Icon className="w-4 h-4 text-[#E8A449] shrink-0" aria-hidden="true" />
                <div className="min-w-0">
                  <div className="text-xs font-bold text-[#F5EFE6] truncate">
                    {isBusy ? `Queue ${act.name}` : act.name}
                  </div>
                  <div className="text-[11px] font-mono-nums text-[#B5ABA0]">
                    {activityDurationSec(state, act)}s · {act.basePayCents > 0 ? `+${formatCashCents(computeExpectedWorkPayCents(state, act.id))}` : act.costCents > 0 ? formatCashCents(act.costCents) : '$0 Free'}
                  </div>
                </div>
              </div>
              <span className="text-xs font-bold text-[#E8A449] shrink-0">
                {isBusy ? 'Queue' : 'Start'}
              </span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => {
            onClose();
            onOpenUpgrade();
          }}
          className="min-h-[44px] px-3.5 rounded-xl border border-[#FFE8C8]/14 hover:bg-[#232032] text-xs font-semibold text-[#E8A449] flex items-center justify-between"
        >
          <span>Inspect Next Gear Upgrade</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </button>
      </div>
    </BottomSheet>
  );
}
