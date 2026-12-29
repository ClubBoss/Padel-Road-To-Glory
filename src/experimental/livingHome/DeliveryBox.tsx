import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { ArrowRight } from 'lucide-react';
import type { IncState } from '../incrementalV02/state';
import { stagesOf, swapLine, THING, type Delivery, type Stage, type Swap } from './delivery';
import { drillOf, LIVING_AXES, type DrillId, type LivingAxis } from './rules';
import './delivery.css';

/** Where each kind stands round the mat, in % of the corner: left edge, foot from below, and its width at every stage. */
const PLACES: Readonly<Record<LivingAxis, readonly [left: number, foot: number, wide: readonly [number, number, number, number]]>> = {
  power: [-3, 34, [21, 26, 34, 36]], control: [59, 74, [17, 19, 26, 21]], agility: [5, 0, [22, 31, 34, 36]], endurance: [27, 70, [19, 20, 21, 21]],
};
const art = (axis: LivingAxis, stage: Stage) => `/assets/career-art/gym/${axis}-${stage}.webp`;
/** The box is dressed for what it brings: plain with a club band, blue, club green with steel, navy with gold. */
const DRESS = [
  { left: '#cdbb98', right: '#f0e4c6', top: '#fbf3dd', band: '#1f9c8b', edge: '#5b3a24' }, { left: '#1f5f94', right: '#3b8ecb', top: '#6bb3e4', band: '#ffd447', edge: '#10273d' },
  { left: '#14524f', right: '#1f8179', top: '#38a698', band: '#e4ecec', edge: '#0a2826' }, { left: '#141d38', right: '#26365f', top: '#3a4e80', band: '#f2bf4b', edge: '#070b18' },
] as const;
const slab = (d: (typeof DRESS)[number]) => ({ stroke: d.edge, strokeWidth: 2, strokeLinejoin: 'round' as const });
/** The open box: two back walls, a lit floor and the light that comes out of it. */
function Inside({ dress }: { dress: Stage }) {
  const d = DRESS[dress];
  return <svg viewBox="0 0 120 120"><defs><linearGradient id="lh-box-light" x1="0" y1="1" x2="0" y2="0"><stop offset=".1" stopColor="#ffe9a0" stopOpacity=".85" /><stop offset="1" stopColor="#ffe9a0" stopOpacity="0" /></linearGradient></defs>
    <path d="M14 56 60 34V71L52.7 74.5Z" fill="#6d452b" /><path d="M106 56 60 34V71L67.3 74.5Z" fill="#452917" /><path d="M60 71 52.7 74.5 60 78 67.3 74.5Z" fill="#fff0b8" />
    <path d="M14 56 60 78 106 56 124-14-4-14Z" fill="url(#lh-box-light)" className="lh-box-light" /><path d="M60 34 106 56 60 78 14 56Z" fill="none" stroke={d.top} strokeWidth="5" strokeLinejoin="round" /><path d="M60 31 110 56 60 80 10 56Z" fill="none" {...slab(d)} /></svg>;
}
function Body({ dress }: { dress: Stage }) {
  const d = DRESS[dress];
  return <svg viewBox="0 0 120 120">
    <path d="M14 56 60 78V115L14 93Z" fill={d.left} {...slab(d)} /><path d="M106 56 60 78V115L106 93Z" fill={d.right} {...slab(d)} />
    <path d="M30 63.7 42 69.4V106.4L30 100.7Z" fill={d.band} opacity=".82" /><path d="M14 87 60 109V115L14 93Z" fill="#000" opacity=".2" />
    {/* A padel ball on the side that faces the player. */}
    <g transform="matrix(1 -.478 0 1 83 86)"><circle r="13" fill="#dff04a" stroke={d.edge} strokeWidth="2" /><path d="M-9-9C-3-4-3 4-9 9M9-9C3-4 3 4 9 9" fill="none" stroke="#fff" strokeWidth="2.2" /></g>
  </svg>;
}
function Lid({ dress }: { dress: Stage }) {
  const d = DRESS[dress];
  return <svg viewBox="0 0 120 120">
    <path d="M8 46 60 71V84L8 59Z" fill={d.left} {...slab(d)} /><path d="M112 46 60 71V84L112 59Z" fill={d.right} {...slab(d)} /><path d="M60 21 112 46 60 71 8 46Z" fill={d.top} {...slab(d)} />
    <path d="M28 55.6 42 62.4 94 37.4 80 30.6Z" fill={d.band} /><path d="M28 55.6 42 62.4V75.4L28 68.6Z" fill={d.band} opacity=".82" />
    <path d="M40 40 26 34 28 24 44 30Z M58 34 62 21 76 22 70 33Z" fill={d.band} stroke={d.edge} strokeWidth="1.6" strokeLinejoin="round" /><circle cx="53" cy="36" r="6" fill={d.band} stroke={d.edge} strokeWidth="1.6" />
  </svg>;
}
const calm = () => typeof matchMedia !== 'function' || matchMedia('(prefers-reduced-motion: reduce)').matches;
/** The box falls once for the same delivery, not at every visit to Home. */
let fell = '';

/** The training corner: a mat and four things, painted for every stage, and the box with the next ones.
 * The things that lift the running exercise are lit; a rope that lies on the floor is in the athlete's hands instead. */
export function Equipment({ inc, delivery, using }: { inc: IncState; delivery?: Delivery; using?: DrillId }) {
  const busy = drillOf(using)?.axes ?? [];
  const now = stagesOf(inc), opening = delivery?.opening, kit = useRef<HTMLSpanElement>(null), swaps = opening ?? delivery?.waiting ?? [], out = (a: LivingAxis) => opening?.find(s => s.axis === a);
  const stages = LIVING_AXES.map(a => out(a)?.from ?? delivery?.shown[a] ?? now[a]), dress = Math.max(0, ...swaps.map(s => s.to)) as Stage;
  const what = JSON.stringify(swaps), [falls] = useState(() => { const first = swaps.length > 0 && fell !== what; return first; });
  useEffect(() => { if (swaps.length && !opening) fell = what; });
  useLayoutEffect(() => { if (opening && kit.current) return unpack(kit.current, opening, delivery!.done); }, [opening]); // eslint-disable-line react-hooks/exhaustive-deps
  const thing = (a: LivingAxis, stage: Stage, role?: 'old' | 'new') => { const [left, foot, wide] = PLACES[a];
    return <img key={`${a}-${stage}`} data-axis={a} data-role={role} data-use={!role && busy.includes(a) ? (using === 'rope' && stage < 2 ? 'held' : 'lit') : undefined} src={art(a, stage)} alt="" draggable={false} decoding="async" style={{ left: `${left}%`, bottom: `${foot}%`, width: `${wide[stage]}%` }} />; };
  const back = [...LIVING_AXES].sort((p, q) => PLACES[q][1] - PLACES[p][1]);
  return <span ref={kit} className="lh-kit" aria-hidden="true" data-stage={stages.join('')}>
    <img src={`/assets/career-art/gym/mat-${Math.min(...stages) >= 2 ? 1 : 0}.webp`} alt="" draggable={false} decoding="async" style={{ left: '19%', bottom: '-4%', width: '54%' }} />
    {back.map(a => { const s = out(a)?.from ?? delivery?.shown[a] ?? now[a]; return s < 0 ? null : thing(a, s as Stage, out(a) ? 'old' : undefined); })}
    {swaps.length > 0 && <span className="lh-box" data-dress={dress} data-open={opening ? '' : undefined} data-falls={falls || undefined}>
      <i className="lh-box-glow" /><span className="lh-box-in"><Inside dress={dress} /></span></span>}
    {opening && back.map(a => { const s = out(a); return s && thing(a, s.to, 'new'); })}
    {swaps.length > 0 && <span className="lh-box" data-front="" data-dress={dress} data-open={opening ? '' : undefined} data-falls={falls || undefined}>
      <span className="lh-box-jump"><span className="lh-box-body"><Body dress={dress} /></span><span className="lh-box-lid"><Lid dress={dress} /></span></span></span>}
  </span>;
}

/** The whole swap on one clock. Everything is already saved; a tap anywhere ends it early. */
function unpack(kit: HTMLElement, swaps: readonly Swap[], done: () => void): () => void {
  const room = kit.closest<HTMLElement>('.cw-room'), stage = kit.closest<HTMLElement>('.x2-room');
  if (!room || !stage || calm() || typeof kit.animate !== 'function') { const t = setTimeout(done); return () => clearTimeout(t); }
  const all: Animation[] = [], run = (e: Element | null | undefined, frames: Keyframe[], delay: number, duration: number, easing = 'linear', fill: FillMode = 'both') => { if (e) all.push(e.animate(frames, { delay, duration, easing, fill })); };
  const [inside, front] = kit.querySelectorAll<HTMLElement>('.lh-box'), lid = kit.querySelector('.lh-box-lid'), glow = kit.querySelector('.lh-box-glow');
  // Measured before anything moves.
  const corner = kit.getBoundingClientRect(), host = stage.getBoundingClientRect(), at = room.getBoundingClientRect(), u = corner.width / 133, n = swaps.length;
  const zoom = Math.max(1.6, Math.min(.82 * host.width / corner.width, .68 * host.height / corner.height)), mid = Math.min(host.height * .56, host.height - corner.height * zoom * .66), fx = corner.left - at.left + corner.width * .42, fy = corner.top - at.top + corner.height * .4;
  const near = `translate(${host.left - at.left + host.width / 2 - fx * zoom}px, ${host.top - at.top + mid - fy * zoom}px) scale(${zoom})`;
  const LID = 300, LIFT = 380, swap = LID + 520 + (swaps.some(s => s.from >= 0) ? 620 : 260), gap = 140, last = swap + (n - 1) * gap, shut = last + 600, away = shut + 330, back = away + 330, end = back + 380;
  room.style.transformOrigin = '0 0'; stage.dataset.delivering = '';
  run(room, [{ transform: 'none', easing: 'ease-in-out' }, { transform: near, offset: 280 / end }, { transform: near, offset: back / end, easing: 'ease-in-out' }, { transform: 'none' }], 0, end);
  run(front, [{ transform: 'none' }, { transform: 'rotate(-5deg)' }, { transform: 'rotate(5deg)' }, { transform: 'scale(1.08, .88)' }, { transform: 'none' }], LID - 200, 260, 'linear', 'none');
  run(lid, [{ transform: 'none', opacity: 1 }, { transform: 'translate(24%, -70%) rotate(24deg)', opacity: 1, offset: .6 }, { transform: 'translate(46%, -46%) rotate(50deg)', opacity: 0 }], LID, 380, 'ease-out');
  run(glow, [{ opacity: .5, transform: 'scale(.8)' }, { opacity: 1, transform: 'scale(1.5)', offset: .25 }, { opacity: .8, transform: 'scale(1.35)', offset: .8 }, { opacity: 0, transform: 'scale(.6)' }], LID, shut - LID);
  const box = front!.getBoundingClientRect(), cx = box.left + box.width / 2, cy = box.top + box.height * .5;
  swaps.forEach((s, i) => {
    const from = kit.querySelector<HTMLElement>(`[data-role="old"][data-axis="${s.axis}"]`), to = kit.querySelector<HTMLElement>(`[data-role="new"][data-axis="${s.axis}"]`)!, t = swap + i * gap;
    // Pictures are square and stand on their lower edge, so a late picture does not change the place.
    const centre = (e: HTMLElement) => { const r = e.getBoundingClientRect(); return [cx - r.left - r.width / 2, cy - r.bottom + r.width / 2] as const; };
    if (from) { const [x, y] = centre(from);
      run(from, [{ transform: 'none' }, { transform: 'scale(1.12, .85)', offset: .15 }, { transform: `translate(${x * .5}px, ${y * .5 - 34 * u}px) rotate(14deg)`, offset: .55 }, { transform: `translate(${x}px, ${y + 4 * u}px) rotate(26deg) scale(.4)`, opacity: 1, offset: .97 }, { transform: `translate(${x}px, ${y + 4 * u}px) scale(.3)`, opacity: 0 }], t, 430); }
    const [x, y] = centre(to), side = n > 1 ? (i - (n - 1) / 2) * 30 * u : 10 * u, up = y - (n > 1 ? 32 + i % 2 * 13 : 34) * u, size = n > 1 ? .75 : 1.1, long = t + 560 - LIFT, o = (ms: number) => (ms - LIFT) / long;
    const held = `translate(${x + side}px, ${up}px) scale(${size})`;
    run(to, [{ opacity: 0, transform: `translate(${x}px, ${y}px) scale(.3)` }, { opacity: 1, transform: `translate(${x}px, ${y}px) scale(.35)`, offset: .01, easing: 'cubic-bezier(.2, .9, .3, 1.25)' }, { opacity: 1, transform: held, offset: o(LIFT + 340) },
      { opacity: 1, transform: held, offset: o(t + 140), easing: 'ease-in-out' }, { opacity: 1, transform: `translate(${x * .4}px, ${y * .4 - 30 * u}px) scale(1.05)`, offset: o(t + 330), easing: 'ease-in' }, { opacity: 1, transform: 'none', offset: o(t + 500) }, { opacity: 1, transform: 'scale(1.1, .86)', offset: o(t + 530) }, { opacity: 1, transform: 'none' }], LIFT, long);
  });
  // The lid is back on the box with the old things, and the box is gone.
  run(lid, [{ transform: 'translateY(-60%)', opacity: 0 }, { transform: 'none', opacity: 1 }], shut, 160, 'ease-in', 'forwards');
  for (const e of [inside, front]) run(e, [{ transform: 'none' }, { transform: 'translateY(-26%)', offset: .35 }, { transform: 'translateY(4%) scale(0)' }], away, 330, 'ease-in', 'forwards');
  let over = false;
  const stop = () => { if (over) return; over = true; stage.removeEventListener('click', skip, true); for (const a of all) a.cancel(); room.style.transformOrigin = ''; delete stage.dataset.delivering; done(); };
  const skip = (e: Event) => { e.preventDefault(); e.stopPropagation(); stop(); };
  // The tap that opened the box is still on its way up.
  const arm = setTimeout(() => { if (!over) stage.addEventListener('click', skip, true); }, 60), finish = setTimeout(stop, end);
  return () => { clearTimeout(arm); clearTimeout(finish); stop(); };
}

/** The button of the box, laid over the room, and the one line that is left when the box is gone. */
export function DeliveryBox({ inc, delivery, corner, disabled }: { inc: IncState; delivery: Delivery; /** Middle and foot of the training corner, in % of the room. */ corner: readonly [x: number, foot: number]; disabled: boolean }) {
  const { waiting, opening } = delivery, [told, setTold] = useState<readonly Swap[]>(), [stage, setStage] = useState<Element | null>(null), here = useRef<HTMLSpanElement>(null);
  useEffect(() => { setStage(here.current?.closest('.x2-room') ?? null); }, []);
  useEffect(() => { if (opening) setTold(opening); }, [opening]);
  const quiet = told && !opening;
  useEffect(() => { if (!quiet) return; const t = setTimeout(() => setTold(undefined), 5_000); return () => clearTimeout(t); }, [quiet]);
  const names = waiting.map(s => THING[s.axis][s.to]).join(', '), line = told && swapLine(told, inc), only = told?.length === 1 ? told[0] : undefined;
  return <><span ref={here} hidden />
    {waiting.length > 0 && <button type="button" className="lh-open" data-testid="lh-box-open" data-side={corner[1] < 89 ? undefined : corner[0] > 55 ? 'left' : 'right'} disabled={disabled} aria-label={waiting.every(s => s.from < 0) ? 'Open the box with your starter kit' : `Open the box: ${names}`}
      style={{ '--x': `${corner[0]}%`, '--foot': `${corner[1]}%` } as CSSProperties} onClick={delivery.open}><b>Open</b></button>}
    {stage && line && quiet && createPortal(<button type="button" className="lh-came" data-testid="lh-box-came" onClick={() => setTold(undefined)}>
      {only && only.from >= 0 && <><img className="is-old" src={art(only.axis, only.from as Stage)} alt="" /><ArrowRight size={16} aria-hidden="true" /></>}
      {told!.map(s => <img key={s.axis} data-many={told!.length > 1 || undefined} src={art(s.axis, s.to)} alt="" />)}<span role="status"><strong>{line[0]}</strong><small>{line[1]}</small></span></button>, stage)}</>;
}
