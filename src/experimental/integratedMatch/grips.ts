import type { ActionSequence, ProcessedSprite } from './spriteAtlas';

/**
 * Where the fist really is in every painted pose, and the way a racket lies in it. The anchors of the sheets were set by eye for a
 * bare frame, so in some poses the racket stood on a forearm or beside the head. Shares of the painted frame; a pose is known by the
 * size of its frame, which is the same in every kit. A repainted frame has another size and keeps the anchors of its own sheet.
 */
interface Hold {
  readonly x: number; readonly y: number; readonly angle?: number;
  /** The racket is held in front of a player seen from the back, so the body hides a part of it. */
  readonly behind?: boolean;
  /** A crumb of the neighbouring frame of the sheet: left, top, right, bottom. */
  readonly wipe?: readonly [number, number, number, number];
}

export const HOLDS: Readonly<Record<string, Readonly<Record<string, Hold>>>> = {
  alex: {
    '233x368': { x: .7, y: .47, angle: .72, behind: true }, // ready, both hands in front
    '259x387': { x: .82, y: .557, angle: 1.9 }, // arm down
    '182x395': { x: .7, y: .42, angle: .62, behind: true }, // recovery, hand in front
    '189x368': { x: .72, y: .44 }, '213x357': { x: .78, y: .47 }, // run
    '307x396': { x: .965, y: .24 }, '300x391': { x: .955, y: .3 }, '288x383': { x: .955, y: .25, wipe: [0, .24, .04, .36] },
    '168x405': { x: .33, y: .185 },
    '204x398': { x: .79, y: .295, angle: .45, behind: false }, // side-on guard, fist before the face
    '182x306': { x: .88, y: .217, angle: .15, behind: false }, // loaded overhead
    '255x398': { x: .94, y: .2 }, '280x402': { x: .985, y: .245 }, '213x390': { x: .91, y: .588, angle: 2 },
    '231x432': { x: .92, y: .045 }, '267x416': { x: .935, y: .045 }, '306x369': { x: .93, y: .195 },
    '167x296': { x: .93, y: .55, angle: 2 }, '202x369': { x: .17, y: .045, angle: -.1 },
  },
  mateo: {
    '205x345': { x: .87, y: .565, angle: 2.2 }, '230x390': { x: .875, y: .57, angle: 2.2 },
    '216x339': { x: .94, y: .39 }, '242x345': { x: .935, y: .43 }, '276x389': { x: .905, y: .43, wipe: [.96, .1, 1, .3] }, '243x383': { x: .935, y: .38 },
    '294x393': { x: .985, y: .41 }, '282x349': { x: .947, y: .405 }, '286x411': { x: .94, y: .37, wipe: [.5, .985, 1, 1] },
    '256x344': { x: .078, y: .288 }, '313x378': { x: .95, y: .258, wipe: [0, .35, .035, .45] },
    '185x434': { x: .905, y: .04, angle: .3 }, '190x520': { x: .88, y: .048 }, '164x433': { x: .89, y: .03 },
  },
  mia: {
    '276x412': { x: .995, y: .39 }, '273x351': { x: .945, y: .385 }, '261x413': { x: .86, y: .292, wipe: [0, .34, .07, .46] },
  },
  leo: {
    '268x339': { x: .065, y: .21 }, '276x405': { x: .99, y: .37 }, '254x344': { x: .945, y: .375 }, '233x369': { x: .935, y: .042 }, '264x435': { x: .965, y: .04 },
  },
  nora: { '276x416': { x: .99, y: .382 }, '264x326': { x: .955, y: .735, angle: 1.9, wipe: [0, .17, .065, .3] } },
  sam: { '276x405': { x: .985, y: .365 }, '264x433': { x: .95, y: .06, wipe: [0, .35, .035, .47] } },
};

const sprites = new WeakMap<ProcessedSprite, ProcessedSprite>();
function held(sprite: ProcessedSprite, hold: Hold): ProcessedSprite {
  let known = sprites.get(sprite);
  if (!known) {
    let canvas = sprite.canvas;
    if (hold.wipe) {
      const copy = document.createElement('canvas'), [l, t, r, b] = hold.wipe, w = copy.width = canvas.width, h = copy.height = canvas.height, c = copy.getContext('2d');
      if (c) { c.drawImage(canvas, 0, 0); c.clearRect(l * w, t * h, (r - l) * w, (b - t) * h); canvas = copy; }
    }
    known = { ...sprite, canvas, handX: hold.x * sprite.width, handY: hold.y * sprite.height, racketAngle: hold.angle ?? sprite.racketAngle, racketBehind: hold.behind ?? sprite.racketBehind };
    sprites.set(sprite, known);
  }
  return known;
}

type Bank = Readonly<Record<string, ActionSequence>>;
const banks = new WeakMap<Bank, Bank>();
/** The same painted poses with the racket in the fist. */
export function heldBank<B extends Bank>(bank: B, person: string): B {
  const holds = HOLDS[person];
  if (!holds) return bank;
  let known = banks.get(bank);
  if (!known) banks.set(bank, known = Object.fromEntries(Object.entries(bank).map(([action, s]) => [action, { ...s, frames: s.frames.map(f => { const hold = holds[`${f.width}x${f.height}`]; return hold ? held(f, hold) : f; }) }])));
  return known as B;
}

/** Share of the charge at which the arm leaves the ready stance, and at which the fist goes above the shoulder. */
export const RAISE_FROM = .1, RAISE_HIGH = .5;
/**
 * The backswing that shows the charge: the fist comes up before the face, then above the shoulder, and the racket tips further back
 * the fuller the stroke. `high` is the painted raised fist; a kit without that frame keeps the guard.
 */
export function backswing(guard: ProcessedSprite, high: ProcessedSprite | undefined, charge: number): { readonly sprite: ProcessedSprite; readonly angle: number } {
  if (high && charge >= RAISE_HIGH) return { sprite: high, angle: .25 - .65 * (charge - RAISE_HIGH) / (1 - RAISE_HIGH) };
  return { sprite: guard, angle: 1.15 - (high ? .9 : 1.5) * Math.max(0, (charge - RAISE_FROM) / ((high ? RAISE_HIGH : 1) - RAISE_FROM)) };
}
/** The hero's painted fist above the shoulder, drawn for the starter kit only. */
export const raisedFist = (bank: Bank): ProcessedSprite | undefined => bank.serve?.frames.find(f => f.width === 150 && f.height === 293);
