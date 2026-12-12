import { useEffect, useRef, useState } from 'react';
import type { EquipmentLoadout } from '../integratedMatch/contract';
import {
  loadPadelSpritePack,
  resolveIdentityActionBank,
  resolveRacketSet,
  type PadelSpritePack,
} from '../integratedMatch/spriteAtlas';

export function HeroKitCanvas({
  equipment,
  width = 116,
  height = 132,
  transparent = false,
}: {
  equipment: EquipmentLoadout;
  width?: number;
  height?: number;
  transparent?: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [loaded, setLoaded] = useState<{ key: string; pack: PadelSpritePack } | null>(null);
  const kitKey = `${equipment.racket}|${equipment.jersey}|${equipment.overgrip}|${equipment.wristband}`;

  useEffect(() => {
    let active = true;
    void loadPadelSpritePack(equipment).then(pack => {
      if (active) setLoaded({ key: kitKey, pack });
    }).catch(() => { /* Keep silent fallback if sprite pack fails. */ });
    return () => { active = false; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kitKey]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !loaded || loaded.key !== kitKey || !loaded.pack.ready) return;
    const dpr = Math.min(2, devicePixelRatio || 1);
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    if (!transparent) {
      const bg = ctx.createRadialGradient(width * 0.5, height * 0.25, 6, width * 0.5, height * 0.58, width * 0.72);
      bg.addColorStop(0, '#1e4b64');
      bg.addColorStop(0.7, '#112a3d');
      bg.addColorStop(1, '#0b1926');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, width, height);
    }

    const footX = width * 0.5;
    const footY = height * 0.88;
    ctx.fillStyle = 'rgba(4, 10, 20, 0.5)';
    ctx.beginPath();
    ctx.ellipse(footX, footY + 2, width * 0.24, width * 0.075, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(244, 200, 122, 0.78)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.ellipse(footX, footY + 2, width * 0.29, width * 0.095, 0, 0, Math.PI * 2);
    ctx.stroke();

    const { bank } = resolveIdentityActionBank(loaded.pack, 'alex', 'near', equipment.jersey, equipment.wristband);
    const sprite = bank.ready.frames[0]!;
    const targetH = height * 0.78 * sprite.heightScale;
    const scale = targetH / Math.max(1, sprite.height);
    const dx = footX - sprite.anchorX * scale;
    const dy = footY - sprite.anchorY * scale;

    const racket = resolveRacketSet(loaded.pack, equipment.racket, equipment.overgrip).upright;
    const racketScale = (height * 0.31) / Math.max(1, racket.height);
    const handX = dx + sprite.handX * scale;
    const handY = dy + sprite.handY * scale;

    const drawRacket = () => {
      ctx.save();
      ctx.translate(handX, handY);
      ctx.rotate(sprite.racketAngle);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(racket.canvas, -racket.anchorX * racketScale, -racket.anchorY * racketScale, racket.width * racketScale, racket.height * racketScale);
      ctx.restore();
    };
    const drawBody = () => {
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(sprite.canvas, dx, dy, sprite.width * scale, sprite.height * scale);
      ctx.restore();
    };

    if (sprite.racketBehind) { drawRacket(); drawBody(); } else { drawBody(); drawRacket(); }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded, kitKey, width, height, transparent]);

  return <canvas ref={canvasRef} width={width} height={height} style={{ width, height, display: 'block' }} aria-hidden="true" />;
}
