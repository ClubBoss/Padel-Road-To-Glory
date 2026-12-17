type Point = Readonly<{ x: number; y: number }>;
interface BodyLayout {
  readonly foot: Point;
  readonly localDrawX: number;
  readonly localDrawY: number;
  readonly drawW: number;
  readonly drawH: number;
  readonly leanRad: number;
}

/** Conservative body proxy in the actual drawn pose. Not a pixel mask:
 * retain the existing central silhouette band, bounded by the drawn crop. */
export function inBodyScreenEnvelope(layout: BodyLayout, ball: Point) {
  const dx = ball.x - layout.foot.x;
  const dy = ball.y - layout.foot.y;
  const sin = Math.sin(layout.leanRad), cos = Math.cos(layout.leanRad);
  // Inverse of drawBody's translate to the planted foot and lean rotation.
  const x = dx * cos + dy * sin;
  const y = -dx * sin + dy * cos;
  return Math.abs(x) < layout.drawH * .25 &&
    x >= layout.localDrawX && x <= layout.localDrawX + layout.drawW &&
    y >= layout.localDrawY && y <= layout.localDrawY + layout.drawH;
}
