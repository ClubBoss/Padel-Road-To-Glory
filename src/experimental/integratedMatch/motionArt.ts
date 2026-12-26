import type { ActionSequence, IdentityActionBank, ProcessedSprite } from './spriteAtlas';
import { mirrored } from './strokePoses';

/**
 * Court frames painted for Career World players after the shared sheets: Sofia's own body and the winning poses of the four rival
 * bodies. The strips are made by scripts/career-art-motion.py: cells of 160 x 200, the racket is not painted. Numbers are pixels of
 * a cell: the box of the figure, the middle between its feet, the fist, and the way a racket lies in it.
 */
interface Cell { readonly box: readonly [number, number, number, number]; readonly foot: number; readonly fist: readonly [number, number]; readonly angle: number }
const CELL = 160;

export const SOFIA: readonly Cell[] = [
  { box: [33, 27, 135, 200], foot: 81, fist: [123, 121], angle: 2.2 }, // ready
  { box: [26, 30, 134, 200], foot: 89, fist: [128, 96], angle: .4 }, { box: [17, 27, 138, 200], foot: 98, fist: [132, 102], angle: .34 }, // run
  { box: [5, 16, 139, 188], foot: 73, fist: [133, 84], angle: 1.18 }, // turned, the other arm back
  { box: [16, 25, 156, 200], foot: 86, fist: [150, 96], angle: 1.05 }, { box: [15, 32, 157, 200], foot: 75, fist: [151, 73], angle: 1.04 }, // contact, level arm
  { box: [40, 7, 122, 200], foot: 78, fist: [111, 20], angle: .25 }, { box: [40, 6, 112, 200], foot: 78, fist: [104, 13], angle: .18 }, // overhead, fist up
];
type Rival = 'mia' | 'leo' | 'nora' | 'sam';
/** A clenched fist for a point, both arms up for a game. */
export const VICTORY: Readonly<Record<Rival, readonly [Cell, Cell]>> = {
  leo: [{ box: [34, 13, 126, 200], foot: 80, fist: [43, 55], angle: -.35 }, { box: [28, 6, 132, 200], foot: 80, fist: [37, 14], angle: -.2 }],
  mia: [{ box: [35, 10, 128, 200], foot: 80, fist: [45, 58], angle: -.35 }, { box: [26, 6, 133, 200], foot: 80, fist: [34, 14], angle: -.2 }],
  nora: [{ box: [35, 10, 128, 200], foot: 80, fist: [45, 58], angle: -.35 }, { box: [26, 6, 133, 200], foot: 80, fist: [34, 14], angle: -.2 }],
  sam: [{ box: [34, 15, 127, 200], foot: 80, fist: [43, 56], angle: -.35 }, { box: [28, 6, 132, 200], foot: 80, fist: [37, 14], angle: -.2 }],
};

/** `standing` is the height of the same person standing: a raised arm makes the frame taller, not the person bigger. */
function cut(strip: CanvasImageSource, at: number, cell: Cell, standing: number): ProcessedSprite {
  const [l, t, r, b] = cell.box, width = r - l, height = b - t, canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = height;
  canvas.getContext('2d')?.drawImage(strip, at * CELL + l, t, width, height, 0, 0, width, height);
  return {
    canvas, width, height, anchorX: cell.foot - l, anchorY: height - 1, handX: cell.fist[0] - l, handY: cell.fist[1] - t, racketAngle: cell.angle,
    racketOrientation: 'upright', racketBehind: false, drawGripOverlay: true, heightScale: height / standing, sweetSpotOffsetX: 0, sweetSpotOffsetY: -.58 * height,
  };
}

export function sofiaBank(strip: CanvasImageSource): IdentityActionBank {
  const [ready, runA, runB, turned, low, level, over, fist] = SOFIA.map((cell, i) => cut(strip, i, cell, 173)) as [ProcessedSprite, ProcessedSprite, ProcessedSprite, ProcessedSprite, ProcessedSprite, ProcessedSprite, ProcessedSprite, ProcessedSprite];
  const seq = (frames: ProcessedSprite[], contactProgress: number, wristArcRad: number): ActionSequence => ({ frames, status: 'registered', contactProgress, wristArcRad });
  const run = seq([runA, ready, runB, ready], .5, .06), back = seq([ready, mirrored(turned), mirrored(low), ready, ready], .46, .24);
  return {
    ready: seq([ready], .5, .03), split_step: seq([ready], .5, .04), run_right: run, run_left: run,
    forehand: seq([ready, turned, low, level, ready], .46, .26), backhand: back, serve: seq([ready, turned, low, level, ready], .46, .24),
    volley_fh: seq([ready, level, low, ready], .44, .18), volley_bh: seq([ready, mirrored(level), ready], .44, .18),
    lob: seq([ready, low, fist, ready], .46, .26), bandeja: seq([ready, turned, over, level, ready], .45, .24), smash: seq([ready, turned, over, fist, ready], .46, .28),
    glass_watch: seq([turned], .5, .03), glass_recover_fh: seq([turned, runA, low, ready], .46, .26), glass_recover_bh: seq([mirrored(turned), mirrored(low), ready, ready], .46, .24),
    celebrate: seq([fist], .5, .08), defeat: seq([ready], .5, .02),
  };
}

const made = new Map<string, unknown>();
/** Asked for by the first frame that needs it; until the picture is here, or when it is missing, the older look stays. */
function strip<T>(name: string, make: (image: HTMLImageElement) => T): T | undefined {
  if (!made.has(name) && typeof Image !== 'undefined') {
    made.set(name, undefined);
    const image = new Image();
    image.onload = () => made.set(name, make(image));
    image.src = `/assets/career-art/motion/${name}.webp`;
  }
  return made.get(name) as T | undefined;
}
export const sofiaOnCourt = (): IdentityActionBank | undefined => strip('sofia-rear', sofiaBank);
export const victoryOf = (body: string): readonly ProcessedSprite[] | undefined => {
  const cells = VICTORY[body as Rival];
  return cells && strip(`${body}-victory`, image => cells.map((cell, i) => cut(image, i, cell, cells[0].box[3] - cells[0].box[1])));
};
