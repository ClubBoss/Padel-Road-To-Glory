import { livingPortrait } from '../../game/assets/livingAthleteArt';
import { getPortraitUrl } from '../../game/assets/spriteCatalog';

export function NpcPortrait({
  portraitKey,
  alt,
  size = 44,
  kitStage = 1,
  className = '',
}: {
  portraitKey: string;
  alt: string;
  size?: number;
  kitStage?: number;
  className?: string;
}) {
  const src = livingPortrait(portraitKey, kitStage) ?? getPortraitUrl(portraitKey);
  return (
    <img
      src={src}
      alt={alt}
      width={size}
      height={size}
      className={`rounded-xl object-cover border border-[#FFE8C8]/18 bg-[#221E30] shrink-0 [image-rendering:pixelated] ${className}`}
      style={{ width: size, height: size }}
    />
  );
}
