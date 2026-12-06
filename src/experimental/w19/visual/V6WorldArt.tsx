import type { SVGProps } from 'react';

// An original generated atlas, cropped using viewBoxes without external URLs.
// Bedroom crop excludes the decorative trophy so fresh careers do not imply an achievement.
const regions = {
  room: '0 60 512 281',
  club: '512 0 512 341',
  workshop: '0 341 512 341',
  opening: '512 341 512 341',
  elena: '847 372 139 139',
  alex: '591 342 144 144',
} as const;
export function V6WorldArt({ kind, ...props }: SVGProps<SVGSVGElement> & { kind: keyof typeof regions }) {
  return <svg viewBox={regions[kind]} preserveAspectRatio="xMidYMid slice" aria-hidden="true" {...props}>
    <image href="/assets/v6/world-atlas.webp" width="1024" height="682" />
  </svg>;
}
