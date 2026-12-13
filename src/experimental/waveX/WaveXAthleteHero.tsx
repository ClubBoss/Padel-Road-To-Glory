import { useEffect, useRef } from 'react';
import {
  mapNativeArchiveToEquipmentLoadout,
  type EquipmentLoadout,
} from '../integratedMatch/contract';
import type { ArchiveLoadout } from '../bplus/archive';

const RACKET_SPRITE: Record<EquipmentLoadout['racket'], string> = {
  northglass: '/assets/hybrid-art/racket-northglass.png',
  backyard: '/assets/hybrid-art/racket-backyard.png',
  graphite_pro: '/assets/hybrid-art/racket-starter.png',
};

const JERSEY_TARGET: Record<EquipmentLoadout['jersey'], [number, number, number] | null> = {
  starter: null, // Native teal polo
  backyard: [216, 114, 72], // Terracotta-coral Backyard kit
  club_slate: [76, 108, 148], // Slate-navy Club kit
};

const WRIST_TARGET: Record<EquipmentLoadout['wristband'], [number, number, number] | null> = {
  navy: null, // Native dark navy wristband
  teal: [44, 172, 166],
  amber: [236, 186, 84],
};

function recolorHeroCanvas(
  img: HTMLImageElement,
  racketImg: HTMLImageElement | null,
  loadout: EquipmentLoadout,
  canvas: HTMLCanvasElement,
  showRacket: boolean,
) {
  const w = img.naturalWidth || 256;
  const h = img.naturalHeight || 512;
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.clearRect(0, 0, w, h);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(img, 0, 0, w, h);

  const jerseyRgb = JERSEY_TARGET[loadout.jersey];
  const wristRgb = WRIST_TARGET[loadout.wristband];

  if (jerseyRgb || wristRgb) {
    const frame = ctx.getImageData(0, 0, w, h);
    const d = frame.data;
    for (let i = 0; i < d.length; i += 4) {
      const a = d[i + 3]!;
      if (a < 40) continue;
      const r = d[i]!;
      const g = d[i + 1]!;
      const b = d[i + 2]!;
      const px = (i / 4) % w;
      const py = Math.floor(i / 4 / w);
      const yNorm = py / h;

      // Recolor Alex's teal polo torso (y between 21% and 53%, teal hue: g & b noticeably above r).
      if (jerseyRgb && yNorm > 0.21 && yNorm < 0.53 && g > r + 18 && b > r + 14) {
        const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 145;
        d[i] = Math.min(255, Math.round(jerseyRgb[0] * lum));
        d[i + 1] = Math.min(255, Math.round(jerseyRgb[1] * lum));
        d[i + 2] = Math.min(255, Math.round(jerseyRgb[2] * lum));
      }

      // Recolor Alex's wristbands (y between 43% and 54%, outer arms, dark navy blue).
      const xNorm = px / w;
      if (
        wristRgb &&
        yNorm > 0.43 &&
        yNorm < 0.54 &&
        (xNorm < 0.34 || xNorm > 0.66) &&
        b > r + 14 &&
        b > g + 4 &&
        r < 95
      ) {
        const lum = Math.max(0.55, (0.299 * r + 0.587 * g + 0.114 * b) / 85);
        d[i] = Math.min(255, Math.round(wristRgb[0] * lum));
        d[i + 1] = Math.min(255, Math.round(wristRgb[1] * lum));
        d[i + 2] = Math.min(255, Math.round(wristRgb[2] * lum));
      }
    }
    ctx.putImageData(frame, 0, 0);
  }

  // Composite equipped racket neatly in Alex's right hand on the Equipment showcase.
  if (showRacket && racketImg && racketImg.complete && racketImg.naturalWidth > 0) {
    ctx.save();
    ctx.translate(w * 0.78, h * 0.50);
    ctx.rotate(-0.42);
    const rw = w * 0.36;
    const rh = (racketImg.naturalHeight / racketImg.naturalWidth) * rw;
    ctx.drawImage(racketImg, -rw * 0.3, -rh * 0.82, rw, rh);
    ctx.restore();
  }
}

export function WaveXAthleteHero({
  equipped,
  showRacket = true,
  className = 'wx-hero-figure',
  testId = 'wx-hero-athlete',
}: {
  equipped?: ArchiveLoadout;
  showRacket?: boolean;
  className?: string;
  testId?: string;
}) {
  const loadout = mapNativeArchiveToEquipmentLoadout(equipped);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    const heroImg = new Image();
    heroImg.src = '/assets/unified-career/alex-home.webp';

    const racketImg = showRacket ? new Image() : null;
    if (racketImg) racketImg.src = RACKET_SPRITE[loadout.racket];

    const render = () => {
      if (cancelled || !canvasRef.current) return;
      if (!heroImg.complete || heroImg.naturalWidth === 0) return;
      if (racketImg && (!racketImg.complete || racketImg.naturalWidth === 0)) return;
      recolorHeroCanvas(heroImg, racketImg, loadout, canvasRef.current, showRacket);
    };

    heroImg.onload = render;
    if (racketImg) racketImg.onload = render;
    render();

    return () => {
      cancelled = true;
    };
  }, [loadout.jersey, loadout.racket, loadout.overgrip, loadout.wristband, showRacket]);

  return (
    <canvas
      ref={canvasRef}
      className={className}
      data-testid={testId}
      data-racket={loadout.racket}
      data-jersey={loadout.jersey}
      data-overgrip={loadout.overgrip}
      data-wristband={loadout.wristband}
      aria-label="Alex"
    />
  );
}
