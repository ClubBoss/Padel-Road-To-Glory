/**
 * How to hold an aim on the Career World court. A diagonal beats Auto; a drag straight up used to lose most sets and a flat
 * wide lob used to win nearly all of them (docs/court-law-1.md). `forgivingAim` reads the thumb generously at both ends.
 */
type Vector = Readonly<{ x: number; z: number }>;
export type Side = -1 | 1;
const DEG = 180 / Math.PI;
/**
 * The aim the kernel is given and records, from the aim the thumb draws. Up or down and the length stay the thumb's own.
 * Close to vertical it leans to the side the thumb is on (the last one when it is dead centre); a flat drag is lifted back.
 */
export function forgivingAim({ x, z }: Vector, last: Side = 1): { aim: Vector; side: Side } {
  const length = Math.hypot(x, z), angle = Math.atan2(Math.abs(x), Math.abs(z)) * DEG;
  if (!length) return { aim: { x, z }, side: last };
  const side: Side = angle < 6 ? last : x < 0 ? -1 : 1, lob = z > 0;
  const read = angle < 45 ? (lob ? 12 + angle * 33 / 45 : 25 + angle * 20 / 45) : 45 + (angle - 45) * (lob ? .1 : .35);
  const round = (v: number) => Math.round(v * 256) / 256;
  return { aim: { x: round(side * length * Math.sin(read / DEG)), z: round((lob ? 1 : -1) * length * Math.cos(read / DEG)) }, side };
}
/** The thumb is near the edge of the dial and points between the straight line and the side. */
export function towardCorner({ x, z }: Vector): boolean {
  const angle = Math.atan2(Math.abs(x), Math.abs(z)) * 180 / Math.PI;
  return Math.hypot(x, z) >= .8 && angle >= 25 && angle <= 65;
}
export const cornerLegend = (ru: boolean) => ru
  ? { short: 'Драйв · ↙ ↘ Свеча', help: 'Ведите по диагонали до края круга: вверх к углу для драйва, вниз к углу для свечи. Мяч прямо по центру соперникам проще вернуть.' }
  : { short: 'Drive · ↙ ↘ Lob', help: 'Drag along a diagonal to the edge of the circle: up to a corner for a drive, down to a corner for a lob. A green area is a drive past both rivals: they reach it late. A ball at a rival comes back sooner.' };

/** The dial as a picture: four diagonals lit, the straight lines dark. */
export function AimDial() {
  const wedge = (deg: number) => { const p = (d: number, r: number) => `${(16 + r * Math.sin(d * Math.PI / 180)).toFixed(1)} ${(16 - r * Math.cos(d * Math.PI / 180)).toFixed(1)}`;
    return `M${p(deg - 18, 7)}L${p(deg - 18, 15)}A15 15 0 0 1 ${p(deg + 18, 15)}L${p(deg + 18, 7)}Z`; };
  return <svg className="cw-aim-dial" viewBox="0 0 32 32" width="30" height="30" aria-hidden="true"><circle cx="16" cy="16" r="15" />{[45, 135, 225, 315].map(d => <path key={d} d={wedge(d)} />)}</svg>;
}
