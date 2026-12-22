import { FRONTIERS } from '../w181/idleBattlerEngine';
import { DELTA_ARENA_RIVALS } from '../w19/deltaEngine';
import { authoredClubRivals } from '../livePractice/npcSportingIdentity';

/**
 * Long-Term RPG TEST, Mission 4: a lightweight, deterministic world of virtual pairs.
 *
 * Every pair has a starting strength, an individual potential, a development rate and a peak, all seeded from the
 * career's identity. Strength depends only on the world week, never on the player's level, so nothing scales to
 * the player. Results are simulated from strength with seeded randomness. The authored club and Arena rivals live
 * inside the same population with their own styles. Ratings use the player's scale: the sum of Power, Agility and
 * Control including gear and partner chemistry (about 113 at Lv 100, up to about 122 with full prime form). TEST numbers.
 */
export type NpcStyle = 'power' | 'agility' | 'control';
export type NpcPair = Readonly<{
  id: string; name: string; style: NpcStyle; home: string; authored: boolean;
  start: number; potential: number; rate: number; peakWeek: number;
}>;
export const NPC_COUNT = 96;

export function mulberry(seed: number) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export function hash(...parts: (string | number)[]): number {
  let h = 2166136261;
  for (const ch of parts.join('|')) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

const FIRST = ['Ana', 'Bruno', 'Carla', 'Diego', 'Elena', 'Facu', 'Gala', 'Hugo', 'Irene', 'Jon', 'Kira', 'Lucas', 'Marta', 'Nico', 'Olga', 'Pablo',
  'Rita', 'Sergio', 'Tania', 'Unai', 'Vera', 'Wes', 'Ximena', 'Yago', 'Zoe', 'Alba', 'Bea', 'Cris', 'Dario', 'Eva', 'Fede', 'Gema', 'Ivo', 'Julia',
  'Lara', 'Marco', 'Nerea', 'Oscar', 'Paula', 'Raul', 'Sofia', 'Teo', 'Lia', 'Mateus', 'Noor', 'Omar', 'Pia', 'Rafa'];
const HOMES = ['Valencia', 'Buenos Aires', 'Lisbon', 'Milan', 'Stockholm', 'Marseille', 'Mexico City', 'Doha', 'Brussels', 'Malmö', 'Seville', 'Rosario',
  'Porto', 'Rome', 'Madrid', 'Barcelona', 'Montevideo', 'Dubai'];
const STYLES: readonly NpcStyle[] = ['power', 'agility', 'control'];
const styleOf = (axes: { power: number; agility: number; control: number }): NpcStyle =>
  STYLES.reduce((best, a) => axes[a] > axes[best] ? a : best, 'power' as NpcStyle);

/** The world's pairs for one career. Authored pairs keep their names and styles; the Crown champion and Arena
 * specialists are among the strongest, early club regulars among the weakest. */
export function npcPopulation(identity: string): readonly NpcPair[] {
  const rnd = mulberry(hash('npc-world', identity));
  const authored: { id:string; name:string; style:NpcStyle; base:number; home:string }[] = [];
  for (const rival of authoredClubRivals()) {
    if (rival.seat !== 'rival_a') continue;
    const index=FRONTIERS.findIndex(f=>f.id===rival.clubId);
    authored.push({ id:rival.pairId, name:rival.pairName, style:styleOf(rival.pairBaselineAxes),
      base:rival.role==='champion'?70+index*9:62+index*8, home:rival.clubId });
  }
  for (const [key,r] of Object.entries(DELTA_ARENA_RIVALS)) authored.push({ id:'arena:'+key, name:r.name, style:styleOf(r.axes), base:106, home:'arena' });
  const pairs: NpcPair[] = [];
  const used = new Set(authored.map(a => a.name));
  authored.forEach(a => {
    // Per-authored identity seed, not list position or athlete progression.
    const identityRandom=mulberry(hash('npc-authored-v2',identity,a.id));
    const potential = Math.min(122, a.base + 6 + identityRandom() * 8);
    pairs.push({ id:a.id, name:a.name, style:a.style, home:a.home, authored:true,
      start:a.base, potential, rate:20+identityRandom()*40, peakWeek:120+Math.floor(identityRandom()*160) });
  });
  while (pairs.length < NPC_COUNT) {
    const x = FIRST[Math.floor(rnd() * FIRST.length)]!, y = FIRST[Math.floor(rnd() * FIRST.length)]!;
    const name = x + ' & ' + y;
    if (x === y || used.has(name)) continue;
    used.add(name);
    const start = 58 + rnd() * 52;
    pairs.push({ id: 'n' + pairs.length, name, style: STYLES[Math.floor(rnd() * 3)]!, home: HOMES[Math.floor(rnd() * HOMES.length)]!, authored: false,
      start, potential: Math.min(121, start + rnd() * 14), rate: 15 + rnd() * 60, peakWeek: 40 + Math.floor(rnd() * 260) });
  }
  return pairs;
}
/** Strength in a given world week: grows toward potential at its own rate, then slowly fades after its peak. */
export function npcRating(p: NpcPair, week: number): number {
  const grown = p.start + (p.potential - p.start) * (1 - Math.exp(-Math.max(0, week) / p.rate));
  return grown - 12 * (1 - Math.exp(-Math.max(0, week - p.peakWeek) / 240));
}
/** Chance that side A beats side B. A 4-point edge is about 73%. */
export const WIN_SCALE = 4;
export const winChance = (a: number, b: number) => 1 / (1 + Math.exp(-(a - b) / WIN_SCALE));
