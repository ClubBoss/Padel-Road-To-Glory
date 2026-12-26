import { Moon } from 'lucide-react';
import { availableSp, nextAthletePointXp, type RpgState } from '../../lib/legacies/progression';
import { HOME_NAMES } from '../incrementalV02/IncHomePanel';
import { bankHours, configOf, passiveCapacity, type IncState } from '../incrementalV02/state';
import type { DeltaState } from '../w19/deltaEngine';
import { nextHomePlan } from '../waveX2/careerHorizonPlan';
import { readReturnSnapshot } from '../waveX2/returnSummary';

/**
 * One quiet line on Home after a few sets in one sitting: the nearest thing worth coming back for. It names only what the match
 * ticket and the income chip do not say already, promises nothing the saved career cannot do, and is silent otherwise.
 * It asks for nothing: no button, no timer, nothing is lost by staying away. English only for now.
 */
export const SETS_BEFORE_A_REST = 3;
const XP_PER_SET = 11, SETS_TO_POINT = 2, BANKS_TO_HOME = 5;
export type NextTime = Readonly<{ id: 'move' | 'near' | 'point' | 'home'; what: string; note: string }>;
export type Facts = Readonly<{
  /** Sets played in this sitting. */ sets: number;
  /** Cents a collected bank earns until it is full, and the hours it takes. */ gain: number; hours: number;
  /** The next home and the money still missing for its trainers and the move, with the bank of now already counted. */ home?: Readonly<{ name: string; short: number }>;
  /** The next pair and the closest set of the run they hold: set, format, games won, games needed. */ rival?: string; near?: readonly number[];
  /** Sets, about, to the next skill point. */ point?: number;
}>;
const dollars = (cents: number) => `$${Math.ceil(cents / 100).toLocaleString('en-US')}`;

export function nextTime({ sets, gain, hours, home, rival, near, point }: Facts): NextTime | undefined {
  if (sets < SETS_BEFORE_A_REST) return undefined;
  if (home && home.short > 0 && home.short <= gain) return { id: 'move', what: `move to ${home.name}`, note: `Your bank can earn the rest in ${hours} h` };
  if (rival && near && near[2]! > 0 && near[3]! - near[2]! === 1) return { id: 'near', what: rival, note: `One game short: ${near[2]}:${near[3]}` };
  if (point !== undefined && point <= SETS_TO_POINT) return { id: 'point', what: 'a new skill point', note: point === 1 ? 'About one more set' : `About ${point} more sets` };
  if (home && home.short > 0 && home.short <= gain * BANKS_TO_HOME) return { id: 'home', what: `move to ${home.name}`, note: `${dollars(home.short)} to go` };
  return undefined;
}

const store = () => { try { return typeof localStorage === 'undefined' ? undefined : localStorage; } catch { return undefined; } };
export function NextTimeLine({ state, rpg, inc, rival }: { state: DeltaState; rpg?: RpgState; inc: IncState; rival?: string }) {
  const began = readReturnSnapshot(store(), String(state.athlete.createdAtMs), 'session'), met = rival ? inc.world?.rivals[rival] : undefined;
  if (!began) return null;
  const last = inc.tier + 1 >= configOf(inc).maxTiers, xp = rpg && availableSp(rpg) < 1 ? nextAthletePointXp(rpg) : undefined; // A point already waiting comes first.
  const line = nextTime({ sets: state.matchSeq - began.sets, gain: passiveCapacity(inc, state), hours: bankHours(inc),
    ...(last ? {} : { home: { name: HOME_NAMES.en[inc.tier + 1]!, short: nextHomePlan(state, inc).short } }),
    ...(rival ? { rival } : {}), ...(met && met.run < 0 && met.near ? { near: met.near } : {}), ...(xp === undefined ? {} : { point: Math.ceil((xp - rpg!.xp) / XP_PER_SET) }) });
  return line ? <p className="cw-next-time" data-testid="cw-next-time" data-fact={line.id}><Moon size={18} aria-hidden="true" /><span><strong>Next time: {line.what}</strong><small>{line.note}</small></span></p> : null;
}
