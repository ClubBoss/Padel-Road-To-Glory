import type { ProcessedSprite } from './spriteAtlas';

/** How far each foot is from its painted place, in screen pixels. Up is negative. */
export interface SteppingFeet {
  readonly left: { readonly x: number; readonly y: number };
  readonly right: { readonly x: number; readonly y: number };
}

/** Shares of the painted height: legs start below the hands, shoes keep their shape at the end of them. */
const HINGE = .665, ANKLE = .915;

/**
 * The painted ready stance with its feet elsewhere. Everything above the hinge is untouched; each leg leans from the hinge to
 * where its shoe stands. No other bitmap is made, so every body, kit and tint works.
 */
export function drawStepping(ctx: CanvasRenderingContext2D, sprite: ProcessedSprite, x: number, y: number, w: number, h: number, feet: SteppingFeet): void {
  const { canvas } = sprite, sw = canvas.width, sh = canvas.height;
  // When both feet rest near their painted stance, draw the uncut sprite so no seam or sheared pixel can appear.
  if (Math.hypot(feet.left.x, feet.left.y, feet.right.x, feet.right.y) < .45) {
    ctx.drawImage(canvas, x, y, w, h);
    return;
  }
  const hinge = Math.round(sh * HINGE), ankle = Math.round(sh * ANKLE), split = Math.round(sw * sprite.anchorX / sprite.width);
  const kx = w / sw, ky = h / sh, leg = Math.max(1, (ankle - hinge) * ky);
  const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
  const draw = (from: number, to: number, raw: { x: number; y: number }) => {
    if (to <= from) return;
    const foot = { x: clamp(raw.x, -leg * .65, leg * .65), y: clamp(raw.y, -leg * .42, leg * .42) };
    ctx.drawImage(canvas, from, ankle, to - from, sh - ankle, x + from * kx + foot.x, y + ankle * ky + foot.y, (to - from) * kx, (sh - ankle) * ky);
    ctx.save();
    // One pixel of overlap at both ends hides the joins.
    ctx.transform(1, 0, foot.x / leg, (leg + foot.y) / leg, x + from * kx, y + hinge * ky);
    ctx.drawImage(canvas, from, hinge - 1, to - from, ankle - hinge + 2, 0, -ky, (to - from) * kx, leg + 2 * ky);
    ctx.restore();
  };
  // The foot further from the viewer goes behind.
  const sides = [() => draw(0, split, feet.left), () => draw(split, sw, feet.right)];
  if (feet.left.y > feet.right.y) sides.reverse();
  for (const side of sides) side();
  ctx.drawImage(canvas, 0, 0, sw, hinge, x, y, w, hinge * ky);
}
