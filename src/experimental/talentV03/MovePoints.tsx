import { FREE_RESPEC_MS, type TaskPPLedger } from '../careerWorld/taskPPTest';
import './movePoints.css';
import { useState } from 'react';
import { Check, ChevronDown, Crosshair, Dumbbell, Footprints, HeartPulse, Hourglass, Lock, Minus, Moon, Plus, Shuffle, type LucideIcon } from 'lucide-react';
import { formatCashCents } from '../../core/economy/ledger';
import { availableSp, axes, techniqueAccessV1, techniqueLearnedV1, type Axis, type AxisRanks, type RpgState } from '../../lib/legacies/progression';
import { placeRanks, rebuildReviewKey, previewDailyRespec, respecPriceCents, respecRanks, respecSetsLeft, RESPEC_COOLDOWN_SETS } from '../../lib/legacies/specializationRebuild';
import { techniqueCatalogue, type TechniqueIdV1 } from '../athleteMastery9/techniqueRegistryV1';
import { BuildShape } from './BuildShape';
import { closedUntil } from './closedUntil';
import { CourtBars } from '../careerWorld/CourtEffect';
import { formOf, ordinaryAthlete } from '../careerWorld/courtNumbers';
import type { CandidateAction } from '../liveSettlement/candidateCareer';
import type { DeltaState } from '../w19/deltaEngine';

const AXIS: Readonly<Record<Axis, readonly [LucideIcon, string]>> = { power: [Dumbbell, 'Power'], agility: [Footprints, 'Agility'], control: [Crosshair, 'Control'], endurance: [HeartPulse, 'Endurance'] };
const TECHNIQUE: Readonly<Record<TechniqueIdV1, string>> = { flat_drive: 'Flat Drive', glass_counter: 'Glass Counter', net_rush: 'Net Rush', overhead_finish: 'Overhead Finish', soft_angle: 'Soft Angle', patient_bandeja: 'Patient Bandeja', reset_lob: 'Reset Lob' };

/** The ranks after the step, as the career itself would write them. Undefined while nothing is taken back. */
export function movedPoints(rpg: RpgState, want: AxisRanks, paidCents = 0) {
  const after = Object.fromEntries(axes.map(a => [a, Math.min(rpg.ranks[a], want[a])])) as unknown as AxisRanks;
  const returned = respecRanks(rpg, after, paidCents), next = returned && placeRanks(returned, want);
  return next && { after, next, moved: axes.reduce((n, a) => n + rpg.ranks[a] - after[a], 0) };
}

/** The repeatable rebuild as one board: take points from one attribute, put them into another, see the court change, confirm once. */
export function MovePoints({ rpg, delta, blocked, ru, act, dailyTest }: { rpg: RpgState; delta: DeltaState; blocked: boolean; ru: boolean; act: (a: CandidateAction) => void; dailyTest?:TaskPPLedger }) {
  const [plan, setPlan] = useState<{ at: string; want: AxisRanks }>();
  const key = rebuildReviewKey(rpg, delta.athlete.createdAtMs, delta.matchSeq), want = plan?.at === key ? plan.want : rpg.ranks;
  const hours=!dailyTest||delta.archive?.freeRespecAtV1===undefined?0:Math.ceil(Math.max(0,FREE_RESPEC_MS-(delta.clockMs-delta.archive.freeRespecAtV1))/3_600_000);
  const left = dailyTest?0:respecSetsLeft(rpg), price = dailyTest?0:respecPriceCents(rpg), poor = left > 0 && delta.athlete.economy.cashCents < price, done = !dailyTest&&rpg.rebuildReceiptV1?.seq === rpg.sets;
  const step = dailyTest?previewDailyRespec(rpg,want):movedPoints(rpg, want, left ? price : 0);
  const remaining=axes.reduce((n,a)=>n+rpg.ranks[a]-want[a],0);
  const free = dailyTest?remaining:step ? availableSp(step.next) : availableSp(rpg), shut = blocked || done || poor || hours>0;
  // A bar that is already full says nothing about a move, so only the bars that move are drawn; the character below always answers.
  const before = formOf(ordinaryAthlete(delta, rpg)), after = step && formOf(ordinaryAthlete(delta, step.next)), rows = after ? (['shot', 'run', 'spread', 'saved'] as const).filter(k => Math.abs(after[k] - before[k]) > 1e-9) : [];
  const set = (a: Axis, by: number) => setPlan({ at: key, want: { ...want, [a]: want[a] + by } });
  const why = hours>0 ? `Free again in ${hours}h` : done ? 'After your next set' : blocked && closedUntil(delta) ? closedUntil(delta) : blocked ? 'After this event' : poor ? formatCashCents(price) : undefined;
  const techniques = step ? techniqueCatalogue(rpg).filter(id => techniqueAccessV1(rpg, id) !== techniqueAccessV1(step.next, id)) : [];
  return <details className="mp" data-testid="specialization-respec">
    <summary><Shuffle size={20} aria-hidden="true" /><strong>Move your points</strong>
      <span className="mp-when" data-free={!left && !shut || undefined}>{(blocked||hours>0) && why ? <><Lock size={14} aria-hidden="true" />{why}</> : left ? <><Hourglass size={14} aria-hidden="true" /><span className="cw-sr">Free again in </span>{left} {left === 1 ? 'set' : 'sets'}</> : 'Free'}</span><ChevronDown className="mp-turn" size={18} aria-hidden="true" /></summary>
    <div className="mp-body">
      <ul>{axes.map(a => { const [Icon, name] = AXIS[a], was = rpg.ranks[a], now = want[a];
        return <li key={a} data-axis={a}><Icon size={20} aria-hidden="true" /><span className="mp-name">{name}
          <span className="mp-pips" aria-hidden="true">{Array.from({ length: Math.max(was, now, 1) }, (_, i) => <i key={i} data-state={i < Math.min(was, now) ? 'kept' : i < now ? 'new' : i < was ? 'gone' : undefined} />)}</span></span>
          <button type="button" data-testid={`respec-${a}-less`} aria-label={`Take a point from ${name}`} disabled={shut || now < 1} onClick={() => set(a, -1)}><Minus size={18} aria-hidden="true" /></button>
          <b className="x2-num" data-testid={`respec-${a}`} data-dir={now > was ? 'up' : now < was ? 'down' : undefined}>{now}</b>
          <button type="button" data-testid={`respec-${a}-more`} aria-label={`Put a point into ${name}`} disabled={shut || !step || free < 1} onClick={() => set(a, 1)}><Plus size={18} aria-hidden="true" /></button></li>; })}</ul>
      <BuildShape now={rpg.ranks} then={step?.next.ranks} />
      {step && <div data-testid="respec-preview">{rows.length > 0 && <CourtBars now={before} then={after!} rows={rows} ru={ru} label="On court before and after" />}
        {techniques.length > 0 && <ul className="mp-techniques" data-testid="respec-knowledge">{techniques.map(id => { const opens = techniqueAccessV1(step.next, id), known = techniqueLearnedV1(rpg, id), Icon = opens ? Check : known ? Moon : Lock;
          return <li key={id} data-opens={opens || undefined}><Icon size={14} aria-hidden="true" />{TECHNIQUE[id]}<span className="cw-sr">{opens ? ' becomes ready' : known ? ' rests until its ranks return' : ' closes'}</span></li>; })}</ul>}</div>}
      {why ? <p className="mp-why" data-testid={done ? 'respec-done' : 'respec-wait'}><Lock size={16} aria-hidden="true" />{why}</p>
        : <button type="button" className="x2-cta is-block" data-testid="respec-confirm" disabled={!step||Boolean(dailyTest&&remaining!==0)||shut} onClick={() => step && (!dailyTest||remaining===0) && !shut && act({ type: 'respec-v2', after: step.after, place: want, reviewed: key, paidCents: left ? price : 0 })}>
          <Shuffle size={18} aria-hidden="true" />{step ? `Move ${step.moved}${left ? ` · ${formatCashCents(price)}` : ''}` : left ? `Move now · ${formatCashCents(price)}` : 'Move'}</button>}
      {!why && step && free > 0 && <p className="mp-note" data-testid="respec-free">{free} {free === 1 ? 'point' : 'points'} still to place</p>}
      {!why && !step && !left && <p className="mp-note">{dailyTest?'Free once every 24 hours. Learned techniques stay.':`Then free again after ${RESPEC_COOLDOWN_SETS} sets`}</p>}
    </div>
  </details>;
}
