import type { ProcessedSprite } from './spriteAtlas';

/**
 * The original front-facing rest drawings show a loose arm, suitable between points.
 * On the active phone court hinge that painted forearm at its elbow. The palm and handle travel
 * together; no tint, substitute hand, mirrored player or new equipment image. Coordinates are
 * landmarks on a common 160×300 proof of the body, not screen coordinates or simulated reach.
 * Only known ready/split-step frames opt in: an unknown kit keeps its own painting.
 */
interface Arm {
  readonly elbow: readonly [number, number]; readonly palm: readonly [number, number];
  readonly turn: number; readonly face: number;
}
const mia: Arm = { elbow: [27, 128], palm: [16, 176], turn: -1.43, face: .90 };
const leo: Arm = { elbow: [26, 128], palm: [18, 176], turn: -1.43, face: .92 };
const ARMS: Readonly<Record<string, Readonly<Record<string, Arm>>>> = {
  mia: { '215x415': mia, '184x354': mia }, nora: { '219x424': mia },
  leo: { '229x415': leo, '196x354': leo }, sam: { '227x414': leo },
};

const cache = new WeakMap<ProcessedSprite, ProcessedSprite>();
const prepared = new WeakSet<ProcessedSprite>();
export const isPreparedGrip = (sprite: ProcessedSprite): boolean => prepared.has(sprite);

/** Render-only; never pass this variation into stroke selection, contact registration or replays. */
export function readyGrip(sprite: ProcessedSprite, body: string, bentMateo?: ProcessedSprite): ProcessedSprite {
  if (body === 'mateo' && bentMateo && typeof document !== 'undefined' && bentMateo.width === 216 && bentMateo.height === 339 && ['205x345', '230x390'].includes(`${sprite.width}x${sprite.height}`)) {
    return usePaintedRearArm(sprite, bentMateo);
  }
  const arm = ARMS[body]?.[`${sprite.width}x${sprite.height}`];
  if (!arm || typeof document === 'undefined') return sprite;
  const saved = cache.get(sprite);
  if (saved) return saved;

  const original = sprite.canvas, copy = document.createElement('canvas');
  const w = copy.width = original.width, h = copy.height = original.height;
  const c = copy.getContext('2d');
  if (!c || !w || !h) return sprite;
  const sx = w / 160, sy = h / 300;
  const [ex,ey] = arm.elbow, [hx,hy] = arm.palm;
  // The inner edge follows the strip of air between the lowered arm and the shorts.
  const forearm = (overlap: number) => {
    c.beginPath();
    const path = [[0,ey-overlap],[ex+8,ey-overlap],[31,147],[29,165],[30,198],[0,198]];
    path.forEach(([x,y],i) => i ? c.lineTo(x!*sx,y!*sy) : c.moveTo(x!*sx,y!*sy));
    c.closePath();
  };
  const torso = () => {
    c.drawImage(original,0,0);
    c.save(); forearm(-1); c.clip(); c.clearRect(0,0,w,h); c.restore();
  };
  const bentArm = () => {
    c.save(); c.translate(ex*sx,ey*sy); c.rotate(arm.turn); c.translate(-ex*sx,-ey*sy);
    forearm(4); c.clip(); c.drawImage(original,0,0); c.restore();
  };
  c.imageSmoothingEnabled = false;
  torso();
  bentArm();

  const dx = (hx-ex)*sx, dy = (hy-ey)*sy, cos = Math.cos(arm.turn), sin = Math.sin(arm.turn);
  const ready = { ...sprite, canvas: copy,
    handX: (ex*sx + dx*cos - dy*sin)*sprite.width/w,
    handY: (ey*sy + dx*sin + dy*cos)*sprite.height/h,
    racketAngle: arm.face, racketBehind: false,
  };
  prepared.add(ready); cache.set(sprite,ready);
  return ready;
}

/** Keep the right-hand anatomy of Mateo's actual painted running arm, already bent in the drawing. */
function usePaintedRearArm(sprite: ProcessedSprite, donor: ProcessedSprite): ProcessedSprite {
  const saved=cache.get(sprite);
  if(saved)return saved;
  const original=sprite.canvas, copy=document.createElement('canvas'), w=copy.width=original.width,h=copy.height=original.height,c=copy.getContext('2d');
  if(!c||!w||!h)return sprite;
  const source=donor.canvas, dw=source.width,dh=source.height;
  // Sleeve edge is the same body location in both paintings, even though the two poses are cropped differently.
  const k=h/dh, scaleX=w/160,scaleY=h/300;
  const targetX=(sprite.width===205?111:112)*scaleX,targetY=94*scaleY;
  const tx=targetX-123*dw/160*k,ty=targetY-101*dh/300*k;
  const clip=(pts:readonly (readonly [number,number])[],px:number,py:number) => {
    c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x*px,y*py):c.moveTo(x*px,y*py));c.closePath();c.clip();
  };
  c.imageSmoothingEnabled=false;
  c.drawImage(original,0,0);
  c.save();
  clip([[104,97],[160,95],[160,204],[131,204],[129,161],[118,139],[107,119]],scaleX,scaleY);
  c.clearRect(0,0,w,h);c.restore();
  c.save();
  c.globalCompositeOperation='destination-over';
  c.translate(tx,ty);c.scale(k,k);
  clip([[115,95],[135,92],[160,89],[160,150],[123,150],[117,122]],dw/160,dh/300);
  c.drawImage(source,0,0);c.restore();
  const ready={...sprite,canvas:copy,
    handX:(tx+donor.handX*dw/donor.width*k)*sprite.width/w,
    handY:(ty+donor.handY*dh/donor.height*k)*sprite.height/h,
    racketAngle:donor.racketAngle,racketBehind:false};
  prepared.add(ready);cache.set(sprite,ready);return ready;
}
