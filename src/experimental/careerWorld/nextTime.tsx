import { Moon } from 'lucide-react';
import { availableSp, nextAthletePointXp, type RpgState } from '../../lib/legacies/progression';
import { bankHours, type IncState } from '../incrementalV02/state';
import type { DeltaState } from '../w19/deltaEngine';
import { readReturnSnapshot } from '../waveX2/returnSummary';
import { homeCardDue } from './homeCards';
import { brandOf, dealsOpen, TASKS } from './life';
import { opening } from './opening';
import { savingFor, shortMoney } from './saving';

/**
 * One quiet line on Home after a few sets in one sitting: the nearest thing worth coming back for. It names only what the match
 * ticket and the income chip do not say already, promises nothing the saved career cannot do, and is silent otherwise.
 * It asks for nothing: no button, no timer, nothing is lost by staying away. English only for now.
 */
export const SETS_BEFORE_A_REST = 3;
const XP_PER_SET = 11, SETS_TO_POINT = 2, SETS_TO_OPEN = 3;
export type NextTime = Readonly<{ id: 'move' | 'near' | 'opens' | 'deal' | 'point' | 'bank'; what: string; note: string }>;
export type Facts = Readonly<{
  /** Sets played in this sitting. */ sets: number;
  /** Cents a collected bank earns until it is full, and when that is, in words. */ gain: number; when: string; /** Money waits in the bank now: it fills again only after it is taken. */ waiting?: boolean;
  /** What the career saves for and the money still missing, with the bank of now already counted. */ saving?: Readonly<{ name: string; home: boolean; short: number }>;
  /** The next pair and the closest set of the run they hold: set, format, games won, games needed. */ rival?: string; near?: readonly number[];
  /** A section of the game that opens by sets played, and how many are left. */ opens?: Readonly<{ name: string; sets: number }>;
  /** A sponsor contract that needs one more mark. */ deal?: Readonly<{ brand: string; cents: number; need: number; task: string }>;
  /** Sets, about, to the next skill point. */ point?: number;
}>;
const inSets = (n: number) => n === 1 ? 'one more set' : `${n} more sets`;

/** When a bank taken now is full, by the clock of the phone and as people say it. */
export function fullBy(now: Date, hours: number): string {
  const at = new Date(now.getTime() + hours * 3_600_000), h = at.getHours();
  const midnight = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(), days = Math.round((midnight(at) - midnight(now)) / 86_400_000);
  if (days > 1) return `in ${hours} h`;
  if (days === 1 && h >= 5) return `by tomorrow ${h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening'}`;
  // The small hours still belong to the night of the evening before.
  return days === 1 ? 'tonight' : h < 12 ? 'by late morning' : h < 17 ? 'by this afternoon' : h < 22 ? 'by this evening' : 'by tonight';
}

export function nextTime({ sets, gain, when, waiting, saving, rival, near, opens, deal, point }: Facts): NextTime | undefined {
  if (sets < SETS_BEFORE_A_REST) return undefined;
  const bank = (rest: string) => waiting ? `Collect now, and your bank earns ${rest} ${when}` : `Your bank earns ${rest} ${when}`;
  if (saving && saving.short > 0 && saving.short <= gain) return { id: 'move', what: saving.home ? `move to ${saving.name}` : saving.name, note: bank('the rest') };
  if (rival && near && near[2]! > 0 && near[3]! - near[2]! === 1) return { id: 'near', what: rival, note: `One game short: ${near[2]}:${near[3]}` };
  if (opens && opens.sets > 0 && opens.sets <= SETS_TO_OPEN) return { id: 'opens', what: opens.name, note: `New after ${inSets(opens.sets)}` };
  if (deal) return { id: 'deal', what: `${shortMoney(deal.cents)} from ${deal.brand}`, note: `${deal.need - 1} of ${deal.need} done: ${deal.task}` };
  if (point !== undefined && point > 0 && point <= SETS_TO_POINT) return { id: 'point', what: 'a new skill point', note: `About ${inSets(point)}` };
  if (saving && saving.short > 0 && gain >= 100) return { id: 'bank', what: `closer to ${saving.name}`, note: bank(shortMoney(Math.floor(gain / 100) * 100)) };
  return undefined;
}

/** What a set or two more will open, by the rules that open it. Sections that wait for a win or a title are not promised. */
export function opensNext(state: DeltaState, inc: IncState, rpg?: RpgState): Facts['opens'] {
  const after = (sets: number): DeltaState => ({ ...state, matchSeq: state.matchSeq + sets }), now = opening(state, inc, rpg);
  for (let sets = 1; sets <= SETS_TO_OPEN; sets++) {
    if (now.next && opening(after(sets), inc, rpg).has(now.next.id)) return { name: now.next.name[0], sets };
    if (dealsOpen(state) && !inc.world?.deals?.now && !homeCardDue(state, inc, 'deals') && homeCardDue(after(sets), inc, 'deals')) return { name: 'your first sponsor', sets };
  }
  return undefined;
}

const store = () => { try { return typeof localStorage === 'undefined' ? undefined : localStorage; } catch { return undefined; } };
/** The line for this moment, read from the saved career and the start of this sitting. */
export function nextTimeOf({ state, rpg, inc, rival, focus, now = new Date() }: { state: DeltaState; rpg?: RpgState; inc: IncState; /** The pair of the next set. */ rival?: string; /** The career goal the player chose. */ focus?: string; now?: Date }): NextTime | undefined {
  const began = readReturnSnapshot(store(), String(state.athlete.createdAtMs), 'session'), met = rival ? inc.world?.rivals[rival] : undefined;
  if (!began) return undefined;
  const saving = savingFor(state, inc, focus), xp = rpg && availableSp(rpg) < 1 ? nextAthletePointXp(rpg) : undefined; // A point already waiting comes first.
  const open = opening(state, inc, rpg).has('invest'), opens = opensNext(state, inc, rpg), deal = inc.world?.deals?.now, brand = brandOf(deal?.brand);
  return nextTime({ sets: state.matchSeq - began.sets, gain: saving?.gain ?? 0, when: fullBy(now, bankHours(inc)), waiting: Boolean(saving && saving.bank >= 100),
    ...(saving && open ? { saving: { name: saving.name, home: saving.kind === 'home', short: saving.short } } : {}),
    ...(rival ? { rival } : {}), ...(met && met.run < 0 && met.near ? { near: met.near } : {}), ...(opens ? { opens } : {}),
    ...(deal && brand && !deal.end && deal.need - deal.marks.length === 1 ? { deal: { brand: brand.name, cents: deal.cents, need: deal.need, task: TASKS[deal.task].say(deal.need) } } : {}),
    ...(xp === undefined ? {} : { point: Math.ceil((xp - rpg!.xp) / XP_PER_SET) }) });
}
export const NextTimeLine = ({ line }: { line: NextTime }) =>
  <p className="cw-next-time" data-testid="cw-next-time" data-fact={line.id}><Moon size={18} aria-hidden="true" /><span><strong>Next time: {line.what}</strong><small>{line.note}</small></span></p>;
