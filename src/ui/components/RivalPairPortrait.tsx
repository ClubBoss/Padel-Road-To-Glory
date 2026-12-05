import type { RivalPortraitPerson, RivalProfile } from '../../core/match/rivalProfiles';

function PixelPersonBust({
  person,
  x,
  y,
}: {
  person: RivalPortraitPerson;
  x: number;
  y: number;
}) {
  return (
    <g transform={`translate(${x} ${y})`}>
      {/* Dark 1px pixel silhouette outline matching w08 portrait style */}
      <rect x="2" y="2" width="10" height="9" fill="#131B22" />
      <rect x="1" y="11" width="12" height="7" fill="#131B22" />

      {/* Hair crown */}
      <rect x="3" y="2" width="8" height="3" fill={person.hair} />
      {person.hairStyle === 'bob' && (
        <>
          <rect x="2" y="4" width="2" height="6" fill={person.hair} />
          <rect x="10" y="4" width="2" height="6" fill={person.hair} />
        </>
      )}
      {person.hairStyle === 'swept' && (
        <>
          <rect x="3" y="1" width="6" height="2" fill={person.hair} />
          <rect x="2" y="3" width="2" height="4" fill={person.hair} />
        </>
      )}
      {person.hairStyle === 'band' && (
        <>
          <rect x="3" y="4" width="8" height="1.5" fill={person.trim} />
          <rect x="2" y="3" width="1" height="4" fill={person.hair} />
        </>
      )}

      {/* Face & pixel eyes */}
      <rect x="3" y="5" width="8" height="6" fill={person.skin} />
      <rect x="4" y="7" width="1.5" height="1.5" fill="#131B22" />
      <rect x="8.5" y="7" width="1.5" height="1.5" fill="#131B22" />
      <rect x="5" y="9.5" width="4" height="1" fill="#9E6A52" />

      {/* Team Jersey & collar trim */}
      <rect x="2" y="12" width="10" height="6" fill={person.jersey} />
      <rect x="4" y="12" width="6" height="2" fill={person.trim} />
      <rect x="5" y="11" width="4" height="1.5" fill={person.skin} />
    </g>
  );
}

/**
 * Crisp 16-bit pixel-art dual-athlete rival pair portrait.
 * Gives every circuit and cup rival duo an immediately recognizable identity across the UI.
 */
export function RivalPairPortrait({
  profile,
  size = 'md',
}: {
  profile: RivalProfile;
  size?: 'sm' | 'md' | 'lg';
}) {
  const dims =
    size === 'sm'
      ? { w: 40, h: 30 }
      : size === 'lg'
        ? { w: 56, h: 42 }
        : { w: 48, h: 36 };
  const [p1, p2] = profile.visual.duo;

  return (
    <svg
      width={dims.w}
      height={dims.h}
      viewBox="0 0 34 26"
      shapeRendering="crispEdges"
      className="shrink-0 rounded-lg pixelated"
      role="img"
      aria-label={`${profile.rivalName} team portrait`}
      data-testid="rival-pair-portrait"
    >
      {/* Court-backdrop tile */}
      <rect width="34" height="26" rx="3" fill="#121F26" />
      <rect x="1" y="1" width="32" height="12" fill={profile.visual.kitPrimary} opacity="0.22" />
      <rect x="1" y="13" width="32" height="12" fill="#183238" opacity="0.7" />
      {/* Subtle diagonal glass reflection */}
      <path d="M5 1 L10 1 L6 25 L2 25 Z" fill="#FFFFFF" opacity="0.06" />

      {/* Duo pixel portraits */}
      <PixelPersonBust person={p1} x={3} y={6} />
      <PixelPersonBust person={p2} x={17} y={6} />

      {/* Crisp pixel-bevel outer frame (gold showcase rim for headline rivals) */}
      <rect
        x="0.5"
        y="0.5"
        width="33"
        height="25"
        rx="2.5"
        fill="none"
        stroke={profile.isHeadline ? '#F4C87A' : profile.visual.kitPrimary}
        strokeWidth={profile.isHeadline ? '1.3' : '1'}
        opacity={profile.isHeadline ? '0.95' : '0.78'}
      />
      {profile.isHeadline && (
        <rect x="11" y="1" width="12" height="2" fill="#F4C87A" />
      )}
    </svg>
  );
}
