import type { RacketSpecs } from '../../core/types';

const PALETTES: Record<
  RacketSpecs['visualStyle'],
  { rim: string; face: string; accent: string; grip: string }
> = {
  starter: { rim: '#5A6075', face: '#8C94AA', accent: '#E8D8B8', grip: '#2D2936' },
  light_control: { rim: '#247E73', face: '#48B5A3', accent: '#D8FFF4', grip: '#F2EFE9' },
  balanced_hybrid: { rim: '#A36624', face: '#E8A449', accent: '#FFF1CE', grip: '#262333' },
  heavy_power: { rim: '#8C282B', face: '#D9534F', accent: '#FFD27D', grip: '#1D1A24' },
};

/**
 * Crisp pixel-art SVG racket thumbnail reflecting real padel head geometry
 * (round / teardrop / diamond) and perforated drilling holes.
 */
export function RacketThumbnail({
  style,
  size = 44,
}: {
  style: RacketSpecs['visualStyle'];
  size?: number;
}) {
  const pal = PALETTES[style];
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      shapeRendering="crispEdges"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect width="32" height="32" rx="6" fill="#181524" />
      {style === 'heavy_power' ? (
        <>
          <polygon points="9,4 23,4 25,10 21,18 11,18 7,10" fill={pal.rim} />
          <polygon points="10,6 22,6 23,10 20,16 12,16 9,10" fill={pal.face} />
          <rect x="11" y="6" width="10" height="2" fill={pal.accent} />
        </>
      ) : style === 'balanced_hybrid' ? (
        <>
          <polygon points="11,4 21,4 24,10 21,18 11,18 8,10" fill={pal.rim} />
          <polygon points="12,6 20,6 22,10 20,16 12,16 10,10" fill={pal.face} />
          <rect x="12" y="7" width="8" height="2" fill={pal.accent} />
        </>
      ) : (
        <>
          <rect x="9" y="4" width="14" height="14" rx="6" fill={pal.rim} />
          <rect x="11" y="6" width="10" height="10" rx="4" fill={pal.face} />
          <rect x="12" y="6" width="8" height="2" fill={pal.accent} />
        </>
      )}
      {/* Perforated padel holes */}
      <rect x="12" y="9" width="2" height="2" fill="#181524" />
      <rect x="15" y="9" width="2" height="2" fill="#181524" />
      <rect x="18" y="9" width="2" height="2" fill="#181524" />
      <rect x="13" y="13" width="2" height="2" fill="#181524" />
      <rect x="17" y="13" width="2" height="2" fill="#181524" />
      {/* Throat & Grip */}
      <rect x="14" y="18" width="4" height="3" fill={pal.rim} />
      <rect x="14" y="21" width="4" height="7" fill={pal.grip} />
      <rect x="13" y="27" width="6" height="2" fill={pal.accent} />
    </svg>
  );
}
