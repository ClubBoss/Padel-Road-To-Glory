/**
 * Independent equipment purchase, parcel delivery, ownership, and equip pipeline.
 * Preserves strict separation between Purchase -> Delivery -> Ownership -> Equip,
 * allowing athletes to order gear while busy and freely swap owned rackets.
 */

import { EQUIPMENT_CATALOG } from '../../content/catalogs/gameCatalog';
import {
  canAffordOrdinaryPurchase,
  creditCash,
  debitCash,
  isExpandedLedger,
  refundCash,
} from '../economy/ledger';
import type { AthleteState, DeliveryOrder, EquipmentSlotId } from '../types';

export function hasActiveDeliveryForItem(state: AthleteState, itemId: string): boolean {
  return state.deliveries.some(
    (d) => d.itemId === itemId && (d.status === 'ordered' || d.status === 'in_transit'),
  );
}

export function canOrderEquipment(
  state: AthleteState,
  itemId: string,
): { allowed: boolean; reason?: string } {
  const item = EQUIPMENT_CATALOG[itemId];
  if (!item) return { allowed: false, reason: 'Unknown item.' };
  if (state.ownedItemIds.includes(itemId)) {
    return { allowed: false, reason: 'Already owned.' };
  }
  if (hasActiveDeliveryForItem(state, itemId)) {
    return { allowed: false, reason: 'Already on the way.' };
  }
  const activeSameSlot = state.deliveries.some(
    (d) => d.slot === item.slot && (d.status === 'ordered' || d.status === 'in_transit'),
  );
  if (activeSameSlot) {
    return { allowed: false, reason: 'Another delivery for this slot is already in transit.' };
  }
  const afford = canAffordOrdinaryPurchase(state.economy, item.priceCents);
  if (!afford.allowed) {
    return { allowed: false, reason: afford.reason };
  }
  return { allowed: true };
}

export function orderEquipment(
  state: AthleteState,
  itemId: string,
  nowMs: number,
  autoEquipOnArrival = true,
): { state: AthleteState; order?: DeliveryOrder; error?: string } {
  const check = canOrderEquipment(state, itemId);
  if (!check.allowed) {
    return { state, error: check.reason };
  }
  const item = EQUIPMENT_CATALOG[itemId]!;
  const orderId = `ord_${item.id}_${nowMs}_${state.deliveries.length + 1}`;
  const txId = `tx_order_${orderId}`;

  const debited = debitCash(state.economy, item.priceCents, txId);
  if (!debited.applied) {
    return { state, error: debited.error ?? 'Could not debit purchase.' };
  }

  const dispatchAtMs = nowMs + item.dispatchWindowSec * 1000;
  const arrivalAtMs = nowMs + item.deliveryDurationSec * 1000;

  const order: DeliveryOrder = {
    orderId,
    itemId: item.id,
    slot: item.slot,
    priceCents: item.priceCents,
    orderedAtMs: nowMs,
    dispatchAtMs,
    arrivalAtMs,
    status: item.dispatchWindowSec === 0 ? 'in_transit' : 'ordered',
    autoEquipOnArrival,
    refunded: false,
  };

  return {
    state: {
      ...state,
      economy: debited.ledger,
      deliveries: [...state.deliveries, order],
    },
    order,
  };
}

export function cancelDeliveryOrder(
  state: AthleteState,
  orderId: string,
  nowMs: number,
): { state: AthleteState; error?: string } {
  const target = state.deliveries.find((d) => d.orderId === orderId);
  if (!target) return { state, error: 'Order not found.' };
  if (target.status !== 'ordered' || nowMs >= target.dispatchAtMs) {
    return { state, error: 'Order already dispatched and cannot be cancelled.' };
  }
  if (target.refunded) {
    return { state, error: 'Order already refunded.' };
  }

  const refundTxId = `tx_refund_${target.orderId}`;
  // Expanded v2 ledgers reverse provable spending via refundCash; legacy v1 preserves prior creditCash behavior.
  const refunded = isExpandedLedger(state.economy)
    ? refundCash(state.economy, target.priceCents, refundTxId)
    : creditCash(state.economy, target.priceCents, refundTxId);
  if (!refunded.applied) {
    return { state, error: 'error' in refunded && refunded.error ? refunded.error : 'Could not refund order.' };
  }

  const nextDeliveries = state.deliveries.map((d) =>
    d.orderId === orderId ? { ...d, status: 'cancelled' as const, refunded: true } : d,
  );

  return {
    state: {
      ...state,
      economy: refunded.ledger,
      deliveries: nextDeliveries,
    },
  };
}

export function advanceDeliveries(
  state: AthleteState,
  nowMs: number,
): { state: AthleteState; installedItemIds: string[] } {
  let changed = false;
  const installedItemIds: string[] = [];
  const nextOwned = new Set(state.ownedItemIds);
  const nextEquipped: Record<EquipmentSlotId, string> = { ...state.equippedItems };

  const nextDeliveries = state.deliveries.map((order) => {
    if (order.status === 'cancelled' || order.status === 'installed' || order.status === 'delivered') {
      return order;
    }

    if (nowMs >= order.arrivalAtMs) {
      changed = true;
      nextOwned.add(order.itemId);
      if (order.autoEquipOnArrival) {
        nextEquipped[order.slot] = order.itemId;
        installedItemIds.push(order.itemId);
        return { ...order, status: 'installed' as const };
      }
      installedItemIds.push(order.itemId);
      return { ...order, status: 'delivered' as const };
    }

    if (order.status === 'ordered' && nowMs >= order.dispatchAtMs) {
      changed = true;
      return { ...order, status: 'in_transit' as const };
    }

    return order;
  });

  if (!changed) {
    return { state, installedItemIds };
  }

  return {
    state: {
      ...state,
      ownedItemIds: Array.from(nextOwned),
      equippedItems: nextEquipped,
      deliveries: nextDeliveries,
    },
    installedItemIds,
  };
}

export function equipOwnedItem(
  state: AthleteState,
  itemId: string,
): { state: AthleteState; error?: string } {
  const item = EQUIPMENT_CATALOG[itemId];
  if (!item) return { state, error: 'Unknown item.' };
  if (!state.ownedItemIds.includes(itemId)) {
    return { state, error: 'You must own this item before equipping it.' };
  }
  if (state.equippedItems[item.slot] === itemId) {
    return { state };
  }
  return {
    state: {
      ...state,
      equippedItems: {
        ...state.equippedItems,
        [item.slot]: itemId,
      },
    },
  };
}
