import { BedDouble, Check, ChevronRight, Crosshair, Dumbbell, Footprints, HeartPulse, Lock, Shirt, Square, Swords, Trophy } from 'lucide-react';
import { useState, type CSSProperties, type ReactNode } from 'react';
import { effortProgress } from '../v10c/development';
import { configOf, incCurve, trackLevel, type IncOp, type IncState } from '../incrementalV02/state';
import type { DeltaState } from '../w19/deltaEngine';
import type { HorizonGoal } from '../waveX2/careerHorizonPlan';
import { AXIS_WORD } from './body';
import { timesOf } from './hook';
import { drillOf, ENERGY_MS, HOME_DRILLS, LIVING_AXES, LIVING_CAP, livingLevel, perMinute, REST_MS, type HomeDrill, type LivingAxis, type TrainingNote } from './rules';
import type { Readiness } from './demands';
import './living.css';

export const LIVING_ICON = { power: Dumbbell, agility: Footprints, control: Crosshair, endurance: HeartPulse } as const;
/** "1 h 40" or "12 min"; the last minute counts seconds. */
export function spell(ms: number): string {
  if (ms < 60_000) return `${Math.max(0, Math.ceil(ms / 1000))} s`;
  const min = Math.ceil(ms / 60_000), h = Math.floor(min / 60);
  return h ? `${h} h${min % 60 ? ` ${min % 60} min` : ''}` : `${min} min`;
}
const restLeft = (energyMs: number) => Math.ceil((ENERGY_MS - energyMs) * REST_MS / ENERGY_MS);
const share = (x: number) => ({ '--part': `${Math.round(Math.max(0, Math.min(1, x)) * 100)}%` }) as CSSProperties;

/** How far the attribute is on the common scale, and what this training still needs for the next level. */
function standing(state: DeltaState, inc: IncState, axis: LivingAxis) {
  const curve = incCurve(configOf(inc), inc), level = livingLevel(state, axis);
  const p = axis === 'endurance' ? { effort: state.livingV1!.endurance.effort, goal: curve.requirement(level) ?? 0 } : effortProgress(state, axis, curve);
  return { level, part: level >= LIVING_CAP || !p.goal ? 1 : p.effort / p.goal, left: Math.max(0, p.goal - p.effort) };
}
/** One line for the last training: what was done, for how long, what it changed. */
export function trainingLine(note: TrainingNote): string {
  const drill = drillOf(note.drill)!, up = drill.axes.flatMap((a, i) => note.to[i]! > note.from[i]! ? [`${AXIS_WORD[a]} ${note.from[i]} → ${note.to[i]}`] : []);
  return `${drill.name}, ${spell(note.ms)}. ${up.length ? up.join(', ') : 'Effort saved'}`;
}

/** The one training sheet of the career. Home, Athlete, a lesson and a closed title all open it. */
export function TrainingSheet({ state, inc, act, disabled }: { state: DeltaState; inc: IncState; act?: (op: IncOp) => unknown; disabled: boolean }) {
  const [busy, setBusy] = useState(false), living = state.livingV1;
  if (!living) return null;
  const run = async (op: IncOp) => { if (!act || busy) return; setBusy(true); try { await act(op); } finally { setBusy(false); } };
  const times = timesOf(inc), off = disabled || busy || !act || Boolean(state.draft), now = drillOf(living.now?.drill), ready = !off && !living.tired;
  const row = (drill: HomeDrill) => {
    const locked = drill.home > inc.tier, on = now?.id === drill.id, full = drill.axes.every(a => livingLevel(state, a) >= LIVING_CAP), Icon = LIVING_ICON[drill.axes[0]!];
    const next = drill.axes.map(a => ({ a, ...standing(state, inc, a) })), soon = next.filter(n => n.level < LIVING_CAP).map(n => ({ a: n.a, to: n.level + 1, ms: n.left / perMinute(drill, n.a, times) * 60_000 })).sort((x, y) => x.ms - y.ms)[0];
    return <li key={drill.id}><button type="button" className="lh-drill" data-testid={`lh-drill-${drill.id}`} data-on={on || undefined} disabled={locked || full || !on && !ready || on && off}
      aria-pressed={on} onClick={() => void run(on ? { op: 'home-stop' } : { op: 'home-train', drill: drill.id })}>
      <i style={share(next[0]!.part)}>{locked ? <Lock size={20} aria-hidden="true" /> : <Icon size={22} aria-hidden="true" />}</i>
      <span><strong>{drill.name}</strong>
        <small>{locked ? `Opens in home ${drill.home + 1}` : next.map(n => `${AXIS_WORD[n.a]} ${n.level}`).join(' · ')}</small>
        {!locked && !full && soon && <small className="lh-soon">{`${AXIS_WORD[soon.a]} ${soon.to} in ${spell(soon.ms)}`}</small>}</span>
      <b>{locked ? '' : full ? 'Max' : on ? <><Square size={14} fill="currentColor" aria-hidden="true" />Stop</> : now ? 'Switch' : 'Start'}</b></button></li>;
  };
  return <section className="lh-train" data-testid="lh-train">
    <div className="lh-energy" data-tired={living.tired || undefined}>
      <span>{living.tired ? <BedDouble size={20} aria-hidden="true" /> : <HeartPulse size={20} aria-hidden="true" />}
        <strong>{living.tired ? `Resting, ${spell(restLeft(living.energyMs))}` : now ? `${now.name}, ${spell(living.energyMs)} of energy left` : `${spell(living.energyMs)} of energy`}</strong></span>
      <span className="lh-bar" role="img" aria-label={`Energy ${Math.floor(living.energyMs / ENERGY_MS * 100)}%`} style={share(living.energyMs / ENERGY_MS)}><i /></span>
      <small>{living.tired ? 'Then choose the next exercise. Matches are open.' : now ? 'Goes on while the game is closed. Sets work on the same attribute.' : 'Choose one exercise. It runs until the energy ends.'}</small>
    </div>
    <ul>{HOME_DRILLS.map(row)}</ul>
    {living.last && <p className="lh-last" data-testid="lh-last"><Check size={16} aria-hidden="true" />{trainingLine(living.last)}</p>}
  </section>;
}

/** What the next big match still asks for. Every missing part is a button that leads to the way to get it. */
export function ReadyCard({ title, ready, wins, onTrain, onGear, onPlay, onGoals }: { /** Opens the list of goals from the title. */ onGoals?: () => void; title: string; ready: Readiness; wins?: Readonly<{ have: number; need: number }>; onTrain: () => void; onGear: (keyboard: boolean) => void; onPlay?: (keyboard: boolean) => void }) {
  const Weak = LIVING_ICON[ready.weakest], body = ready.body >= ready.ask.body, gear = ready.gear >= ready.ask.gear, won = !wins || wins.have >= wins.need;
  const part = (id: string, ok: boolean, Icon: typeof Weak, name: string, have: number, need: number, help: string, go?: (keyboard: boolean) => void) =>
    <button type="button" key={id} data-testid={`lh-ready-${id}`} data-ok={ok || undefined} disabled={ok || !go} aria-label={`${name}: ${have} of ${need}${ok ? ', done' : `. ${help}`}`} onClick={e => go?.(e.detail === 0)}>
      <i style={share(have / need)}>{ok ? <Check size={18} aria-hidden="true" /> : <Icon size={18} aria-hidden="true" />}</i><strong>{name}</strong><span className="x2-num">{Math.min(have, need)}/{need}</span></button>;
  const short = !body ? `Train ${AXIS_WORD[ready.weakest]} to ${ready.ask.body}: every attribute has to reach it` : !gear ? `Wear stronger gear: ${ready.ask.gear - ready.gear} more. Sets bring cases` : !won ? 'Win sets of this club' : 'All three are ready';
  return <section className="lh-ready" data-testid="lh-ready" data-done={ready.ready && won || undefined} aria-label={`${title}: what it asks for`}>
    {onGoals ? <button type="button" className="lh-ready-title" data-testid="lh-ready-goals" aria-label={`${title}. All goals`} onClick={onGoals}><Trophy size={16} aria-hidden="true" /><strong>{title}</strong><ChevronRight size={18} aria-hidden="true" /></button>
      : <p><Trophy size={16} aria-hidden="true" /><strong>{title}</strong></p>}
    <div>{wins && part('wins', won, Swords, 'Wins', wins.have, wins.need, 'Win sets', onPlay)}
      {part('body', body, Weak, AXIS_WORD[ready.weakest], ready.body, ready.ask.body, 'Train it', onTrain)}
      {part('gear', gear, Shirt, 'Gear', ready.gear, ready.ask.gear, 'Wear stronger gear', onGear)}</div>
    <small>{short}</small>
  </section>;
}

/** Where the athlete sleeps in each home: the bed, later the sofa. Centre in % of the plate, and the side the head is on: -1 left, 1 right. */
export const REST_SPOTS: readonly (readonly [x: number, y: number, head: -1 | 1])[] = [[26.7, 63.3, -1], [32.2, 59.7, -1], [30.2, 59.1, -1], [30.2, 58.7, -1], [33, 59.8, 1], [40, 55, 1], [36, 57, 1], [35, 58.4, 1]];
/** Homes 1 to 4 have a made bed: its own covers rise over the body, the painted bedding bent by scripts/bed-covers.py. It lies over the athlete, in the room's own frame. */
export const BedCover = ({ tier }: { tier: number }) => tier < BEDS ? <img className="x2-room-plate lh-cover" src={`/assets/career-homes/bed-cover-${tier}.webp`} alt="" draggable={false} /> : null;
const BEDS = 4;
/** Where there is no bed: a throw on the sofa, a towel in the spa. Wool, stripes and the turned-down edge. */
const BLANKETS = [['#b9573a', '#f0d3a0', '#f0d3a0'], ['#e6dccb', '#d68b4a', '#fff8ea'], ['#33568c', '#f0c95a', '#dfe8f4'], ['#d9c08c', '#8c5a33', '#f6ead0']] as const;
/** The athlete of the rooms asleep: the same head and shirt with closed eyes, and covers over the rest. Drawn with the head to the right. */
export function Tucked({ tier, children }: { tier: number; children: ReactNode }) {
  if (tier < BEDS) return <div className="lh-tucked" data-bed=""><div>{children}</div></div>;
  const [wool, stripe, lining] = BLANKETS[tier - BEDS]!;
  return <div className="lh-tucked"><div>{children}</div><svg viewBox="0 0 200 150" aria-hidden="true" style={{ '--wool': wool, '--stripe': stripe, '--lining': lining } as CSSProperties}>
    <defs>
      <clipPath id="lh-wool"><path d={WOOL} /></clipPath>
      <linearGradient id="lh-shade" gradientUnits="userSpaceOnUse" x1="62" y1="40" x2="88" y2="108"><stop offset="0" stopColor="#fff" stopOpacity=".26" /><stop offset=".34" stopColor="#fff" stopOpacity="0" /><stop offset=".62" stopColor="#1a0d1e" stopOpacity=".12" /><stop offset="1" stopColor="#1a0d1e" stopOpacity=".52" /></linearGradient>
    </defs>
    <g clipPath="url(#lh-wool)">
      <path d={WOOL} fill="var(--wool)" />
      <g fill="none" stroke="var(--stripe)">{([[0, 4], [7, 1.6], [58, 4], [65, 1.6]] as const).map(([x, w]) => <path key={x} strokeWidth={w} d={`M${90 - x} ${30 + x * .5}C${98 - x} ${32 + x * .5} ${106 - x} ${50 + x * .5} ${111 - x} ${68 + x * .5}S${119 - x} ${90 + x * .5} ${128 - x} ${98 + x * .5}`} />)}</g>
      <path d={WOOL} fill="url(#lh-shade)" />
      <g fill="#1a0d1e" opacity=".26"><path d="M112 58C98 66 86 68 70 82 84 74 98 72 113 63Z" /><path d="M72 52C66 64 58 70 52 86 62 74 70 66 76 53Z" /><path d="M124 84C112 80 100 84 90 92 102 87 112 86 124 88Z" /><path d="M42 72C36 82 36 92 32 106 40 96 42 84 47 72Z" /><path d="M78 92C70 92 62 98 56 108 64 101 72 97 80 96Z" /></g>
      <g fill="#fff" opacity=".16"><path d="M110 52C96 60 84 62 68 76 82 70 98 66 111 57Z" /><path d="M64 50C58 60 50 66 45 80 54 70 62 62 69 51Z" /><path d="M36 68C28 74 24 84 22 96 28 88 32 78 41 69Z" /></g>
      <path d="M30 113C40 118 44 111 54 110S70 103 80 102 98 93 108 92 132 82 150 78" fill="none" stroke="var(--stripe)" strokeWidth="1.6" opacity=".7" />
    </g>
    <path d={WOOL} fill="none" stroke="#2a1713" strokeWidth="1.5" strokeLinejoin="round" />
    <path d={LINING} fill="var(--lining)" stroke="#2a1713" strokeWidth="1.4" strokeLinejoin="round" />
    <path d="M154 83C141 74 132 62 126 49 121 39 114 35 104 34L105 31C116 32 124 37 129 47 135 60 144 71 157 79Z" fill="#6b4a3c" opacity=".3" />
  </svg></div>;
}
const WOOL = 'M108 27C96 26 88 35 74 41S52 50 42 61C31 66 20 74 16 83 13 91 18 98 23 101 23 108 24 112 28 118 34 122 40 115 48 115S62 108 72 107 86 98 96 98 110 91 120 90 134 84 142 84L157 79C146 66 138 54 132 41 126 30 118 26 108 27Z';
const LINING = 'M108 27C119 23 128 28 134 39 141 52 149 61 161 71 160 76 158 80 154 83 141 74 132 62 126 49 121 39 114 35 104 34 104 31 106 28 108 27Z';
/** The look of a trainer follows its level. Everything drawn here is a stand-in until the art of the trial is ordered. */
export const equipmentStage = (level: number) => level >= 100 ? 3 : level >= 50 ? 2 : level >= 10 ? 1 : 0;
const METAL = [['#8b7a63', '#5f5140'], ['#7f95a6', '#4d6070'], ['#5fb3c9', '#2d6d80'], ['#f0c04a', '#a8741a']] as const;
/** Four things on one mat: dumbbells, cones, a ball basket and a rope. More of them, and finer, with every stage. */
export function Equipment({ inc }: { inc: IncState }) {
  const at = (a: LivingAxis) => equipmentStage(trackLevel(inc, a)), count = (n: number) => Array.from({ length: n }, (_, i) => i);
  const [p, a, c, e] = LIVING_AXES.map(at) as [0, 0, 0, 0];
  return <svg className="lh-kit" viewBox="0 0 120 60" aria-hidden="true" data-stage={[p, a, c, e].join('')}>
    <path d="M60 6 116 32 60 58 4 32Z" fill="#23465a" stroke="#0d1d28" strokeWidth="2" /><path d="M60 12 104 32 60 52 16 32Z" fill="none" stroke="#5c8ba3" strokeWidth="1.2" />
    {count(p + 1).map(i => <g key={`p${i}`} transform={`translate(${24 + (i % 2) * 15} ${29 + (i > 1 ? 9 : 0) - (i % 2) * 5})`}><path d="M0 0h12" stroke={METAL[p]![1]} strokeWidth="2.5" /><rect x="-3" y="-4.5" width="5" height="9" rx="1.5" fill={METAL[p]![0]} stroke="#111c24" /><rect x="10" y="-4.5" width="5" height="9" rx="1.5" fill={METAL[p]![0]} stroke="#111c24" /></g>)}
    {count(a + 2).map(i => <path key={`a${i}`} transform={`translate(${52 + i * 8} ${45 - i * 4})`} d="M-4 3 0-8 4 3Z" fill={a > 2 ? '#f0c04a' : ['#d8794a', '#ee7f3c', '#ff8a3c'][a]} stroke="#111c24" />)}
    <g transform="translate(88 27)"><path d="M-9-3h18l-3 13H-6Z" fill={METAL[c]![0]} stroke="#111c24" />{count(c * 2 + 2).map(i => <circle key={i} cx={-6 + (i % 4) * 4} cy={-5 - Math.floor(i / 4) * 4} r="2.7" fill="#d9ee55" stroke="#5e6a1c" strokeWidth=".7" />)}</g>
    <g fill="none" stroke={METAL[e]![0]} strokeWidth={1.6 + e * .5}><path d="M52 19c8-9 22-6 18 1s-16 6-13 0" /><path d="M52 19l-4 4M57 20l-5 7" stroke={METAL[e]![1]} strokeWidth="3" /></g>
  </svg>;
}
/** The label over the athlete: what goes on and for how long. */
export function LivingBadge({ state }: { state: DeltaState }) {
  const l = state.livingV1!, now = drillOf(l.now?.drill);
  if (!now && !l.tired) return null;
  const Icon = l.tired ? BedDouble : LIVING_ICON[now!.axes[0]!];
  return <><span className="cw-ring"><Icon size={16} aria-hidden="true" /></span><b className="x2-num">{spell(l.tired ? restLeft(l.energyMs) : l.energyMs)}</b></>;
}
/** The next goal of the career as one bar on Home; the whole list opens from it. */
export function GoalBar({ goal, onOpen }: { goal: HorizonGoal; onOpen: () => void }) {
  const done = goal.need > 0 ? goal.have / goal.need : 0;
  return <button type="button" className="lh-goal" data-testid="lh-goal" aria-label={`Goals. Next: ${goal.title[0]}, ${goal.have} of ${goal.need}`} onClick={onOpen}>
    <Trophy size={20} aria-hidden="true" /><span><strong>{goal.title[0]}</strong><i style={share(done)}><u /></i></span><ChevronRight size={20} aria-hidden="true" /></button>;
}
