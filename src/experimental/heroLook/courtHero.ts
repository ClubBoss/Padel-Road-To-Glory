import { ART_TEST_BUILD } from '../waveX2/alphaArtBuild';
import { excludeVisibleFabric } from '../integratedMatch/discomanFabric';
import type { ProcessedSprite } from '../integratedMatch/spriteAtlas';
import { HAIR, HERO_SKIN, isPainted, lookId, paintLook, SKIN, type HeroLook } from './heroLook';

/** Hair and skin of the hero's court frames, which have no painted masks. A raised arm moves the head down the frame, and one jersey is
 * nearly the colour of the hair, so hair is the largest patch of hair colour whose middle lies where a head can be. */
export function courtHeroParts(data: Uint8ClampedArray, width: number, height: number): Uint8Array {
  const parts = new Uint8Array(width * height), hairy = new Uint8Array(width * height);
  for (let p = 0; p < parts.length; p++) {
    const i = p * 4, r = data[i]!, g = data[i + 1]!, b = data[i + 2]!;
    if (data[i + 3]! < 180) continue;
    if (p < width * height * 0.42 && r >= 44 && r < 172 && r > g * 1.34 && g > b * 0.95 && g < 100) hairy[p] = 1;
    if (r >= 100 && g > r * 0.42 && g < r * 0.82 && b < g * 0.9 && b > r * 0.3) parts[p] = SKIN;
  }
  let head: number[] = [];
  const stack: number[] = [];
  for (let start = 0; start < hairy.length; start++) {
    if (hairy[start] !== 1) continue;
    const patch: number[] = [];
    let rows = 0;
    hairy[start] = 2;
    stack.push(start);
    while (stack.length) {
      const p = stack.pop()!, x = p % width;
      patch.push(p);
      rows += (p - x) / width;
      for (const q of [x > 0 ? p - 1 : -1, x < width - 1 ? p + 1 : -1, p - width, p + width]) if (q >= 0 && q < hairy.length && hairy[q] === 1) { hairy[q] = 2; stack.push(q); }
    }
    if (patch.length > head.length && rows / patch.length < height * 0.26) head = patch;
  }
  for (const p of head) parts[p] = HAIR;
  return parts;
}

const dressed = new WeakMap<ProcessedSprite, Map<string, ProcessedSprite>>();
/** A court frame in the player's own colours. Hair and skin are looked for on the untinted frame, so a kit colour cannot be taken for skin.
 * Everything but the picture stays that frame's own: size, anchors, hand and racket. */
export function courtHeroSprite(from: ProcessedSprite, shown: ProcessedSprite, look: HeroLook | undefined): ProcessedSprite {
  if (!look || isPainted(look) || typeof document === 'undefined') return shown;
  let looks = dressed.get(shown);
  if (!looks) dressed.set(shown, looks = new Map());
  const known = looks.get(lookId(look));
  if (known) return known;
  let result = shown;
  const { width, height } = shown.canvas, canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (ctx && width > 0 && height > 0) {
    try {
      ctx.drawImage(from.canvas, 0, 0);
      const parts = courtHeroParts(ctx.getImageData(0, 0, width, height).data, width, height);
      if(ART_TEST_BUILD)excludeVisibleFabric(from.canvas,parts);
      ctx.clearRect(0, 0, width, height);
      ctx.drawImage(shown.canvas, 0, 0);
      const image = ctx.getImageData(0, 0, width, height);
      paintLook(image.data, parts, look);
      ctx.putImageData(image, 0, 0);
      result = { ...shown, canvas };
    } catch { /* A canvas that cannot be read keeps the painted hero. */ }
  }
  looks.set(lookId(look), result);
  return result;
}
/** The fingers drawn over the racket handle. */
export const courtFingers = (look: HeroLook | undefined): string | undefined => {
  const to = look && HERO_SKIN[look.skin];
  return to && `rgb(${to.map(c => Math.round(c * 0.92)).join(', ')})`;
};
