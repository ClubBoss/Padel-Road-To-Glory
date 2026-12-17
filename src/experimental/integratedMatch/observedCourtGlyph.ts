/** Screen-space cue silhouettes for authoritative events, never for a forecast.
 * No enclosed marker can be mistaken for the moving ball or landing target.
 */
export type CourtGlyphKind = 'contact' | 'bounce' | 'glass' | 'net';
export type RacketContactAccent = 'touch' | 'drive' | 'recovery';
export const RACKET_CONTACT_COLOR: Readonly<Record<RacketContactAccent, string>> = {
  touch: '#a8f1da',
  drive: '#ffad73',
  recovery: '#a2eaff',
};
type Point = readonly [number, number];
type Line = readonly Point[];
export function observedCourtGlyph(kind: CourtGlyphKind, radius: number): readonly Line[] {
  if (kind === 'net') return [
    [[-radius * 1.25, -3.5], [-radius * .9, 0], [-radius * .66, 0]],
    [[radius * .66, 0], [radius * .9, 0], [radius * 1.25, -3.5]],
  ];
  if (kind === 'bounce') return [[[-radius, -2], [-radius * .62, 2], [radius * .62, 2], [radius, -2]]];
  if (kind === 'glass') return [
    [[-radius, -3.5], [-radius * .36, -3.5]],
    [[-radius * .82, .5], [radius * .82, .5]],
    [[radius * .36, 4.5], [radius, 4.5]],
  ];
  return [
    [[-radius, -3], [-radius * .56, 0]],
    [[-radius, 3], [-radius * .56, 0]],
    [[radius, -3], [radius * .56, 0]],
    [[radius, 3], [radius * .56, 0]],
  ];
}

/** Clip only when at least three outer contact arms can survive the real ball outline.
 * Coordinates are CSS pixels relative to the contact marker, before the marker rotates.
 */
export function contactBallGapRadius(radius: number, ball: { dx: number; dy: number; rx: number; ry: number }): number | undefined {
  if (ball.rx <= 0 || ball.ry <= 0 || Math.hypot(ball.dx, ball.dy) > radius + Math.max(ball.rx, ball.ry) + 2) return;
  const expanded = radius + 2;
  const safeTips = observedCourtGlyph('contact', expanded).filter(([outer, inner]) => {
    if (!outer || !inner) return false;
    const dx = inner[0] - outer[0], dy = inner[1] - outer[1], length = Math.hypot(dx, dy);
    // Keep at least 1.3 CSS px of the centerline on a tip, not merely the endpoint.
    const portion = 1.3 / length;
    const x = ((outer[0] + outer[1]) * Math.SQRT1_2 - ball.dx) / ball.rx;
    const y = ((outer[1] - outer[0]) * Math.SQRT1_2 - ball.dy) / ball.ry;
    const vx = (dx + dy) * Math.SQRT1_2 * portion / ball.rx;
    const vy = (dy - dx) * Math.SQRT1_2 * portion / ball.ry;
    const t = Math.max(0, Math.min(1, -(x * vx + y * vy) / (vx * vx + vy * vy)));
    return Math.hypot(x + t * vx, y + t * vy) > 1;
  }).length;
  return safeTips >= 3 ? expanded : undefined;
}
