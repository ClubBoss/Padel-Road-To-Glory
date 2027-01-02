import {contentBlocksLivingTraining} from './activity';
import { BedDouble, Check, ChevronRight, Footprints, HeartPulse, Lock, Mountain, Shirt, Square, Swords, Target, Trophy, Zap } from 'lucide-react';
import { useContext, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { effortProgress } from '../v10c/development';
import { configOf, incCurve, trackLevel, type IncOp, type IncState } from '../incrementalV02/state';
import type { DeltaState } from '../w19/deltaEngine';
import type { HorizonGoal } from '../waveX2/careerHorizonPlan';
import { hasGoalProgress } from '../waveX2/goalProgress';
import type { ClubRating } from '../waveX2/waveX2Model';
import { AXIS_WORD } from './body';
import { timesOf } from './hook';
import { equipmentStage } from './delivery';
import { drillOf, ENDURANCE_RANKS, ENERGY_MS, HOME_DRILLS, LIVING_CAP, livingLevel, perMinute, REST_MS, type DrillId, type HomeDrill, type LivingAxis, type TrainingNote } from './rules';
import type { Readiness } from './demands';
import { Sheet, openSheet } from '../careerWorld/Sheet';
import { paintedExercise } from './ExerciseSprite';
import { TrainingCourtContext } from './trainingCourt';
import { gained, nextLevelCourt, TrainingReward } from './TrainingGains';
import './living.css';
import './courtNoirLiving.css';

const exerciseEffect: Readonly<Record<LivingAxis,string>> = {power:'Drive',agility:'Movement',control:'Accuracy',endurance:'Stamina'};

export const LIVING_ICON = { power: Zap, agility: Footprints, control: Target, endurance: Mountain } as const;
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

/** Never treat a fulfilled but rejected save, a Stop or a Switch as a fresh Start. */
export function trainingStartCommitted(previouslyTraining: boolean, op: IncOp, saved: unknown): boolean {
  return !previouslyTraining && op.op === 'home-train' && Boolean(saved && typeof saved === 'object' &&
    (saved as Partial<DeltaState>).livingV1?.now?.drill === op.drill);
}

/** The one training sheet of the career. Home, Athlete, a lesson and a closed title all open it. */
export function TrainingSheet({ state, inc, act, disabled, needed, suggested, courtNoir = false, onFreshStart }: {
  state: DeltaState; inc: IncState; act?: (op: IncOp) => unknown; disabled: boolean;
  courtNoir?: boolean; onFreshStart?: (keyboard: boolean) => void;
  /** Next event body requirement, if not yet met, so the matching exercise is clearly marked. */
  needed?: Readonly<{ axis: LivingAxis; target: number; title: string }>;
  /** Axis recommended after a recent defeat, when no active demand supersedes it. */
  suggested?: LivingAxis;
}) {
  const [busy, setBusy] = useState(false), living = state.livingV1;
  if (!living) return null;
  const run = async (op: IncOp, sheet?: HTMLDialogElement | null, keyboard = false) => {
    if (!act || busy) return;
    setBusy(true);
    try {
      const saved = await act(op);
      // UnifiedCareer returns the delta of the applied durable snapshot only.
      if (trainingStartCommitted(Boolean(living.now), op, saved)) {
        if (sheet?.open) sheet.close();
        if (courtNoir) onFreshStart?.(keyboard);
      }
    } finally { setBusy(false); }
  };
  const recording=contentBlocksLivingTraining({delta:state,inc});
  const times = timesOf(inc), off = disabled || busy || !act || Boolean(state.draft), now = drillOf(living.now?.drill), ready = !off && !living.tired && !recording;
  if (courtNoir) return <NoirTraining state={state} inc={inc} needed={needed} suggested={suggested} off={off} recording={recording} run={run} />;
  const row = (drill: HomeDrill) => {
    const locked = drill.home > inc.tier, on = now?.id === drill.id, full = drill.axes.every(a => livingLevel(state, a) >= LIVING_CAP), Icon = LIVING_ICON[drill.axes[0]!];
    const next = drill.axes.map(a => ({ a, ...standing(state, inc, a) })), soon = next.filter(n => n.level < LIVING_CAP).map(n => ({ a: n.a, to: n.level + 1, ms: n.left / perMinute(drill, n.a, times) * 60_000 })).sort((x, y) => x.ms - y.ms)[0];
    const isNeeded = !locked && !full && Boolean(needed && drill.axes.includes(needed.axis));
    const isSuggested = !locked && !full && !isNeeded && Boolean(suggested && drill.axes.includes(suggested));
    const enduranceNote = drill.id === 'rope' && !locked
      ? (() => {
        const lvl = livingLevel(state, 'endurance');
        const [r1, r2] = ENDURANCE_RANKS;
        return lvl >= r2
          ? `Court stamina capped at ${r2} (−19% tiring) · higher levels can meet event entry requirements without raising this stamina bonus`
          : lvl >= r1
            ? `Court stamina rank II (cap) at ${r2} (−19% tiring)`
            : `Court stamina rank I at ${r1} (−9.5% tiring)`;
      })()
      : undefined;
    return <li key={drill.id}><button type="button" className="lh-drill" data-testid={`lh-drill-${drill.id}`} data-on={on || undefined} data-needed={isNeeded || undefined} data-suggested={isSuggested || undefined} disabled={locked || full || !on && !ready || on && off}
      aria-pressed={on} onClick={e => void run(on ? { op: 'home-stop' } : { op: 'home-train', drill: drill.id }, e.currentTarget.closest<HTMLDialogElement>('dialog[data-testid="living-training"]'))}>
      <i style={share(next[0]!.part)}>{locked ? <Lock size={20} aria-hidden="true" /> : <Icon size={22} aria-hidden="true" />}</i>
      <span><strong>{drill.name}{isNeeded && <em className="lh-tag" data-testid="lh-drill-needed"> · Needed ({needed!.target})</em>}{isSuggested && <em className="lh-tag" data-testid="lh-drill-suggested"> · Suggested</em>}</strong>
        <small>{locked ? `Opens in home ${drill.home + 1}` : next.map(n => `${AXIS_WORD[n.a]} ${n.level}`).join(' · ')}</small>
        {!locked && !full && soon && <small className="lh-soon">{`${AXIS_WORD[soon.a]} ${soon.to} in ${spell(soon.ms)}`}</small>}
        {enduranceNote && <small className="lh-cap" data-testid="lh-endurance-note">{enduranceNote}</small>}</span>
      <b>{locked ? '' : full ? 'Max' : on ? <><Square size={14} fill="currentColor" aria-hidden="true" />Stop</> : now ? 'Switch' : 'Start'}</b></button></li>;
  };
  return <section className="lh-train" data-testid="lh-train">
    <div className="lh-energy" data-tired={living.tired || undefined}>
      <span>{living.tired ? <BedDouble size={20} aria-hidden="true" /> : <HeartPulse size={20} aria-hidden="true" />}
        <strong>{living.tired ? `Resting, ${spell(restLeft(living.energyMs))}` : now ? `${now.name}, ${spell(living.energyMs)} of energy left` : `${spell(living.energyMs)} of energy`}</strong></span>
      <span className="lh-bar" role="img" aria-label={`Energy ${Math.floor(living.energyMs / ENERGY_MS * 100)}%`} style={share(living.energyMs / ENERGY_MS)}><i /></span>
      <small>{living.tired ? 'Then choose the next exercise. Matches are open.' : now ? 'Goes on while the game is closed. Sets work on the same attribute.' : 'Choose one exercise. It runs until the energy ends.'}</small>
    </div>
    {recording&&<p data-testid="lh-recording-block">Finish or cancel your clip to start training.</p>}
    <ul>{HOME_DRILLS.map(row)}</ul>
    {living.last && <p className="lh-last" data-testid="lh-last"><Check size={16} aria-hidden="true" />{trainingLine(living.last)}</p>}
  </section>;
}

/** Only the explicit Living Home/Court Noir surface uses selection before a command.
 * All rates/requirements and the commands themselves use the existing authority. */
function NoirTraining({ state, inc, needed, suggested, off, recording, run }: {
  state: DeltaState; inc: IncState; needed?: Readonly<{ axis: LivingAxis; target: number; title: string }>; suggested?: LivingAxis;
  off: boolean; recording:boolean; run: (op: IncOp, sheet?: HTMLDialogElement | null, keyboard?: boolean) => Promise<void>;
}) {
  const life = state.livingV1!, now = drillOf(life.now?.drill), times = timesOf(inc);
  const court = useContext(TrainingCourtContext);
  const last = life.last, reward = last && !now && gained(last) ? last : undefined;
  const lastLine = last && `${drillOf(last.drill)!.name}, ${spell(last.ms)}`;
  const available = HOME_DRILLS.filter(d => d.home <= inc.tier);
  const isFull = (d: HomeDrill) => d.axes.every(a => livingLevel(state, a) >= LIVING_CAP);
  const fits = (d: HomeDrill, axis: LivingAxis | undefined) => !isFull(d) && Boolean(axis && d.axes.includes(axis));
  const required = available.find(d => fits(d, needed?.axis));
  const recommended = required ?? available.find(d => fits(d, suggested));
  // A player returning after a stopped/completed exercise should recognize the
  // real last workout. Only offer it as a preview if the same training is
  // still lawful at this home's tier and an attribute can still grow.
  const previous = life.last && life.last.ms > 0
    ? available.find(d => d.id === life.last!.drill && !isFull(d)) : undefined;
  const [selection, choose] = useState<DrillId | undefined>(now?.id);
  // Only a new actual running exercise resets the local preview selection.
  useEffect(() => { if (now) choose(now.id); }, [now]); // HOME_DRILLS contains stable objects
  const selected = available.find(d => d.id === selection) ?? now ?? required ?? previous ?? recommended ?? available.find(d => !isFull(d)) ?? available[0]!;
  const full = isFull(selected), stopping = now?.id === selected.id, switching = Boolean(now && !stopping);
  const allowed = !off && (stopping || (!recording && !life.tired && life.energyMs > 0 && !full));
  const locked = HOME_DRILLS.filter(d => d.home > inc.tier);
  const selectedNeeded = fits(selected, needed?.axis), selectedSuggested = !needed && fits(selected, suggested);
  const axes = selected.axes.map(a => ({ axis:a, ...standing(state, inc, a), rate:perMinute(selected, a, times) }));
  const label = stopping ? 'Stop training' : recording ? 'Recording a clip' : life.tired ? 'Resting' : full ? 'Max level' : switching ? 'Switch training' : 'Start training';
  const previewMs = life.tired ? ENERGY_MS : life.energyMs;
  const status = life.tired ? 'Resting' : recording ? 'Recording a clip' : now ? 'Training now' : 'Ready to train';
  const Stance = life.tired ? BedDouble : now ? LIVING_ICON[now.axes[0]!] : HeartPulse;
  const stamina = selected.id === 'rope' ? (() => {
    const level = livingLevel(state,'endurance'), [one,two] = ENDURANCE_RANKS;
    return level >= two ? `Court stamina capped at ${two} (−19% tiring); higher levels can meet event entry requirements.`
      : level >= one ? `Court stamina rank II at ${two} (−19% tiring, cap).` : `Court stamina rank I at ${one} (−9.5% tiring).`;
  })() : undefined;
  const artId = paintedExercise(selected.id);
  const gear = (a: LivingAxis, key = a) => <img key={key} src={`/assets/career-art/gym/${a}-${equipmentStage(trackLevel(inc,a))}.webp`} alt="" width={104} height={104} loading="lazy" decoding="async" draggable={false}/>;
  /** The same painted exercise as the large preview, its first frame; without a drawing, the equipment it uses. */
  const choiceArt = (drill: HomeDrill) => { const id = paintedExercise(drill.id);
    return <span className="cn-lh-choice-art" aria-hidden="true">{id && drill.id !== 'ladder' ? <img src={`/assets/career-art/home/${id}.webp`} alt="" width={1280} height={320} loading="lazy" decoding="async" draggable={false}/> : drill.axes.map(a => gear(a))}</span>; };
  const workout = <>
    <div className="cn-lh-selected" data-testid="cn-lh-selected" data-drill={selected.id} data-running={stopping || undefined}>
      <div className="cn-lh-art" data-art={artId ? 'exercise-preview' : 'trainer-equipment'}>
        {artId ? <><div className="cn-lh-frame" data-exercise={artId}><img src={`/assets/career-art/home/${artId}.webp`} alt="" width={1280} height={320} loading="lazy" decoding="async" draggable={false}/></div>
          {selected.id === 'rope' && <span className="cn-lh-art-accessory">{gear('endurance')}</span>}</>
          : <div className="cn-lh-equipment">{selected.axes.map(a=>gear(a))}</div>}
      </div>
      <div className="cn-lh-selected-info">
        {(selectedNeeded || selectedSuggested || !now && selected.id === previous?.id) && <span className="cn-kicker">{selectedNeeded ? `Goal · Lv ${needed!.target}` : !now && selected.id === previous?.id ? 'Last workout' : 'Suggested'}</span>}
        <strong>{selected.name}</strong>
        {axes.map(a=><div className="cn-lh-axis" key={a.axis} data-testid={`cn-lh-axis-${a.axis}`}>
          <div><b>{AXIS_WORD[a.axis]}</b><span>Lv {a.level}</span></div>
          {court ? <small className="cn-lh-next-court" data-testid={`cn-lh-court-${a.axis}`}>{nextLevelCourt(state, court.rpg, a.axis, a.level)}</small> : <small>{exerciseEffect[a.axis]}</small>}
          <span className="cn-lh-progress" role="progressbar" aria-label={`${AXIS_WORD[a.axis]} level progress`} aria-valuenow={Math.round(Math.min(1,Math.max(0,a.part))*100)} aria-valuemin={0} aria-valuemax={100}><i style={{width:`${Math.round(Math.min(1,Math.max(0,a.part))*100)}%`}} /></span>
          <small>{a.level >= LIVING_CAP ? 'Max level' : a.left / a.rate * 60_000 <= previewMs
            ? `Lv ${a.level+1} · ~${spell(a.left / a.rate * 60_000)} training`
            : `Lv ${a.level+1} · ~${spell(a.left / a.rate * 60_000)} training across sessions`}</small>
        </div>)}
      </div>
    </div>
    <button type="button" className={`cn-primary cn-lh-action${stopping ? ' is-stop' : ''}`} data-testid="cn-lh-action" disabled={!allowed}
      onClick={e=>void run(stopping ? {op:'home-stop'} : {op:'home-train', drill:selected.id}, e.currentTarget.closest<HTMLDialogElement>('dialog[data-testid="living-training"]'), e.detail===0)}>
      {stopping ? <Square size={15} fill="currentColor" aria-hidden="true" /> : life.tired ? <BedDouble size={18} aria-hidden="true" /> : <ChevronRight size={19} aria-hidden="true"/>}{label}{allowed && !stopping && <small> · Free</small>}
    </button>
    {recording&&<p className="cn-lh-hint" data-testid="lh-recording-block">Finish or cancel your clip to start training.</p>}
    {!life.tired && life.last && (reward ? <TrainingReward state={state} note={reward} court={court} needed={needed} line={lastLine!}/>
      : <p className="lh-last cn-lh-saved-banner" data-testid="lh-last"><Check size={16} aria-hidden="true"/>{trainingLine(life.last)}</p>)}
    {state.draft && <small className="cn-lh-hint">Training waits during this match.</small>}
    <div className="cn-lh-choices" aria-label="Choose exercise" role="group">
      {available.map(drill=>{
        const current=now?.id===drill.id, neededHere=fits(drill,needed?.axis), suggestedHere=!needed&&fits(drill,suggested);
        return <button type="button" key={drill.id} className="cn-lh-choice" data-testid={`lh-drill-${drill.id}`} data-on={current||undefined} data-needed={neededHere||undefined} data-suggested={suggestedHere||undefined} aria-pressed={selected.id===drill.id} onClick={e=>{
          choose(drill.id);
          // A small sheet may have scrolled to the last drill. On touch, show
          // the newly selected exercise and its command, not a clipped preview.
          if (e.detail !== 0) {
            const body=e.currentTarget.closest<HTMLElement>('.cw-sheet-body');
            if (life.tired) body?.querySelector<HTMLElement>('.cn-lh-selected')?.scrollIntoView({block:'nearest'});
            else if (body?.scrollTop) body.scrollTop=0;
          }
        }}>
          {choiceArt(drill)}<span><b>{drill.name}</b><small>{drill.axes.map(a=>AXIS_WORD[a]).join(' · ')}</small></span>{current ? <span className="cn-lh-running-dot" aria-label="Running"/> : neededHere || suggestedHere ? <span className="cn-lh-needed-dot" aria-label={neededHere?'Needed':'Suggested'}/> : null}
        </button>;
      })}
    </div>
    {locked.length>0 && <details className="cn-lh-more" data-testid="cn-lh-locked"><summary><Lock size={16} aria-hidden="true"/>Later exercises · {locked.length}<ChevronRight size={16} aria-hidden="true"/></summary>
      <ul>{locked.map(drill=><li key={drill.id} data-testid={`lh-drill-${drill.id}`}><span><b>{drill.name}</b><small>{drill.axes.map(a=>AXIS_WORD[a]).join(' · ')}</small></span><span>Opens in home {drill.home+1}</span></li>)}</ul>
    </details>}
    <details className="cn-lh-more cn-lh-training-detail" data-testid="cn-lh-details">
      <summary>Training details<ChevronRight size={16} aria-hidden="true"/></summary>
      {axes.map(a=><p key={a.axis}>{AXIS_WORD[a.axis]}: {Number(a.rate.toFixed(3))} Effort/min{a.level<LIVING_CAP && <> · Lv {a.level+1} in ~{spell(a.left/a.rate*60_000)} of training</>}</p>)}
      {selected.axes.length>1 && <p>Effort is split between both attributes.</p>}
      {needed && <p>For {needed.title}: {AXIS_WORD[needed.axis]} level {needed.target}.</p>}
      {stamina && <p data-testid="lh-endurance-note">{stamina}</p>}
      <p>Training energy lasts {spell(ENERGY_MS)} when full. It runs while the game is closed, pauses during matches, and recovers in {spell(REST_MS)} after exhaustion. Nothing starts again by itself.</p>
      <p>Next-level estimates are active training time at current rates; long goals take more than one session.</p>
      <p>Matches give effort to the training attributes, or one attribute in turn without training. Matches never require energy.</p>
    </details>
  </>;
  return <section className="lh-train cn-lh-train" data-testid="lh-train" data-cn-living-training data-status={life.tired ? 'rest' : now ? 'active' : 'ready'}>
    <div className="cn-lh-energy" data-testid="cn-lh-status">
      <div><Stance size={22} aria-hidden="true" /><span><strong>{status}</strong>{life.tired ? <small>Matches stay open</small> : now && !stopping ? <small>{now.name}</small> : <small>Matches never use it</small>}</span><b>{spell(life.tired ? restLeft(life.energyMs) : life.energyMs)} <small>{life.tired ? 'to wake' : 'Training energy'}</small></b></div>
      <span className="lh-bar" role="img" aria-label={`Energy ${Math.floor(life.energyMs / ENERGY_MS * 100)}%`} style={share(life.energyMs / ENERGY_MS)}><i/></span>
    </div>
    {life.tired ? <>
      <p className="cn-lh-rest-copy">Choose a workout after waking. Training won’t restart by itself.</p>
      {life.last && (reward ? <div data-testid="cn-lh-rest-receipt"><TrainingReward primary state={state} note={reward} court={court} needed={needed} line={lastLine!}/></div>
        : <div className="cn-lh-rest-receipt" data-testid="cn-lh-rest-receipt"><Check size={18} aria-hidden="true"/><span><small>Last workout</small><strong data-testid="lh-last">{trainingLine(life.last)}</strong></span></div>)}
      <details className="cn-lh-more cn-lh-rest-plan" data-testid="cn-lh-rest-plan"><summary>Plan next workout <ChevronRight size={16} aria-hidden="true"/></summary><div className="cn-lh-rest-workout">{workout}</div></details>
    </> : workout}
  </section>;
}

/** What the next big match still asks for. Every missing part is a button that leads to the way to get it. */
export function ReadyCard({ title, ready, wins, clubRating, onTrain, onGear, onPlay, onGoals, bodyHelp, gearHelp, earn, compactHome = false, compactMatchday = false }: { compactHome?: boolean; compactMatchday?: boolean; /** Opens the list of goals from the title. */ onGoals?: () => void; title: string; ready: Readiness; wins?: Readonly<{ have: number; need: number }>; clubRating?: ClubRating; onTrain: () => void; onGear: (keyboard: boolean) => void; onPlay?: (keyboard: boolean) => void; bodyHelp?: string; gearHelp?: string; earn?: {label:string;open:(keyboard:boolean)=>void} }) {
  const sheet = useRef<HTMLDialogElement>(null);
  const leave = (go?: (keyboard:boolean)=>void, keyboard=false) => {
    if (!go) return;
    if (compactHome && sheet.current?.open) sheet.current.close();
    go(keyboard);
  };
  const Weak = LIVING_ICON[ready.weakest], body = ready.body >= ready.ask.body, gear = ready.gear >= ready.ask.gear, won = !wins || wins.have >= wins.need;
  const part = (id: string, ok: boolean, Icon: typeof Weak, name: string, have: number, need: number, help: string, go?: (keyboard: boolean) => void) =>
    <button type="button" key={id} data-testid={`lh-ready-${id}`} data-ok={ok || undefined} disabled={ok || !go} aria-label={`${name}: ${have} of ${need}${ok ? ', done' : `. ${help}`}`} onClick={e => leave(go,e.detail === 0)}>
      <i style={share(have / need)}>{ok ? <Check size={18} aria-hidden="true" /> : <Icon size={18} aria-hidden="true" />}</i><strong>{name}</strong><span className="x2-num">{Math.min(have, need)}/{need}</span></button>;
  const ratingDone = !clubRating || clubRating.open;
  const ratingText = clubRating ? `Club rating ${clubRating.points}/${clubRating.of}${clubRating.open && clubRating.points < clubRating.of ? ' · Qualified' : ''}` : '';
  const ratingLine = clubRating && <small data-testid="lh-ready-rating" data-ok={ratingDone || undefined}>{ratingDone ? '✓ ' : ''}{ratingText}</small>;
  const short = !body ? bodyHelp ?? `Train ${AXIS_WORD[ready.weakest]} to ${ready.ask.body}: every attribute has to reach it` : !gear ? gearHelp ?? `Wear stronger gear: ${ready.ask.gear - ready.gear} more` : !won || !ratingDone ? 'Win sets of this club' : 'All requirements are ready';
  // When gear alone blocks this title, show the finished hurdles as facts
  // and keep the real gear comparison one tap away. Other missing hurdles
  // and earn routes keep the full actionable requirements.
  if (compactMatchday && body && won && ratingDone && !gear && !earn) return <section className="lh-ready lh-match-ready" data-testid="lh-ready" aria-label={`${title}: what it asks for`}>
    <div className="lh-match-ready-row" data-testid="lh-match-ready">
      <span><strong>{title}</strong><span className="lh-match-ready-done">{wins && <span>✓ Wins {wins.need}/{wins.need}</span>}<span>✓ {AXIS_WORD[ready.weakest]} {ready.ask.body}/{ready.ask.body}</span></span></span>
      <button type="button" data-testid="lh-ready-gear" aria-label={`Gear: ${ready.gear} of ${ready.ask.gear}. ${short}`} onClick={e=>leave(onGear,e.detail===0)}>
        <Shirt size={18} aria-hidden="true"/><span>Gear <b>{ready.gear}/{ready.ask.gear}</b></span>
      </button>
    </div>
    {ratingLine}<small>{short}</small>
  </section>;
  const content = <section className="lh-ready" data-testid="lh-ready" data-done={ready.ready && won && ratingDone || undefined} aria-label={`${title}: what it asks for`}>
    {onGoals ? <button type="button" className="lh-ready-title" data-testid="lh-ready-goals" aria-label={`${title}. All goals`} onClick={()=>leave(onGoals)}><Trophy size={16} aria-hidden="true" /><strong>{compactHome ? 'All goals' : title}</strong><ChevronRight size={18} aria-hidden="true" /></button>
      : !compactHome && <p><Trophy size={16} aria-hidden="true" /><strong>{title}</strong></p>}
    {ratingLine}
    <div>{wins && part('wins', won, Swords, 'Wins', wins.have, wins.need, 'Win sets', onPlay)}
      {part('body', body, Weak, AXIS_WORD[ready.weakest], ready.body, ready.ask.body, 'Train it', onTrain)}
      {part('gear', gear, Shirt, 'Gear', ready.gear, ready.ask.gear, gearHelp ?? 'Wear stronger gear', onGear)}</div>
    <small>{short}</small>
    {!body && !gear && gearHelp && <small data-testid="lh-gear-guide">{gearHelp}</small>}
    {!gear && earn && <button type="button" className="x2-btn is-quiet" data-testid="lh-earn-gear" onClick={e=>leave(earn.open,e.detail===0)}>{earn.label}<ChevronRight size={16} aria-hidden="true"/></button>}
  </section>;
  if (!compactHome) return content;
  const badge = (name:string,have:number,need:number,ok:boolean) => <span key={name} data-ok={ok||undefined}>{name} {Math.min(have,need)}/{need}</span>;
  return <div className="lh-ready-home" data-testid="lh-ready-home">
    <button type="button" className="lh-ready-summary" data-testid="lh-ready-summary" aria-haspopup="dialog"
      aria-label={`${title}. ${ratingText ? ratingText + '. ' : ''}${wins ? `Wins ${wins.have} of ${wins.need}. ` : ''}${AXIS_WORD[ready.weakest]} ${ready.body} of ${ready.ask.body}. Gear ${ready.gear} of ${ready.ask.gear}. View requirements`}
      onClick={()=>openSheet(sheet.current)}>
      <Trophy size={22} aria-hidden="true"/><span><strong>{title}</strong><span className="lh-ready-counts">{clubRating&&<span data-ok={ratingDone||undefined}>{ratingText}</span>}{wins&&badge('Wins',wins.have,wins.need,won)}{badge(AXIS_WORD[ready.weakest],ready.body,ready.ask.body,body)}{badge('Gear',ready.gear,ready.ask.gear,gear)}</span></span><ChevronRight size={18} aria-hidden="true"/>
    </button>
    <Sheet ref={sheet} id="lh-ready-sheet" title={title}>{content}</Sheet>
  </div>;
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
  return <button type="button" className="lh-goal" data-testid="lh-goal" aria-label={`Goals. Next: ${goal.title[0]}${hasGoalProgress(goal) ? `, ${goal.have} of ${goal.need}` : ''}`} onClick={onOpen}>
    <Trophy size={20} aria-hidden="true" /><span><strong>{goal.title[0]}</strong>{hasGoalProgress(goal) && <i style={share(done)}><u /></i>}</span><ChevronRight size={20} aria-hidden="true" /></button>;
}
