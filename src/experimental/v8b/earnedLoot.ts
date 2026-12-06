import { DELTA_TIER_ENTRY_CENTS, improveDeltaEdition, type DeltaEdition, type DeltaState } from '../w19/deltaEngine';
import { deserializeDelta } from '../w19/deltaStorage';

export type LootMode = 'direct' | 'bag' | 'choice';
export type PrizeId = 'first-win' | 'title-1' | 'title-2' | 'title-3' | 'title-4';
export type PrizeItem = 'club-pin' | 'champion-shirt' | DeltaEdition;
export interface Prize { id: PrizeId; seq: number; item: PrizeItem; cashRetained: number; spent: number; opened: boolean; choice?: 'pending' | 'cash' | 'gear' }
export interface LootState { version: 1; mode: LootMode; prizes: Prize[]; championShirt: boolean }
type LootCareer = DeltaState & { v8b?: LootState };
export const PRIZE_CATALOG = {
  'club-pin': { tier: 0, rarity: 'common', archetype: 'cosmetic', collection: 'career', appearance: 'pin' },
  'champion-shirt': { tier: 1, rarity: 'rare', archetype: 'cosmetic', collection: 'career', appearance: 'champion' },
  placement: { tier: 2, rarity: 'rare', archetype: 'control', collection: 'carbon', appearance: 'light_control', racket: 'racket_light_control', axes: { power: -0.65, agility: 0.45, control: 1.1 } },
  overhead: { tier: 2, rarity: 'rare', archetype: 'attack', collection: 'carbon', appearance: 'heavy_power', racket: 'racket_heavy_power', axes: { power: 1.2, agility: -0.5, control: -0.35 } },
} as const;
export const lootState = (s: DeltaState): LootState | undefined => (s as LootCareer).v8b;
export function lootMode(search: string): LootMode | undefined {
  const value = new URLSearchParams(search).get('loot');
  return value === 'direct' || value === 'bag' ? value : undefined;
}
export const lootSaveKey = (mode: LootMode) => 'padel_road_to_glory_experiment_v8b_v1_' + mode;
const withLoot = (s: DeltaState, v8b: LootState): LootCareer => ({ ...s, v8b });
export function enableLoot(s: DeltaState, mode: LootMode): DeltaState {
  return s.matchSeq === 0 && !lootState(s) ? withLoot(s, { version: 1, mode, prizes: [], championShirt: false }) : s;
}
const titleIds = ['title-1', 'title-2', 'title-3', 'title-4'] as const;
export function prizeItem(id: PrizeId, seed: number): PrizeItem {
  if (id === 'first-win') return 'club-pin';
  if (id === 'title-1') return 'champion-shirt';
  // Two fixed profiles alternate, starting with the career seed parity.
  return (seed % 2 + titleIds.indexOf(id)) % 2 === 0 ? 'placement' : 'overhead';
}
function isFrame(item: PrizeItem): item is DeltaEdition { return item === 'placement' || item === 'overhead'; }
/** Call within the same guarded save transaction as the actual match settlement.
 * B1/B2 grant identical ownership immediately; opening changes presentation only. */
export function applyEarnedPrize(before: DeltaState, after: DeltaState): DeltaState {
  const l = lootState(before);
  if (!l || after.matchSeq !== before.matchSeq + 1 || after.draft || !after.last ||
      after.last.match.winner !== 'player_pair' || after.last.match.seed !== before.athlete.createdAtMs + ':delta:' + after.matchSeq) return after;
  const id: PrizeId | undefined = before.wins === 0 && after.wins === 1 ? 'first-win'
    : after.last.advanced && after.cleared === before.cleared + 1 ? titleIds[after.cleared - 1] : undefined;
  if (!id || l.prizes.some(p => p.id === id)) return after;
  const item = prizeItem(id, before.athlete.createdAtMs);
  let next = after;
  let spent = 0, cashRetained = 0;
  let choice: Prize['choice'];
  if (isFrame(item)) {
    if (after.cleared < 2 || after.last.cashCents < DELTA_TIER_ENTRY_CENTS) return after;
    if (after.workshop?.[item] !== undefined) { cashRetained = DELTA_TIER_ENTRY_CENTS; if (l.mode === 'choice') choice = 'cash'; }
    else if (l.mode === 'choice') { cashRetained = DELTA_TIER_ENTRY_CENTS; choice = 'pending'; }
    else {
      next = improveDeltaEdition(after, item);
      if (next === after) return after;
      spent = DELTA_TIER_ENTRY_CENTS;
    }
  }
  return withLoot(next, { ...l, prizes: [...l.prizes, { id, seq: after.matchSeq, item, spent, cashRetained, opened: l.mode !== 'bag', ...(choice ? { choice } : {}) }] });
}
/** Full cash is credited at match settlement. An optional one-time offer exchanges existing cash at the normal workshop price; it never mints cash or gear. */
export function resolvePrizeChoice(s: DeltaState, id: PrizeId, selection: 'cash' | 'gear'): DeltaState {
  const l = lootState(s);
  const p = l?.prizes.find(p => p.id === id);
  if (!l || l.mode !== 'choice' || !p || p.choice !== 'pending' || !isFrame(p.item)) return s;
  const item = p.item;
  const gear = selection === 'gear' && s.workshop?.[item] === undefined;
  if (gear && s.draft) return s;
  const next = gear ? improveDeltaEdition(s, item) : s;
  if (gear && next === s) return s;
  return withLoot(next, { ...l, prizes: l.prizes.map(x => x.id === id ? { ...x, choice: gear ? 'gear' : 'cash', spent: gear ? DELTA_TIER_ENTRY_CENTS : 0, cashRetained: gear ? 0 : DELTA_TIER_ENTRY_CENTS } : x) });
}
export function openPrize(s: DeltaState, id: PrizeId): DeltaState {
  const l = lootState(s);
  if (!l || !l.prizes.some(p => p.id === id && !p.opened)) return s;
  return withLoot(s, { ...l, prizes: l.prizes.map(p => p.id === id ? { ...p, opened: true } : p) });
}
export function toggleChampionShirt(s: DeltaState): DeltaState {
  const l = lootState(s);
  return l && l.prizes.some(p => p.item === 'champion-shirt')
    ? withLoot(s, { ...l, championShirt: !l.championShirt }) : s;
}
/** V7 validation remains authoritative. This extension rejects malformed or cross-mode prize records. */
export function deserializeLoot(raw: string, mode: LootMode): DeltaState | null {
  const s = deserializeDelta(raw);
  if (!s) return null;
  const l = lootState(s);
  if (!l || l.version !== 1 || l.mode !== mode || typeof l.championShirt !== 'boolean' || !Array.isArray(l.prizes)) return null;
  const expected = [...(s.wins ? ['first-win'] : []), ...titleIds.slice(0, s.cleared)];
  // At the ledger ceiling a qualifying frame purse can be clipped; no unfunded reward.
  if (l.prizes.length > expected.length || new Set(l.prizes.map(p => p.id)).size !== l.prizes.length) return null;
  if (!l.prizes.every((p, i) => p && expected.includes(p.id) && p.item === prizeItem(p.id, s.athlete.createdAtMs) &&
      Number.isSafeInteger(p.seq) && p.seq > (i ? l.prizes[i - 1]!.seq : 0) && p.seq <= s.matchSeq &&
      typeof p.opened === 'boolean' && (mode === 'bag' || p.opened) &&
      (isFrame(p.item) ? (mode === 'choice' ?
        ((p.choice === 'pending' || p.choice === 'cash') && p.spent === 0 && p.cashRetained === DELTA_TIER_ENTRY_CENTS ||
          p.choice === 'gear' && s.workshop?.[p.item] !== undefined && p.spent === DELTA_TIER_ENTRY_CENTS && p.cashRetained === 0) :
        (p.choice === undefined && s.workshop?.[p.item] !== undefined && p.spent + p.cashRetained === DELTA_TIER_ENTRY_CENTS &&
        [0, DELTA_TIER_ENTRY_CENTS].includes(p.spent) && [0, DELTA_TIER_ENTRY_CENTS].includes(p.cashRetained)))
        : p.choice === undefined && p.spent === 0 && p.cashRetained === 0))) return null;
  if (l.championShirt && !l.prizes.some(p => p.item === 'champion-shirt')) return null;
  return s;
}
