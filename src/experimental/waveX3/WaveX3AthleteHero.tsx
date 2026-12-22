import { useEffect, useRef, useState } from 'react';
import { ALEX_X3_BUST_THUMB } from './waveX3Assets';
import { wornTiers, wornLayerUrls, type WornTiers } from '../integratedMatch/wornEquipment';
import type { ArchiveLoadout } from '../bplus/archive';
import {
  mapNativeArchiveToEquipmentLoadout,
  type JerseyVisualId,
  type OvergripVisualId,
  type RacketVisualId,
  type WristbandVisualId,
} from '../integratedMatch/contract';

const KNOWN_JERSEYS = new Set<string>(['starter', 'backyard', 'club_slate']);
const KNOWN_WRISTS = new Set<string>(['navy', 'amber', 'teal']);
const KNOWN_RACKETS = new Set<string>(['northglass', 'backyard', 'graphite_pro']);
const KNOWN_GRIPS = new Set<string>(['cream', 'coral', 'teal']);

const imageCache = new Map<string, Promise<HTMLImageElement>>();

function loadLayerImage(src: string): Promise<HTMLImageElement> {
  const cached = imageCache.get(src);
  if (cached) return cached;
  const promise = new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => {
      imageCache.delete(src);
      reject(new Error(`Failed to load layer: ${src}`));
    };
    img.src = src;
  });
  imageCache.set(src, promise);
  return promise;
}

export function resolveShowcaseLayerUrls(equipped?: ArchiveLoadout, enabled?:boolean): {
  readonly urls: readonly string[];
  readonly worn: WornTiers;
  readonly jersey: JerseyVisualId;
  readonly wristband: WristbandVisualId;
  readonly racket: RacketVisualId;
  readonly overgrip: OvergripVisualId;
  readonly rawRacket: string;
  readonly rawJersey: string;
  readonly rawOvergrip: string;
  readonly rawWristband: string;
} {
  const loadout = mapNativeArchiveToEquipmentLoadout(equipped);
  const jersey = (KNOWN_JERSEYS.has(loadout.jersey) ? loadout.jersey : 'starter') as JerseyVisualId;
  const wristband = (KNOWN_WRISTS.has(loadout.wristband) ? loadout.wristband : 'navy') as WristbandVisualId;
  const racket = (KNOWN_RACKETS.has(loadout.racket) ? loadout.racket : 'northglass') as RacketVisualId;
  const overgrip = (KNOWN_GRIPS.has(loadout.overgrip) ? loadout.overgrip : 'cream') as OvergripVisualId;

  const worn=wornTiers(loadout,enabled);
  const urls: string[] = ['/assets/wave-x3/alex/alex-showcase-base.webp',...wornLayerUrls('showcase',worn)];
  if (jersey !== 'starter') urls.push(`/assets/wave-x3/alex/alex-showcase-jersey-${jersey}.webp`);
  if (wristband !== 'navy') urls.push(`/assets/wave-x3/alex/alex-showcase-wrist-${wristband}.webp`);
  if (racket !== 'northglass') urls.push(`/assets/wave-x3/alex/alex-showcase-racket-${racket}.webp`);
  if (overgrip !== 'cream') urls.push(`/assets/wave-x3/alex/alex-showcase-grip-${overgrip}.webp`);
  // The base has a transparent cutout even with the stock racket and grip.
  urls.push('/assets/wave-x3/alex/alex-showcase-hand-front.webp');

  return {
    urls,
    worn,
    jersey,
    wristband,
    racket,
    overgrip,
    rawRacket: loadout.rawNative?.racket ?? 'starter:racket',
    rawJersey: loadout.rawNative?.jersey ?? 'starter:jersey',
    rawOvergrip: loadout.rawNative?.overgrip ?? 'starter:overgrip',
    rawWristband: loadout.rawNative?.wristband ?? 'starter:wristband',
  };
}

export function resolveHomeLayerUrls(equipped?: ArchiveLoadout, enabled?:boolean): {
  readonly urls: readonly string[];
  readonly worn: WornTiers;
  readonly jersey: JerseyVisualId;
  readonly wristband: WristbandVisualId;
  readonly racket: RacketVisualId;
  readonly overgrip: OvergripVisualId;
} {
  const loadout = mapNativeArchiveToEquipmentLoadout(equipped);
  const jersey = (KNOWN_JERSEYS.has(loadout.jersey) ? loadout.jersey : 'starter') as JerseyVisualId;
  const wristband = (KNOWN_WRISTS.has(loadout.wristband) ? loadout.wristband : 'navy') as WristbandVisualId;
  const racket = (KNOWN_RACKETS.has(loadout.racket) ? loadout.racket : 'northglass') as RacketVisualId;
  const overgrip = (KNOWN_GRIPS.has(loadout.overgrip) ? loadout.overgrip : 'cream') as OvergripVisualId;

  const worn=wornTiers(loadout,enabled);
  const urls: string[] = ['/assets/wave-x3/alex/alex-home-base.webp',...wornLayerUrls('home',worn)];
  if (jersey !== 'starter') urls.push(`/assets/wave-x3/alex/alex-home-jersey-${jersey}.webp`);
  if (wristband !== 'navy') urls.push(`/assets/wave-x3/alex/alex-home-wrist-${wristband}.webp`);

  return {
    urls,
    worn,
    jersey,
    wristband,
    racket,
    overgrip,
  };
}

/**
 * Isolated Wave X.3 modular Alex compositor.
 * Replaces pixel-threshold recoloring and rotated racket overlay with pixel-locked
 * WebP layers and front-hand grip occlusion while keeping WaveXAthleteHero untouched for PR99/PR100.
 */
export function WaveX3AthleteHero({
  equipped,
  pose = 'showcase',
  className = '',
  testId = 'wx-hero-athlete',
  onRenderedWorn,
}: {
  equipped?: ArchiveLoadout;
  pose?: 'showcase' | 'home';
  className?: string;
  testId?: string;
  onRenderedWorn?: (tiers:WornTiers)=>void;
}) {
  const spec = pose === 'showcase' ? resolveShowcaseLayerUrls(equipped) : resolveHomeLayerUrls(equipped);
  const urlsKey = spec.urls.join('|');
  // A kit change must retire the old canvas even if the replacement cannot load.
  return <HeroLayers key={urlsKey} {...{ spec, pose, urlsKey, className, testId, onRenderedWorn }} />;
}

function HeroLayers({ spec, pose, urlsKey, className, testId, onRenderedWorn }: {
  spec: ReturnType<typeof resolveHomeLayerUrls>;
  pose: 'showcase' | 'home';
  urlsKey: string;
  className: string;
  testId: string;
  onRenderedWorn?: (tiers:WornTiers)=>void;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [failed, setFailed] = useState(false);
  const onRendered=useRef(onRenderedWorn);onRendered.current=onRenderedWorn;
  const [ready,setReady]=useState(false);

  useEffect(() => {
    let cancelled = false;
    void Promise.all(urlsKey.split('|').map(loadLayerImage))
      .then(images => {
        if (cancelled || !canvasRef.current || images.length === 0) return;
        const base = images[0]!;
        const w = base.naturalWidth || (pose === 'showcase' ? 240 : 112);
        const h = base.naturalHeight || (pose === 'showcase' ? 600 : 290);
        const canvas = canvasRef.current;
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) { setFailed(true); return; }
        ctx.clearRect(0, 0, w, h);
        ctx.imageSmoothingEnabled = false;
        for (const layer of images) {
          ctx.drawImage(layer, 0, 0, w, h);
        }
        setReady(true);onRendered.current?.(spec.worn);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });

    return () => {
      cancelled = true;
    };
  }, [pose, urlsKey]);

  if (failed) return (
    <img src={ALEX_X3_BUST_THUMB} alt="Alex" data-testid={testId} data-fallback="portrait"
      style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
  );

  return (
    <canvas
      ref={canvasRef}
      width={pose === 'showcase' ? 240 : 112}
      height={pose === 'showcase' ? 600 : 290}
      className={className}
      data-testid={testId}
      data-pose={pose}
      data-racket={spec.racket}
      data-jersey={spec.jersey}
      data-shorts-tier={ready?spec.worn.shorts:undefined}
      data-shoes-tier={ready?spec.worn.shoes:undefined}
      data-overgrip={spec.overgrip}
      data-wristband={spec.wristband}
      aria-label="Alex"
    />
  );
}
