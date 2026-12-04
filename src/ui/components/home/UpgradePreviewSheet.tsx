import { ArrowRight, CheckCircle2, Package, ShoppingBag, Sparkles } from 'lucide-react';
import { useGameStore } from '../../../application/store/gameStore';
import { EQUIPMENT_CATALOG } from '../../../content/catalogs/gameCatalog';
import { isFeatureUnlocked } from '../../../core/discovery/discovery';
import { formatCashCents, getDiscretionaryCashCents } from '../../../core/economy/ledger';
import { getNextImprovementPreview } from '../../../core/progression/effects';
import { getEquipmentThumbnailUrl } from '../../../game/assets/spriteCatalog';
import { HousingChoices } from './HousingChoices';
import { BottomSheet } from '../BottomSheet';
import { RacketThumbnail } from '../RacketThumbnail';

function formatCountdown(ms: number): string {
  const sec = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return m > 0 ? `${m}m ${s.toString().padStart(2, '0')}s` : `${s}s`;
}

export function UpgradePreviewSheet({
  open,
  onClose,
  showHousing = false,
}: {
  open: boolean;
  onClose: () => void;
  showHousing?: boolean;
}) {
  const state = useGameStore((s) => s.state);
  const nowMs = useGameStore((s) => s.nowMs);
  const futureSchemaLocked = useGameStore((s) => s.futureSchemaLocked);
  const multiTabConflict = useGameStore((s) => s.multiTabConflict);
  const cmdOrderEquipment = useGameStore((s) => s.cmdOrderEquipment);
  const cmdCancelDelivery = useGameStore((s) => s.cmdCancelDelivery);
  const openShopFocused = useGameStore((s) => s.openShopFocused);

  const preview = getNextImprovementPreview(state);
  const shopUnlocked = isFeatureUnlocked(state, 'pro_shop');
  const spendableCents = getDiscretionaryCashCents(state.economy);
  const activeDeliveries = state.deliveries.filter(
    (d) => d.status === 'ordered' || d.status === 'in_transit',
  );
  const isLocked = futureSchemaLocked || multiTabConflict;

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="Next Kit & Home Upgrade"
      subtitle={`Spare Cash: ${formatCashCents(spendableCents)} · $50 reserve protected`}
    >
      <HousingChoices expanded={showHousing} onMoved={onClose} />
      {/* Active Deliveries */}
      {activeDeliveries.length > 0 && (
        <div className="rounded-xl bg-[#141A24] border border-[#5B9BD5]/35 px-3 py-2.5 flex flex-col gap-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#7AB3E6]">
            <Package className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Delivery In Transit (Current gear stays active until arrival)</span>
          </div>
          {activeDeliveries.map((del) => {
            const item = EQUIPMENT_CATALOG[del.itemId];
            const remMs = Math.max(0, del.arrivalAtMs - nowMs);
            const canCancel = del.status === 'ordered' && nowMs < del.dispatchAtMs && !isLocked;
            return (
              <div key={del.orderId} className="flex items-center justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <div className="font-semibold text-[#F5EFE6] truncate">
                    {item?.name ?? del.itemId}
                  </div>
                  <div className="text-[11px] text-[#B5ABA0] font-mono-nums">
                    {del.status === 'ordered' ? 'Packing parcel' : 'Courier on the way'} ·{' '}
                    {formatCountdown(remMs)}
                  </div>
                </div>
                {canCancel && (
                  <button
                    type="button"
                    onClick={() => cmdCancelDelivery(del.orderId)}
                    className="min-h-[38px] px-2.5 rounded-lg border border-[#FFE8C8]/15 text-xs text-[#E37A74] shrink-0"
                  >
                    Refund
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Next Recommended Upgrade */}
      {preview ? (
        <div
          data-testid="next-improvement-card"
          className="rounded-xl bg-[#1D192B] border border-[#FFE8C8]/14 p-3.5 flex flex-col gap-2.5"
        >
          <div className="flex items-start justify-between gap-2.5">
            <div className="flex items-center gap-2.5 min-w-0">
              {preview.item.racketSpecs ? (
                <RacketThumbnail style={preview.item.racketSpecs.visualStyle} size={46} />
              ) : (
                (() => {
                  const thumb = getEquipmentThumbnailUrl(preview.item.spriteKey);
                  return thumb ? (
                    <img
                      src={thumb}
                      alt={preview.item.name}
                      className="w-11 h-11 rounded-xl bg-[#13111B] object-contain p-1 shrink-0 [image-rendering:pixelated]"
                    />
                  ) : null;
                })()
              )}
              <div className="min-w-0">
                <div className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#E8A449]">
                  <Sparkles className="w-3 h-3" aria-hidden="true" />
                  <span>{preview.item.slot.replace('_', ' ').toUpperCase()}</span>
                </div>
                <div className="text-sm font-bold text-[#F5EFE6] leading-snug line-clamp-2">
                  {preview.item.name}
                </div>
                {preview.installedCurrentItem && (
                  <div className="text-[11px] text-[#9A9086] truncate">
                    Equipped now: {preview.installedCurrentItem.name}
                  </div>
                )}
              </div>
            </div>

            <div className="text-right font-mono-nums shrink-0">
              <div className="text-sm font-bold text-[#E8A449]">
                {formatCashCents(preview.priceCents)}
              </div>
              <div className="text-[11px] text-[#9A9086]">
                {preview.item.deliveryDurationSec}s delivery
              </div>
            </div>
          </div>

          <p className="text-xs text-[#C6BCB0] leading-snug">{preview.item.description}</p>

          {preview.effectLines.length > 0 && (
            <div className="rounded-lg bg-[#13111B] px-3 py-2 flex flex-col gap-1.5">
              {preview.effectLines.map((line) => (
                <div key={line.label} className="flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <div className="text-[#E6DDD2] font-medium truncate">{line.label}</div>
                    <div className="text-[11px] text-[#9A9086] font-mono-nums">
                      {line.currentDisplay} → {line.nextDisplay}
                    </div>
                  </div>
                  <span
                    className={`font-mono-nums font-bold shrink-0 ${
                      line.isTradeoffNegative ? 'text-[#E37A74]' : 'text-[#62BF94]'
                    }`}
                  >
                    {line.deltaDisplay}
                  </span>
                </div>
              ))}
            </div>
          )}

          {preview.tradeoffNote && (
            <p className="text-[11px] text-[#D4C9BC] leading-snug">{preview.tradeoffNote}</p>
          )}

          {preview.shortfallCents > 0 && (
            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between text-[11px] font-mono-nums">
                <span className="text-[#B5ABA0]">Spare Cash Progress</span>
                <span className="text-[#E8A449]">
                  {formatCashCents(preview.spendableCashCents)} /{' '}
                  {formatCashCents(preview.priceCents)}
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-[#2A2638] overflow-hidden">
                <div
                  className="h-full bg-[#E8A449]"
                  style={{ width: `${preview.progressPct}%` }}
                />
              </div>
              <p className="text-[11px] text-[#9A9086]">
                Earn {formatCashCents(preview.shortfallCents)} more from shifts while keeping your
                $50 living reserve protected.
              </p>
            </div>
          )}

          {!shopUnlocked && !state.activeActivity ? (
            <div className="rounded-xl bg-[#242032] px-3 py-2.5 text-xs text-[#D4C9BC]">
              Previewing starter gear — start your first shift to order deliveries while busy.
            </div>
          ) : (
            <button
              type="button"
              disabled={!preview.canOrderNow || isLocked}
              onClick={() => {
                cmdOrderEquipment(preview.item.id);
                onClose();
              }}
              data-testid="order-next-improvement-btn"
              className="w-full min-h-[46px] px-4 rounded-xl bg-[#E8A449] hover:bg-[#F2B560] disabled:bg-[#272336] disabled:text-[#8B827B] text-[#14131A] text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors"
            >
              <ShoppingBag className="w-4 h-4" aria-hidden="true" />
              <span>
                {preview.canOrderNow
                  ? `Order Delivery (${formatCashCents(preview.priceCents)})`
                  : preview.blockedReason ?? 'Not Ready Yet'}
              </span>
            </button>
          )}
        </div>
      ) : (
        <div className="rounded-xl bg-[#182520] border border-[#4EA87E]/35 p-3.5 flex items-center gap-2.5">
          <CheckCircle2 className="w-5 h-5 text-[#62BF94] shrink-0" aria-hidden="true" />
          <div>
            <div className="text-sm font-bold text-[#F5EFE6]">All Starter Kit Owned</div>
            <p className="text-xs text-[#C6BCB0] mt-0.5">
              You own all starter rackets and home upgrades. Swap rackets anytime in Pro Shop or Athlete.
            </p>
          </div>
        </div>
      )}

      {shopUnlocked && (
        <button
          type="button"
          onClick={() => {
            openShopFocused(preview?.item.id);
            onClose();
          }}
          className="min-h-[44px] px-3.5 rounded-xl border border-[#FFE8C8]/14 hover:bg-[#242032] text-xs font-semibold text-[#E8A449] flex items-center justify-between"
        >
          <span>Open Pro Shop & Owned Rackets</span>
          <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </button>
      )}
    </BottomSheet>
  );
}
