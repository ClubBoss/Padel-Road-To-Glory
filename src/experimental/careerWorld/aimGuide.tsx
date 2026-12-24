/**
 * How to hold an aim on the Career World court. Measured on the unchanged match law (docs/diminishing-returns-audit.md):
 * a drag along a diagonal wins more sets than Auto, a drag straight up far fewer. The old hint said only "up" and "down".
 * Words and a drawing only: no input is changed, snapped or corrected.
 */
type Vector = Readonly<{ x: number; z: number }>;
/** The thumb is near the edge of the dial and points between the straight line and the side. */
export function towardCorner({ x, z }: Vector): boolean {
  const angle = Math.atan2(Math.abs(x), Math.abs(z)) * 180 / Math.PI;
  return Math.hypot(x, z) >= .8 && angle >= 25 && angle <= 65;
}
export const cornerLegend = (ru: boolean) => ru
  ? { short: 'Драйв · ↙ ↘ Свеча', help: 'Ведите по диагонали до края круга: вверх к углу для драйва, вниз к углу для свечи. Мяч прямо по центру соперникам проще вернуть.' }
  : { short: 'Drive · ↙ ↘ Lob', help: 'Drag along a diagonal to the edge of the circle: up to a corner for a drive, down to a corner for a lob. A ball down the middle is easier for them to return.' };

/** The dial as a picture: four diagonals lit, the straight lines dark. */
export function AimDial() {
  const wedge = (deg: number) => { const p = (d: number, r: number) => `${(16 + r * Math.sin(d * Math.PI / 180)).toFixed(1)} ${(16 - r * Math.cos(d * Math.PI / 180)).toFixed(1)}`;
    return `M${p(deg - 18, 7)}L${p(deg - 18, 15)}A15 15 0 0 1 ${p(deg + 18, 15)}L${p(deg + 18, 7)}Z`; };
  return <svg className="cw-aim-dial" viewBox="0 0 32 32" width="30" height="30" aria-hidden="true"><circle cx="16" cy="16" r="15" />{[45, 135, 225, 315].map(d => <path key={d} d={wedge(d)} />)}</svg>;
}
