import { ECONOMY } from '../../content/catalogs/economyConfig';
import { canAffordOrdinaryPurchase, debitCash } from '../economy/ledger';
import type { AthleteState } from '../types';

export const HOMES = {
  spare_room: { name: 'Borrowed room', feeCents: 0, restSecondsSaved: 0 },
  rental: { name: 'Rented studio', feeCents: ECONOMY.housing.studio, restSecondsSaved: 2 },
  loft: { name: 'Rooftop loft', feeCents: ECONOMY.housing.loft, restSecondsSaved: 4 },
} as const;

export type HomeId = keyof typeof HOMES;
export type MovingDestination = Exclude<HomeId, 'spare_room'>;

export function validHomeId(value: unknown): value is HomeId {
  return value === 'spare_room' || value === 'rental' || value === 'loft';
}

export function homeId(state: AthleteState): HomeId {
  // Saves made before housing progression already lived in the loft.
  return state.story.home ?? 'loft';
}

export function movingOptions(state: AthleteState) {
  const current = homeId(state);
  const destinations: readonly MovingDestination[] =
    current === 'spare_room' ? ['rental', 'loft'] : current === 'rental' ? ['loft'] : [];
  return destinations.map(id => {
    const creditCents = current === 'rental' ? ECONOMY.housing.studioTradeIn : 0;
    const costCents = HOMES[id].feeCents - creditCents;
    return { id, costCents, creditCents, ...HOMES[id], check: canAffordOrdinaryPurchase(state.economy, costCents) };
  });
}

export function moveHome(state: AthleteState, destination: MovingDestination): { state: AthleteState; home?: MovingDestination; error?: string } {
  const option = movingOptions(state).find(item => item.id === destination);
  if (!state.careerStarted || !option) return { state, error: 'This home is unavailable.' };
  if (state.activeActivity) return { state, error: 'Finish your current activity before moving.' };
  const debit = debitCash(state.economy, option.costCents, 'tx_home_' + destination);
  if (!debit.applied) return { state, error: debit.error ?? 'This move was already recorded.' };
  return { state: { ...state, economy: debit.ledger, story: { ...state.story, home: destination } }, home: destination };
}
