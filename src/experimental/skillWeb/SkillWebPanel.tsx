/**
 * Skill web, developer TEST: a wheel of four schools with six hybrid diamonds, and one school (or one hybrid path)
 * at a time with a single action on the chosen skill. It reads the plan and sends `skill-web-buy` / `skill-web-reset`;
 * costs, gates and effects stay with the manifest and the career authority.
 */
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { SCHOOL_NAME, nodeOf, type School, type SkillNode } from './manifest';
import { levelAt } from './progression';
import { availableSkillPoints, resetSkillWeb, type SkillWebCareerV1 } from './careerPlan';
import {
  KIND_LINE, SCHOOLS, SCHOOL_LINE, attributeOf, hybrids, milestone, needsOf, onCourt, points, rankOf, roman, routeTo,
  schoolNodes, schoolProgress, schoolsLabel, stateOf, type NodeState, type WebAthlete,
} from './webModel';
import { NodeArt, SchoolSign } from './nodeArt';
import { CourtSketch } from './courtSketch';
import { livingLevel } from '../livingHome/rules';
import type { RpgState } from '../../lib/legacies/progression';
import type { DeltaState } from '../w19/deltaEngine';
import type { CandidateAction } from '../liveSettlement/candidateCareer';
import './skillWeb.css';

const COLOR: Readonly<Record<School, readonly [main: string, light: string]>> = {
  fire: ['#e8552d', '#ffc36b'], air: ['#1fae8f', '#b9ffee'], water: ['#2386dc', '#a9e2ff'], earth: ['#a9742c', '#f5d99b'],
};
const paint = (a: School, b: School = a) => ({ '--sw-a': COLOR[a][0], '--sw-b': COLOR[a][1], '--sw-c': COLOR[b][0], '--sw-d': COLOR[b][1] }) as CSSProperties;
const STATE_WORDS: Readonly<Record<NodeState, string>> = {
  maxed: 'fully learned', ready: 'ready to learn', paused: 'ready after current activity', short: 'needs more points', locked: 'locked', other: 'other version chosen', soon: 'not available yet',
};

const LockMark = () => <svg viewBox="0 0 16 16" width="11" height="11" aria-hidden="true"><path d="M5 7V5a3 3 0 0 1 6 0v2" fill="none" stroke="currentColor" strokeWidth="1.8" /><rect x="3" y="7" width="10" height="7" rx="1.5" fill="currentColor" /></svg>;
const Tick = () => <svg viewBox="0 0 16 16" width="11" height="11" aria-hidden="true"><path d="M3 8.5l3.500 3.500L13 4.5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>;

// ───────────── Wheel ─────────────
/** Places on the wheel, in percent of its side. Fire is north, then clockwise: Air, Earth, Water. */
const SCHOOL_AT: Readonly<Record<School, readonly [number, number]>> = { fire: [50, 14], air: [86, 50], earth: [50, 86], water: [14, 50] };
const HYBRID_AT: Readonly<Record<string, readonly [number, number]>> = {
  hybrid_overhead_finish: [79, 21], hybrid_court_wall: [79, 79], hybrid_patient_bandeja: [21, 79], hybrid_heavy_angle: [21, 21],
  hybrid_sustained_attack: [38.5, 50], hybrid_moving_placement: [61.5, 50],
};

export function Wheel({ w, suggested, open }: { w: WebAthlete; suggested?: School; open: (view: string, selected?: string) => void }) {
  return <div className="sw-wheel" data-testid="skill-wheel">
    <svg className="sw-links" viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="50" cy="50" r="36" fill="none" stroke="#f0c87830" strokeWidth=".5" />
      <path d="M50 14V86M14 50H86" stroke="#ffffff1c" strokeWidth=".5" strokeDasharray="1.5 2" />
      {hybrids().filter(h => !h.id.includes('sustained') && !h.id.includes('moving')).flatMap(h => h.schools.map(s => {
        const on = rankOf(w.ranks, h.id) > 0 || rankOf(w.ranks, `${s}_foundation`) >= 2;
        return <path key={h.id + s} d={`M${SCHOOL_AT[s].join(' ')}L${HYBRID_AT[h.id]!.join(' ')}`} stroke={COLOR[s][0]} strokeWidth={on ? 1.4 : .7} strokeDasharray={on ? undefined : '1.5 2'} opacity={on ? .95 : .5} />;
      }))}
    </svg>
    {SCHOOLS.map(s => {
      const p = schoolProgress(s, w), [x, y] = SCHOOL_AT[s], length = 2 * Math.PI * 47;
      return <button key={s} type="button" className={`sw-school sw-${s}${suggested === s ? ' is-suggested' : ''}`} style={{ ...paint(s), left: `${x}%`, top: `${y}%` }}
        aria-label={`${attributeOf(s)}, ${SCHOOL_NAME[s]} school: ${p.skills} skills${p.ready ? `, ${p.ready} ready to learn` : ''}`} data-testid={`skill-school-${s}`} onClick={() => open(s)}>
        <svg className="sw-ring" viewBox="0 0 100 100" aria-hidden="true">
          <circle cx="50" cy="50" r="47" fill="none" stroke="#ffffff26" strokeWidth="5" />
          {p.got > 0 && <circle cx="50" cy="50" r="47" fill="none" stroke="var(--sw-b)" strokeWidth="5" strokeLinecap="round" strokeDasharray={`${length * p.got / p.total} ${length}`} transform="rotate(-90 50 50)" />}
        </svg>
        <span className="sw-disc">
          <SchoolSign school={s} size="34%" />
          <b>{attributeOf(s)}</b>
          <small>{SCHOOL_NAME[s]}</small>
        </span>
        <span className="sw-open" aria-hidden="true">{p.skills} skills ›</span>
        {p.ready > 0 && <span className="sw-count" aria-hidden="true">{p.ready}</span>}
      </button>;
    })}
    {hybrids().map(h => {
      const [x, y] = HYBRID_AT[h.id]!, state = stateOf(h, w), [a, b] = h.schools as [School, School];
      return <button key={h.id} type="button" className={`sw-hybrid st-${state}${rankOf(w.ranks, h.id) ? ' is-owned' : ''}${y < 30 ? ' is-above' : ''}`} style={{ ...paint(a, b), left: `${x}%`, top: `${y}%` }}
        aria-label={`${h.name}, ${schoolsLabel(h)} hybrid, ${STATE_WORDS[state]}`} data-testid={`skill-node-${h.id}`} onClick={() => open(h.id, h.id)}>
        <span className="sw-gem"><span className="sw-face"><NodeArt id={h.id} size="66%" /></span></span>
        <Badge state={state} />
        <span className="sw-label">{h.name}</span>
      </button>;
    })}
  </div>;
}

function Badge({ state }: { state: NodeState }) {
  if (state === 'ready') return <span className="sw-badge is-plus" aria-hidden="true">+</span>;
  if (state === 'locked' || state === 'other' || state === 'paused') return <span className="sw-badge is-lock" aria-hidden="true"><LockMark /></span>;
  if (state === 'maxed') return <span className="sw-badge is-done" aria-hidden="true"><Tick /></span>;
  if (state === 'soon') return <span className="sw-badge is-soon" aria-hidden="true">later</span>;
  return null;
}

// ───────────── One school or one hybrid path ─────────────
type Place = Readonly<{ node: SkillNode; x: number; y: number; school: School }>;
const OPPOSITE: Readonly<Record<School, School>> = { fire: 'earth', earth: 'fire', air: 'water', water: 'air' };

/** The named layout of a view: x in percent of the width, y in pixels. */
export function layoutOf(view: string): { places: Place[]; links: readonly (readonly [string, string])[]; height: number } {
  if (!SCHOOLS.includes(view as School)) {
    const goal = nodeOf(view)!, [a, b] = goal.schools as [School, School];
    const named = (s: School) => goal.gates[0]!.nodes!.map(n => nodeOf(n.id)!).find(n => n.kind !== 'foundation' && n.schools[0] === s)!;
    const places: Place[] = [a, b].flatMap((s, i) => [
      { node: nodeOf(`${s}_foundation`)!, x: i ? 73 : 27, y: 36, school: s },
      { node: named(s), x: i ? 73 : 27, y: 142, school: s },
    ]);
    places.push({ node: goal, x: 50, y: 224, school: a });
    return { places, links: [a, b].flatMap(s => [[`${s}_foundation`, named(s).id], [named(s).id, goal.id]] as const), height: 312 };
  }
  const school = view as School, own = schoolNodes(school), of = (kind: SkillNode['kind']) => own.filter(n => n.kind === kind);
  const [base] = of('foundation'), [left, right] = of('passive'), [technique] = of('technique'), [first, second] = of('variant'), [capstone] = of('capstone');
  const bridges = hybrids().filter(h => h.schools.includes(school));
  const adjacent = bridges.filter(h => !h.schools.includes(OPPOSITE[school])), across = bridges.find(h => h.schools.includes(OPPOSITE[school]))!;
  const at = (node: SkillNode, x: number, y: number) => ({ node, x, y, school });
  return {
    places: [at(base!, 50, 36), at(left!, 17, 141), at(technique!, 50, 141), at(right!, 83, 141), at(first!, 30, 236), at(second!, 70, 236), at(capstone!, 50, 328),
      at(adjacent[0]!, 15, 36), at(adjacent[1]!, 85, 36), at(across, 83, 328)],
    links: [[base!.id, left!.id], [base!.id, technique!.id], [base!.id, right!.id], [technique!.id, first!.id], [technique!.id, second!.id], [technique!.id, capstone!.id]],
    height: 398,
  };
}

const SIZE: Readonly<Record<SkillNode['kind'], number>> = { foundation: 62, technique: 62, passive: 52, variant: 50, capstone: 54, hybrid: 50 };

function Node({ place, w, selected, step, bought, pick }: { place: Place; w: WebAthlete; selected: boolean; step: number; bought: boolean; pick: () => void }) {
  const { node, x, y, school } = place, rank = rankOf(w.ranks, node.id), state = stateOf(node, w);
  const [a, b] = node.kind === 'hybrid' ? node.schools as [School, School] : [school, school];
  return <button type="button" className={`sw-node k-${node.kind} st-${state}${rank ? ' is-owned' : ''}${selected ? ' is-selected' : ''}${step ? ' is-step' : ''}${bought ? ' is-bought' : ''}`}
    style={{ ...paint(a, b), left: `${x}%`, top: y - SIZE[node.kind] / 2, '--sw-size': `${SIZE[node.kind]}px` } as CSSProperties}
    aria-pressed={selected} aria-label={`${node.name}, ${STATE_WORDS[state]}${rank ? `, rank ${rank} of ${node.costs.length}` : ''}`} data-testid={`skill-node-${node.id}`} onClick={pick}>
    <span className="sw-gem"><span className="sw-face"><NodeArt id={node.id} size="80%" /></span></span>
    <Badge state={state} />
    {step > 0 && <span className="sw-stepnum" aria-hidden="true">{step}</span>}
    {state !== 'soon' && node.costs.length > 1 && <span className="sw-pips" aria-hidden="true">{node.costs.map((_, i) => <i key={i} className={i < rank ? 'is-on' : undefined} />)}</span>}
    <span className="sw-label">{node.name}</span>
  </button>;
}

function Detail({ node, w, blocked, path, setPath, buy }: {
  node: SkillNode; w: WebAthlete; blocked: boolean; path: boolean; setPath: (on: boolean) => void; buy: (id: string, rank: number) => void;
}) {
  const rank = rankOf(w.ranks, node.id), state = stateOf(node, w), full = node.costs.length, route = routeTo(node, w);
  const needs = needsOf(node, w);
  const learn = (id: string, next: number, cost: number, text: string, test: string) =>
    <button type="button" className="sw-go is-gold" data-testid={test} disabled={blocked} onClick={() => buy(id, next)}>{text} · {points(cost)}</button>;
  let action: ReactNode;
  if (state === 'soon') action = <p className="sw-note">Not available yet.</p>;
  else if (state === 'maxed') action = <p className="sw-note is-done"><Tick /> Fully learned</p>;
  else if (state === 'other') action = <p className="sw-note">You chose {nodeOf(node.exclusiveWith!)!.name}. Reset skills to switch.</p>;
  else if (state === 'ready') action = learn(node.id, rank + 1, node.costs[rank]!, rank ? 'Improve' : 'Learn', `skill-buy-${node.id}`);
  else if (state === 'paused') action = <button type="button" className="sw-go is-plain" data-testid={`skill-buy-${node.id}`} disabled>Ready after current activity</button>;
  else if (!path) action = <button type="button" className="sw-go" data-testid="skill-show-path" onClick={() => setPath(true)}>Show my path</button>;
  else action = <>
    {route.next && learn(route.next.id, route.next.rank, route.next.cost, `${route.next.rank > 1 ? 'Improve' : 'Learn'} ${nodeOf(route.next.id)!.name}`, `skill-buy-${route.next.id}`)}
    <button type="button" className="sw-go is-plain" data-testid="skill-hide-path" onClick={() => setPath(false)}>Back to the skill</button>
  </>;
  const showPath = path && (state === 'locked' || state === 'short');
  return <div className="sw-sheet" data-testid="skill-detail">
    <div className="sw-sheet-body">
      <h3>{node.name}</h3>
      <p className="sw-kind">{KIND_LINE[node.kind]}{full > 1 && state !== 'soon' ? ` · rank ${rank} of ${full}` : ''}</p>
      {showPath ? <div data-testid="skill-path">
        <ol className="sw-steps">{route.steps.map((step, i) => <li key={step.id}>
          <i>{i + 1}</i><span>{nodeOf(step.id)!.name}{nodeOf(step.id)!.costs.length > 1 ? ` ${roman(step.to)}` : ''}</span><em>{points(step.cost)}</em></li>)}</ol>
        {route.train.map(line => <p className="sw-train" key={line}><LockMark /> {line}</p>)}
        <p className="sw-total">{points(route.cost)} in all · you have {w.points}</p>
      </div> : <>
        <div className="sw-effect">
          <CourtSketch id={node.id} />
          <div>
            <p><b>{state === 'soon' ? 'Planned' : rank && rank < full ? 'Next rank' : 'On court'}</b>{onCourt(node, rank < full ? rank + 1 : rank)}</p>
            {rank > 0 && rank < full && <p className="sw-now"><b>Now</b>{onCourt(node, rank)}</p>}
          </div>
        </div>
        {needs.length > 0 && <ul className="sw-needs">{needs.map(n => <li key={n.label} className={n.ok ? 'is-met' : 'is-missing'}>{n.ok ? <Tick /> : <LockMark />}{n.label}</li>)}</ul>}
      </>}
    </div>
    <div className="sw-actions">
      {blocked && state !== 'soon' && state !== 'maxed' && <p className="sw-note">Finish what you are doing first.</p>}
      {action}
    </div>
  </div>;
}

export function SchoolView({ view, selected, path, w: raw, blocked, bought, setSelected, setPath, buy, close }: {
  view: string; selected: string; path: boolean; w: WebAthlete; blocked: boolean; bought?: string;
  setSelected: (id: string) => void; setPath: (on: boolean) => void; buy: (id: string, rank: number) => void; close: () => void;
}) {
  const w: WebAthlete = { ...raw, blocked };
  const isSchool = SCHOOLS.includes(view as School), { places, links, height } = layoutOf(view);
  const node = nodeOf(selected)!, goal = path && ['locked', 'short'].includes(stateOf(node, w)) ? routeTo(node, w).steps.map(s => s.id) : [];
  const schools = (isSchool ? [view] : nodeOf(view)!.schools) as School[];
  const where = new Map(places.map(p => [p.node.id, p]));
  const scroller = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // A frame later the dialog is open and the sheet has its height. Only the tree scrolls; the page keeps its place.
    const frame = requestAnimationFrame(() => {
      const box = scroller.current, item = box?.querySelector<HTMLElement>('.sw-node.is-selected');
      if (!box || !item) return;
      const top = item.offsetTop - 8, bottom = item.offsetTop + item.offsetHeight + 8;
      // A whole route that fits is shown from its first step.
      const steps = goal.flatMap(id => box.querySelector<HTMLElement>(`[data-testid="skill-node-${id}"]`) ?? []);
      const start = Math.max(0, Math.min(top, ...steps.map(e => e.offsetTop - 12)));
      // The goal's emblem is enough: the sheet already names it.
      const emblem = item.offsetTop + (item.querySelector<HTMLElement>('.sw-gem')?.offsetHeight ?? 0) + 8;
      if (steps.length && emblem - start <= box.clientHeight) box.scrollTop = start;
      else if (top < box.scrollTop) box.scrollTop = top;
      else if (bottom > box.scrollTop + box.clientHeight) box.scrollTop = bottom - box.clientHeight;
    });
    return () => cancelAnimationFrame(frame);
  }, [selected, path, view]);
  return <div className={`sw-view is-${schools[0]}${isSchool ? '' : ' is-hybrid'}`} style={paint(schools[0]!, schools[1])}>
    <header className="sw-bar">
      <button type="button" className="sw-back" data-testid="skill-back" onClick={close} aria-label="Back to the skill web">‹ Web</button>
      <div>
        <h2>{isSchool ? attributeOf(view as School) : nodeOf(view)!.name}</h2>
        <p>{isSchool ? `${SCHOOL_NAME[view as School]} school · ${SCHOOL_LINE[view as School]}` : `${schoolsLabel(nodeOf(view)!)} hybrid`}</p>
      </div>
      <span className="sw-points" data-testid="skill-view-points"><b>{w.points}</b> {w.points === 1 ? 'point' : 'points'}</span>
    </header>
    <div className="sw-tree" ref={scroller} data-testid="skill-tree">
      <div className="sw-canvas" style={{ height }}>
        <svg className="sw-links" viewBox={`0 0 100 ${height}`} preserveAspectRatio="none" aria-hidden="true">
          {links.map(([from, to]) => {
            const a = where.get(from)!, b = where.get(to)!, got = rankOf(w.ranks, from) > 0, both = got && rankOf(w.ranks, to) > 0;
            const route = goal.includes(to) && (goal.includes(from) || got);
            const mid = (a.y + b.y) / 2;
            return <path key={from + to} className={route ? 'is-route' : both ? 'is-on' : got ? 'is-open' : undefined}
              style={{ color: COLOR[a.school][0] }} d={`M${a.x} ${a.y}C${a.x} ${mid} ${b.x} ${mid} ${b.x} ${b.y}`} />;
          })}
        </svg>
        {places.map(p => <Node key={p.node.id} place={p} w={w} selected={p.node.id === selected} step={goal.indexOf(p.node.id) + 1} bought={bought === p.node.id}
          pick={() => { setSelected(p.node.id); setPath(false); }} />)}
        {isSchool && <span className="sw-or" style={{ top: 236 }} aria-hidden="true">or</span>}
      </div>
    </div>
    <Detail node={node} w={w} blocked={blocked} path={path} setPath={setPath} buy={buy} />
  </div>;
}

// ───────────── Panel ─────────────
/** What a school shows first: something to learn now, else its technique. */
const first = (view: string, w: WebAthlete) => {
  const places = layoutOf(view).places.map(p => p.node).filter(n => n.kind !== 'hybrid');
  return (places.find(n => stateOf(n, w) === 'ready') ?? places.find(n => n.kind === 'technique') ?? places[0]!).id;
};

function Reset({ state, clock, cleared, blocked, reset }: { state: SkillWebCareerV1; clock: number; cleared: number; blocked: boolean; reset: () => void }) {
  const [confirm, setConfirm] = useState(false);
  const allowed = !blocked && Boolean(resetSkillWeb(state, clock, cleared));
  const why = blocked ? 'Finish what you are doing first.'
    : cleared < 1 ? 'Opens after your first club title, once a day.'
      : !Object.keys(state.ranks).length ? 'Nothing to reset yet.'
        : allowed ? 'Free once a day. All points come back; training and awards stay.'
          : `Again in ${Math.max(1, Math.ceil(((state.resetAt ?? clock) + 86_400_000 - clock) / 3_600_000))} h.`;
  return <div className="sw-reset" data-testid="skill-reset">
    {confirm && allowed ? <>
      <p>Take back every skill? All points return.</p>
      <div><button type="button" className="sw-go is-plain" onClick={() => setConfirm(false)}>Keep my skills</button>
        <button type="button" className="sw-go" data-testid="skill-reset-confirm" onClick={() => { setConfirm(false); reset(); }}>Reset all</button></div>
    </> : <>
      <p>{why}</p>
      <button type="button" className="sw-go is-plain" data-testid="skill-reset-open" disabled={!allowed} onClick={() => setConfirm(true)}>Reset skills</button>
    </>}
  </div>;
}

export function SkillWebPanel({ rpg, delta, blocked, act }: { rpg: RpgState; delta: DeltaState; blocked: boolean; act: (a: CandidateAction) => void }) {
  const [open, setOpen] = useState<{ view: string; selected: string; path: boolean }>();
  const [bought, setBought] = useState<string>(), [said, setSaid] = useState('');
  const dialog = useRef<HTMLDialogElement>(null);
  const state = rpg.skillWebV1;
  const seen = useRef(state?.ranks);
  useEffect(() => {
    const before = seen.current, now = state?.ranks;
    seen.current = now;
    if (!before || !now || before === now) return;
    const id = Object.keys(now).find(k => now[k]! > (before[k] ?? 0));
    if (!id) return;
    setBought(id);
    setSaid(`Learned ${nodeOf(id)!.name} ${roman(now[id]!)}`);
  }, [state?.ranks]);
  useEffect(() => {
    const node = dialog.current;
    if (!node) return;
    if (open && !node.open) node.showModal?.();
    if (!open && node.open) node.close();
  }, [open]);
  if (!state || !delta.livingV1) return null;
  const own = { power: livingLevel(delta, 'power'), agility: livingLevel(delta, 'agility'), control: livingLevel(delta, 'control'), endurance: livingLevel(delta, 'endurance') };
  const level = levelAt(rpg.xp);
  const w: WebAthlete = { athlete: { level, own }, ranks: state.ranks, points: availableSkillPoints(state, rpg.xp), blocked };
  const next = milestone(w);
  const show = (view: string, selected?: string, path = false) => { setBought(undefined); setOpen({ view, selected: selected ?? first(view, w), path }); };
  const buy = (id: string, rank: number) => act({ type: 'skill-web-buy', id, rank });
  return <section className="x2-card sw" data-testid="skill-web-panel">
    <header className="sw-head">
      <h2>Skill web <small>TEST</small></h2>
      <span className="sw-points" data-testid="skill-points"><b>{w.points}</b> {w.points === 1 ? 'point' : 'points'}</span>
    </header>
    <p className="sw-hint">Level {level} of 100. Tap a school or a diamond to see its skills.</p>
    <Wheel w={w} suggested={next?.node.schools[0]} open={show} />
    {next && <button type="button" className="sw-next" data-testid="skill-next"
      onClick={() => show(next.node.kind === 'hybrid' ? next.node.id : next.node.schools[0]!, next.node.id, !next.ready)}>
      <span className="sw-face" style={paint(next.node.schools[0]!)}><NodeArt id={next.node.id} size="74%" /></span>
      <span><small>{next.ready ? 'Ready to learn' : 'Next goal'}</small><b>{next.node.name}</b></span>
      <em aria-hidden="true">›</em>
    </button>}
    <Reset state={state} clock={delta.clockMs} cleared={delta.cleared} blocked={blocked} reset={() => act({ type: 'skill-web-reset' })} />
    <p className="sw-sr" role="status">{said}</p>
    <dialog ref={dialog} className="sw-dialog" aria-label="Skills" data-testid="skill-dialog" onClose={() => setOpen(undefined)}>
      {open && <SchoolView view={open.view} selected={open.selected} path={open.path} w={w} blocked={blocked} bought={bought}
        setSelected={selected => setOpen({ ...open, selected, path: false })} setPath={path => setOpen(current => current && { ...current, path })}
        buy={buy} close={() => setOpen(undefined)} />}
    </dialog>
  </section>;
}
