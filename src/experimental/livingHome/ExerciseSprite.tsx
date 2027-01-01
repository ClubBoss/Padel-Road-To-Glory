import { equipmentAppearance } from '../integratedMatch/equipmentAppearance';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { ArchiveLoadout } from '../bplus/archive';
import { useHeroLook } from '../heroLook/HeroFace';
import { lookId, paintLook } from '../heroLook/heroLook';
import { mapNativeArchiveToEquipmentLoadout } from '../integratedMatch/contract';
import { applyWornPixels, JERSEY_RGB, wornTiers, type WornTiers } from '../integratedMatch/wornEquipment';
import type { DrillId } from './rules';

const size = 320, width = size * 4;
const images = new Map<string, Promise<HTMLImageElement>>();
function picture(url: string): Promise<HTMLImageElement> {
  const known = images.get(url);
  if (known) return known;
  const loading = new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.decoding = 'async';
    image.onload = () => image.naturalWidth === width && image.naturalHeight === size
      ? resolve(image) : reject(new Error('Exercise frame dimensions do not match'));
    image.onerror = () => reject(new Error('Exercise asset missing'));
    image.src = url;
  }).catch(error => { images.delete(url); throw error; });
  images.set(url, loading);
  return loading;
}
export type PaintedExercise = 'pushups' | 'rope' | 'footwork' | 'wall' | 'throws' | 'overheads';
export const paintedExercise = (pose: DrillId | 'idle' | 'rest' | undefined): PaintedExercise | undefined =>
  pose === 'pushups' || pose === 'rope' || pose === 'wall' || pose === 'throws' || pose === 'overheads' ? pose
  : pose === 'footwork' || pose === 'ladder' ? 'footwork' : undefined;
const wristColor = { amber: [204,146,48], teal: [46,147,151] } as const;
const luminance = (data: Uint8ClampedArray, i: number) => .299 * data[i]! + .587 * data[i+1]! + .114 * data[i+2]!;

/** Register IDs: hair, skin, shirt, shorts, shoe body, shoe accents, wrist. Paint at
 * load/kit change, never on the animation loop; all poses share the same palette. */
export function recolorExercise(data: Uint8ClampedArray, register: Uint8ClampedArray,
  look: ReturnType<typeof useHeroLook>, kit: ReturnType<typeof mapNativeArchiveToEquipmentLoadout>, tiers: WornTiers = wornTiers(kit)) {
  if (data.length !== register.length) throw Error('Exercise mask dimensions');
  const appearance=equipmentAppearance(kit);
  const parts = new Uint8Array(data.length / 4), worn = new Uint8ClampedArray(data.length);
  for (let p = 0; p < data.length; p += 4) {
    const label = register[p]!;
    if (label === 1 || label === 2) parts[p / 4] = label;
    if (label >= 4 && label <= 6) { worn[p + label - 4] = 255; worn[p+3] = 255; }
    const rgb = label === 3 && tiers.jersey ? appearance.jersey?.body??JERSEY_RGB[tiers.jersey]
      : label === 7 && (kit.wristband === 'amber' || kit.wristband === 'teal') ? appearance.wristband?.body??wristColor[kit.wristband] : undefined;
    if (rgb) {
      const gain = Math.max(.22, Math.min(1.25, luminance(data,p)/(label === 3 ? 112 : 64)));
      for(let c=0;c<3;c++) data[p+c] = Math.min(255,Math.round(rgb[c]! * gain));
    }
  }
  paintLook(data, parts, look);
  applyWornPixels(data,worn,tiers,appearance);
}
/** Two rope positions per jump, with the curve emerging from each painted handle.
 * Draw under the body to keep the hand occlusion; the rope stays clear of the feet. */
function rope(ctx: CanvasRenderingContext2D) {
  const ends = [[77,151,245,145],[78,137,245,132],[77,146,245,141],[77,148,245,142]];
  for (let n=0;n<4;n++) {
    const [lx,ly,rx,ry] = ends[n]!, x=n*size, over=n%2===0;
    ctx.save();
    ctx.translate(x,0);
    ctx.beginPath();
    ctx.moveTo(lx!,ly!);
    if (over) { ctx.bezierCurveTo(23,24,75,3,160,3); ctx.bezierCurveTo(248,3,290,28,rx!,ry!); }
    else { ctx.bezierCurveTo(27,205,70,316,160,316); ctx.bezierCurveTo(250,316,290,202,rx!,ry!); }
    ctx.lineWidth=3.2; ctx.strokeStyle='#2b1d21';ctx.stroke();
    ctx.lineWidth=1.8; ctx.strokeStyle='#e3b67a'; ctx.stroke();
    ctx.restore();
  }
}
type BallSpot = readonly [x: number, y: number, r: number, trail?: readonly [number, number]];
/** Existing wall-ball positions and the overhead timing authored with the
 * four new racket poses. This is decorative art, not court physics. */
const wallSpots: readonly BallSpot[] = [
  [282, 138, 6.5, [306, 118]],
  [292, 192, 6.5, [282, 152]],
  [284, 108, 7, [262, 126]],
  [300, 56, 6.5, [272, 92]],
];
const overheadSpots: readonly BallSpot[] = [
  [226, 26, 6],
  [173, 20, 6],
  [151, 8, 5.5],
  [280, 65, 6, [258, 84]],
];
function paintBalls(ctx: CanvasRenderingContext2D, spots: readonly BallSpot[]) {
  for (let n = 0; n < 4; n++) {
    const [bx, by, r, tr] = spots[n]!, x = n * size;
    ctx.save();
    ctx.translate(x, 0);
    if (tr) {
      ctx.beginPath();
      ctx.moveTo(tr[0], tr[1]);
      ctx.lineTo(bx, by);
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(214, 240, 96, 0.38)';
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(bx, by, r, 0, Math.PI * 2);
    ctx.fillStyle = '#d7ee4a';
    ctx.fill();
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = '#2b1d21';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(bx - 1.8, by - 1.8, r * 0.34, 0, Math.PI * 2);
    ctx.fillStyle = '#f8ffbd';
    ctx.fill();
    ctx.restore();
  }
}
export function ExerciseSprite({ exercise, equipped, fallback, onReady }: {
  exercise: PaintedExercise; equipped?: ArchiveLoadout; fallback: ReactNode; onReady: (ready: boolean) => void;
}) {
  const look = useHeroLook(), lookKey = lookId(look), kit = mapNativeArchiveToEquipmentLoadout(equipped), kitKey=JSON.stringify(kit);
  const [drawn, setDrawn] = useState(''), canvas = useRef<HTMLCanvasElement>(null), notify=useRef(onReady);
  notify.current=onReady;
  const key = exercise+'|'+lookKey+'|'+kitKey;
  useEffect(() => {
    let active=true;
    notify.current(false);
    const source = '/assets/career-art/home/'+exercise;
    Promise.all([picture(source+'.webp'),picture(source+'-parts.webp')]).then(([art,mask]) => {
      if (!active || !canvas.current) return;
      const temp = document.createElement('canvas'); temp.width=width; temp.height=size;
      const pixels = temp.getContext('2d',{willReadFrequently:true}), ctx = canvas.current.getContext('2d');
      if (!pixels || !ctx) throw Error('Exercise canvas unavailable');
      pixels.drawImage(mask,0,0); const register=pixels.getImageData(0,0,width,size);
      pixels.clearRect(0,0,width,size); pixels.drawImage(art,0,0);
      const frame=pixels.getImageData(0,0,width,size);
      recolorExercise(frame.data,register.data,look,kit);
      pixels.putImageData(frame,0,0);
      ctx.clearRect(0,0,width,size); if(exercise==='rope') rope(ctx);
      ctx.drawImage(temp,0,0);
      if(exercise==='wall') paintBalls(ctx,wallSpots);
      if(exercise==='overheads') paintBalls(ctx,overheadSpots);
      // The medicine ball belongs to the painted first two frames; after
      // release the athlete's hands are empty. Never draw a second ball.
      setDrawn(key);notify.current(true);
    }).catch(() => { if(active) { setDrawn('');notify.current(false); } });
    return () => { active=false; };
  // The serialized keys contain every input that can affect the painted pose.
  }, [exercise,lookKey,kitKey,key]);
  const ready = drawn===key;
  return <>{!ready && fallback}<div className="lh-exercise-clip" hidden={!ready} data-testid="lh-exercise" data-exercise={exercise}>
    <canvas ref={canvas} width={width} height={size} className="lh-exercise-frames" aria-hidden="true" />
  </div></>;
}
