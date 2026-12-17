import type { ProcessedSprite } from './spriteAtlas';

/** Articulate the bottom of the existing ready pose. The torso and grip
 * keep their authored pixels, and the opposite shoe stays at its source anchor. */
export function shuffleSprite(
  cache: WeakMap<ProcessedSprite, Map<number, HTMLCanvasElement>>,
  sprite: ProcessedSprite,
  step: -2 | -1 | 1 | 2,
): HTMLCanvasElement {
  let variants = cache.get(sprite);
  if (!variants) {
    variants = new Map();
    cache.set(sprite, variants);
  }
  const stored = variants.get(step);
  if (stored) return stored;

  const canvas = document.createElement('canvas');
  // Prebaked atlases can store a downsampled bitmap. Anchors are still
  // expressed in the original sprite coordinates.
  const { width, height } = sprite.canvas;
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return sprite.canvas;
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(sprite.canvas, 0, 0);

  // Keep the join below the hand and out of the upper body. The lateral split
  // follows the authored stance center rather than the center of the image crop.
  const top = Math.round(sprite.anchorY / sprite.height * height * .76);
  const center = Math.round(sprite.anchorX / sprite.width * width);
  const left = step < 0 ? 0 : center;
  const legWidth = step < 0 ? center : width - center;
  const legHeight = height - top;
  const lift = Math.round(height * (.024 * Math.abs(step)));
  if (legWidth > 0 && legHeight > lift) {
    ctx.clearRect(left, top, legWidth, legHeight);
    ctx.drawImage(sprite.canvas, left, top, legWidth, legHeight,
      left, top, legWidth, legHeight - lift);
  }
  variants.set(step, canvas);
  return canvas;
}
