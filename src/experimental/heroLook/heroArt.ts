import { HAIR, SKIN, isPainted, lookId, paintLook, type HeroLook } from './heroLook';

/** Pictures of the hero that have a mask of hair and skin (scripts/hero-look-masks.py). Any other picture is shown as it is. */
const MASK: Readonly<Record<string, string>> = {
  '/assets/career-art/faces/alex.webp': '/assets/career-art/look/alex-face.webp',
  '/assets/wave-x3/alex/alex-home-base.webp': '/assets/career-art/look/alex-home.webp',
  '/assets/wave-x3/alex/alex-home-asleep.webp': '/assets/career-art/look/alex-home-asleep.webp',
  '/assets/wave-x3/alex/alex-showcase-base.webp': '/assets/career-art/look/alex-showcase.webp',
  '/assets/wave-x3/alex/alex-showcase-hand-front.webp': '/assets/career-art/look/alex-showcase-hand.webp',
};
export const hasLookMask = (src: string): boolean => Object.hasOwn(MASK, src);

const pictures = new Map<string, Promise<HTMLImageElement>>();
function picture(src: string): Promise<HTMLImageElement> {
  const known = pictures.get(src);
  if (known) return known;
  const loading = new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => { pictures.delete(src); reject(new Error(`Hero picture did not load: ${src}`)); };
    img.src = src;
  });
  pictures.set(src, loading);
  return loading;
}

function pixels(img: CanvasImageSource, width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('No canvas for the hero');
  ctx.drawImage(img, 0, 0, width, height);
  return { canvas, ctx, image: ctx.getImageData(0, 0, width, height) };
}

const painted = new Map<string, Promise<HTMLCanvasElement>>();
/** The picture in the player's own colours, or undefined where the painted one is right already. Drawn once for each look. */
export function paintedPicture(src: string, look: HeroLook): Promise<HTMLCanvasElement> | undefined {
  if (isPainted(look) || !hasLookMask(src)) return;
  const key = `${src}|${lookId(look)}`, known = painted.get(key);
  if (known) return known;
  const drawing = Promise.all([picture(src), picture(MASK[src]!)]).then(([img, mask]) => {
    const w = img.naturalWidth, h = img.naturalHeight, { canvas, ctx, image } = pixels(img, w, h), where = pixels(mask, w, h).image.data;
    const parts = new Uint8Array(w * h);
    for (let p = 0; p < parts.length; p++) parts[p] = where[p * 4]! > 127 ? HAIR : where[p * 4 + 1]! > 127 ? SKIN : 0;
    paintLook(image.data, parts, look);
    ctx.putImageData(image, 0, 0);
    return canvas;
  });
  drawing.catch(() => painted.delete(key));
  painted.set(key, drawing);
  return drawing;
}
