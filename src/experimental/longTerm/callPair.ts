import type { PrimaryAxes } from '../../core/types';
import { readOpponentPolicyV1, type OpponentPolicyV1 } from '../livePractice/opponentPolicyV1';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { npcPopulation, type NpcPair, type NpcStyle } from './npcWorld';

/**
 * Career World TEST: a pair of the world that comes for the Crown, or an old friend who comes back between two calls. The set is an ordinary Arena set in every rule of
 * strength, pay and length; only the pair is one of the world's own instead of the two Arena regulars. The mark is part of the
 * frozen setup, so a set without it is admitted and replayed as before.
 */
export type CallPairV1 = Readonly<{ v: 1; id: string; name: string; /** How they play this time: a pair may come back with another game. */ style: NpcStyle }>;
export type CallMark = { readonly callV1?: CallPairV1 };
export const hasCallMark = (v: unknown): boolean => Boolean(v && typeof v === 'object' && Object.hasOwn(v, 'callV1'));
export const CALL_STYLES: readonly NpcStyle[] = ['power', 'agility', 'control'];
/** The card of an Arena regular, leaning to what the pair does best. */
const CARD: Readonly<Record<NpcStyle, Readonly<PrimaryAxes>>> = {
  power: { power: 15, agility: 14, control: 13 }, agility: { power: 13, agility: 15, control: 14 }, control: { power: 14, agility: 13, control: 15 },
};
const POLICY: Readonly<Record<NpcStyle, OpponentPolicyV1['far']>> = {
  power: ['power_finisher', 'net_attacker'], agility: ['defensive_retriever', 'all_rounder'], control: ['control_player', 'net_attacker'],
};
const KIND: Readonly<Record<NpcStyle, string>> = { power: 'net_crushers', agility: 'glass_retrievers', control: 'all_round' };
/** Where they stand on court, as the match reads the kind above. */
export const CALL_FAR = { power: 'attacking', agility: 'defensive', control: 'balanced' } as const satisfies Record<NpcStyle, string>;
export const callAxes = (style: NpcStyle): PrimaryAxes => ({ ...CARD[style] });
export const callPolicy = (style: NpcStyle): OpponentPolicyV1 => readOpponentPolicyV1({ version: 1, far: POLICY[style] })!;
export const callKind = (style: NpcStyle): string => KIND[style];

/** Pairs with a story of their own, who come back after the Crown (careerWorld/guests.ts). The number keeps each of them at their club. */
export type GuestPair = Readonly<{ id: string; name: string; style: NpcStyle }>;
export const GUESTS: readonly GuestPair[] = ([[0, 'Mia & Leo', 'control'], [1, 'Lina & Hugo', 'power'], [2, 'Marcos & Elena', 'control'], [3, 'Helena & Marco', 'control'], [4, 'Nora & Sam', 'agility'],
  [5, 'Rafa & Bea', 'agility'], [6, 'Nadia & Victor', 'agility'], [8, 'Inez & Dani', 'power'], [9, 'Camila & Diego', 'control'], [10, 'Valeria & Tomas', 'agility']] as const).map(([n, name, style]) => ({ id: `g${n}`, name, style }));
export const guestById = (id: string): GuestPair | undefined => GUESTS.find(g => g.id === id);
export const isGuestId = (id: string): boolean => id.startsWith('g');

const worlds = new Map<string, readonly NpcPair[]>();
/** The pairs of this career's world that have no story of their own yet. */
export function worldPairs(identity: string): readonly NpcPair[] {
  let pairs = worlds.get(identity);
  if (!pairs) { if (worlds.size > 7) worlds.clear(); worlds.set(identity, pairs = npcPopulation(identity).filter(p => !p.authored)); }
  return pairs;
}
export function readCallPair(raw: unknown, identity?: string): CallPairV1 | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw) || Object.keys(raw).length !== 4) return undefined;
  const c = raw as CallPairV1;
  if (c.v !== 1 || typeof c.id !== 'string' || typeof c.name !== 'string' || !/^[A-Z][a-z]+ & [A-Z][a-z]+$/.test(c.name) || !CALL_STYLES.includes(c.style)) return undefined;
  if (isGuestId(c.id)) { const g = guestById(c.id); return g?.name === c.name && g.style === c.style ? c : undefined; }
  return identity === undefined || worldPairs(identity).some(p => p.id === c.id && p.name === c.name) ? c : undefined;
}
type Target = CallMark & Readonly<{ frontierIndex: number; rivalName: string; champion?: boolean; bo3Leg?: unknown; seed?: string; rankedEventV1?: { readonly div?: unknown; readonly rivalId?: unknown }; rivalAxes?: PrimaryAxes; opponentPolicyV1?: OpponentPolicyV1;
  athletes?: readonly Readonly<{ name: string; permanent: PrimaryAxes; effective: PrimaryAxes }>[] }>;
const RIDERS = ['clubRevisitV1', 'worldCourtV1', 'rankedCupEventV1', 'arenaEvent', 'arenaElite', 'primeQuickV1'] as const;
const same = (a: Readonly<PrimaryAxes>, b: Readonly<PrimaryAxes>) => a.power === b.power && a.agility === b.agility && a.control === b.control;
/** A set of the last club, ordinary or in a division of the World League, against exactly the pair the mark names, with its own card and habits. */
export function admittedCallPair(t: Target, identity?: string): boolean {
  const call = readCallPair(t.callV1, identity ?? t.seed?.split(':')[0]);
  if (!call || t.rivalName !== call.name || t.frontierIndex !== FRONTIERS.length - 1 || t.champion !== false || t.bo3Leg !== undefined || RIDERS.some(k => Object.hasOwn(t, k)) || t.rankedEventV1 && (t.rankedEventV1.div === undefined || t.rankedEventV1.rivalId !== call.id)) return false;
  const card = CARD[call.style], far = t.opponentPolicyV1?.far, names = call.name.split(' & ');
  return (!t.rivalAxes || same(t.rivalAxes, card)) && (!far || far.length === 2 && far.every((p, i) => p === POLICY[call.style][i])) &&
    (!t.athletes || t.athletes.slice(2).length === 2 && t.athletes.slice(2).every((a, i) => a.name === names[i] && same(a.permanent, card) && same(a.effective, card)));
}
