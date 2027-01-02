import { careerPartnerEligible } from '../v10d/career';
import type { DeltaState } from '../w19/deltaEngine';
import { WORLD_PLAN } from './planNames';
import type { SetFact } from './model';

/**
 * Life beside the court: sponsor contracts and things for the home. Two optional fields of the career's own memory.
 *
 * A contract asks for a way of playing over the next sets and pays once, by hand. Missing it costs nothing. A thing for the
 * home is bought once, moves along to every next home and is never needed for a move. Neither touches the match, the
 * opponents, training, cases, renown or any existing price. New text is English only for now.
 */
export type BrandId = 'rayo' | 'muro' | 'globo' | 'doble' | 'pista';
export type TaskId = 'attack' | 'defend' | 'steady' | 'clean' | 'row' | 'pairs' | 'live' | 'duo';
export type Brand = Readonly<{ id: BrandId; name: string; tasks: readonly TaskId[]; /** The thing this brand sends to a home after a few contracts. */ gift: string }>;
export const BRANDS: readonly Brand[] = [
  { id: 'rayo', name: 'Rayo Juice', tasks: ['attack', 'row'], gift: 'fridge' },
  { id: 'muro', name: 'Muro Glass', tasks: ['defend', 'clean'], gift: 'glasscourt' },
  { id: 'globo', name: 'Café Globo', tasks: ['steady', 'row'], gift: 'coffee' },
  { id: 'doble', name: 'Doble Socks', tasks: ['duo', 'pairs'], gift: 'socks' },
  { id: 'pista', name: 'Pista TV', tasks: ['live', 'pairs'], gift: 'onair' },
];
export const brandOf = (id: unknown): Brand | undefined => BRANDS.find(b => b.id === id);
/** `need` marks within `sets` sets, and `more` sets for each mark that a well-known sponsor adds. An Arena tour takes one win with each plan,
 * so a contract for one plan has the length of its tours. Lengths fit a player who wins about half of the late sets on the whole court. */
type Task = Readonly<{ need: number; sets: number; more: number; say: (n: number) => string; /** The mark a set leaves; `false` starts the count again. */ mark: (f: SetFact) => string | false | undefined }>;
const once = (f: SetFact, ok: boolean) => f.won && ok ? String(f.seq) : undefined;
export const TASKS: Readonly<Record<TaskId, Task>> = {
  attack: { need: 3, sets: 18, more: 8, say: n => `Win ${n} sets with ${WORLD_PLAN.net_pressure[0]}`, mark: f => once(f, f.plan === 'net_pressure') },
  defend: { need: 3, sets: 18, more: 8, say: n => `Win ${n} sets with ${WORLD_PLAN.patient_defense[0]}`, mark: f => once(f, f.plan === 'patient_defense') },
  steady: { need: 3, sets: 18, more: 8, say: n => `Win ${n} sets with ${WORLD_PLAN.balanced[0]}`, mark: f => once(f, f.plan === 'balanced') },
  clean: { need: 2, sets: 12, more: 5, say: n => `Win ${n} sets, losing one game at most`, mark: f => once(f, f.gamesAgainst <= 1) },
  row: { need: 3, sets: 16, more: 9, say: n => `Win ${n} sets in a row`, mark: f => f.won ? String(f.seq) : false },
  pairs: { need: 3, sets: 12, more: 4, say: n => `Beat ${n} different pairs`, mark: f => f.won ? f.rival : undefined },
  live: { need: 2, sets: 10, more: 3, say: n => `Win ${n} sets on court`, mark: f => once(f, f.live) },
  duo: { need: 2, sets: 10, more: 3, say: n => `Win beside ${n} different partners`, mark: f => f.won ? f.partner : undefined },
};

export type Deal = Readonly<{ brand: BrandId; task: TaskId; need: number; /** The set after which it was signed, and the last set that counts. */ from: number; by: number; cents: number; marks: readonly string[]; /** Kept, and waiting for its money; or out of sets. */ end?: 'kept' | 'missed' }>;
export type Deals = Readonly<{ /** Contracts closed so far, kept or not. It alone decides which offers come next, so a reload never changes them. */ round: number; kept: Readonly<Partial<Record<BrandId, number>>>; now?: Deal }>;
export type Offer = Readonly<{ brand: Brand; task: TaskId; need: number; sets: number; cents: number }>;
export const NO_DEALS: Deals = { round: 0, kept: {} };

/** Contracts kept that lift a sponsor to the next star. The first three bring the sponsor's thing for the home. */
export const STARS = [1, 3, 7, 15, 30] as const;
export const GIFT_AFTER = STARS[1];
export const starsOf = (kept: number | undefined) => STARS.filter(n => (kept ?? 0) >= n).length;
/** A sponsor writes once the player has a club title: before that there is no name to put on a bottle. */
export const dealsOpen = (d: DeltaState) => d.cleared > 0;
/** Two sponsors know the player well when they ask for more, and pay for exactly that much more. */
const needOf = (task: TaskId, stars: number) => TASKS[task].need + (task === 'duo' ? 0 : stars >= 4 ? 2 : stars >= 2 ? 1 : 0);
/** Paid per mark, in hundredths of an hour of the career's own income: a whole contract is worth about half a set more. */
const SHARE: Readonly<Record<TaskId, number>> = { attack: 10, defend: 10, steady: 10, clean: 16, row: 12, pairs: 10, live: 16, duo: 14 };
export function offers(d: DeltaState, deals: Deals | undefined, hourCents: number): readonly Offer[] {
  if (!dealsOpen(d) || deals?.now) return [];
  const { round, kept } = deals ?? NO_DEALS, partners = ['partner_mateo', 'partner_sofia', 'partner_lucas'].filter(id => careerPartnerEligible(d, id)).length;
  return [0, 2, 3].map(step => {
    const brand = BRANDS[(round + step) % BRANDS.length]!, stars = starsOf(kept[brand.id]);
    const wanted = brand.tasks[(Math.floor(round / BRANDS.length) + round + step) % brand.tasks.length]!, task = wanted === 'duo' && partners < 2 ? 'pairs' : wanted, need = needOf(task, stars);
    const cents = Math.max(6_000, Math.round(hourCents * need * SHARE[task] * (100 + 5 * stars) / 1_000_000) * 100);
    return { brand, task, need, sets: TASKS[task].sets + TASKS[task].more * (need - TASKS[task].need), cents };
  });
}
export function signDeal(d: DeltaState, deals: Deals | undefined, hourCents: number, brand: string): Deals | null {
  const offer = offers(d, deals, hourCents).find(o => o.brand.id === brand);
  return offer ? { ...(deals ?? NO_DEALS), now: { brand: offer.brand.id, task: offer.task, need: offer.need, from: d.matchSeq, by: d.matchSeq + offer.sets, cents: offer.cents, marks: [] } } : null;
}
/** Closes a contract: a kept one raises the sponsor's count, a missed or dropped one leaves everything as it was. */
export function closeDeal(deals: Deals): Deals {
  const { now, ...rest } = deals;
  return { ...rest, round: rest.round + 1, ...(now?.end === 'kept' ? { kept: { ...rest.kept, [now.brand]: (rest.kept[now.brand] ?? 0) + 1 } } : {}) };
}
/** One settled set. A set without readable evidence still uses up its place, so a contract always ends. */
/** A fair comparable contract admits only verified rated sets to sporting marks; the original absolute deadline still runs. */
export function settleDeal(deals: Deals | undefined, seq: number, fact: SetFact | undefined, sportingAdmitted=true): Deals | undefined {
  const now = deals?.now;
  if (!deals || !now || now.end || seq <= now.from) return deals;
  const mark = sportingAdmitted&&fact ? TASKS[now.task].mark(fact) : undefined, marks = mark === false ? [] : mark && !now.marks.includes(mark) ? [...now.marks, mark] : now.marks;
  const end = marks.length >= now.need ? 'kept' as const : seq >= now.by ? 'missed' as const : undefined;
  return marks === now.marks && !end ? deals : { ...deals, now: { ...now, marks, ...(end ? { end } : {}) } };
}

export type Place = 'pet' | 'floor' | 'wall';
export type Thing = Readonly<{ id: string; place: Place; name: string; line: string; cents: number; /** Sent by a sponsor, never sold. */ from?: BrandId }>;
const gift = (from: BrandId, id: string, place: Place, name: string, line: string): Thing => ({ id, place, name, line, cents: 0, from });
export const HOME_THINGS: readonly Thing[] = [
  { id: 'goldfish', place: 'pet', name: 'Volley the goldfish', line: 'Forgets every defeat in three seconds.', cents: 15_000 },
  { id: 'cat', place: 'pet', name: 'Net the cat', line: 'Sits exactly where you want to walk.', cents: 130_000 },
  { id: 'dog', place: 'pet', name: 'Smash the dog', line: 'Brings every ball back. Every ball.', cents: 350_000 },
  { id: 'tortoise', place: 'pet', name: 'Lob the tortoise', line: 'Never late. Never early either.', cents: 850_000 },
  { id: 'parrot', place: 'pet', name: 'Deuce the parrot', line: 'Calls every ball out.', cents: 1_800_000 },
  { id: 'duck', place: 'pet', name: 'A real duck', line: 'It chose you. Do not ask.', cents: 4_000_000 },
  { id: 'cactus', place: 'floor', name: 'Cactus', line: 'Good company for people who are always away.', cents: 25_000 },
  { id: 'records', place: 'floor', name: 'Record player', line: 'Plays the sound of an old club.', cents: 90_000 },
  { id: 'telescope', place: 'floor', name: 'Telescope', line: 'For lobs that have not come down yet.', cents: 260_000 },
  { id: 'arcade', place: 'floor', name: 'Arcade machine', line: 'Your partner holds the record.', cents: 600_000 },
  { id: 'aquarium', place: 'floor', name: 'Aquarium', line: 'Four fish, two against two.', cents: 1_400_000 },
  { id: 'piano', place: 'floor', name: 'Piano', line: 'Nobody here can play it. Yet.', cents: 2_700_000 },
  { id: 'poster', place: 'wall', name: 'Town cup poster', line: 'The year is torn off.', cents: 40_000 },
  { id: 'neon', place: 'wall', name: 'Neon ball', line: 'The neighbours have asked about it.', cents: 190_000 },
  { id: 'cuckoo', place: 'wall', name: 'Cuckoo clock', line: 'It is not a cuckoo.', cents: 450_000 },
  { id: 'map', place: 'wall', name: 'Map of every court', line: 'The town is the small part between them.', cents: 1_000_000 },
  { id: 'window', place: 'wall', name: 'Stained glass', line: 'Bounces light, not balls.', cents: 2_200_000 },
  gift('rayo', 'fridge', 'floor', 'Rayo fridge', 'Full every morning.'),
  gift('muro', 'glasscourt', 'floor', 'Glass court', 'A tiny model court with working walls.'),
  gift('globo', 'coffee', 'floor', 'Coffee machine', 'The first cup is for your partner.'),
  gift('doble', 'socks', 'wall', 'Lucky socks', 'Sent in pairs, of course.'),
  gift('pista', 'onair', 'wall', 'On air sign', 'It was lit for your sets.'),
];
export const thingById = (id: unknown): Thing | undefined => HOME_THINGS.find(t => t.id === id);
export type Things = Readonly<{ own: readonly string[]; show: Readonly<Partial<Record<Place, string>>> }>;
/** Open from the first win, with the first sponsor money: a room to fill is a reason to come back before the first title. */
export const thingsOpen = (d: DeltaState) => d.wins > 0 || d.cleared > 0 || d.matchSeq >= 10;
export const thingOwned = (t: Thing, things: Things | undefined, deals: Deals | undefined) => t.from ? (deals?.kept[t.from] ?? 0) >= GIFT_AFTER : Boolean(things?.own.includes(t.id));
export const ownedThings = (things: Things | undefined, deals: Deals | undefined): readonly Thing[] => HOME_THINGS.filter(t => thingOwned(t, things, deals));
/** What a tap on a thing does to the home. `cents` is what has to be paid first; a thing already owned is only put out or away. */
export function placeThing(d: DeltaState, things: Things | undefined, deals: Deals | undefined, id: string): Readonly<{ things: Things; cents: number }> | null {
  const thing = thingById(id), was = things ?? { own: [], show: {} };
  if (!thing || !thingsOpen(d)) return null;
  if (thingOwned(thing, things, deals)) {
    const { [thing.place]: shown, ...rest } = was.show;
    return { things: { ...was, show: shown === id ? rest : { ...was.show, [thing.place]: id } }, cents: 0 };
  }
  return thing.from ? null : { things: { own: [...was.own, id], show: { ...was.show, [thing.place]: id } }, cents: thing.cents };
}

const int = (n: unknown, lo = 0, hi = Number.MAX_SAFE_INTEGER): n is number => Number.isSafeInteger(n) && Number(n) >= lo && Number(n) <= hi;
const obj = (x: unknown): x is Record<string, unknown> => Boolean(x) && typeof x === 'object' && !Array.isArray(x);
const only = (x: Record<string, unknown>, ...keys: string[]) => Object.keys(x).every(k => keys.includes(k));
export function validDeals(raw: unknown, seq: number): raw is Deals {
  if (!obj(raw) || !only(raw, 'round', 'kept', 'now') || !int(raw.round, 0, seq) || !obj(raw.kept)) return false;
  const kept = Object.entries(raw.kept);
  if (!kept.every(([id, n]) => brandOf(id) && int(n, 1)) || kept.reduce((n, [, k]) => n + Number(k), 0) > raw.round) return false;
  if (raw.now === undefined) return true;
  const n = raw.now;
  return obj(n) && only(n, 'brand', 'task', 'need', 'from', 'by', 'cents', 'marks', 'end') && Boolean(brandOf(n.brand)) && Object.hasOwn(TASKS, String(n.task)) && int(n.need, 1, 9) && int(n.from, 0, seq) && int(n.by, n.from + 1, n.from + 40) && int(n.cents, 1) &&
    Array.isArray(n.marks) && n.marks.length <= n.need && n.marks.every(m => typeof m === 'string' && m.length > 0 && m.length <= 60) && new Set(n.marks).size === n.marks.length &&
    (n.end === 'kept' ? n.marks.length === n.need : n.marks.length < n.need && (n.end === undefined || n.end === 'missed'));
}
export function validThings(raw: unknown, deals: Deals | undefined): raw is Things {
  if (!obj(raw) || !only(raw, 'own', 'show') || !Array.isArray(raw.own) || !obj(raw.show) || new Set(raw.own).size !== raw.own.length) return false;
  if (!raw.own.every(id => { const t = thingById(id); return t && !t.from; })) return false;
  const things = raw as unknown as Things;
  return Object.entries(things.show).every(([place, id]) => { const t = thingById(id); return t?.place === place && thingOwned(t, things, deals); });
}
