/**
 * The small court in a node's description: what the shot does today (pale, dashed) and with the skill (yellow).
 * Top view of a 10 by 20 m court with your half at the bottom, or a side view where height is the point.
 * An illustration of the effect, not a replay: sizes follow the manifest's numbers, positions are typical.
 */
import type { ReactNode } from 'react';

type P = readonly [x: number, z: number];
type Top = Readonly<{
  view: 'top';
  you: P;
  /** The shot: start, bend, landing. */
  shot?: readonly [P, P, P];
  /** The shot as it goes without the skill. */
  plain?: readonly [P, P, P];
  /** The ball coming to you. */
  coming?: readonly [P, P, P];
  /** Landing scatter, metres: without and with. */
  scatter?: Readonly<{ at: P; from: number; to: number }>;
  /** Where you can take the ball, metres: without and with. */
  reach?: Readonly<{ from: number; to: number }>;
  /** You move after the shot. */
  run?: P;
  /** The rivals, when where they stand matters. */
  rivals?: readonly P[];
  /** Energy left after the shot, percent: without and with. */
  energy?: Readonly<{ from: number; to: number }>;
}>;
/** Heights 0 to 1 of the ball's highest point, without and with. */
type Side = Readonly<{ view: 'side'; plain: number; shot: number; glass?: boolean }>;
export type Sketch = Top | Side;

const NET_RIVALS: readonly P[] = [[-2.2, -2.4], [2.2, -2.4]];
const BACK_RIVALS: readonly P[] = [[-2.2, -8], [2.2, -8]];
const angle = { you: [-1.4, 2.6], shot: [[-1.4, 2.6], [1.2, -1], [4.2, -2.6]], rivals: BACK_RIVALS } as const;
const drive = { you: [-2, 7], shot: [[-2, 7], [0, 0], [4, -8.4]] } as const;
const rush = { you: [-1.6, 6.8], shot: [[-1.6, 6.8], [1, 0], [2.6, -8.6]], run: [-1.2, 2.4] } as const;
const lob = { you: [-3, 8.4], shot: [[-3, 8.4], [1.6, 0], [2.4, -8.4]], rivals: NET_RIVALS } as const;

export const SKETCH: Readonly<Record<string, Sketch>> = {
  fire_foundation: { view: 'side', plain: .55, shot: .34 },
  fire_clean_transfer: { view: 'top', you: [-1, 3.6], shot: [[-1, 3.6], [.5, 0], [2.5, -6]], scatter: { at: [2.5, -6], from: 2.4, to: 1.9 } },
  fire_heavy_contact: { view: 'side', plain: .7, shot: .5 },
  fire_flat_drive: { view: 'top', ...drive, plain: [[-2, 7], [-1, 0], [.5, -7]] },
  fire_deep_pressure: { view: 'top', ...drive, rivals: NET_RIVALS },
  fire_efficient_drive: { view: 'top', ...drive, energy: { from: 55, to: 68 } },
  fire_vibora: { view: 'side', plain: .8, shot: .45, glass: true },
  air_foundation: { view: 'top', you: [0, 5.5], coming: [[2, -7], [2.6, 0], [3.2, 5]], reach: { from: 2.3, to: 3 } },
  air_split_step: { view: 'top', you: [-1, 4], run: [1.8, 3.4] },
  air_quick_recovery: { view: 'top', you: [-1.4, 3], shot: [[-1.4, 3], [0, 0], [1.4, -6]], run: [0, 2.4] },
  air_net_rush: { view: 'top', ...rush, rivals: BACK_RIVALS },
  air_first_step: { view: 'top', ...rush, coming: [[2, -6], [0, 2], [-3.6, 6.4]], reach: { from: 2, to: 2.6 } },
  air_light_feet: { view: 'top', ...rush, energy: { from: 55, to: 68 } },
  air_net_poach: { view: 'top', you: [0, 2], coming: [[-3, -6], [0, 0], [2.4, 4]], run: [1.4, 2.4] },
  water_foundation: { view: 'top', you: [-1, 6], shot: [[-1, 6], [.5, 0], [2, -6]], scatter: { at: [2, -6], from: 2.4, to: 1.9 } },
  water_line_discipline: { view: 'top', you: [-3, 7], shot: [[-3, 7], [0, 0], [3.2, -7]], scatter: { at: [3.2, -7], from: 2.4, to: 1.8 } },
  water_calm_hands: { view: 'top', you: [-1.4, 2.8], shot: [[-1.4, 2.8], [0, 0], [1.6, -6]], scatter: { at: [1.6, -6], from: 2.4, to: 1.8 } },
  water_soft_angle: { view: 'top', ...angle, plain: [[-1.4, 2.6], [-.4, -2], [.6, -7]] },
  water_fine_touch: { view: 'top', ...angle, scatter: { at: [4.2, -2.6], from: 1.9, to: 1.4 } },
  water_easy_touch: { view: 'top', ...angle, energy: { from: 55, to: 68 } },
  water_chiquita: { view: 'side', plain: .6, shot: .36 },
  earth_foundation: { view: 'top', you: [0, 7], shot: [[0, 7], [0, 0], [1, -7]], energy: { from: 55, to: 68 } },
  earth_grounded_stance: { view: 'top', you: [-2.6, 7.5], coming: [[2, -6], [-1, 2], [-4.4, 7.8]], shot: [[-4.4, 7.8], [-1, 0], [1, -7]], scatter: { at: [1, -7], from: 2.6, to: 2 } },
  earth_rally_reserve: { view: 'top', you: [-2, 6], run: [2.4, 5], energy: { from: 40, to: 52 } },
  earth_reset_lob: { view: 'top', ...lob, scatter: { at: [2.4, -8.4], from: 2.2, to: 1.6 } },
  earth_deep_reset: { view: 'side', plain: .8, shot: .92, glass: true },
  earth_economy_lob: { view: 'top', ...lob, energy: { from: 45, to: 60 } },
  earth_iron_rhythm: { view: 'top', you: [-2, 7], shot: [[-2, 7], [0, 0], [2, -7]], energy: { from: 30, to: 45 } },
  hybrid_overhead_finish: { view: 'top', you: [0, 4.4], shot: [[0, 4.4], [1.4, -.6], [3.6, -6]], plain: [[0, 4.4], [-.4, -2], [-1, -8]] },
  hybrid_court_wall: { view: 'top', you: [-2, 7.8], coming: [[2, -6], [-1.6, 4], [-2.6, 9.8]], plain: [[-2, 7.8], [1, 0], [1, -9]], shot: [[-2, 7.8], [0, 1], [3.4, -6]], rivals: NET_RIVALS },
  hybrid_patient_bandeja: { view: 'top', you: [-2, 4.8], shot: [[-2, 4.8], [0, 0], [2.4, -7]], scatter: { at: [2.4, -7], from: 2.6, to: 1.8 } },
  hybrid_heavy_angle: { view: 'top', you: [-3, 6], shot: [[-3, 6], [.6, 0], [4.8, -5]] },
  hybrid_sustained_attack: { view: 'side', plain: .72, shot: .52 },
  hybrid_moving_placement: { view: 'top', you: [-2.6, 3.4], run: [-.4, 3], shot: [[-.4, 3], [1, 0], [2, -6]], scatter: { at: [2, -6], from: 2.4, to: 1.8 } },
};

const YELLOW = '#e4f54a', PALE = '#ffffffa0';
const X = (x: number) => 45 + x * 8;
const Z = (z: number) => 65 + z * 6;
const curve = ([a, b, c]: readonly [P, P, P]) => `M${X(a[0])} ${Z(a[1])}Q${X(b[0])} ${Z(b[1])} ${X(c[0])} ${Z(c[1])}`;

function TopView({ s }: { s: Top }): ReactNode {
  const land = s.shot?.[2];
  return <svg viewBox="0 0 90 130" aria-hidden="true">
    <rect x="3" y="3" width="84" height="124" rx="3" fill="#1c6fa3" stroke="#ffffffb0" strokeWidth="1.5" />
    <path d="M3 23H87M3 107H87M45 23V107" stroke="#ffffff55" strokeWidth="1" fill="none" />
    <path d="M3 65H87" stroke="#fff" strokeWidth="2.5" />
    {s.reach && <g fill="none"><circle cx={X(s.you[0])} cy={Z(s.you[1])} r={s.reach.to * 8} stroke={YELLOW} strokeWidth="1.8" /><circle cx={X(s.you[0])} cy={Z(s.you[1])} r={s.reach.from * 8} stroke={PALE} strokeDasharray="3 3" /></g>}
    {s.coming && <path d={curve(s.coming)} fill="none" stroke={PALE} strokeWidth="1.6" strokeDasharray="1.5 4" strokeLinecap="round" />}
    {s.plain && <path d={curve(s.plain)} fill="none" stroke={PALE} strokeWidth="2" strokeDasharray="4 4" />}
    {s.shot && <path d={curve(s.shot)} fill="none" stroke={YELLOW} strokeWidth="2.6" strokeLinecap="round" />}
    {s.scatter && <g fill="none"><circle cx={X(s.scatter.at[0])} cy={Z(s.scatter.at[1])} r={s.scatter.from * 6} stroke={PALE} strokeDasharray="3 3" /><circle cx={X(s.scatter.at[0])} cy={Z(s.scatter.at[1])} r={s.scatter.to * 6} fill={`${YELLOW}30`} stroke={YELLOW} strokeWidth="1.8" /></g>}
    {land && <circle cx={X(land[0])} cy={Z(land[1])} r="3.6" fill={YELLOW} />}
    {s.rivals?.map(([x, z]) => <circle key={`${x},${z}`} cx={X(x)} cy={Z(z)} r="4.2" fill="#f07a5a" stroke="#0b1522" />)}
    {s.run && <g><path d={`M${X(s.you[0])} ${Z(s.you[1])}L${X(s.run[0])} ${Z(s.run[1])}`} stroke="#3cc6b4" strokeWidth="2.6" strokeDasharray="4 3" fill="none" /><circle cx={X(s.run[0])} cy={Z(s.run[1])} r="4.4" fill="none" stroke="#3cc6b4" strokeWidth="2" /></g>}
    <circle cx={X(s.you[0])} cy={Z(s.you[1])} r="4.8" fill="#3cc6b4" stroke="#fff" strokeWidth="1.4" />
    {s.energy && <g transform="translate(9 112)"><rect width="72" height="10" rx="3" fill="#0b1522" /><rect x="1.5" y="1.5" width={.69 * s.energy.to} height="7" rx="2" fill={YELLOW} /><rect x="1.5" y="1.5" width={.69 * s.energy.from} height="7" rx="2" fill="#ffffffb0" /></g>}
  </svg>;
}

function SideView({ s }: { s: Side }): ReactNode {
  const arc = (h: number) => `M10 96Q45 ${96 - h * 132} 80 104`;
  return <svg viewBox="0 0 90 130" aria-hidden="true">
    <rect x="3" y="3" width="84" height="124" rx="3" fill="#12283d" />
    <rect x="3" y="108" width="84" height="19" fill="#1c6fa3" />
    {s.glass && <rect x="80" y="44" width="6" height="64" fill="#9fd8ff40" stroke="#9fd8ff" />}
    <rect x="43" y="86" width="4" height="22" fill="#ffffff30" /><path d="M43 90h4M43 96h4M43 102h4" stroke="#ffffff90" /><path d="M45 108V86" stroke="#fff" strokeWidth="1.5" /><circle cx="45" cy="86" r="2.4" fill="#fff" />
    <path d={arc(s.plain)} fill="none" stroke={PALE} strokeWidth="2" strokeDasharray="4 4" />
    <path d={arc(s.shot)} fill="none" stroke={YELLOW} strokeWidth="2.8" strokeLinecap="round" />
    <circle cx="80" cy="104" r="4" fill={YELLOW} />
    <circle cx="10" cy="96" r="4.8" fill="#3cc6b4" stroke="#fff" strokeWidth="1.4" />
  </svg>;
}

export function CourtSketch({ id }: { id: string }) {
  const s = SKETCH[id];
  if (!s) return null;
  return <figure className="sw-sketch" data-testid="skill-sketch">
    {s.view === 'top' ? <TopView s={s} /> : <SideView s={s} />}
    <figcaption><span>┄ now</span><span>━ with skill</span></figcaption>
  </figure>;
}
