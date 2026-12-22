import type { VisualWorldGrade } from '../visualWorld/visualWorldAssets';

/**
 * Strictly decorative rarity sunburst halo for earned & Pro-Shop chests in Unified profiles.
 * Keeps zero interactive elements and full reduced-motion safety.
 */
export function ChestRarityHalo({ grade }: { grade: VisualWorldGrade }) {
  const colors: Record<VisualWorldGrade, { core: string; ray: string }> = {
    common: { core: '#94e2c2', ray: '#c5f5df' },
    rare: { core: '#60c5ff', ray: '#b0e2ff' },
    epic: { core: '#c88cff', ray: '#e7c9ff' },
    legendary: { core: '#f7c96a', ray: '#fff0b3' },
  };
  const palette = colors[grade];

  return (
    <svg
      className={`r7-chest-halo is-${grade}`}
      viewBox="0 0 80 80"
      aria-hidden="true"
      focusable="false"
      data-testid="r7-chest-halo"
    >
      <defs>
        <radialGradient id={`r7-halo-${grade}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={palette.core} stopOpacity="0.52" />
          <stop offset="62%" stopColor={palette.core} stopOpacity="0.14" />
          <stop offset="100%" stopColor={palette.core} stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="40" cy="40" r="38" fill={`url(#r7-halo-${grade})`} />
      <g fill={palette.ray} opacity="0.28">
        <polygon points="40,4 36,36 44,36" />
        <polygon points="40,76 36,44 44,44" />
        <polygon points="4,40 36,36 36,44" />
        <polygon points="76,40 44,36 44,44" />
        <polygon points="14,14 37,35 35,37" />
        <polygon points="66,14 43,35 45,37" />
        <polygon points="14,66 37,45 35,43" />
        <polygon points="66,66 43,45 45,43" />
      </g>
    </svg>
  );
}
