import { Check, ChevronRight, TrendingUp } from 'lucide-react';
import { effortRank, type RpgState } from '../../lib/legacies/progression';
import { ordinaryAthlete } from '../careerWorld/courtNumbers';
import type { DeltaState } from '../w19/deltaEngine';
import { atLevels, courtShift, shiftLine } from '../waveX2/attributeReadout';
import { AXIS_WORD } from './body';
import { drillOf, enduranceEffort, ENDURANCE_RANKS, LIVING_CAP, type LivingAxis, type TrainingNote } from './rules';
import type { TrainingCourt } from './trainingCourt';

const withStamina = (rpg: RpgState, effort: number): RpgState => ({ ...rpg, effort: { ...rpg.effort, endurance: effort } });
/** What Endurance levels `from` → `to` change on court: only the two ★ ranks the levels open ever do. */
function staminaShift(state: DeltaState, rpg: RpgState, from: number, to: number) {
  const before = withStamina(rpg, enduranceEffort(from)), after = withStamina(rpg, enduranceEffort(to));
  // Effort earned elsewhere already past this level: these levels added nothing on court.
  if (rpg.effort.endurance > after.effort.endurance || effortRank(after, 'endurance') <= effortRank(before, 'endurance')) return undefined;
  return courtShift('endurance', ordinaryAthlete(state, before), ordinaryAthlete(state, after));
}
function levelShift(state: DeltaState, rpg: RpgState, axis: LivingAxis, from: number, to: number) {
  return axis === 'endurance' ? staminaShift(state, rpg, from, to)
    : courtShift(axis, atLevels(state, rpg, { [axis]: from }), atLevels(state, rpg, { [axis]: to }));
}

/** One line under a level bar: what the next level is worth on court, said only as far as the court can show it. */
export function nextLevelCourt(state: DeltaState, rpg: RpgState, axis: LivingAxis, level: number): string {
  if (level >= LIVING_CAP) return axis === 'endurance' ? 'Endurance at maximum' : 'Level at maximum';
  if (axis === 'endurance') {
    const step = ENDURANCE_RANKS.find(l => l > level);
    const shift = step === undefined ? undefined : staminaShift(state, rpg, level, step);
    return shift ? `Lv ${step} on court: ${shiftLine(shift)}` : 'No extra match stamina at this step. Endurance still helps qualify for titles.';
  }
  const shift = levelShift(state, rpg, axis, level, level + 1);
  return shift ? shiftLine(shift) : 'Next level: no visible court change';
}

/** The last training levels and their reference court effect with the current athlete setup, not a historic court measurement. */
export function TrainingReward({ state, note, court, needed, line, primary = false }: {
  state: DeltaState; note: TrainingNote; court?: TrainingCourt; needed?: Readonly<{ axis: LivingAxis; target: number }>;
  /** "Push-ups, 12 min" */ line: string;
  /** Resting: nothing to train, so the next set is the one thing to do. */ primary?: boolean;
}) {
  const drill = drillOf(note.drill)!, gains = drill.axes.flatMap((axis, i) => note.to[i]! > note.from[i]! ? [{ axis, from: note.from[i]!, to: note.to[i]! }] : []);
  return <div className="cn-lh-reward" data-testid="cn-lh-reward" data-single={gains.length === 1 || undefined}>
    <p data-testid="lh-last"><Check size={15} aria-hidden="true" />{line}</p>
    {gains.map(({ axis, from, to }) => {
      const shift = court && levelShift(state, court.rpg, axis, from, to);
      return <div key={axis} className="cn-lh-gain" data-axis={axis}>
        <strong className="x2-num"><TrendingUp size={17} aria-hidden="true" />{`${AXIS_WORD[axis]} ${from} → ${to}`}</strong>
        {shift && <span className="x2-num" data-testid={`reward-court-${axis}`}>Today’s setup: {shiftLine(shift)}</span>}
        {needed?.axis === axis && <small>{`Title goal: Lv ${needed.target}`}</small>}
      </div>;
    })}
    {court?.match && <button type="button" className={primary ? 'cn-primary' : 'cn-lh-try'} data-testid="reward-match"
      onClick={e => court.match!.open(e.detail === 0)}>Match setup · {court.match.rival}<ChevronRight size={17} aria-hidden="true" /></button>}
  </div>;
}
export const gained = (note: TrainingNote) => note.to.some((to, i) => to > note.from[i]!);
