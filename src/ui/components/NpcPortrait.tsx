import { getPortraitUrl } from '../../game/assets/spriteCatalog';

export function NpcPortrait({
  portraitKey,
  alt,
  size = 44,
  className = '',
}: {
  portraitKey: string;
  alt: string;
  size?: number;
  className?: string;
}) {
  const src = getPortraitUrl(portraitKey);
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
