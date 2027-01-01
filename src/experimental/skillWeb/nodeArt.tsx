/**
 * Original emblems for the 34 nodes, drawn from one kit: a yellow ball, a padel racket, the back glass, the net and
 * the four school elements. `--sw-b` is the light colour of the school the emblem sits in.
 */
import type { ReactNode } from 'react';
import type { School } from './manifest';

const LIGHT = 'var(--sw-b, #fff)';
const INK = '#ffffff';
const BALL = '#e4f54a';
const DARK = '#0b1522';

const ball = (x: number, y: number, r = 5) => <g>
  <circle cx={x} cy={y} r={r} fill={BALL} />
  <path d={`M${x - r * .75} ${y - r * .55}Q${x} ${y} ${x - r * .75} ${y + r * .55}M${x + r * .75} ${y - r * .55}Q${x} ${y} ${x + r * .75} ${y + r * .55}`} fill="none" stroke={DARK} strokeOpacity=".45" strokeWidth={r * .18} />
</g>;

/** A padel racket: solid round head with holes and a short grip. */
const racket = (x: number, y: number, turn = 0, size = 1) => <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${size})`}>
  <path d="M0-15C7-15 10-10 10-5C10 1 5 4 2.5 6L2 9H-2L-2.5 6C-5 4-10 1-10-5C-10-10-7-15 0-15Z" fill={LIGHT} stroke={INK} strokeWidth="1.8" strokeLinejoin="round" />
  {[[-4, -9], [0, -10], [4, -9], [-5, -5], [0, -5.500], [5, -5], [-3, -1], [3, -1]].map(([cx, cy]) => <circle key={`${cx},${cy}`} cx={cx} cy={cy} r="1.25" fill={DARK} fillOpacity=".55" />)}
  <rect x="-2" y="9" width="4" height="8" rx="1.500" fill={INK} />
</g>;

const line = (d: string, width = 2.800, color: string = INK, extra: { dash?: string; opacity?: number } = {}) =>
  <path d={d} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={extra.dash} opacity={extra.opacity} />;
const fill = (d: string, color: string = LIGHT, opacity = 1) => <path d={d} fill={color} fillOpacity={opacity} />;
const arrow = (x: number, y: number, turn: number, color: string = INK) => <path d="M0 0L-8-4.500V4.500Z" transform={`translate(${x} ${y}) rotate(${turn})`} fill={color} stroke={color} strokeWidth="1.500" strokeLinejoin="round" />;
/** Lines behind something fast, to the left of it. */
const speed = (x: number, y: number) => line(`M${x} ${y - 6}h-9M${x - 2} ${y}h-12M${x} ${y + 6}h-9`, 2.400, LIGHT);
const shoe = (x: number, y: number, size = 1, turn = 0) => <g transform={`translate(${x} ${y}) rotate(${turn}) scale(${size})`}>
  <path d="M-12-8L-4-8L-2-2Q2 1 9 2Q14 3 13 8H-13Q-14-1-12-8Z" fill={LIGHT} stroke={INK} strokeWidth="1.800" strokeLinejoin="round" />
  <path d="M-13 5H13M-5-4l-4 2M-3-1l-4 2" stroke={DARK} strokeOpacity=".5" strokeWidth="1.600" fill="none" strokeLinecap="round" />
</g>;
const glass = (x: number) => <g>
  <rect x={x} y="6" width="9" height="36" rx="1.500" fill={LIGHT} fillOpacity=".35" stroke={INK} strokeWidth="1.800" />
  {line(`M${x + 2.500} 14l4-4M${x + 2.500} 22l4-4`, 1.400, INK)}
</g>;
const net = (x: number, y: number, w: number, h: number) => <g>
  {line(`M${x} ${y}h${w}`, 3)}
  {line(Array.from({ length: 5 }, (_, i) => `M${x + 2 + i * (w - 4) / 4} ${y}v${h}`).join('') + `M${x} ${y + h / 2}h${w}M${x} ${y + h}h${w}`, 1.100, INK, { opacity: .7 })}
</g>;
const flame = (size = 1, x = 24, y = 24, opacity = 1) => <path transform={`translate(${x} ${y}) scale(${size}) translate(-24 -24)`} opacity={opacity}
  d="M24 4C26 13 38 17 38 30C38 38 32 44 24 44S10 38 10 30C10 24 13 21 16 18C16 23 18 25 21 26C18 17 21 10 24 4Z" fill={LIGHT} />;
const drop = <path d="M24 4C31 13 38 21 38 30A14 14 0 0 1 10 30C10 21 17 13 24 4Z" fill={LIGHT} fillOpacity=".55" stroke={INK} strokeWidth="1.800" />;
const mountain = <g>{fill('M2 40L17 14L25 27L31 19L46 40Z', LIGHT, .85)}{line('M17 14l-4 11 5-3 3 4', 1.800)}</g>;
const burst = (x: number, y: number, r: number) => line(Array.from({ length: 8 }, (_, i) => {
  const a = i * Math.PI / 4, c = Math.cos(a), s = Math.sin(a);
  return `M${(x + c * r).toFixed(1)} ${(y + s * r).toFixed(1)}L${(x + c * (r + 5)).toFixed(1)} ${(y + s * (r + 5)).toFixed(1)}`;
}).join(''), 2, LIGHT);
const battery = (x: number, y: number, bars = 3) => <g>
  <rect x={x} y={y} width="22" height="12" rx="3" fill={DARK} fillOpacity=".6" stroke={INK} strokeWidth="1.800" />
  <rect x={x + 22.500} y={y + 3.500} width="2.500" height="5" rx="1" fill={INK} />
  {Array.from({ length: bars }, (_, i) => <rect key={i} x={x + 3 + i * 6} y={y + 3} width="4.500" height="6" rx="1" fill={LIGHT} />)}
</g>;

const EMBLEM: Readonly<Record<string, ReactNode>> = {
  fire_foundation: <>{flame(1, 24, 24, .9)}{racket(24, 27, 28, .85)}</>,
  fire_clean_transfer: <>{racket(24, 24, 0, 1.15)}<circle cx="24" cy="18" r="9" fill="none" stroke={BALL} strokeWidth="1.600" strokeDasharray="3 3" />{ball(24, 18, 5)}</>,
  fire_heavy_contact: <>{burst(29, 24, 10)}{ball(29, 24, 9)}{speed(17, 24)}</>,
  fire_flat_drive: <>{net(20, 30, 24, 10)}{speed(22, 22)}{ball(30, 22, 6)}{arrow(46, 22, 0, BALL)}</>,
  fire_deep_pressure: <>{line('M8 6h34v34', 3, LIGHT)}{line('M9 21l9 9M17 13l9 9', 3)}{ball(33, 15, 6)}{arrow(39, 9, -45)}</>,
  fire_efficient_drive: <>{speed(23, 16)}{ball(31, 16, 7)}{battery(12, 29, 3)}</>,
  fire_vibora: <>{line('M6 38C20 46 36 38 30 29S10 27 14 17S28 8 36 12', 3.200, LIGHT)}{ball(37, 13, 6)}{arrow(12, 41, 205, LIGHT)}</>,

  air_foundation: <>{line('M4 15h18a5 5 0 1 0-5-5M4 40h24a4 4 0 1 1-4 4', 2.600, LIGHT)}{shoe(27, 27, 1.100, -8)}</>,
  air_split_step: <>{shoe(12, 33, .75, -12)}{shoe(36, 33, .75, 12)}{line('M24 6v18', 3)}{arrow(24, 29, 90)}</>,
  air_quick_recovery: <>{line('M39 18A17 17 0 1 0 40 30', 3.200, LIGHT)}{arrow(41, 20, 75, LIGHT)}{shoe(23, 25, .85)}</>,
  air_net_rush: <>{net(4, 12, 18, 24)}{ball(38, 12, 5)}{line('M46 30H28', 4)}{arrow(23, 30, 180)}{line('M46 39H35', 2.400, LIGHT)}</>,
  air_first_step: <>{line('M5 40l5-2M13 34l5-2', 4, LIGHT)}{shoe(29, 24, 1.100, -18)}{arrow(46, 12, -30)}</>,
  air_light_feet: <>{fill('M8 40C10 20 22 8 42 6C40 24 28 38 8 40Z', LIGHT, .9)}{line('M8 42C16 30 24 22 34 14M18 31h8M23 24V18', 2)}</>,
  air_net_poach: <>{line('M3 24s8-12 21-12 21 12 21 12-8 12-21 12S3 24 3 24Z', 2.600, LIGHT)}{ball(24, 24, 8)}{line('M24 4v4M24 40v4', 2.400)}</>,

  water_foundation: <>{drop}{racket(24, 29, -20, .75)}</>,
  water_line_discipline: <>{line('M7 6v36M41 6v36', 3, LIGHT)}{line('M11 38L32 15', 3)}{arrow(37, 10, -47)}{ball(13, 36, 5)}</>,
  water_calm_hands: <>{line('M5 36q5-4 10 0t10 0t10 0t8 0M10 43q5-4 10 0t10 0t8 0', 2.200, LIGHT)}{racket(22, 18, 35, .85)}{ball(36, 13, 5)}</>,
  water_soft_angle: <>{line('M4 40H44M44 8v32', 2.600, LIGHT)}{line('M8 34C14 6 30 10 37 30', 2.800, INK, { dash: '1 6' })}{ball(37, 32, 6)}</>,
  water_fine_touch: <>{fill('M24 3L28 19L45 24L28 29L24 45L20 29L3 24L20 19Z', LIGHT, .95)}{ball(24, 24, 7)}</>,
  water_easy_touch: <>{fill('M43 5C22 5 9 17 11 35C28 38 42 26 43 5Z', LIGHT, .9)}{line('M6 44C12 30 22 20 34 14', 2.200)}{ball(35, 37, 5)}</>,
  water_chiquita: <>{line('M5 30C13 6 26 8 30 24S36 38 40 38', 3)}{arrow(45, 39, 5)}{ball(8, 27, 5)}{shoe(30, 42, .55)}</>,

  earth_foundation: <>{mountain}{ball(36, 10, 6)}</>,
  earth_grounded_stance: <>{shoe(13, 37, .7, 0)}{shoe(35, 37, .7, 0)}{line('M24 5v22', 4)}{arrow(24, 35, 90)}{line('M10 20h8M30 20h8', 2.400, LIGHT)}</>,
  earth_rally_reserve: <>{fill('M10 6h28l8 14-8 22H10L2 20Z', LIGHT, .35)}{battery(11, 18, 3)}</>,
  earth_reset_lob: <>{line('M5 42C12-6 36-6 43 42', 2.800, INK, { dash: '5 5' })}{ball(24, 10, 7)}{line('M3 43h42', 3, LIGHT)}</>,
  earth_deep_reset: <>{glass(36)}{line('M4 40C8 4 28 0 33 24', 3)}{arrow(34, 30, 82)}{ball(9, 31, 5)}{line('M3 43h30', 3, LIGHT)}</>,
  earth_economy_lob: <>{line('M4 30C12-2 36-2 44 30', 3)}{ball(24, 8, 6)}{battery(12, 30, 2)}</>,
  earth_iron_rhythm: <>{fill('M24 3L43 12V28C43 37 34 43 24 46C14 43 5 37 5 28V12Z', LIGHT, .45)}{line('M7 25h9l4-11 7 22 5-15 3 4h7', 3)}</>,

  hybrid_overhead_finish: <>{racket(17, 17, -40, .95)}{ball(31, 27, 6)}{line('M35 32l6 7', 3)}{arrow(45, 43, 48)}{burst(31, 27, 8)}</>,
  hybrid_court_wall: <>{glass(3)}{line('M30 8L15 23L30 36', 2.600, LIGHT, { dash: '4 4' })}{line('M16 24h18', 3.500)}{ball(37, 24, 7)}{arrow(47, 24, 0, BALL)}</>,
  hybrid_patient_bandeja: <>{racket(28, 22, 55, 1.050)}{ball(12, 14, 5.500)}{line('M6 40q18 8 36-4', 2.600, LIGHT)}{arrow(43, 35, -28, LIGHT)}</>,
  hybrid_heavy_angle: <>{line('M5 43L33 15', 7, LIGHT)}{arrow(40, 8, -45)}{line('M30 5h13v13', 3)}{ball(13, 13, 7)}</>,
  hybrid_sustained_attack: <>{flame(.95, 20, 24, .9)}{speed(26, 30)}{ball(34, 30, 7)}{arrow(47, 30, 0, BALL)}</>,
  hybrid_moving_placement: <><circle cx="32" cy="24" r="12" fill="none" stroke={INK} strokeWidth="2.400" /><circle cx="32" cy="24" r="6" fill="none" stroke={LIGHT} strokeWidth="2.400" />{ball(32, 24, 3.500)}{line('M3 14h13M3 24h10M3 34h13', 2.800, LIGHT)}</>,
};

/** School signs for the wheel. */
const SIGN: Readonly<Record<School, ReactNode>> = {
  fire: <>{flame(1)}{ball(24, 32, 6)}</>,
  air: <>{line('M4 16h22a6 6 0 1 0-6-6M4 26h32a6 6 0 1 1-6 6M4 36h14', 3.600, LIGHT)}{ball(38, 13, 4.500)}</>,
  water: <>{drop}{ball(24, 31, 6)}</>,
  earth: <>{mountain}{ball(36, 11, 5.500)}</>,
};

export const EMBLEM_IDS = Object.keys(EMBLEM);
export function NodeArt({ id, size }: { id: string; size: number | string }) {
  return <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true" focusable="false">{EMBLEM[id]}</svg>;
}
export function SchoolSign({ school, size }: { school: School; size: number | string }) {
  return <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden="true" focusable="false">{SIGN[school]}</svg>;
}
